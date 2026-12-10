#ifndef PARRY_STRESS_H
#define PARRY_STRESS_H

#include <pthread.h>
#include <stdatomic.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef struct {
    pthread_t thread;
    atomic_int stop;
    int running;
} parry_stress;

int parry_stress_start(parry_stress *stress);
int parry_stress_stop(parry_stress *stress);

#ifdef __cplusplus
}
#endif
#endif
