#include <parry/guard.h>
#include <parry/model.h>
#include "test_vectors.h"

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
    parry_mlp model;
    parry_prediction prediction;
    double features[PARRY_MLP_INPUTS] = {0};
    double hidden;
    double logit;
    size_t i;

    memset(&model, 0, sizeof(model));
    for (i = 0; i < PARRY_MLP_INPUTS; ++i) {
        model.input_scale[i] = 1.0f;
    }
    CHECK(parry_mlp_predict(&model, features, &prediction) == 0);
    for (i = 0; i < PARRY_DOF; ++i) {
        CHECK(fabs(prediction.overshoot[i] - log(2.0)) < 1e-6);
    }
    CHECK(fabs(prediction.collision - 0.5) < 1e-6);

    features[0] = 0.5;
    model.w1[0] = 1.0f;
    model.w2[3] = 1.0f;
    hidden = tanh(0.5);
    logit = hidden;
    CHECK(parry_mlp_predict(&model, features, &prediction) == 0);
    CHECK(fabs(prediction.collision - 1.0 / (1.0 + exp(-logit))) < 1e-6);

    features[0] = NAN;
    CHECK(parry_mlp_predict(&model, features, &prediction) < 0);

    for (i = 0; i < PARRY_TEST_VECTOR_COUNT; ++i) {
        size_t output;
        CHECK(parry_mlp_predict(&parry_default_mlp, parry_test_inputs[i], &prediction) == 0);
        for (output = 0; output < PARRY_DOF; ++output) {
            CHECK(fabs(prediction.overshoot[output] - parry_test_outputs[i][output]) < 0.0001);
        }
        CHECK(fabs(prediction.collision - parry_test_outputs[i][3]) < 0.0001);
    }

    puts("test_model: 11 tests passed");
    return 0;
}
