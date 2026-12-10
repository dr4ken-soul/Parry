#!/usr/bin/env python3
"""Offline NumPy trainer and C exporter for Parry's fixed-size forward MLP."""

from __future__ import annotations

import numpy as np

INPUTS = 12
HIDDEN = 8
OUTPUTS = 4
DOF = 3


def generate_dataset(samples: int, seed: int = 7) -> tuple[np.ndarray, np.ndarray]:
    """Generate one-step features and 100 ms rollout targets from a 3-DOF PD plant."""
    if samples < 2:
        raise ValueError("samples must be at least 2")
    rng = np.random.default_rng(seed)
    joints = rng.uniform(-2.5, 2.5, (samples, DOF))
    vels = rng.uniform(-1.8, 1.8, (samples, DOF))
    commands = rng.uniform(-3.4, 3.4, (samples, DOF))
    payload = rng.uniform(0.2, 6.0, (samples, 1))
    unsafe = rng.random((samples, 1)) < 0.25
    obstacle = np.where(
        unsafe,
        rng.uniform(0.01, 0.149, (samples, 1)),
        rng.uniform(0.16, 4.0, (samples, 1)),
    )
    dt = np.full((samples, 1), 0.005)
    features = np.concatenate(
        [joints, vels, commands, payload, obstacle, dt], axis=1
    ).astype(np.float32)

    q = joints.copy()
    dq = vels.copy()
    peak_overshoot = np.zeros((samples, DOF))
    for _ in range(20):
        acceleration = 18.0 * (commands - q) - 7.0 * dq
        acceleration *= 1.0 / (1.0 + 0.08 * payload)
        acceleration = np.clip(acceleration, -45.0, 45.0)
        dq = np.clip(dq + acceleration * 0.005, -8.0, 8.0)
        q = q + dq * 0.005
        peak_overshoot = np.maximum(peak_overshoot, np.maximum(np.abs(q) - 2.8, 0.0))
    targets = np.concatenate(
        [peak_overshoot, unsafe.astype(np.float64)], axis=1
    ).astype(np.float32)
    return features, targets


def _sigmoid(value: np.ndarray) -> np.ndarray:
    return np.where(value >= 0, 1.0 / (1.0 + np.exp(-value)),
                    np.exp(value) / (1.0 + np.exp(value)))


