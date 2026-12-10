#ifndef PARRY_CONTROL_H
#define PARRY_CONTROL_H

#include <parry/sim.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

#define PARRY_CONTROL_ERROR_MAX 96u

typedef enum {
    PARRY_CONTROL_SCENARIO = 1,
    PARRY_CONTROL_STRESS = 2,
    PARRY_CONTROL_STOP = 3
} parry_control_action;

typedef struct {
    parry_control_action action;
    parry_scenario scenario;
    int stress_on;
} parry_control_command;

typedef int (*parry_control_handler)(void *context, const parry_control_command *command);

int parry_control_parse(const char *line, parry_control_command *command,
                        char *error, size_t error_capacity);
int parry_control_process_line(const char *line, parry_control_handler handler,
                               void *context, char *error, size_t error_capacity);

#ifdef __cplusplus
}
#endif
#endif
