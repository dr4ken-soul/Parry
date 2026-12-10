#include <parry/jsonl.h>

#include <errno.h>
#include <inttypes.h>
#include <math.h>
#include <stdarg.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

typedef struct {
    char *output;
    size_t capacity;
    size_t length;
    int failed;
} json_buffer;

static void appendf(json_buffer *buffer, const char *format, ...)
{
    va_list args;
    int written;
    size_t remaining;
    if (buffer->failed) {
        return;
    }
    remaining = buffer->length < buffer->capacity ? buffer->capacity - buffer->length : 0;
    va_start(args, format);
    written = vsnprintf(buffer->output + buffer->length, remaining, format, args);
    va_end(args);
    if (written < 0) {
        buffer->failed = -EINVAL;
        return;
    }
    if ((size_t)written >= remaining) {
        buffer->failed = -ENOSPC;
        return;
    }
    buffer->length += (size_t)written;
}

static int valid_vector(const double values[PARRY_DOF])
{
    for (size_t i = 0; i < PARRY_DOF; ++i) {
        if (!isfinite(values[i])) return 0;
    }
    return 1;
}

static void append_vector(json_buffer *buffer, const double values[PARRY_DOF])
{
    appendf(buffer, "[%.12g,%.12g,%.12g]", values[0], values[1], values[2]);
}

int parry_decision_to_json(const parry_decision *event, char *output, size_t capacity)
{
    json_buffer buffer = {output, capacity, 0, 0};
    const char *reason;
    if (event == NULL || output == NULL || capacity == 0 || event->v != 1 ||
        !valid_vector(event->joints) || !valid_vector(event->vels) ||
        !valid_vector(event->cmd) || !valid_vector(event->predicted.overshoot) ||
        (event->has_applied && !valid_vector(event->applied)) ||
        !isfinite(event->risk) || event->risk < 0.0 || event->risk > 1.0 ||
        !isfinite(event->predicted.collision) || event->predicted.collision < 0.0 ||
        event->predicted.collision > 1.0 || !isfinite(event->partition_cpu_pct) ||
        event->decision < PARRY_PASS || event->decision > PARRY_VETO ||
        event->reason < PARRY_REASON_NONE || event->reason > PARRY_REASON_PAYLOAD) {
        return -EINVAL;
    }
    reason = parry_reason_name(event->reason);
    if (reason != NULL && strcmp(reason, "unknown") == 0) {
        return -EINVAL;
    }
    appendf(&buffer, "{\"v\":1,\"t\":%" PRIu64 ",\"seq\":%" PRIu64 ",\"joints\":",
            event->t_ns, event->seq);
    append_vector(&buffer, event->joints);
    appendf(&buffer, ",\"vels\":");
    append_vector(&buffer, event->vels);
    appendf(&buffer, ",\"cmd\":");
    append_vector(&buffer, event->cmd);
    appendf(&buffer, ",\"decision\":\"%s\",\"risk\":%.12g,"
            "\"predicted\":{\"overshoot\":", parry_verdict_name(event->decision), event->risk);
    append_vector(&buffer, event->predicted.overshoot);
    appendf(&buffer, ",\"collision\":%.12g},\"applied\":", event->predicted.collision);
    if (event->has_applied) {
        append_vector(&buffer, event->applied);
    } else {
        appendf(&buffer, "null");
    }
    if (reason == NULL) {
        appendf(&buffer, ",\"reason\":null");
    } else {
        appendf(&buffer, ",\"reason\":\"%s\"", reason);
    }
    appendf(&buffer, ",\"latency_ns\":%" PRIu64 ",\"partition\":{\"cpu_pct\":%.12g,"
            "\"budget_ns\":%" PRIu64 "}}", event->latency_ns,
            event->partition_cpu_pct, event->partition_budget_ns);
    return buffer.failed;
}

int parry_jsonl_write_fd(int fd, const char *json)
{
    size_t length;
    size_t offset = 0;
    if (json == NULL) return -EINVAL;
    length = strlen(json);
    while (offset < length) {
        ssize_t written = write(fd, json + offset, length - offset);
        if (written < 0 && errno == EINTR) continue;
        if (written <= 0) return -errno;
        offset += (size_t)written;
    }
    for (;;) {
        ssize_t written = write(fd, "\n", 1);
        if (written < 0 && errno == EINTR) continue;
        if (written == 1) return 0;
        return written < 0 ? -errno : -EIO;
    }
}
