#include <parry/guard.h>
#include <parry/model.h>
#include <parry/timing.h>

#include <errno.h>
#include <math.h>
#include <string.h>

static uint64_t system_cycles(void *context)
{
    (void)context;
    return parry_clock_cycles();
}

void parry_guard_config_init(parry_guard_config *config)
{
    size_t i;
    memset(config, 0, sizeof(*config));
    for (i = 0; i < PARRY_DOF; ++i) {
        config->joint_min[i] = -2.8;
        config->joint_max[i] = 2.8;
        config->max_velocity[i] = 2.0;
        config->link_lengths[i] = 1.0;
    }
    config->max_payload_kg = 5.0;
    config->min_obstacle_distance_m = 0.15;
    config->workspace_min_radius_m = 0.20;
    config->workspace_max_radius_m = 3.05;
    config->collision_threshold = 0.80;
    config->overshoot_tolerance = 0.05;
    config->model = &parry_default_mlp;
    config->partition_budget_ns = PARRY_DESIGN_BUDGET_NS;
}

int parry_guard_init(parry_guard *guard, const parry_guard_config *config)
{
    if (guard == NULL || config == NULL) {
        return -EINVAL;
    }
    memset(guard, 0, sizeof(*guard));
    guard->config = *config;
    guard->next_seq = 1;
    guard->cycles = system_cycles;
    guard->cycles_per_second = parry_clock_cycles_per_second();
    return 0;
}

void parry_guard_set_clock(parry_guard *guard, parry_cycles_fn cycles,
                           void *context, double cycles_per_second)
{
    guard->cycles = cycles;
    guard->clock_context = context;
    guard->cycles_per_second = cycles_per_second;
}

void parry_frame_init(parry_command_frame *frame)
{
    memset(frame, 0, sizeof(*frame));
    frame->magic = PARRY_FRAME_MAGIC;
    frame->payload_kg = 1.0;
    frame->obstacle_distance_m = 10.0;
    frame->dt_s = 0.005;
}

static uint64_t elapsed_ns(const parry_guard *guard, uint64_t start, uint64_t end)
{
    return parry_cycles_between_ns(start, end, guard->cycles_per_second);
}

static int frame_is_finite(const parry_command_frame *frame)
{
    size_t i;
    for (i = 0; i < PARRY_DOF; ++i) {
        if (!isfinite(frame->joints[i]) || !isfinite(frame->vels[i]) ||
            !isfinite(frame->cmd[i])) {
            return 0;
        }
    }
    return isfinite(frame->payload_kg) && isfinite(frame->obstacle_distance_m) &&
           isfinite(frame->dt_s) && frame->dt_s > 0.0;
}

static double workspace_radius(const parry_guard *guard,
                               const parry_command_frame *frame)
{
    double angle = 0.0;
    double x = 0.0;
    double y = 0.0;
    size_t i;
    for (i = 0; i < PARRY_DOF; ++i) {
        angle += frame->joints[i];
        x += guard->config.link_lengths[i] * cos(angle);
        y += guard->config.link_lengths[i] * sin(angle);
    }
    return hypot(x, y);
}

static void event_begin(parry_guard *guard, parry_decision *event)
{
    memset(event, 0, sizeof(*event));
    event->v = 1;
    event->t_ns = parry_monotonic_ns();
    event->seq = guard->next_seq++;
    event->decision = PARRY_PASS;
    event->reason = PARRY_REASON_NONE;
    event->partition_cpu_pct = guard->config.partition_cpu_pct;
    event->partition_budget_ns = guard->config.partition_budget_ns;
}

