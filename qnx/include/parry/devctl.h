#ifndef PARRY_DEVCTL_H
#define PARRY_DEVCTL_H

#include <parry/guard.h>
#include <stddef.h>

#ifdef __QNX__
#include <devctl.h>
#endif

#ifdef __cplusplus
extern "C" {
#endif

typedef struct {
    parry_command_frame command;
    parry_decision decision;
    size_t forwarded_size;
} parry_devctl_guard;

typedef struct {
    uint64_t pass;
    uint64_t limit;
    uint64_t veto;
    uint64_t backend_errors;
    parry_decision last;
} parry_devctl_stats;

#ifdef __QNX__
#define PARRY_DEVCTL_GUARD __DIOTF(_DCMD_MISC, 0x50, parry_devctl_guard)
#define PARRY_DEVCTL_GET_STATS __DIOF(_DCMD_MISC, 0x51, parry_devctl_stats)
#else
#define PARRY_DEVCTL_GUARD 0x50500001
#define PARRY_DEVCTL_GET_STATS 0x50500002
#endif

#ifdef __cplusplus
}
#endif
#endif
