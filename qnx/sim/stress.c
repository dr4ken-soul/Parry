#include <parry/stress.h>

#include <errno.h>
#include <pthread.h>

static void *hog_main(void *argument)
{
    parry_stress *stress = argument;
    volatile unsigned long value = 1;
    while (!atomic_load_explicit(&stress->stop, memory_order_relaxed)) {
        value = value * 1664525UL + 1013904223UL;
    }
    (void)value;
    return NULL;
}

int parry_stress_start(parry_stress *stress)
{
    int result;
    if (stress == NULL) return -EINVAL;
    if (stress->running) return 0;
    atomic_store(&stress->stop, 0);
    result = pthread_create(&stress->thread, NULL, hog_main, stress);
    if (result != 0) return -result;
    stress->running = 1;
    return 0;
}

int parry_stress_stop(parry_stress *stress)
{
    int result;
    if (stress == NULL) return -EINVAL;
    if (!stress->running) return 0;
    atomic_store(&stress->stop, 1);
    result = pthread_join(stress->thread, NULL);
    if (result != 0) return -result;
    stress->running = 0;
    return 0;
}
