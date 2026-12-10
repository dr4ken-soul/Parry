#include <parry/timing.h>

#include <errno.h>
#include <stdint.h>
#include <stdio.h>

#define CHECK(condition) do { \
    if (!(condition)) { \
        fprintf(stderr, "%s:%d: check failed: %s\n", __FILE__, __LINE__, #condition); \
        return 1; \
    } \
} while (0)

int main(void)
{
    uint64_t raw[] = {40, 10, 30, 20};
    parry_latency_samples samples;
    parry_latency_stats stats;
    uint64_t before;
    uint64_t after;

    CHECK(parry_cycles_between_ns(100, 350, 1000000000.0) == 250);
    CHECK(parry_cycles_between_ns(350, 100, 1000000000.0) == 0);
    CHECK(parry_cycles_between_ns(0, 3, 2.0) == 1500000000u);
    before = parry_clock_cycles();
    after = parry_clock_cycles();
    CHECK(after >= before);
    CHECK(parry_monotonic_ns() > 0);
    CHECK(parry_clock_cycles_per_second() > 0.0);

    CHECK(parry_latency_samples_init(&samples, raw, 4, 0) == 0);
    CHECK(parry_latency_samples_add(&samples, 5) == 0);
    CHECK(parry_latency_samples_add(&samples, 15) == 0);
    CHECK(parry_latency_samples_add(&samples, 25) == 0);
    CHECK(parry_latency_samples_add(&samples, 35) == 0);
    CHECK(parry_latency_samples_add(&samples, 45) == -ENOSPC);
    CHECK(parry_latency_summarize(&samples, &stats) == 0);
    CHECK(stats.n == 4);
    CHECK(stats.p50_ns == 15);
    CHECK(stats.p99_ns == 35);
    CHECK(stats.p999_ns == 35);
    CHECK(stats.max_ns == 35);

    parry_latency_samples_init(&samples, raw, 4, 0);
    CHECK(parry_latency_summarize(&samples, &stats) == 0);
    CHECK(stats.n == 0);
    CHECK(stats.p50_ns == 0);
    CHECK(stats.max_ns == 0);

    puts("test_timing: 12 tests passed");
    return 0;
}
