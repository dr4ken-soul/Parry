#ifndef PARRY_TIMING_H
#define PARRY_TIMING_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

uint64_t parry_clock_cycles(void);
double parry_clock_cycles_per_second(void);
uint64_t parry_monotonic_ns(void);
uint64_t parry_cycles_between_ns(uint64_t start, uint64_t end, double cycles_per_second);

typedef struct {
    uint64_t *samples;
    size_t count;
    size_t capacity;
} parry_latency_samples;

typedef struct {
    uint64_t p50_ns;
    uint64_t p99_ns;
    uint64_t p999_ns;
    uint64_t max_ns;
    size_t n;
} parry_latency_stats;

int parry_latency_samples_init(parry_latency_samples *samples,
                               uint64_t *storage, size_t capacity, size_t count);
int parry_latency_samples_add(parry_latency_samples *samples, uint64_t value);
int parry_latency_summarize(const parry_latency_samples *samples,
                            parry_latency_stats *stats);

#ifdef __cplusplus
}
#endif
#endif
