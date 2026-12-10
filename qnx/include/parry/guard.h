#ifndef PARRY_GUARD_H
#define PARRY_GUARD_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define PARRY_DOF 3u
#define PARRY_FRAME_MAGIC 0x50525231u
#define PARRY_DESIGN_BUDGET_NS 100000u

typedef enum {
    PARRY_PASS = 0,
    PARRY_LIMIT = 1,
    PARRY_VETO = 2
} parry_verdict;

typedef enum {
    PARRY_REASON_NONE = 0,
    PARRY_REASON_JOINT_LIMIT,
    PARRY_REASON_VELOCITY,
    PARRY_REASON_COLLISION,
    PARRY_REASON_WORKSPACE,
    PARRY_REASON_PAYLOAD
} parry_reason;

typedef struct {
    uint32_t magic;
    uint32_t reserved;
    uint64_t seq;
    double joints[PARRY_DOF];
    double vels[PARRY_DOF];
    double cmd[PARRY_DOF];
    double payload_kg;
    double obstacle_distance_m;
    double dt_s;
} parry_command_frame;

typedef struct {
    double overshoot[PARRY_DOF];
    double collision;
} parry_prediction;

typedef struct {
    uint32_t v;
    uint64_t t_ns;
    uint64_t seq;
    double joints[PARRY_DOF];
    double vels[PARRY_DOF];
    double cmd[PARRY_DOF];
    parry_verdict decision;
    double risk;
    parry_prediction predicted;
    double applied[PARRY_DOF];
    int has_applied;
    parry_reason reason;
    uint64_t latency_ns;
    double partition_cpu_pct;
    uint64_t partition_budget_ns;
} parry_decision;

struct parry_mlp;

typedef struct {
    double joint_min[PARRY_DOF];
    double joint_max[PARRY_DOF];
    double max_velocity[PARRY_DOF];
    double max_payload_kg;
    double min_obstacle_distance_m;
    double workspace_min_radius_m;
    double workspace_max_radius_m;
    double link_lengths[PARRY_DOF];
    double collision_threshold;
    double overshoot_tolerance;
    const struct parry_mlp *model;
    double partition_cpu_pct;
    uint64_t partition_budget_ns;
} parry_guard_config;

typedef uint64_t (*parry_cycles_fn)(void *context);

typedef struct {
    parry_guard_config config;
    uint64_t next_seq;
    parry_cycles_fn cycles;
    void *clock_context;
    double cycles_per_second;
} parry_guard;

void parry_guard_config_init(parry_guard_config *config);
int parry_guard_init(parry_guard *guard, const parry_guard_config *config);
void parry_guard_set_clock(parry_guard *guard, parry_cycles_fn cycles,
                           void *context, double cycles_per_second);
void parry_frame_init(parry_command_frame *frame);
int parry_guard_evaluate(parry_guard *guard, const parry_command_frame *frame,
                         parry_decision *event);
int parry_guard_transfer(parry_guard *guard, const void *request,
                         size_t request_size, void *output, size_t output_capacity,
                         size_t *output_size, parry_decision *event);
const char *parry_verdict_name(parry_verdict verdict);
const char *parry_reason_name(parry_reason reason);

#ifdef __cplusplus
}
#endif
#endif
