#include <parry/guard.h>
#include <parry/sim.h>

#include <math.h>
#include <stdio.h>
#include <string.h>

#define CHECK(condition) do { \
    if (!(condition)) { \
        fprintf(stderr, "%s:%d: check failed: %s\n", __FILE__, __LINE__, #condition); \
        return 1; \
    } \
} while (0)

int main(void)
{
    double lengths[PARRY_DOF] = {1.0, 1.0, 1.0};
    double zero[PARRY_DOF] = {0.0, 0.0, 0.0};
    parry_arm_state plant = {{0.0, 0.0, 0.0}, {0.0, 0.0, 0.0}};
    double x = 0.0;
    double y = 0.0;
    parry_guard guard;
    parry_guard_config config;
    parry_sim sim;
    parry_decision decision;
    uint64_t collision_seq;
    size_t step;

    parry_arm_fk(zero, lengths, &x, &y);
    CHECK(fabs(x - 3.0) < 1e-12);
    CHECK(fabs(y) < 1e-12);
    CHECK(parry_arm_step(&plant, zero, lengths, 0.005) == 0);
    CHECK(plant.joints[0] == 0.0 && plant.vels[0] == 0.0);

    CHECK(parry_scenario_parse("baseline_safe") == PARRY_SCENARIO_BASELINE_SAFE);
    CHECK(parry_scenario_parse("joint_limit") == PARRY_SCENARIO_JOINT_LIMIT);
    CHECK(parry_scenario_parse("collision") == PARRY_SCENARIO_COLLISION);
    CHECK(parry_scenario_parse("cpu_stress") == PARRY_SCENARIO_CPU_STRESS);
    CHECK(parry_scenario_parse("unknown") < 0);

    parry_guard_config_init(&config);
    CHECK(parry_guard_init(&guard, &config) == 0);
    CHECK(parry_sim_init(&sim, PARRY_SCENARIO_BASELINE_SAFE, 0.005) == 0);
    for (step = 0; step < 20; ++step) {
        CHECK(parry_sim_step(&sim, &guard, &decision) == 0);
        CHECK(decision.decision == PARRY_PASS);
        CHECK(decision.latency_ns > 0);
    }
    CHECK(sim.plant_write_count == 20);
    CHECK(sim.step_index == 20);

    CHECK(parry_sim_init(&sim, PARRY_SCENARIO_JOINT_LIMIT, 0.005) == 0);
    CHECK(parry_sim_step(&sim, &guard, &decision) == 0);
    CHECK(decision.decision == PARRY_LIMIT);
    CHECK(decision.reason == PARRY_REASON_JOINT_LIMIT);
    CHECK(fabs(sim.last_plant_command.cmd[0] - 2.8) < 1e-12);
    CHECK(sim.plant_write_count == 1);

    CHECK(parry_sim_init(&sim, PARRY_SCENARIO_COLLISION, 0.005) == 0);
    plant = sim.state;
    CHECK(parry_sim_step(&sim, &guard, &decision) == 0);
    CHECK(decision.decision == PARRY_VETO);
    CHECK(decision.reason == PARRY_REASON_COLLISION);
    CHECK(!decision.has_applied);
    CHECK(memcmp(&plant, &sim.state, sizeof(plant)) == 0);
    CHECK(sim.plant_write_count == 0);
    CHECK(sim.step_index == 1);
    collision_seq = decision.seq;

    CHECK(parry_sim_init(&sim, PARRY_SCENARIO_CPU_STRESS, 0.005) == 0);
    CHECK(sim.stress_requested == 1);
    CHECK(parry_sim_step(&sim, &guard, &decision) == 0);
    CHECK(decision.decision == PARRY_PASS);
    CHECK(decision.seq == collision_seq + 1);

    puts("test_sim: 7 tests passed");
    return 0;
}
