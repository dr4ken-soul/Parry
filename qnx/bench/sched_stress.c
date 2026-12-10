#define _POSIX_C_SOURCE 200809L
#include <parry/guard.h>
#include <parry/timing.h>

#include <errno.h>
#include <inttypes.h>
#include <pthread.h>
#include <sched.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <unistd.h>

static int terminate_hog(pid_t hog)
{
    if (hog <= 0) return 0;
    if (kill(hog, SIGTERM) != 0 && errno != ESRCH) return -errno;
    while (waitpid(hog, NULL, 0) < 0) {
        if (errno == EINTR) continue;
        return -errno;
    }
    return 0;
}

static int configure_guard(const char **policy, int *priority)
{
    struct sched_param parameters;
    int result;
    memset(&parameters, 0, sizeof(parameters));
#ifdef __QNX__
    parameters.sched_priority = 60;
    parameters.sched_ss_low_priority = 20;
    parameters.sched_ss_max_repl = 4;
    parameters.sched_ss_init_budget.tv_nsec = 100000;
    parameters.sched_ss_repl_period.tv_nsec = 1000000;
    result = pthread_setschedparam(pthread_self(), SCHED_SPORADIC, &parameters);
    if (result != 0) return -result;
    *policy = "SCHED_SPORADIC";
    *priority = 60;
#else
    parameters.sched_priority = 60;
    result = pthread_setschedparam(pthread_self(), SCHED_FIFO, &parameters);
    if (result == 0) {
        *policy = "SCHED_FIFO";
        *priority = 60;
    } else {
        fprintf(stderr, "parry_sched_stress: host RT priority unavailable (%s); measuring best-effort host scheduling\n",
                strerror(result));
        *policy = "host-best-effort";
        *priority = 0;
    }
#endif
    return 0;
}

static int configure_hog(void)
{
#ifdef __QNX__
    struct sched_param parameters;
    memset(&parameters, 0, sizeof(parameters));
    parameters.sched_priority = 1;
    return pthread_setschedparam(pthread_self(), SCHED_RR, &parameters);
#else
    return setpriority(PRIO_PROCESS, 0, 19) == 0 ? 0 : errno;
#endif
}

int main(int argc, char **argv)
{
    size_t count = 10000;
    const char *path = NULL;
    const char *policy = NULL;
    const char *target = "linux-baseline";
    const char *source = "actual-host-sched-stress-run";
    const char *clock = "CLOCK_MONOTONIC";
    const char *hog_policy = "nice-19";
    uint64_t *storage = NULL;
    parry_latency_samples samples;
    parry_latency_stats latency;
    parry_guard guard;
    parry_guard_config config;
    parry_command_frame frame;
    parry_decision decision;
    pid_t hog = -1;
    int ready[2] = {-1, -1};
    int guard_priority = 0;
    int result;
    FILE *output = stdout;
#ifdef __QNX__
    target = "qnx-8.0-qemu-x86_64";
    source = "actual-qnx-sched-stress-run";
    clock = "ClockCycles";
    hog_policy = "SCHED_RR";
#endif

    for (int i = 1; i < argc; ++i) {
        if (strcmp(argv[i], "--samples") == 0 && i + 1 < argc) {
            char *end = NULL;
            unsigned long value = strtoul(argv[++i], &end, 10);
            if (end == argv[i] || *end != '\0' || value == 0) return EXIT_FAILURE;
            count = value;
        } else if (strcmp(argv[i], "--output") == 0 && i + 1 < argc) {
            path = argv[++i];
        } else {
            fprintf(stderr, "usage: %s [--samples N] [--output PATH]\n", argv[0]);
            return EXIT_FAILURE;
        }
    }

    result = configure_guard(&policy, &guard_priority);
    if (result != 0) {
        fprintf(stderr, "parry_sched_stress: guard scheduling rejected: %s; no measurement recorded\n",
                strerror(-result));
        return 2;
    }
    if (pipe(ready) != 0) { perror("pipe"); return EXIT_FAILURE; }
    hog = fork();
    if (hog < 0) { perror("fork"); return EXIT_FAILURE; }
    if (hog == 0) {
        volatile unsigned long value = 1;
        char status;
        close(ready[0]);
        result = configure_hog();
        status = result == 0 ? 0 : 1;
        (void)write(ready[1], &status, 1);
        close(ready[1]);
        if (result != 0) _exit(2);
        for (;;) value = value * 1664525UL + 1013904223UL;
    }
    close(ready[1]);
    ready[1] = -1;
    {
        char status = 1;
        ssize_t got = read(ready[0], &status, 1);
        close(ready[0]);
        ready[0] = -1;
        if (got != 1 || status != 0) {
            fprintf(stderr, "parry_sched_stress: hog scheduling failed; no measurement recorded\n");
            (void)terminate_hog(hog);
            return 2;
        }
    }

    storage = malloc(count * sizeof(*storage));
    if (storage == NULL) { (void)terminate_hog(hog); return EXIT_FAILURE; }
    (void)parry_latency_samples_init(&samples, storage, count, 0);
    parry_guard_config_init(&config);
    result = parry_guard_init(&guard, &config);
    parry_frame_init(&frame);
    frame.joints[0] = 0.25;
    frame.joints[1] = -0.45;
    frame.joints[2] = 0.30;
    memcpy(frame.cmd, frame.joints, sizeof(frame.cmd));
    for (size_t i = 0; i < count && result == 0; ++i) {
        frame.seq = i + 1;
        result = parry_guard_evaluate(&guard, &frame, &decision);
        if (result == 0) result = parry_latency_samples_add(&samples, decision.latency_ns);
    }
    if (result == 0) result = parry_latency_summarize(&samples, &latency);
    (void)terminate_hog(hog);
    if (result != 0) {
        fprintf(stderr, "parry_sched_stress: measurement failed: %s; no result written\n", strerror(-result));
        free(storage);
        return 2;
    }
    if (path != NULL) {
        output = fopen(path, "w");
        if (output == NULL) { perror(path); free(storage); return EXIT_FAILURE; }
    }
    fprintf(output, "{\"source\":\"%s\",\"target\":\"%s\",\"strategy\":\"priority-scheduling-not-aps\","
            "\"workload\":\"qnx/parry/guard.c+qnx/model/model.c\",\"latency_clock\":\"%s\","
            "\"guard_policy\":\"%s\",\"guard_priority\":%d,\"hog_policy\":\"%s\",\"hog_priority\":1,",
            source, target, clock, policy, guard_priority, hog_policy);
#ifdef __QNX__
    fprintf(output, "\"guard_budget_ns\":100000,\"guard_period_ns\":1000000,");
#else
    fprintf(output, "\"guard_budget_ns\":null,\"guard_period_ns\":null,");
#endif
    fprintf(output, "\"samples\":%zu,\"p50_ns\":%" PRIu64 ",\"p99_ns\":%" PRIu64
            ",\"p999_ns\":%" PRIu64 ",\"max_ns\":%" PRIu64 "}\n",
            latency.n, latency.p50_ns, latency.p99_ns, latency.p999_ns, latency.max_ns);
    if (output != stdout) fclose(output);
    free(storage);
    return EXIT_SUCCESS;
}
