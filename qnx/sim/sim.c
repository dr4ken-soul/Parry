#include <parry/sim.h>

#include <errno.h>
#include <math.h>
#include <string.h>

void parry_arm_fk(const double joints[PARRY_DOF],
                  const double lengths[PARRY_DOF], double *x, double *y)
{
    double angle = 0.0;
    *x = 0.0;
    *y = 0.0;
    for (size_t i = 0; i < PARRY_DOF; ++i) {
        angle += joints[i];
        *x += lengths[i] * cos(angle);
        *y += lengths[i] * sin(angle);
    }
}

int parry_arm_step(parry_arm_state *state, const double command[PARRY_DOF],
                   const double lengths[PARRY_DOF], double dt_s)
{
    (void)lengths;
    if (state == NULL || command == NULL || lengths == NULL || !isfinite(dt_s) || dt_s <= 0.0) {
        return -EINVAL;
    }
    for (size_t i = 0; i < PARRY_DOF; ++i) {
        double acceleration = 18.0 * (command[i] - state->joints[i]) - 7.0 * state->vels[i];
        if (!isfinite(command[i]) || !isfinite(state->joints[i]) || !isfinite(state->vels[i])) {
            return -EINVAL;
        }
        acceleration = fmax(-45.0, fmin(45.0, acceleration));
        state->vels[i] = fmax(-8.0, fmin(8.0, state->vels[i] + acceleration * dt_s));
        state->joints[i] += state->vels[i] * dt_s;
    }
    return 0;
}

int parry_scenario_parse(const char *name)
{
    if (name == NULL) {
        return -EINVAL;
    }
    if (strcmp(name, "baseline_safe") == 0) return PARRY_SCENARIO_BASELINE_SAFE;
    if (strcmp(name, "joint_limit") == 0) return PARRY_SCENARIO_JOINT_LIMIT;
    if (strcmp(name, "collision") == 0) return PARRY_SCENARIO_COLLISION;
    if (strcmp(name, "cpu_stress") == 0) return PARRY_SCENARIO_CPU_STRESS;
    return -ENOENT;
}

const char *parry_scenario_name(parry_scenario scenario)
{
    switch (scenario) {
    case PARRY_SCENARIO_BASELINE_SAFE: return "baseline_safe";
    case PARRY_SCENARIO_JOINT_LIMIT: return "joint_limit";
    case PARRY_SCENARIO_COLLISION: return "collision";
    case PARRY_SCENARIO_CPU_STRESS: return "cpu_stress";
    default: return NULL;
    }
}

int parry_sim_init(parry_sim *sim, parry_scenario scenario, double dt_s)
{
    if (sim == NULL || parry_scenario_name(scenario) == NULL || !isfinite(dt_s) || dt_s <= 0.0) {
        return -EINVAL;
    }
    memset(sim, 0, sizeof(*sim));
    sim->scenario = scenario;
    sim->dt_s = dt_s;
    sim->state.joints[0] = 0.25;
    sim->state.joints[1] = -0.45;
    sim->state.joints[2] = 0.30;
    for (size_t i = 0; i < PARRY_DOF; ++i) {
        sim->link_lengths[i] = 1.0;
    }
    sim->stress_requested = scenario == PARRY_SCENARIO_CPU_STRESS;
    return 0;
}

int parry_sim_step(parry_sim *sim, parry_guard *guard, parry_decision *decision)
{
    parry_command_frame frame;
    double command[PARRY_DOF];
    int result;
    if (sim == NULL || guard == NULL || decision == NULL) {
        return -EINVAL;
    }
    parry_frame_init(&frame);
    frame.seq = sim->step_index + 1;
    frame.dt_s = sim->dt_s;
    memcpy(frame.joints, sim->state.joints, sizeof(frame.joints));
    memcpy(frame.vels, sim->state.vels, sizeof(frame.vels));
    for (size_t i = 0; i < PARRY_DOF; ++i) {
        frame.cmd[i] = sim->state.joints[i] +
                       0.002 * sin((double)(sim->step_index + 1) * 0.03 + (double)i);
    }
    if (sim->scenario == PARRY_SCENARIO_JOINT_LIMIT && sim->step_index % 10 == 0) {
        frame.cmd[0] = 3.4;
    }
    if (sim->scenario == PARRY_SCENARIO_COLLISION && sim->step_index % 10 == 0) {
        frame.obstacle_distance_m = 0.05;
    }
    result = parry_guard_evaluate(guard, &frame, decision);
    if (result != 0) {
        return result;
    }
    ++sim->step_index;
    if (decision->decision == PARRY_VETO) {
        return 0;
    }
    if (decision->decision == PARRY_LIMIT) {
        memcpy(command, decision->applied, sizeof(command));
    } else {
        memcpy(command, frame.cmd, sizeof(command));
    }
    result = parry_arm_step(&sim->state, command, sim->link_lengths, sim->dt_s);
    if (result != 0) {
        return result;
    }
    sim->last_plant_command = frame;
    memcpy(sim->last_plant_command.cmd, command, sizeof(sim->last_plant_command.cmd));
    ++sim->plant_write_count;
    return 0;
}
