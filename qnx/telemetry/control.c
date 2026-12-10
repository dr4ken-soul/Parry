#include <parry/control.h>

#include <ctype.h>
#include <errno.h>
#include <stdio.h>
#include <string.h>

typedef struct {
    const char *cursor;
    char *error;
    size_t error_capacity;
} parser;

static int fail(parser *p, const char *message)
{
    if (p->error != NULL && p->error_capacity > 0) {
        snprintf(p->error, p->error_capacity, "%s", message);
    }
    return -EINVAL;
}

static void whitespace(parser *p)
{
    while (isspace((unsigned char)*p->cursor)) ++p->cursor;
}

static int expect(parser *p, char token)
{
    whitespace(p);
    if (*p->cursor != token) return fail(p, "expected JSON delimiter");
    ++p->cursor;
    return 0;
}

static int string(parser *p, char *output, size_t capacity)
{
    size_t length = 0;
    whitespace(p);
    if (*p->cursor++ != '"') return fail(p, "expected JSON string");
    while (*p->cursor != '\0' && *p->cursor != '"') {
        unsigned char value = (unsigned char)*p->cursor++;
        if (value < 0x20 || value == '\\' || length + 1 >= capacity) {
            return fail(p, "invalid or unsupported JSON string");
        }
        output[length++] = (char)value;
    }
    if (*p->cursor++ != '"') return fail(p, "unterminated JSON string");
    output[length] = '\0';
    return 0;
}

int parry_control_parse(const char *line, parry_control_command *command,
                        char *error, size_t error_capacity)
{
    parser p = {line, error, error_capacity};
    int fields = 0;
    int have_action = 0;
    int have_name = 0;
    int have_on = 0;
    char action[16] = {0};
    char name[32] = {0};
    int on = 0;
    if (line == NULL || command == NULL) return -EINVAL;
    if (expect(&p, '{') != 0) return -EINVAL;
    whitespace(&p);
    if (*p.cursor == '}') return fail(&p, "control object is empty");
    for (;;) {
        char key[16];
        if (fields == 2 || string(&p, key, sizeof(key)) != 0 || expect(&p, ':') != 0) {
            if (fields != 2) return -EINVAL;
            return fail(&p, "too many control fields");
        }
        ++fields;
        if (strcmp(key, "action") == 0 && !have_action) {
            have_action = 1;
            if (string(&p, action, sizeof(action)) != 0) return -EINVAL;
        } else if (strcmp(key, "name") == 0 && !have_name) {
            have_name = 1;
            if (string(&p, name, sizeof(name)) != 0) return -EINVAL;
        } else if (strcmp(key, "on") == 0 && !have_on) {
            have_on = 1;
            whitespace(&p);
            if (strncmp(p.cursor, "true", 4) == 0) {
                on = 1;
                p.cursor += 4;
            } else if (strncmp(p.cursor, "false", 5) == 0) {
                on = 0;
                p.cursor += 5;
            } else {
                return fail(&p, "stress.on must be boolean");
            }
        } else {
            return fail(&p, "unknown or duplicate control field");
        }
        whitespace(&p);
        if (*p.cursor == '}') {
            ++p.cursor;
            break;
        }
        if (*p.cursor++ != ',') return fail(&p, "expected comma");
    }
    whitespace(&p);
    if (*p.cursor != '\0') return fail(&p, "trailing control data");
    if (!have_action) return fail(&p, "control action is required");
    memset(command, 0, sizeof(*command));
    if (strcmp(action, "stop") == 0) {
        if (fields != 1) return fail(&p, "stop requires only action");
        command->action = PARRY_CONTROL_STOP;
        return 0;
    }
    if (fields != 2) return fail(&p, "control requires exactly two fields");
    if (strcmp(action, "scenario") == 0) {
        int scenario;
        if (!have_name || have_on) return fail(&p, "scenario requires only name");
        scenario = parry_scenario_parse(name);
        if (scenario < 0) return fail(&p, "unknown scenario");
        command->action = PARRY_CONTROL_SCENARIO;
        command->scenario = (parry_scenario)scenario;
    } else if (strcmp(action, "stress") == 0) {
        if (!have_on || have_name) return fail(&p, "stress requires only on");
        command->action = PARRY_CONTROL_STRESS;
        command->stress_on = on;
    } else {
        return fail(&p, "unknown action");
    }
    return 0;
}

int parry_control_process_line(const char *line, parry_control_handler handler,
                               void *context, char *error, size_t error_capacity)
{
    parry_control_command command;
    int result;
    if (handler == NULL) return -EINVAL;
    result = parry_control_parse(line, &command, error, error_capacity);
    if (result != 0) return result;
    return handler(context, &command);
}
