#ifndef __QNX__
#error "aps_stress requires QNX SchedCtl adaptive partitioning"
#endif

#include <parry/aps.h>
#include <parry/guard.h>
#include <parry/timing.h>

#include <errno.h>
#include <inttypes.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

static int snapshot_pair(parry_aps_snapshot *guard, parry_aps_snapshot *hog)
{
    int result = parry_aps_read_snapshot("parry_guard", guard);
    if (result == 0) result = parry_aps_read_snapshot("parry_hog", hog);
    return result;
}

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

int main(int argc, char **argv)
{
    size_t count = 10000;
    const char *path = NULL;
    uint64_t *storage = NULL;
    parry_latency_samples samples;
    parry_latency_stats latency;
    parry_guard guard;
    parry_guard_config config;
    parry_command_frame frame;
    parry_decision decision;
    parry_aps_snapshot guard_before;
    parry_aps_snapshot guard_after;
    parry_aps_snapshot hog_before;
    parry_aps_snapshot hog_after;
    int guard_id;
    int sim_id;
    int hog_id;
    pid_t hog = -1;
    int result;
    FILE *output = stdout;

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
    guard_id = parry_aps_create("parry_guard", 20);
    sim_id = parry_aps_create("parry_sim", 30);
    hog_id = parry_aps_create("parry_hog", 10);
    if (guard_id < 0 || sim_id < 0 || hog_id < 0) {
        fprintf(stderr, "aps_stress: APS unavailable or partition creation failed; no measurement recorded\n");
        return 2;
    }
    result = parry_aps_join_id(guard_id, 0);
    if (result != 0) {
        fprintf(stderr, "aps_stress: guard join failed: %s\n", strerror(-result));
        return 2;
    }
    hog = fork();
    if (hog < 0) { perror("fork"); return EXIT_FAILURE; }
    if (hog == 0) {
        volatile unsigned long value = 1;
        if (parry_aps_join_id(hog_id, 0) != 0) _exit(2);
        for (;;) value = value * 1664525UL + 1013904223UL;
    }
    storage = malloc(count * sizeof(*storage));
    if (storage == NULL) { terminate_hog(hog); return EXIT_FAILURE; }
    (void)parry_latency_samples_init(&samples, storage, count, 0);
    parry_guard_config_init(&config);
    result = parry_guard_init(&guard, &config);
    parry_frame_init(&frame);
    frame.joints[0] = 0.25;
    frame.joints[1] = -0.45;
    frame.joints[2] = 0.30;
    memcpy(frame.cmd, frame.joints, sizeof(frame.cmd));
    if (result == 0) result = snapshot_pair(&guard_before, &hog_before);
    for (size_t i = 0; i < count && result == 0; ++i) {
        frame.seq = i + 1;
        result = parry_guard_evaluate(&guard, &frame, &decision);
        if (result == 0) result = parry_latency_samples_add(&samples, decision.latency_ns);
    }
    if (result == 0) result = snapshot_pair(&guard_after, &hog_after);
    if (result == 0) result = parry_latency_summarize(&samples, &latency);
    (void)terminate_hog(hog);
    if (result != 0) {
        fprintf(stderr, "aps_stress: measurement failed: %s; no result written\n", strerror(-result));
        free(storage);
        return 2;
    }
    if (path != NULL) {
        output = fopen(path, "w");
        if (output == NULL) { perror(path); free(storage); return EXIT_FAILURE; }
    }
    fprintf(output, "{\"source\":\"actual-qnx-aps-run\",\"target\":\"qnx-8.0-qemu-x86_64\","
            "\"workload\":\"qnx/parry/guard.c+qnx/model/model.c\",\"samples\":%zu,"
            "\"p50_ns\":%" PRIu64 ",\"p99_ns\":%" PRIu64 ",\"p999_ns\":%" PRIu64
            ",\"max_ns\":%" PRIu64 ",\"partitions\":{"
            "\"guard\":{\"id\":%d,\"budget_pct\":20,\"run_time_cycles_delta\":%" PRIu64 "},"
            "\"sim\":{\"id\":%d,\"budget_pct\":30},"
            "\"hog\":{\"id\":%d,\"budget_pct\":10,\"run_time_cycles_delta\":%" PRIu64 "}}}\n",
            latency.n, latency.p50_ns, latency.p99_ns, latency.p999_ns, latency.max_ns,
            guard_id, guard_after.run_time_cycles - guard_before.run_time_cycles,
            sim_id, hog_id, hog_after.run_time_cycles - hog_before.run_time_cycles);
    if (output != stdout) fclose(output);
    free(storage);
    return EXIT_SUCCESS;
}
