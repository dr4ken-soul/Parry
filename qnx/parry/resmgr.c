#ifndef __QNX__
#error "parry_resmgr is QNX-specific; build with qcc for QNX 8.0"
#endif

#include <parry/aps.h>
#include <parry/devctl.h>
#include <parry/guard.h>

#include <errno.h>
#include <fcntl.h>
#include <pthread.h>
#include <sched.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/dispatch.h>
#include <sys/iofunc.h>
#include <sys/neutrino.h>
#include <sys/resmgr.h>
#include <sys/slog2.h>
#include <sys/uio.h>
#include <unistd.h>

#define PARRY_RESMGR_MAX_WRITE 65536u

typedef struct {
    parry_guard guard;
    parry_devctl_stats stats;
    int backend_fd;
    slog2_buffer_t log;
} parry_device;

static parry_device device;

static void log_decision(const parry_decision *event)
{
    const char *reason = parry_reason_name(event->reason);
    slog2f(device.log, 0, SLOG2_INFO, "seq=%llu verdict=%s reason=%s latency_ns=%llu",
           (unsigned long long)event->seq, parry_verdict_name(event->decision),
           reason != NULL ? reason : "none", (unsigned long long)event->latency_ns);
}

static void account(const parry_decision *event)
{
    if (event->decision == PARRY_PASS) ++device.stats.pass;
    else if (event->decision == PARRY_LIMIT) ++device.stats.limit;
    else ++device.stats.veto;
    device.stats.last = *event;
    log_decision(event);
}

static int backend_write(const void *data, size_t size)
{
    const uint8_t *bytes = data;
    size_t offset = 0;
    while (offset < size) {
        ssize_t count = write(device.backend_fd, bytes + offset, size - offset);
        if (count < 0 && errno == EINTR) continue;
        if (count <= 0) {
            ++device.stats.backend_errors;
            return count < 0 ? errno : EIO;
        }
        offset += (size_t)count;
    }
    return EOK;
}

static int io_write(resmgr_context_t *ctp, io_write_t *msg, void *ocb)
{
    iofunc_ocb_t *ocb_ptr = (iofunc_ocb_t *)ocb;
    uint8_t *input = NULL;
    uint8_t *output = NULL;
    size_t nbytes;
    size_t forwarded = 0;
    parry_decision event;
    int status;
    int result = EOK;

    status = iofunc_write_verify(ctp, msg, ocb_ptr, NULL);
    if (status != EOK) return status;
    if ((msg->i.xtype & _IO_XTYPE_MASK) != _IO_XTYPE_NONE) return ENOSYS;
    nbytes = _IO_WRITE_GET_NBYTES(msg);
    if (nbytes > PARRY_RESMGR_MAX_WRITE) return E2BIG;
    input = malloc(nbytes > 0 ? nbytes : 1);
    output = malloc(nbytes > 0 ? nbytes : 1);
    if (input == NULL || output == NULL) {
        result = ENOMEM;
        goto done;
    }
    if (resmgr_msgget(ctp, input, nbytes, sizeof(msg->i)) != (ssize_t)nbytes) {
        result = errno != 0 ? errno : EBADMSG;
        goto done;
    }
    status = parry_guard_transfer(&device.guard, input, nbytes, output, nbytes,
                                  &forwarded, &event);
    if (status != 0) {
        result = -status;
        goto done;
    }
    account(&event);
    if (event.decision != PARRY_VETO) {
        result = backend_write(output, forwarded);
        if (result != EOK) goto done;
    }
    _IO_SET_WRITE_NBYTES(ctp, nbytes);
    ocb_ptr->attr->flags |= IOFUNC_ATTR_MTIME | IOFUNC_ATTR_CTIME;

done:
    free(output);
    free(input);
    return result == EOK ? _RESMGR_NPARTS(0) : result;
}