def forward(model: dict[str, np.ndarray], features: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Run the same normalization, tanh, softplus and sigmoid path as model.c."""
    x = (features - model["input_center"]) / model["input_scale"]
    hidden = np.tanh(x @ model["w1"] + model["b1"])
    logits = hidden @ model["w2"] + model["b2"]
    overshoot = np.maximum(logits[:, :DOF], 0.0) + np.log1p(
        np.exp(-np.abs(logits[:, :DOF]))
    )
    prediction = np.concatenate([overshoot, _sigmoid(logits[:, DOF:OUTPUTS])], axis=1)
    return prediction, hidden


def train_model(
    features: np.ndarray,
    targets: np.ndarray,
    *,
    epochs: int = 1200,
    seed: int = 7,
    learning_rate: float = 0.01,
) -> tuple[dict[str, np.ndarray], list[float]]:
    """Train with full-batch Adam and MSE on the activated four-output model."""
    if features.ndim != 2 or features.shape[1] != INPUTS:
        raise ValueError(f"features must have shape (n, {INPUTS})")
    if targets.shape != (features.shape[0], OUTPUTS):
        raise ValueError(f"targets must have shape (n, {OUTPUTS})")
    if epochs < 1 or learning_rate <= 0:
        raise ValueError("epochs and learning_rate must be positive")
    x64 = features.astype(np.float64)
    y64 = targets.astype(np.float64)
    center = x64.mean(axis=0)
    scale = x64.std(axis=0)
    scale[scale < 1e-6] = 1.0
    rng = np.random.default_rng(seed)
    model = {
        "input_center": center,
        "input_scale": scale,
        "w1": rng.normal(0.0, np.sqrt(2.0 / (INPUTS + HIDDEN)), (INPUTS, HIDDEN)),
        "b1": np.zeros(HIDDEN),
        "w2": rng.normal(0.0, np.sqrt(2.0 / (HIDDEN + OUTPUTS)), (HIDDEN, OUTPUTS)),
        "b2": np.zeros(OUTPUTS),
    }
    first_moment = {name: np.zeros_like(value) for name, value in model.items()}
    second_moment = {name: np.zeros_like(value) for name, value in model.items()}
    history = [float(np.mean((forward(model, x64)[0] - y64) ** 2))]
    n = x64.shape[0]
    for step in range(1, epochs + 1):
        prediction, hidden = forward(model, x64)
        output_delta = 2.0 * (prediction - y64) / (n * OUTPUTS)
        logits = hidden @ model["w2"] + model["b2"]
        logit_delta = np.empty_like(output_delta)
        logit_delta[:, :DOF] = output_delta[:, :DOF] * _sigmoid(logits[:, :DOF])
        collision = prediction[:, DOF:OUTPUTS]
        logit_delta[:, DOF:OUTPUTS] = output_delta[:, DOF:OUTPUTS] * collision * (1.0 - collision)
        gradients: dict[str, np.ndarray] = {
            "w2": hidden.T @ logit_delta,
            "b2": logit_delta.sum(axis=0),
        }
        hidden_delta = (logit_delta @ model["w2"].T) * (1.0 - hidden * hidden)
        normalized = (x64 - center) / scale
        gradients["w1"] = normalized.T @ hidden_delta
        gradients["b1"] = hidden_delta.sum(axis=0)
        for name in ("w1", "b1", "w2", "b2"):
            gradient = gradients[name]
            first_moment[name] = 0.9 * first_moment[name] + 0.1 * gradient
            second_moment[name] = 0.999 * second_moment[name] + 0.001 * gradient * gradient
            corrected_first = first_moment[name] / (1.0 - 0.9**step)
            corrected_second = second_moment[name] / (1.0 - 0.999**step)
            model[name] -= learning_rate * corrected_first / (np.sqrt(corrected_second) + 1e-8)
        history.append(float(np.mean((forward(model, x64)[0] - y64) ** 2)))
    return model, history


def _array_initializer(values: np.ndarray, indent: str = "        ") -> str:
    flat = np.asarray(values, dtype=np.float32).reshape(-1)
    lines = []
    for start in range(0, flat.size, 6):
        row = ", ".join(f"{value:.9e}f" for value in flat[start:start + 6])
        lines.append(indent + row)
    return ",\n".join(lines)


def export_weights(model: dict[str, np.ndarray], destination) -> None:
    """Write a freestanding C initializer; no Python or ML runtime is needed on target."""
    from pathlib import Path

    path = Path(destination)
    path.parent.mkdir(parents=True, exist_ok=True)
    fields = ("input_center", "input_scale", "w1", "b1", "w2", "b2")
    initializers = []
    for name in fields:
        value = np.asarray(model[name], dtype=np.float32)
        initializers.append(f"    .{name} = {{\n{_array_initializer(value)}\n    }}")
    text = (
        "/* Generated by model/train.py; do not edit by hand. */\n"
        "#ifndef PARRY_GENERATED_WEIGHTS_H\n"
        "#define PARRY_GENERATED_WEIGHTS_H\n\n"
        "const parry_mlp parry_default_mlp = {\n"
        + ",\n".join(initializers)
        + "\n};\n\n#endif\n"
    )
    path.write_text(text)


def export_test_vectors(model: dict[str, np.ndarray], features: np.ndarray, destination) -> None:
    """Export Python predictions used as golden vectors by qnx/tests/test_model.c."""
    from pathlib import Path

    path = Path(destination)
    path.parent.mkdir(parents=True, exist_ok=True)
    prediction, _ = forward(model, features)
    count = features.shape[0]
    inputs = ",\n".join(
        "    {" + ", ".join(f"{value:.9e}" for value in row) + "}"
        for row in features
    )
    outputs = ",\n".join(
        "    {" + ", ".join(f"{value:.9e}" for value in row) + "}"
        for row in prediction
    )
    text = (
        "/* Generated golden vectors; predictions are not measured telemetry. */\n"
        "#ifndef PARRY_GENERATED_TEST_VECTORS_H\n"
        "#define PARRY_GENERATED_TEST_VECTORS_H\n"
        f"#define PARRY_TEST_VECTOR_COUNT {count}u\n"
        "static const double parry_test_inputs[PARRY_TEST_VECTOR_COUNT][PARRY_MLP_INPUTS] = {\n"
        + inputs
        + "\n};\n"
        "static const double parry_test_outputs[PARRY_TEST_VECTOR_COUNT][PARRY_MLP_OUTPUTS] = {\n"
        + outputs
        + "\n};\n#endif\n"
    )
    path.write_text(text)


def main() -> None:
    import argparse
    import json
    from pathlib import Path

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--samples", type=int, default=4096)
    parser.add_argument("--epochs", type=int, default=1200)
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--learning-rate", type=float, default=0.01)
    root = Path(__file__).resolve().parents[1]
    parser.add_argument("--output", type=Path, default=root / "qnx/model/weights.h")
    parser.add_argument("--vectors", type=Path, default=root / "qnx/model/test_vectors.h")
    parser.add_argument("--metadata", type=Path, default=root / "model/training.json")
    args = parser.parse_args()

    features, targets = generate_dataset(args.samples, args.seed)
    model, history = train_model(
        features, targets, epochs=args.epochs, seed=args.seed,
        learning_rate=args.learning_rate,
    )
    export_weights(model, args.output)
    vector_features, _ = generate_dataset(8, args.seed + 1000)
    export_test_vectors(model, vector_features, args.vectors)
    metadata = {
        "samples": args.samples,
        "epochs": args.epochs,
        "seed": args.seed,
        "learning_rate": args.learning_rate,
        "initial_mse": history[0],
        "final_mse": history[-1],
        "note": "Offline training loss only; not a latency benchmark or safety certification.",
    }
    args.metadata.parent.mkdir(parents=True, exist_ok=True)
    args.metadata.write_text(json.dumps(metadata, indent=2) + "\n")
    print(json.dumps(metadata, sort_keys=True))


if __name__ == "__main__":
    main()
