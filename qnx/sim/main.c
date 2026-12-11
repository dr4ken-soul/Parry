#define _POSIX_C_SOURCE 200809L
#include <parry/aps.h>
#include <parry/jsonl.h>
#include <parry/network.h>
#include <parry/sim.h>
#include <parry/stress.h>
#include <parry/timing.h>

#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

typedef struct {
    parry_sim sim;
    parry_stress stress;
    parry_net_server network;
    parry_scenario scenario;
    uint64_t scenario_started_ns;
    int listening;
    double dt_s;
} runtime;

static volatile sig_atomic_t stopping;

static void stop_signal(int signal_number)
{
    (void)signal_number;
    stopping = 1;
}

static void publish_line(runtime *rt, const char *json)
{
    int result;
    if (rt->listening) {
        if (rt->network.telemetry_client < 0) return;
        result = parry_jsonl_write_fd(rt->network.telemetry_client, json);
    } else {
        result = parry_jsonl_write_fd(STDOUT_FILENO, json);
    }
    if (result != 0) fprintf(stderr, "parry_sim: telemetry write failed: %s\n", strerror(-result));
}

static int control(void *context, const parry_control_command *command)
{
    runtime *rt = context;
    char json[256];
    int result = 0;
    if (command->action == PARRY_CONTROL_SCENARIO) {
        rt->scenario = command->scenario;
        rt->scenario_started_ns = parry_monotonic_ns();
        result = parry_sim_init(&rt->sim, command->scenario, rt->dt_s);
        if (result == 0 && rt->sim.stress_requested) result = parry_stress_start(&rt->stress);
        snprintf(json, sizeof(json), "{\"type\":\"scenario\",\"name\":\"%s\","
                 "\"state\":\"%s\",\"elapsed_ms\":0}",
                 parry_scenario_name(command->scenario), result == 0 ? "running" : "failed");
        publish_line(rt, json);
    } else if (command->action == PARRY_CONTROL_STOP) {
        uint64_t elapsed = (parry_monotonic_ns() - rt->scenario_started_ns) / 1000000u;
        snprintf(json, sizeof(json), "{\"type\":\"scenario\",\"name\":\"%s\","
                 "\"state\":\"stopped\",\"elapsed_ms\":%llu}",
                 parry_scenario_name(rt->scenario), (unsigned long long)elapsed);
        result = parry_stress_stop(&rt->stress);
        if (result == 0) result = parry_sim_init(&rt->sim, PARRY_SCENARIO_BASELINE_SAFE, rt->dt_s);
        rt->scenario = PARRY_SCENARIO_BASELINE_SAFE;
        rt->scenario_started_ns = parry_monotonic_ns();
        publish_line(rt, json);
    } else {
        result = command->stress_on ? parry_stress_start(&rt->stress) : parry_stress_stop(&rt->stress);
    }
    return result;
}

static unsigned long number(const char *text, const char *option)
{
    char *end = NULL;
    unsigned long value;
    errno = 0;
    value = strtoul(text, &end, 10);
    if (errno != 0 || end == text || *end != '\0') {
        fprintf(stderr, "parry_sim: invalid value for %s: %s\n", option, text);
        exit(EXIT_FAILURE);
    }
    return value;
}

static void usage(const char *program)
{
    fprintf(stderr, "usage: %s [--scenario NAME] [--steps N] [--period-ms N] "
            "[--listen] [--bind IPv4] [--telemetry-port N] [--control-port N] "
            "[--target-label TEXT] [--partition NAME]\n", program);
}

