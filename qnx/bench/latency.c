#define _POSIX_C_SOURCE 200809L
#include <parry/model.h>
#include <parry/sim.h>
#include <parry/stress.h>
#include <parry/timing.h>

#include <errno.h>
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static void usage(const char *program)
{
    fprintf(stderr, "usage: %s [--samples N] [--scenario-steps N] [--output PATH]\n", program);
}

static int collect_guard(parry_latency_stats *stats, size_t count)
{
    parry_guard guard;
    parry_guard_config config;
    parry_command_frame frame;
    parry_decision decision;
    parry_latency_samples samples;
    uint64_t *storage = malloc(count * sizeof(*storage));
    int result = 0;
    if (storage == NULL && count > 0) return -ENOMEM;
    parry_guard_config_init(&config);
    result = parry_guard_init(&guard, &config);
    parry_frame_init(&frame);
    frame.joints[0] = 0.25;
    frame.joints[1] = -0.45;
    frame.joints[2] = 0.30;
    memcpy(frame.cmd, frame.joints, sizeof(frame.cmd));
    (void)parry_latency_samples_init(&samples, storage, count, 0);
    for (size_t i = 0; i < count && result == 0; ++i) {
        frame.seq = i + 1;
        result = parry_guard_evaluate(&guard, &frame, &decision);
        if (result == 0) result = parry_latency_samples_add(&samples, decision.latency_ns);
    }
    if (result == 0) result = parry_latency_summarize(&samples, stats);
    free(storage);
    return result;
}

static int collect_model(parry_latency_stats *stats, size_t count)
{
    parry_prediction prediction;
    parry_latency_samples samples;
    uint64_t *storage = malloc(count * sizeof(*storage));
    double features[PARRY_MLP_INPUTS] = {
        0.25, -0.45, 0.30, 0.0, 0.0, 0.0,
        0.25, -0.45, 0.30, 1.0, 10.0, 0.005
    };
    int result = 0;
    if (storage == NULL && count > 0) return -ENOMEM;
    (void)parry_latency_samples_init(&samples, storage, count, 0);
    for (size_t i = 0; i < count && result == 0; ++i) {
        uint64_t start = parry_clock_cycles();
        result = parry_mlp_predict(&parry_default_mlp, features, &prediction);
        uint64_t end = parry_clock_cycles();
        if (result == 0) {
            uint64_t elapsed = parry_cycles_between_ns(start, end, parry_clock_cycles_per_second());
            result = parry_latency_samples_add(&samples, elapsed);
        }
    }
    if (result == 0) result = parry_latency_summarize(&samples, stats);
    free(storage);
    return result;
}

static int print_scenario(FILE *output, parry_scenario scenario, size_t steps, int last)
{
    parry_guard guard;
    parry_guard_config config;
    parry_sim sim;
    parry_decision decision;
    parry_latency_samples samples;
    parry_latency_stats stats;
    parry_stress stress;
    uint64_t *storage = calloc(steps, sizeof(*storage));
    size_t pass = 0;
    size_t limit = 0;
    size_t veto = 0;
    int result;
    memset(&stress, 0, sizeof(stress));
    if (storage == NULL && steps > 0) return -ENOMEM;
    parry_guard_config_init(&config);
    result = parry_guard_init(&guard, &config);
    if (result == 0) result = parry_sim_init(&sim, scenario, 0.005);
    (void)parry_latency_samples_init(&samples, storage, steps, 0);
    if (result == 0 && sim.stress_requested) result = parry_stress_start(&stress);
    for (size_t i = 0; i < steps && result == 0; ++i) {
        result = parry_sim_step(&sim, &guard, &decision);
        if (result != 0) break;
        result = parry_latency_samples_add(&samples, decision.latency_ns);
        if (decision.decision == PARRY_PASS) ++pass;
        else if (decision.decision == PARRY_LIMIT) ++limit;
        else ++veto;
    }
    if (result == 0) result = parry_latency_summarize(&samples, &stats);
    if (result == 0) {
        fprintf(output, "\"%s\":{\"samples\":%zu,\"p50_ns\":%" PRIu64
                ",\"p99_ns\":%" PRIu64 ",\"p999_ns\":%" PRIu64
                ",\"max_ns\":%" PRIu64 ",\"pass\":%zu,\"limit\":%zu,"
                "\"veto\":%zu,\"stress_active\":%s}%s",
                parry_scenario_name(scenario), stats.n, stats.p50_ns, stats.p99_ns,
                stats.p999_ns, stats.max_ns, pass, limit, veto,
                stress.running ? "true" : "false", last ? "" : ",");
    }
    (void)parry_stress_stop(&stress);
    free(storage);
    return result;
}

