#define _POSIX_C_SOURCE 200809L
#include <parry/timing.h>

#include <errno.h>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <time.h>

#ifdef __QNX__
#include <sys/neutrino.h>
#include <sys/syspage.h>
#endif

uint64_t parry_clock_cycles(void)
{
#ifdef __QNX__
    return ClockCycles();
#else
    return parry_monotonic_ns();
#endif
}

double parry_clock_cycles_per_second(void)
{
#ifdef __QNX__
    return (double)SYSPAGE_ENTRY(qtime)->cycles_per_sec;
#else
    return 1000000000.0;
#endif
}

uint64_t parry_monotonic_ns(void)
{
    struct timespec now;
    if (clock_gettime(CLOCK_MONOTONIC, &now) != 0) {
        return 0;
    }
    return (uint64_t)now.tv_sec * 1000000000u + (uint64_t)now.tv_nsec;
}

uint64_t parry_cycles_between_ns(uint64_t start, uint64_t end, double cycles_per_second)
{
    long double value;
    if (end <= start || !isfinite(cycles_per_second) || cycles_per_second <= 0.0) {
        return 0;
    }
    value = (long double)(end - start) * 1000000000.0L / (long double)cycles_per_second;
    if (value >= (long double)UINT64_MAX) {
        return UINT64_MAX;
    }
    return (uint64_t)value;
}

int parry_latency_samples_init(parry_latency_samples *samples,
                               uint64_t *storage, size_t capacity, size_t count)
{
    if (samples == NULL || (capacity > 0 && storage == NULL) || count > capacity) {
        return -EINVAL;
    }
    samples->samples = storage;
    samples->capacity = capacity;
    samples->count = count;
    return 0;
}

int parry_latency_samples_add(parry_latency_samples *samples, uint64_t value)
{
    if (samples == NULL) {
        return -EINVAL;
    }
    if (samples->count == samples->capacity) {
        return -ENOSPC;
    }
    samples->samples[samples->count++] = value;
    return 0;
}

static int compare_u64(const void *left, const void *right)
{
    uint64_t a = *(const uint64_t *)left;
    uint64_t b = *(const uint64_t *)right;
    return (a > b) - (a < b);
}

static uint64_t nearest_rank(const uint64_t *sorted, size_t n,
                             unsigned numerator, unsigned denominator)
{
    size_t rank = ((size_t)numerator * n + denominator - 1) / denominator;
    if (rank < 1) {
        rank = 1;
    }
    if (rank > n) {
        rank = n;
    }
    return sorted[rank - 1];
}

int parry_latency_summarize(const parry_latency_samples *samples,
                            parry_latency_stats *stats)
{
    uint64_t *sorted;
    if (samples == NULL || stats == NULL || samples->count > samples->capacity) {
        return -EINVAL;
    }
    stats->p50_ns = 0;
    stats->p99_ns = 0;
    stats->p999_ns = 0;
    stats->max_ns = 0;
    stats->n = samples->count;
    if (samples->count == 0) {
        return 0;
    }
    sorted = malloc(samples->count * sizeof(*sorted));
    if (sorted == NULL) {
        return -ENOMEM;
    }
    for (size_t i = 0; i < samples->count; ++i) {
        sorted[i] = samples->samples[i];
    }
    qsort(sorted, samples->count, sizeof(*sorted), compare_u64);
    stats->p50_ns = nearest_rank(sorted, samples->count, 50, 100);
    stats->p99_ns = nearest_rank(sorted, samples->count, 99, 100);
    stats->p999_ns = nearest_rank(sorted, samples->count, 999, 1000);
    stats->max_ns = sorted[samples->count - 1];
    free(sorted);
    return 0;
}
