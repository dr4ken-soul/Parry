#include <parry/aps.h>

#include <errno.h>
#include <string.h>

#if defined(__QNX__) && defined(__has_include)
# if __has_include(<sys/sched_aps.h>)
#  include <sys/neutrino.h>
#  include <sys/sched_aps.h>
#  define PARRY_HAS_APS_API 1
# endif
#endif

int parry_aps_join_id(int partition_id, pid_t pid)
{
#ifdef PARRY_HAS_APS_API
    sched_aps_join_parms join;
    int result;
    memset(&join, 0, sizeof(join));
    join.id = (int16_t)partition_id;
    join.pid = pid;
    join.tid = 0;
    result = SchedCtl(SCHED_APS_JOIN_PARTITION, &join, sizeof(join));
    return result == EOK ? 0 : -result;
#else
    (void)partition_id;
    (void)pid;
    return -ENOSYS;
#endif
}

int parry_aps_create(const char *name, int budget_percent)
{
#ifdef PARRY_HAS_APS_API
    sched_aps_create_parms create;
    int result;
    if (name == NULL || budget_percent < 1 || budget_percent > 100) return -EINVAL;
    memset(&create, 0, sizeof(create));
    create.budget_percent = budget_percent;
    create.critical_budget_ms = 0;
    create.name = (char *)name;
    result = SchedCtl(SCHED_APS_CREATE_PARTITION, &create, sizeof(create));
    if (result == EOK) return create.id;
    if (result != EEXIST) return -result;
#else
    if (name == NULL || budget_percent < 1 || budget_percent > 100) return -EINVAL;
#endif
    {
#ifdef PARRY_HAS_APS_API
        sched_aps_lookup_parms lookup;
        memset(&lookup, 0, sizeof(lookup));
        lookup.name = (char *)name;
        result = SchedCtl(SCHED_APS_LOOKUP, &lookup, sizeof(lookup));
        if (result != EOK) return -result;
        return lookup.id;
#else
        return -ENOSYS;
#endif
    }
}

int parry_aps_join(const char *name, pid_t pid)
{
#ifdef PARRY_HAS_APS_API
    sched_aps_lookup_parms lookup;
    int result;
    if (name == NULL) return -EINVAL;
    memset(&lookup, 0, sizeof(lookup));
    lookup.name = (char *)name;
    result = SchedCtl(SCHED_APS_LOOKUP, &lookup, sizeof(lookup));
    if (result != EOK) return -result;
    return parry_aps_join_id(lookup.id, pid);
#else
    (void)name;
    (void)pid;
    return -ENOSYS;
#endif
}

int parry_aps_read_snapshot(const char *name, parry_aps_snapshot *snapshot)
{
#ifdef PARRY_HAS_APS_API
    sched_aps_lookup_parms lookup;
    sched_aps_partition_stats stats;
    int result;
    if (name == NULL || snapshot == NULL) return -EINVAL;
    memset(&lookup, 0, sizeof(lookup));
    memset(&stats, 0, sizeof(stats));
    lookup.name = (char *)name;
    result = SchedCtl(SCHED_APS_LOOKUP, &lookup, sizeof(lookup));
    if (result != EOK) return -result;
    stats.id = lookup.id;
    result = SchedCtl(SCHED_APS_PARTITION_STATS, &stats, sizeof(stats));
    if (result != EOK) return -result;
    snapshot->partition_id = lookup.id;
    snapshot->run_time_cycles = stats.run_time_cycles;
    snapshot->critical_time_cycles = stats.critical_time_cycles;
    return 0;
#else
    (void)name;
    (void)snapshot;
    return -ENOSYS;
#endif
}