int main(int argc, char **argv)
{
    size_t samples = 10000;
    size_t steps = 200;
    const char *path = NULL;
    const char *target = "linux-baseline";
    const char *source = "actual-host-run";
    const char *workload = "qnx/parry/guard.c+qnx/model/model.c";
    const char *clock = "CLOCK_MONOTONIC";
    parry_latency_stats stats;
    parry_latency_stats model_stats;
    FILE *output = stdout;
    struct timespec now;
    struct tm utc;
    char generated[32];
    int result;
#ifdef __QNX__
    target = "qnx-8.0-qemu-x86_64";
    source = "actual-qnx-run";
    clock = "ClockCycles";
#endif
    for (int i = 1; i < argc; ++i) {
        char *end = NULL;
        if (strcmp(argv[i], "--output") == 0 && i + 1 < argc) {
            path = argv[++i];
            continue;
        }
        if ((strcmp(argv[i], "--samples") == 0 || strcmp(argv[i], "--scenario-steps") == 0) && i + 1 < argc) {
            unsigned long value = strtoul(argv[++i], &end, 10);
            if (end == argv[i] || *end != '\0' || value == 0) { usage(argv[0]); return EXIT_FAILURE; }
            if (strcmp(argv[i - 1], "--samples") == 0) samples = value;
            else steps = value;
            continue;
        }
        usage(argv[0]);
        return EXIT_FAILURE;
    }
    if (path != NULL) {
        output = fopen(path, "w");
        if (output == NULL) { perror(path); return EXIT_FAILURE; }
    }
    result = collect_guard(&stats, samples);
    if (result == 0) result = collect_model(&model_stats, samples);
    if (result != 0) {
        fprintf(stderr, "parry_latency: %s\n", strerror(-result));
        if (output != stdout) fclose(output);
        return EXIT_FAILURE;
    }
    clock_gettime(CLOCK_REALTIME, &now);
    gmtime_r(&now.tv_sec, &utc);
    strftime(generated, sizeof(generated), "%Y-%m-%dT%H:%M:%SZ", &utc);
    fprintf(output, "{\"generated\":\"%s\",\"target\":\"%s\",\"source\":\"%s\","
            "\"workload\":\"%s\",\"latency_clock\":\"%s\","
            "\"budget_kind\":\"design\",\"budget_ns\":%u,\"samples\":%zu,"
            "\"p50_ns\":%" PRIu64 ",\"p99_ns\":%" PRIu64 ",\"p999_ns\":%" PRIu64
            ",\"max_ns\":%" PRIu64 ",\"model_forward\":{\"samples\":%zu,"
            "\"p50_ns\":%" PRIu64 ",\"p99_ns\":%" PRIu64 ",\"p999_ns\":%" PRIu64
            ",\"max_ns\":%" PRIu64 "},\"scenarios\":{",
            generated, target, source, workload, clock, PARRY_DESIGN_BUDGET_NS, stats.n,
            stats.p50_ns, stats.p99_ns, stats.p999_ns, stats.max_ns,
            model_stats.n, model_stats.p50_ns, model_stats.p99_ns,
            model_stats.p999_ns, model_stats.max_ns);
    for (int scenario = PARRY_SCENARIO_BASELINE_SAFE;
         scenario <= PARRY_SCENARIO_CPU_STRESS && result == 0; ++scenario) {
        result = print_scenario(output, (parry_scenario)scenario, steps,
                                scenario == PARRY_SCENARIO_CPU_STRESS);
    }
    fprintf(output, "}}\n");
    if (output != stdout) fclose(output);
    if (result != 0) {
        fprintf(stderr, "parry_latency: scenario failed: %s\n", strerror(-result));
        return EXIT_FAILURE;
    }
    return EXIT_SUCCESS;
}