int parry_guard_evaluate(parry_guard *guard, const parry_command_frame *frame,
                         parry_decision *event)
{
    uint64_t start;
    uint64_t end;
    size_t i;
    int limited = 0;
    parry_reason limit_reason = PARRY_REASON_NONE;
    if (guard == NULL || frame == NULL || event == NULL || guard->cycles == NULL ||
        guard->cycles_per_second <= 0.0) {
        return -EINVAL;
    }
    start = guard->cycles(guard->clock_context);
    event_begin(guard, event);
    memcpy(event->joints, frame->joints, sizeof(event->joints));
    memcpy(event->vels, frame->vels, sizeof(event->vels));
    memcpy(event->cmd, frame->cmd, sizeof(event->cmd));
    if (!frame_is_finite(frame)) {
        event->decision = PARRY_VETO;
        event->reason = PARRY_REASON_JOINT_LIMIT;
        event->risk = 1.0;
        goto finish;
    }
    if (frame->payload_kg > guard->config.max_payload_kg) {
        event->decision = PARRY_VETO;
        event->reason = PARRY_REASON_PAYLOAD;
        goto finish;
    }
    if (frame->obstacle_distance_m < guard->config.min_obstacle_distance_m) {
        event->decision = PARRY_VETO;
        event->reason = PARRY_REASON_COLLISION;
        goto finish;
    }
    {
        double radius = workspace_radius(guard, frame);
        if (radius < guard->config.workspace_min_radius_m ||
            radius > guard->config.workspace_max_radius_m) {
            event->decision = PARRY_VETO;
            event->reason = PARRY_REASON_WORKSPACE;
            goto finish;
        }
    }
    if (guard->config.model != NULL) {
        double features[PARRY_MLP_INPUTS] = {
            frame->joints[0], frame->joints[1], frame->joints[2],
            frame->vels[0], frame->vels[1], frame->vels[2],
            frame->cmd[0], frame->cmd[1], frame->cmd[2],
            frame->payload_kg, frame->obstacle_distance_m, frame->dt_s
        };
        if (parry_mlp_predict(guard->config.model, features, &event->predicted) != 0) {
            event->decision = PARRY_VETO;
            event->reason = PARRY_REASON_JOINT_LIMIT;
            goto finish;
        }
        event->risk = event->predicted.collision;
        for (i = 0; i < PARRY_DOF; ++i) {
            double overshoot_risk = event->predicted.overshoot[i];
            if (overshoot_risk > 1.0) {
                overshoot_risk = 1.0;
            }
            if (overshoot_risk > event->risk) {
                event->risk = overshoot_risk;
            }
        }
        if (event->predicted.collision >= guard->config.collision_threshold) {
            event->decision = PARRY_VETO;
            event->reason = PARRY_REASON_COLLISION;
            goto finish;
        }
    }
    memcpy(event->applied, frame->cmd, sizeof(event->applied));
    for (i = 0; i < PARRY_DOF; ++i) {
        if (event->applied[i] < guard->config.joint_min[i]) {
            event->applied[i] = guard->config.joint_min[i];
            limited = 1;
            limit_reason = PARRY_REASON_JOINT_LIMIT;
        } else if (event->applied[i] > guard->config.joint_max[i]) {
            event->applied[i] = guard->config.joint_max[i];
            limited = 1;
            limit_reason = PARRY_REASON_JOINT_LIMIT;
        }
    }
    if (frame->dt_s > 0.0) {
        for (i = 0; i < PARRY_DOF; ++i) {
            double delta = guard->config.max_velocity[i] * frame->dt_s;
            if (frame->cmd[i] < guard->config.joint_min[i] ||
                frame->cmd[i] > guard->config.joint_max[i]) {
                continue;
            }
            double low = frame->joints[i] - delta;
            double high = frame->joints[i] + delta;
            if (event->applied[i] < low) {
                event->applied[i] = low;
                limited = 1;
                if (limit_reason == PARRY_REASON_NONE) {
                    limit_reason = PARRY_REASON_VELOCITY;
                }
            } else if (event->applied[i] > high) {
                event->applied[i] = high;
                limited = 1;
                if (limit_reason == PARRY_REASON_NONE) {
                    limit_reason = PARRY_REASON_VELOCITY;
                }
            }
        }
    }
    if (limited) {
        event->decision = PARRY_LIMIT;
        event->reason = limit_reason;
        event->has_applied = 1;
    }
finish:
    end = guard->cycles(guard->clock_context);
    event->latency_ns = elapsed_ns(guard, start, end);
    return 0;
}

int parry_guard_transfer(parry_guard *guard, const void *request,
                         size_t request_size, void *output, size_t output_capacity,
                         size_t *output_size, parry_decision *event)
{
    uint64_t start;
    uint64_t end;
    if (guard == NULL || request == NULL || output == NULL || output_size == NULL ||
        event == NULL || output_capacity < request_size || guard->cycles == NULL) {
        return -EINVAL;
    }
    *output_size = 0;
    if (request_size == sizeof(parry_command_frame) &&
        ((const parry_command_frame *)request)->magic == PARRY_FRAME_MAGIC) {
        int result = parry_guard_evaluate(guard, request, event);
        if (result == 0 && event->decision != PARRY_VETO) {
            memcpy(output, request, request_size);
            if (event->decision == PARRY_LIMIT) {
                parry_command_frame *forwarded = output;
                memcpy(forwarded->cmd, event->applied, sizeof(forwarded->cmd));
            }
            *output_size = request_size;
        }
        return result;
    }

    start = guard->cycles(guard->clock_context);
    event_begin(guard, event);
    memcpy(output, request, request_size);
    *output_size = request_size;
    end = guard->cycles(guard->clock_context);
    event->latency_ns = elapsed_ns(guard, start, end);
    return 0;
}

const char *parry_verdict_name(parry_verdict verdict)
{
    switch (verdict) {
    case PARRY_PASS: return "pass";
    case PARRY_LIMIT: return "limit";
    case PARRY_VETO: return "veto";
    default: return "unknown";
    }
}

const char *parry_reason_name(parry_reason reason)
{
    switch (reason) {
    case PARRY_REASON_NONE: return NULL;
    case PARRY_REASON_JOINT_LIMIT: return "joint_limit";
    case PARRY_REASON_VELOCITY: return "velocity";
    case PARRY_REASON_COLLISION: return "collision";
    case PARRY_REASON_WORKSPACE: return "workspace";
    case PARRY_REASON_PAYLOAD: return "payload";
    default: return "unknown";
    }
}
