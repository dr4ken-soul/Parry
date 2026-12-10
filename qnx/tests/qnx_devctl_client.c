#ifndef __QNX__
#error "qnx_devctl_client must run on the QNX target"
#endif

#include <parry/devctl.h>

#include <devctl.h>
#include <errno.h>
#include <fcntl.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#define CHECK(condition) do { \
    if (!(condition)) { \
        fprintf(stderr, "qnx_devctl_client:%d: %s\n", __LINE__, #condition); \
        return EXIT_FAILURE; \
    } \
} while (0)

static int write_all(int fd, const void *data, size_t size)
{
    const uint8_t *bytes = data;
    size_t offset = 0;
    while (offset < size) {
        ssize_t count = write(fd, bytes + offset, size - offset);
        if (count < 0 && errno == EINTR) continue;
        if (count <= 0) return -1;
        offset += (size_t)count;
    }
    return 0;
}

int main(int argc, char **argv)
{
    static const uint8_t raw[] = {0x00, 0x01, 0x7f, 0x80, 0xff, 0x00, 0x42};
    parry_command_frame safe;
    parry_command_frame limited;
    parry_command_frame collision;
    parry_devctl_guard control;
    parry_devctl_stats stats;
    uint8_t backend_data[sizeof(raw) + 2 * sizeof(parry_command_frame)];
    size_t expected_size = sizeof(raw) + 2 * sizeof(parry_command_frame);
    int fd;
    int backend;
    int info = 0;

    if (argc != 2) {
        fprintf(stderr, "usage: %s BACKEND_CAPTURE_FILE\n", argv[0]);
        return EXIT_FAILURE;
    }
    parry_frame_init(&safe);
    safe.seq = 1;
    safe.joints[0] = 0.2;
    safe.joints[1] = -0.3;
    safe.joints[2] = 0.1;
    memcpy(safe.cmd, safe.joints, sizeof(safe.cmd));
    limited = safe;
    limited.seq = 2;
    limited.cmd[1] = 3.2;
    collision = safe;
    collision.seq = 3;
    collision.obstacle_distance_m = 0.05;

    fd = open("/dev/parry", O_RDWR);
    CHECK(fd >= 0);
    CHECK(write_all(fd, raw, sizeof(raw)) == 0);
    CHECK(write_all(fd, &safe, sizeof(safe)) == 0);

    memset(&control, 0, sizeof(control));
    control.command = limited;
    CHECK(devctl(fd, PARRY_DEVCTL_GUARD, &control, sizeof(control), &info) == EOK);
    CHECK(control.decision.decision == PARRY_LIMIT);
    CHECK(control.decision.reason == PARRY_REASON_JOINT_LIMIT);
    CHECK(control.forwarded_size == sizeof(limited));
    CHECK(fabs(control.decision.applied[1] - 2.8) < 1e-12);
    CHECK(control.decision.latency_ns > 0);

    memset(&control, 0, sizeof(control));
    control.command = collision;
    CHECK(devctl(fd, PARRY_DEVCTL_GUARD, &control, sizeof(control), &info) == EOK);
    CHECK(control.decision.decision == PARRY_VETO);
    CHECK(control.decision.reason == PARRY_REASON_COLLISION);
    CHECK(control.forwarded_size == 0);

    memset(&stats, 0, sizeof(stats));
    CHECK(devctl(fd, PARRY_DEVCTL_GET_STATS, &stats, sizeof(stats), &info) == EOK);
    CHECK(stats.pass == 2 && stats.limit == 1 && stats.veto == 1);
    close(fd);

    backend = open(argv[1], O_RDONLY);
    CHECK(backend >= 0);
    CHECK(read(backend, backend_data, sizeof(backend_data)) == (ssize_t)expected_size);
    CHECK(memcmp(backend_data, raw, sizeof(raw)) == 0);
    CHECK(memcmp(backend_data + sizeof(raw), &safe, sizeof(safe)) == 0);
    {
        parry_command_frame captured;
        memcpy(&captured, backend_data + sizeof(raw) + sizeof(safe), sizeof(captured));
        CHECK(captured.seq == limited.seq);
        CHECK(fabs(captured.cmd[1] - 2.8) < 1e-12);
        CHECK(captured.cmd[0] == limited.cmd[0] && captured.cmd[2] == limited.cmd[2]);
    }
    {
        uint8_t extra;
        CHECK(read(backend, &extra, 1) == 0);
    }
    close(backend);
    puts("qnx_devctl_client: raw passthrough, safe pass, exact limit, veto, stats: PASS");
    return EXIT_SUCCESS;
}
