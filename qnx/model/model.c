#include <parry/model.h>

#include <errno.h>
#include <math.h>
#include <stddef.h>

static float softplus(float value)
{
    float magnitude = fabsf(value);
    return fmaxf(value, 0.0f) + log1pf(expf(-magnitude));
}

int parry_mlp_predict(const struct parry_mlp *model,
                      const double features[PARRY_MLP_INPUTS],
                      parry_prediction *prediction)
{
    float hidden[PARRY_MLP_HIDDEN];
    float output[PARRY_MLP_OUTPUTS];
    size_t row;
    size_t col;

    if (model == NULL || features == NULL || prediction == NULL) {
        return -EINVAL;
    }
    for (row = 0; row < PARRY_MLP_INPUTS; ++row) {
        if (!isfinite(features[row]) || !isfinite(model->input_center[row]) ||
            !isfinite(model->input_scale[row]) || model->input_scale[row] <= 0.0f) {
            return -EINVAL;
        }
    }
    for (col = 0; col < PARRY_MLP_HIDDEN; ++col) {
        float sum = model->b1[col];
        for (row = 0; row < PARRY_MLP_INPUTS; ++row) {
            float normalized = ((float)features[row] - model->input_center[row]) /
                               model->input_scale[row];
            sum += normalized * model->w1[row * PARRY_MLP_HIDDEN + col];
        }
        hidden[col] = tanhf(sum);
    }
    for (col = 0; col < PARRY_MLP_OUTPUTS; ++col) {
        float sum = model->b2[col];
        for (row = 0; row < PARRY_MLP_HIDDEN; ++row) {
            sum += hidden[row] * model->w2[row * PARRY_MLP_OUTPUTS + col];
        }
        output[col] = sum;
    }
    for (col = 0; col < PARRY_DOF; ++col) {
        prediction->overshoot[col] = softplus(output[col]);
    }
    prediction->collision = 1.0f / (1.0f + expf(-output[3]));
    return 0;
}
