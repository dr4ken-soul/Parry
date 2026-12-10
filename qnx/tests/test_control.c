#include <parry/control.h>
#include <parry/sim.h>

#include <errno.h>
#include <stdio.h>
#include <string.h>

#define CHECK(condition) do { \
    if (!(condition)) { \
        fprintf(stderr, "%s:%d: check failed: %s\n", __FILE__, __LINE__, #condition); \
        return 1; \
    } \
} while (0)

static int calls;
static parry_control_command last;

static int handle(void *context, const parry_control_command *command)
{
    (void)context;
    ++calls;
    last = *command;
    return 0;
}

int main(void)
{
    parry_control_command command;
    char error[PARRY_CONTROL_ERROR_MAX];

    CHECK(parry_control_parse("{\"action\":\"scenario\",\"name\":\"collision\"}",
                              &command, error, sizeof(error)) == 0);
    CHECK(command.action == PARRY_CONTROL_SCENARIO);
    CHECK(command.scenario == PARRY_SCENARIO_COLLISION);
    CHECK(parry_control_parse(" { \"name\" : \"cpu_stress\", \"action\" : \"scenario\" } ",
                              &command, error, sizeof(error)) == 0);
    CHECK(command.scenario == PARRY_SCENARIO_CPU_STRESS);
    CHECK(parry_control_parse("{\"action\":\"stress\",\"on\":true}",
                              &command, error, sizeof(error)) == 0);
    CHECK(command.action == PARRY_CONTROL_STRESS && command.stress_on == 1);
    CHECK(parry_control_parse("{\"action\":\"stress\",\"on\":false}",
                              &command, error, sizeof(error)) == 0);
    CHECK(command.stress_on == 0);
    CHECK(parry_control_parse("{\"action\":\"stop\"}",
                              &command, error, sizeof(error)) == 0);
    CHECK(command.action == PARRY_CONTROL_STOP);
    CHECK(parry_control_parse("{\"action\":\"stop\",\"name\":\"collision\"}",
                              &command, error, sizeof(error)) < 0);

    CHECK(parry_control_parse("{\"action\":\"stress\",\"on\":true} trailing",
                              &command, error, sizeof(error)) < 0);
    CHECK(parry_control_parse("{\"action\":\"unknown\",\"on\":true}",
                              &command, error, sizeof(error)) < 0);
    CHECK(parry_control_parse("{\"action\":\"scenario\",\"name\":\"unknown\"}",
                              &command, error, sizeof(error)) < 0);
    CHECK(parry_control_parse("{\"action\":\"stress\",\"on\":1}",
                              &command, error, sizeof(error)) < 0);
    CHECK(parry_control_parse("{\"action\":\"stress\",\"on\":true,\"extra\":0}",
                              &command, error, sizeof(error)) < 0);

    calls = 0;
    CHECK(parry_control_process_line("{\"action\":\"scenario\",\"name\":\"joint_limit\"}",
                                     handle, NULL, error, sizeof(error)) == 0);
    CHECK(calls == 1 && last.scenario == PARRY_SCENARIO_JOINT_LIMIT);
    CHECK(parry_control_process_line("not json", handle, NULL, error, sizeof(error)) < 0);
    CHECK(calls == 1);

    puts("test_control: 9 tests passed");
    return 0;
}
