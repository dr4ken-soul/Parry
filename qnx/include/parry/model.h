#ifndef PARRY_MODEL_H
#define PARRY_MODEL_H

#include <parry/guard.h>

#ifdef __cplusplus
extern "C" {
#endif

#define PARRY_MLP_INPUTS 12u
#define PARRY_MLP_HIDDEN 8u
#define PARRY_MLP_OUTPUTS 4u

typedef struct parry_mlp {
    float input_center[PARRY_MLP_INPUTS];
    float input_scale[PARRY_MLP_INPUTS];
    float w1[PARRY_MLP_INPUTS * PARRY_MLP_HIDDEN];
    float b1[PARRY_MLP_HIDDEN];
    float w2[PARRY_MLP_HIDDEN * PARRY_MLP_OUTPUTS];
    float b2[PARRY_MLP_OUTPUTS];
} parry_mlp;

extern const parry_mlp parry_default_mlp;

int parry_mlp_predict(const struct parry_mlp *model,
                      const double features[PARRY_MLP_INPUTS],
                      parry_prediction *prediction);

#ifdef __cplusplus
}
#endif
#endif
