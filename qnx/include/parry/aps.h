#ifndef PARRY_APS_H
#define PARRY_APS_H

#include <sys/types.h>
#include <stdint.h>

typedef struct {
    int partition_id;
    uint64_t run_time_cycles;
    uint64_t critical_time_cycles;
} parry_aps_snapshot;

#ifdef __cplusplus
extern "C" {
#endif

int parry_aps_create(const char *name, int budget_percent);
int parry_aps_join(const char *name, pid_t pid);
int parry_aps_join_id(int partition_id, pid_t pid);
int parry_aps_read_snapshot(const char *name, parry_aps_snapshot *snapshot);

#ifdef __cplusplus
}
#endif
#endif