int main(int argc, char **argv)
{
    parry_guard guard;
    parry_guard_config config;
    parry_decision decision;
    runtime rt;
    parry_scenario scenario = PARRY_SCENARIO_BASELINE_SAFE;
    unsigned long steps = 200;
    unsigned long period_ms = 5;
    uint16_t telemetry_port = PARRY_TELEMETRY_PORT;
    uint16_t control_port = PARRY_CONTROL_PORT;
    const char *bind_address = "0.0.0.0";
    const char *partition = NULL;
    const char *target_label = "host-simulator";
    uint64_t latency_storage[1024];
    parry_latency_samples latencies;
    int option = 1;
    int result;

    memset(&rt, 0, sizeof(rt));
    rt.dt_s = 0.005;
    while (option < argc) {
        if (strcmp(argv[option], "--scenario") == 0 && option + 1 < argc) {
            int parsed = parry_scenario_parse(argv[++option]);
            if (parsed < 0) { usage(argv[0]); return EXIT_FAILURE; }
            scenario = (parry_scenario)parsed;
        } else if (strcmp(argv[option], "--steps") == 0 && option + 1 < argc) {
            steps = number(argv[++option], "--steps");
        } else if (strcmp(argv[option], "--period-ms") == 0 && option + 1 < argc) {
            period_ms = number(argv[++option], "--period-ms");
        } else if (strcmp(argv[option], "--listen") == 0) {
            rt.listening = 1;
        } else if (strcmp(argv[option], "--bind") == 0 && option + 1 < argc) {
            bind_address = argv[++option];
        } else if (strcmp(argv[option], "--partition") == 0 && option + 1 < argc) {
            partition = argv[++option];
        } else if (strcmp(argv[option], "--telemetry-port") == 0 && option + 1 < argc) {
            telemetry_port = (uint16_t)number(argv[++option], "--telemetry-port");
        } else if (strcmp(argv[option], "--control-port") == 0 && option + 1 < argc) {
            control_port = (uint16_t)number(argv[++option], "--control-port");
        } else if (strcmp(argv[option], "--target-label") == 0 && option + 1 < argc) {
            target_label = argv[++option];
        } else {
            usage(argv[0]);
            return EXIT_FAILURE;
        }
        ++option;
    }
    signal(SIGINT, stop_signal);
    signal(SIGTERM, stop_signal);
    signal(SIGPIPE, SIG_IGN);
    parry_guard_config_init(&config);
    result = parry_guard_init(&guard, &config);
    rt.scenario = scenario;
    rt.scenario_started_ns = parry_monotonic_ns();
    if (result == 0) result = parry_sim_init(&rt.sim, scenario, rt.dt_s);
    if (result == 0) result = parry_latency_samples_init(&latencies, latency_storage, 1024, 0);
    if (result == 0 && rt.listening) {
        result = parry_net_open(&rt.network, bind_address, telemetry_port, control_port);
    }
    if (result == 0 && partition != NULL) result = parry_aps_join(partition, 0);
    if (result == 0 && rt.sim.stress_requested) result = parry_stress_start(&rt.stress);
    if (result != 0) {
        fprintf(stderr, "parry_sim: initialization failed: %s\n", strerror(-result));
        return EXIT_FAILURE;
    }
    if (rt.listening) {
        fprintf(stderr, "parry_sim: JSONL telemetry=%u control=%u\n",
                rt.network.telemetry_port, rt.network.control_port);
    }
    {
        char status_json[256];
        snprintf(status_json, sizeof(status_json),
                 "{\"type\":\"status\",\"state\":\"live\",\"target\":\"%s\"}", target_label);
        publish_line(&rt, status_json);
    }
    for (unsigned long i = 0; i < steps && !stopping; ++i) {
        char json[PARRY_JSONL_MAX];
        if (rt.listening) (void)parry_net_poll(&rt.network, 0, control, &rt);
        result = parry_sim_step(&rt.sim, &guard, &decision);
        if (result != 0) {
            fprintf(stderr, "parry_sim: step failed: %s\n", strerror(-result));
            break;
        }
        if (rt.listening) {
            (void)parry_net_publish_decision(&rt.network, &decision);
        } else if (parry_decision_to_json(&decision, json, sizeof(json)) == 0) {
            publish_line(&rt, json);
        }
        if (latencies.count < latencies.capacity) (void)parry_latency_samples_add(&latencies, decision.latency_ns);
        if (period_ms > 0) {
            struct timespec delay = {(time_t)(period_ms / 1000), (long)(period_ms % 1000) * 1000000L};
            while (nanosleep(&delay, &delay) != 0 && errno == EINTR && !stopping) {}
        }
    }
    if (rt.listening && result == 0) {
        char done_json[256];
        uint64_t elapsed = (parry_monotonic_ns() - rt.scenario_started_ns) / 1000000u;
        snprintf(done_json, sizeof(done_json), "{\"type\":\"scenario\",\"name\":\"%s\","
                 "\"state\":\"done\",\"elapsed_ms\":%llu}",
                 parry_scenario_name(rt.scenario), (unsigned long long)elapsed);
        publish_line(&rt, done_json);
    }
    {
        parry_latency_stats stats;
        if (parry_latency_summarize(&latencies, &stats) == 0 && stats.n > 0) {
            char json[256];
            snprintf(json, sizeof(json), "{\"type\":\"latency\",\"bucket\":0,"
                     "\"p50\":%llu,\"p99\":%llu,\"p999\":%llu,\"max\":%llu,\"n\":%zu}",
                     (unsigned long long)stats.p50_ns, (unsigned long long)stats.p99_ns,
                     (unsigned long long)stats.p999_ns, (unsigned long long)stats.max_ns, stats.n);
            publish_line(&rt, json);
        }
    }
    (void)parry_stress_stop(&rt.stress);
    if (rt.listening) parry_net_close(&rt.network);
    return result == 0 ? EXIT_SUCCESS : EXIT_FAILURE;
}
