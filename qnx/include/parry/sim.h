#ifndef PARRY_SIM_H
#define PARRY_SIM_H

#include <parry/guard.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef struct {
    double joints[PARRY_DOF];
    double vels[PARRY_DOF];
} parry_arm_state;

typedef enum {
    PARRY_SCENARIO_BASELINE_SAFE = 0,
    PARRY_SCENARIO_JOINT_LIMIT,
    PARRY_SCENARIO_COLLISION,
    PARRY_SCENARIO_CPU_STRESS
} parry_scenario;

typedef struct {
    parry_scenario scenario;
    parry_arm_state state;
    double link_lengths[PARRY_DOF];
    double dt_s;
    uint64_t step_index;
    parry_command_frame last_plant_command;
    size_t plant_write_count;
    int stress_requested;
} parry_sim;

void parry_arm_fk(const double joints[PARRY_DOF],
                  const double lengths[PARRY_DOF], double *x, double *y);
int parry_arm_step(parry_arm_state *state, const double command[PARRY_DOF],
                   const double lengths[PARRY_DOF], double dt_s);
int parry_scenario_parse(const char *name);
const char *parry_scenario_name(parry_scenario scenario);
int parry_sim_init(parry_sim *sim, parry_scenario scenario, double dt_s);
int parry_sim_step(parry_sim *sim, parry_guard *guard, parry_decision *decision);

#ifdef __cplusplus
}
#endif
#endif