static int io_devctl(resmgr_context_t *ctp, io_devctl_t *msg, void *ocb)
{
    iofunc_ocb_t *ocb_ptr = (iofunc_ocb_t *)ocb;
    int status = iofunc_devctl_default(ctp, msg, ocb_ptr);
    struct _io_devctl_reply *reply = (struct _io_devctl_reply *)ctp->msg;
    size_t payload_size;
    if (status != _RESMGR_DEFAULT) return status;
    payload_size = ctp->size - sizeof(msg->i);

    if (msg->i.dcmd == PARRY_DEVCTL_GUARD) {
        parry_devctl_guard input;
        parry_devctl_guard output;
        parry_command_frame forwarded;
        size_t output_size = 0;
        if (!(ocb_ptr->ioflag & _IO_FLAG_WR)) return EPERM;
        if (payload_size < sizeof(input)) return EBADMSG;
        if ((size_t)ctp->info.dstmsglen < sizeof(*reply) + sizeof(output)) return EINVAL;
        input = *(const parry_devctl_guard *)_IO_INPUT_PAYLOAD(msg);
        memset(&output, 0, sizeof(output));
        output.command = input.command;
        status = parry_guard_transfer(&device.guard, &input.command, sizeof(input.command),
                                      &forwarded, sizeof(forwarded), &output_size,
                                      &output.decision);
        if (status != 0) return -status;
        account(&output.decision);
        if (output.decision.decision != PARRY_VETO) {
            status = backend_write(&forwarded, output_size);
            if (status != EOK) return status;
        }
        output.forwarded_size = output_size;
        memset(reply, 0, sizeof(*reply));
        memcpy(_IO_OUTPUT_PAYLOAD(msg), &output, sizeof(output));
        SETIOV(ctp->iov, reply, sizeof(*reply) + sizeof(output));
        return _RESMGR_NPARTS(1);
    }
    if (msg->i.dcmd == PARRY_DEVCTL_GET_STATS) {
        if (!(ocb_ptr->ioflag & _IO_FLAG_RD)) return EPERM;
        if ((size_t)ctp->info.dstmsglen < sizeof(*reply) + sizeof(device.stats)) return EINVAL;
        memset(reply, 0, sizeof(*reply));
        memcpy(_IO_OUTPUT_PAYLOAD(msg), &device.stats, sizeof(device.stats));
        SETIOV(ctp->iov, reply, sizeof(*reply) + sizeof(device.stats));
        return _RESMGR_NPARTS(1);
    }
    return ENOSYS;
}

static int configure_log(void)
{
    slog2_buffer_set_config_t config;
    memset(&config, 0, sizeof(config));
    config.buffer_set_name = "parry";
    config.num_buffers = 1;
    config.verbosity_level = SLOG2_INFO;
    config.buffer_config[0].buffer_name = "guard";
    config.buffer_config[0].num_pages = 1;
    if (slog2_register(&config, &device.log, 0) != 0) return -1;
    return 0;
}

/* QNX 8.0 supports SCHED_SPORADIC: the guard runs at a foreground priority with a bounded
 * execution budget per replenishment period, so a low-priority hog cannot starve it.
 * The struct members are exposed through the sched_ss_* macros defined in <sched.h>.
 * If a toolchain variant does not provide sporadic scheduling, fall back to SCHED_FIFO at a
 * high priority, which still guarantees the guard preempts the hog; the applied policy is
 * reported so the evidence never claims more than what ran. */
static int configure_sporadic(void)
{
    struct sched_param parameters;
    int result;
    memset(&parameters, 0, sizeof(parameters));
    parameters.sched_priority = 60;
#ifdef SCHED_SPORADIC
    parameters.sched_ss_low_priority = 20;
    parameters.sched_ss_max_repl = 4;
    parameters.sched_ss_init_budget.tv_sec = 0;
    parameters.sched_ss_init_budget.tv_nsec = 100000;
    parameters.sched_ss_repl_period.tv_sec = 0;
    parameters.sched_ss_repl_period.tv_nsec = 1000000;
    result = pthread_setschedparam(pthread_self(), SCHED_SPORADIC, &parameters);
    if (result == 0) {
        fprintf(stderr, "parry_resmgr: scheduling=SCHED_SPORADIC priority=%d low=%d budget=100us period=1000us\n",
                (int)parameters.sched_priority, (int)parameters.sched_ss_low_priority);
        return 0;
    }
    fprintf(stderr, "parry_resmgr: SCHED_SPORADIC rejected (%d); falling back to SCHED_FIFO\n", result);
#endif
    memset(&parameters, 0, sizeof(parameters));
    parameters.sched_priority = 60;
    result = pthread_setschedparam(pthread_self(), SCHED_FIFO, &parameters);
    if (result == 0) {
        fprintf(stderr, "parry_resmgr: scheduling=SCHED_FIFO priority=%d\n", (int)parameters.sched_priority);
        return 0;
    }
    return -1;
}

