#ifndef PARRY_JSONL_H
#define PARRY_JSONL_H

#include <parry/guard.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

#define PARRY_JSONL_MAX 2048u

int parry_decision_to_json(const parry_decision *event, char *output, size_t capacity);
int parry_jsonl_write_fd(int fd, const char *json);

#ifdef __cplusplus
}
#endif
#endif
