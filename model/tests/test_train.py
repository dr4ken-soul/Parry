import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


class TrainerTests(unittest.TestCase):
    def test_scripted_dynamics_dataset_is_deterministic_and_finite(self):
        from train import generate_dataset

        x1, y1 = generate_dataset(128, seed=19)
        x2, y2 = generate_dataset(128, seed=19)
        self.assertEqual(x1.shape, (128, 12))
        self.assertEqual(y1.shape, (128, 4))
        np.testing.assert_array_equal(x1, x2)
        np.testing.assert_array_equal(y1, y2)
        self.assertTrue(np.isfinite(x1).all())
        self.assertTrue(np.isfinite(y1).all())
        self.assertTrue((y1[:, :3] >= 0).all())
        self.assertTrue(np.isin(y1[:, 3], [0.0, 1.0]).all())
        self.assertGreater(y1[:, 3].sum(), 0)
        self.assertLess(y1[:, 3].sum(), 128)

    def test_training_reduces_real_forward_pass_loss(self):
        from train import forward, generate_dataset, train_model

        x, y = generate_dataset(256, seed=23)
        model, history = train_model(x, y, epochs=120, seed=5, learning_rate=0.02)
        prediction, _ = forward(model, x)
        self.assertEqual(prediction.shape, y.shape)
        self.assertEqual(len(history), 121)
        self.assertLess(history[-1], history[0] * 0.75)
        self.assertTrue(np.isfinite(history).all())

    def test_c_export_contains_weights_and_golden_predictions(self):
        import tempfile

        from train import export_test_vectors, export_weights, forward, generate_dataset, train_model

        x, y = generate_dataset(32, seed=29)
        model, _ = train_model(x, y, epochs=2, seed=11)
        expected, _ = forward(model, x[:3])
        with tempfile.TemporaryDirectory() as directory:
            header = Path(directory) / "weights.h"
            vectors = Path(directory) / "test_vectors.h"
            export_weights(model, header)
            export_test_vectors(model, x[:3], vectors)
            weight_text = header.read_text()
            vector_text = vectors.read_text()
            self.assertIn("const parry_mlp parry_default_mlp", weight_text)
            self.assertIn(".w1", weight_text)
            self.assertIn(".w2", weight_text)
            self.assertIn("#define PARRY_TEST_VECTOR_COUNT 3u", vector_text)
            self.assertIn(f"{expected[0, 3]:.9e}", vector_text)


if __name__ == "__main__":
    unittest.main()