static void usage(const char *program)
{
    fprintf(stderr,
            "usage: %s --backend /dev/actuator [--partition parry_guard] [--sporadic]\n"
            "       %s -b /dev/actuator [-p parry_guard] [-s]\n",
            program, program);
}

/* QNX's getopt handles short options only, so the long options are matched here.
 * Both forms are accepted: --backend PATH | -b PATH, --partition NAME | -p NAME,
 * --sporadic | -s. */
static int parse_options(int argc, char **argv, const char **backend,
                         const char **partition, int *sporadic)
{
    int index = 1;
    while (index < argc) {
        const char *argument = argv[index];
        if (strcmp(argument, "--backend") == 0 || strcmp(argument, "-b") == 0) {
            if (index + 1 >= argc) return -1;
            *backend = argv[++index];
        } else if (strcmp(argument, "--partition") == 0 || strcmp(argument, "-p") == 0) {
            if (index + 1 >= argc) return -1;
            *partition = argv[++index];
        } else if (strcmp(argument, "--sporadic") == 0 || strcmp(argument, "-s") == 0) {
            *sporadic = 1;
        } else if (strcmp(argument, "--help") == 0 || strcmp(argument, "-h") == 0) {
            return 1;
        } else {
            /* Unknown arguments are ignored: the QNX startup script may pass its own
             * arguments to the script that launches the resource manager. */
            fprintf(stderr, "parry_resmgr: ignoring unknown argument '%s'\n", argument);
        }
        ++index;
    }
    return 0;
}

int main(int argc, char **argv)
{
    const char *backend = NULL;
    const char *partition = NULL;
    int sporadic = 0;
    dispatch_t *dispatch;
    dispatch_context_t *context;
    resmgr_attr_t attributes;
    resmgr_connect_funcs_t connect_funcs;
    resmgr_io_funcs_t io_funcs;
    iofunc_attr_t attr;
    parry_guard_config config;
    int parsed = parse_options(argc, argv, &backend, &partition, &sporadic);

    if (parsed != 0) {
        usage(argv[0]);
        return parsed > 0 ? EXIT_SUCCESS : EXIT_FAILURE;
    }
    if (backend == NULL) { usage(argv[0]); return EXIT_FAILURE; }
    memset(&device, 0, sizeof(device));
    device.backend_fd = open(backend, O_WRONLY | O_CREAT, 0644);
    if (device.backend_fd < 0) { perror(backend); return EXIT_FAILURE; }
    parry_guard_config_init(&config);
    if (parry_guard_init(&device.guard, &config) != 0 || configure_log() != 0) {
        fprintf(stderr, "parry_resmgr: guard/log initialization failed\n");
        return EXIT_FAILURE;
    }
    if (partition != NULL) {
        int result = parry_aps_join(partition, 0);
        if (result != 0) {
            fprintf(stderr, "parry_resmgr: APS join failed: %s\n", strerror(-result));
            return EXIT_FAILURE;
        }
    }
    if (sporadic && configure_sporadic() != 0) {
        fprintf(stderr, "parry_resmgr: SCHED_SPORADIC configuration failed\n");
        return EXIT_FAILURE;
    }
    dispatch = dispatch_create();
    if (dispatch == NULL) { perror("dispatch_create"); return EXIT_FAILURE; }
    memset(&attributes, 0, sizeof(attributes));
    attributes.nparts_max = 1;
    attributes.msg_max_size = 16384;
    iofunc_func_init(_RESMGR_CONNECT_NFUNCS, &connect_funcs, _RESMGR_IO_NFUNCS, &io_funcs);
    iofunc_attr_init(&attr, S_IFCHR | 0666, 0, 0);
    io_funcs.write = io_write;
    io_funcs.devctl = io_devctl;
    if (resmgr_attach(dispatch, &attributes, "/dev/parry", _FTYPE_ANY, 0,
                      &connect_funcs, &io_funcs, &attr) < 0) {
        perror("resmgr_attach /dev/parry");
        return EXIT_FAILURE;
    }
    context = dispatch_context_alloc(dispatch);
    if (context == NULL) { perror("dispatch_context_alloc"); return EXIT_FAILURE; }
    slog2f(device.log, 0, SLOG2_INFO, "/dev/parry attached; backend=%s", backend);
    for (;;) {
        context = dispatch_block(context);
        if (context == NULL) { perror("dispatch_block"); return EXIT_FAILURE; }
        dispatch_handler(context);
    }
}
