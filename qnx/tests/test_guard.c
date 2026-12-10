#include <parry/guard.h>
#include <parry/model.h>

#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define CHECK(condition) do { \
    if (!(condition)) { \
        fprintf(stderr, "%s:%d: check failed: %s\n", __FILE__, __LINE__, #condition); \
        return 1; \
    } \
} while (0)

typedef struct {
    uint64_t cycles;
} fake_clock;

static uint64_t fake_cycles(void *context)
{
    fake_clock *clock = context;
    uint64_t current = clock->cycles;
    clock->cycles += 250;
    return current;
}

int main(void)
{
    parry_guard guard;
    parry_guard_config config;
    parry_decision event;
    fake_clock clock = {0};
    const uint8_t request[] = {0x00, 0x01, 0x7f, 0x80, 0xff, 0x00, 0x42};
    uint8_t applied[sizeof(request)];
    size_t applied_size = 0;

    parry_guard_config_init(&config);
    CHECK(config.model == &parry_default_mlp);
    config.model = NULL;
    CHECK(parry_guard_init(&guard, &config) == 0);
    parry_guard_set_clock(&guard, fake_cycles, &clock, 1000000000.0);

    CHECK(parry_guard_transfer(&guard, request, sizeof(request), applied,
                               sizeof(applied), &applied_size, &event) == 0);
    CHECK(applied_size == sizeof(request));
    CHECK(memcmp(applied, request, sizeof(request)) == 0);
    CHECK(event.decision == PARRY_PASS);
    CHECK(event.reason == PARRY_REASON_NONE);
    CHECK(event.latency_ns == 250);

    {
        parry_command_frame frame;
        parry_command_frame forwarded;
        parry_frame_init(&frame);
        frame.seq = 7;
        frame.joints[0] = 0.2;
        frame.joints[1] = -0.3;
        frame.joints[2] = 0.1;
        memcpy(frame.cmd, frame.joints, sizeof(frame.cmd));
        CHECK(parry_guard_transfer(&guard, &frame, sizeof(frame), &forwarded,
                                   sizeof(forwarded), &applied_size, &event) == 0);
        CHECK(applied_size == sizeof(frame));
        CHECK(memcmp(&forwarded, &frame, sizeof(frame)) == 0);
        CHECK(event.decision == PARRY_PASS);
        CHECK(event.seq == 2);
        CHECK(event.reason == PARRY_REASON_NONE);
        CHECK(!event.has_applied);
        CHECK(event.latency_ns == 250);
    }

    {
        parry_command_frame frame;
        parry_command_frame original;
        parry_command_frame forwarded;
        parry_frame_init(&frame);
        frame.joints[0] = 0.2;
        frame.joints[1] = -0.3;
        frame.joints[2] = 0.1;
        memcpy(frame.cmd, frame.joints, sizeof(frame.cmd));
        frame.cmd[1] = 3.2;
        original = frame;
        CHECK(parry_guard_transfer(&guard, &frame, sizeof(frame), &forwarded,
                                   sizeof(forwarded), &applied_size, &event) == 0);
        CHECK(event.decision == PARRY_LIMIT);
        CHECK(event.reason == PARRY_REASON_JOINT_LIMIT);
        CHECK(event.has_applied);
        CHECK(fabs(event.applied[1] - 2.8) < 1e-12);
        CHECK(applied_size == sizeof(frame));
        CHECK(fabs(forwarded.cmd[1] - 2.8) < 1e-12);
        CHECK(forwarded.cmd[0] == frame.cmd[0]);
        CHECK(forwarded.cmd[2] == frame.cmd[2]);
        CHECK(memcmp(&frame, &original, sizeof(frame)) == 0);
        CHECK(event.latency_ns == 250);
    }

    {
        parry_command_frame frame;
        parry_command_frame forwarded;
        parry_frame_init(&frame);
        frame.cmd[2] = 0.1;
        CHECK(parry_guard_transfer(&guard, &frame, sizeof(frame), &forwarded,
                                   sizeof(forwarded), &applied_size, &event) == 0);
        CHECK(event.decision == PARRY_LIMIT);
        CHECK(event.reason == PARRY_REASON_VELOCITY);
        CHECK(event.has_applied);
        CHECK(fabs(event.applied[2] - 0.01) < 1e-12);
        CHECK(fabs(forwarded.cmd[2] - 0.01) < 1e-12);
        CHECK(applied_size == sizeof(frame));
    }

    {
        parry_command_frame frame;
        parry_command_frame original;
        parry_command_frame forwarded;
        parry_frame_init(&frame);
        frame.obstacle_distance_m = 0.05;
        original = frame;
        memset(&forwarded, 0xa5, sizeof(forwarded));
        CHECK(parry_guard_transfer(&guard, &frame, sizeof(frame), &forwarded,
                                   sizeof(forwarded), &applied_size, &event) == 0);
        CHECK(event.decision == PARRY_VETO);
        CHECK(event.reason == PARRY_REASON_COLLISION);
        CHECK(!event.has_applied);
        CHECK(applied_size == 0);
        CHECK(memcmp(&frame, &original, sizeof(frame)) == 0);
        {
            parry_command_frame untouched;
            memset(&untouched, 0xa5, sizeof(untouched));
            CHECK(memcmp(&forwarded, &untouched, sizeof(forwarded)) == 0);
        }
    }

    {
        parry_command_frame frame;
        parry_command_frame forwarded;
        parry_frame_init(&frame);
        frame.payload_kg = 5.01;
        CHECK(parry_guard_transfer(&guard, &frame, sizeof(frame), &forwarded,
                                   sizeof(forwarded), &applied_size, &event) == 0);
        CHECK(event.decision == PARRY_VETO);
        CHECK(event.reason == PARRY_REASON_PAYLOAD);
        CHECK(!event.has_applied);
        CHECK(applied_size == 0);
    }

    {
        parry_guard constrained;
        parry_guard_config tight = config;
        parry_command_frame frame;
        parry_command_frame forwarded;
        tight.model = NULL;
        tight.workspace_max_radius_m = 0.5;
        CHECK(parry_guard_init(&constrained, &tight) == 0);
        parry_guard_set_clock(&constrained, fake_cycles, &clock, 1000000000.0);
        parry_frame_init(&frame);
        CHECK(parry_guard_transfer(&constrained, &frame, sizeof(frame), &forwarded,
                                   sizeof(forwarded), &applied_size, &event) == 0);
        CHECK(event.decision == PARRY_VETO);
        CHECK(event.reason == PARRY_REASON_WORKSPACE);
        CHECK(!event.has_applied);
        CHECK(applied_size == 0);
    }

    {
        parry_command_frame frame;
        parry_command_frame original;
        parry_command_frame forwarded;
        parry_frame_init(&frame);
        frame.cmd[0] = NAN;
        original = frame;
        CHECK(parry_guard_transfer(&guard, &frame, sizeof(frame), &forwarded,
                                   sizeof(forwarded), &applied_size, &event) == 0);
        CHECK(event.decision == PARRY_VETO);
        CHECK(event.reason == PARRY_REASON_JOINT_LIMIT);
        CHECK(!event.has_applied);
        CHECK(applied_size == 0);
        CHECK(memcmp(&frame, &original, sizeof(frame)) == 0);
    }

    {
        parry_guard learned;
        parry_guard_config with_model = config;
        parry_mlp model;
        parry_command_frame frame;
        parry_command_frame forwarded;
        size_t i;
        memset(&model, 0, sizeof(model));
        for (i = 0; i < PARRY_MLP_INPUTS; ++i) {
            model.input_scale[i] = 1.0f;
        }
        model.b2[3] = 3.0f;
        with_model.model = &model;
        CHECK(parry_guard_init(&learned, &with_model) == 0);
        parry_guard_set_clock(&learned, fake_cycles, &clock, 1000000000.0);
        parry_frame_init(&frame);
        CHECK(parry_guard_transfer(&learned, &frame, sizeof(frame), &forwarded,
                                   sizeof(forwarded), &applied_size, &event) == 0);
        CHECK(event.decision == PARRY_VETO);
        CHECK(event.reason == PARRY_REASON_COLLISION);
        CHECK(event.predicted.collision > 0.95);
        CHECK(fabs(event.risk - event.predicted.collision) < 1e-12);
        CHECK(applied_size == 0);
    }

    puts("test_guard: 9 tests passed");
    return 0;
}
