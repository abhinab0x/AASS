import sys
import unittest

from contextlib import nullcontext
from types import SimpleNamespace
from unittest.mock import Mock, patch

from services.language_model import QwenLanguageModel
from services.memory import ConversationMemory


# ==================================================
# FAKE MODEL INPUTS
# ==================================================

class FakeInputs(dict):

    def __init__(self):

        self.input_ids = SimpleNamespace(
            shape=(1, 2)
        )

        super().__init__(
            input_ids=self.input_ids
        )

    def to(self, device):

        return self


# ==================================================
# QWEN MODEL TESTS
# ==================================================

class TestQwenModel(unittest.TestCase):

    def setUp(self):

        self.qwen = QwenLanguageModel()

        self.memory = ConversationMemory()


    # Verify initial model state

    def test_model_initially_unloaded(self):

        self.assertFalse(self.qwen.is_loaded)

        self.assertIsNone(self.qwen.model)

        self.assertIsNone(self.qwen.tokenizer)


    # Prevent generation before model loading

    def test_generate_before_loading(self):

        with self.assertRaisesRegex(
            RuntimeError,
            "Qwen model has not been loaded"
        ):

            self.qwen.generate(
                "धान खेती कसरी गर्ने?",
                self.memory
            )


    # Prevent accidental loading without CUDA

    def test_gpu_required(self):

        fake_torch = SimpleNamespace(

            cuda=SimpleNamespace(
                is_available=lambda: False
            )

        )

        fake_transformers = SimpleNamespace(

            AutoTokenizer=Mock(),

            AutoModelForCausalLM=Mock()

        )

        with patch.dict(
            sys.modules,
            {
                "torch": fake_torch,
                "transformers": fake_transformers
            }
        ):

            with self.assertRaisesRegex(
                RuntimeError,
                "CUDA GPU is required"
            ):

                self.qwen.load()

        fake_transformers.AutoTokenizer.from_pretrained\
            .assert_not_called()

        fake_transformers.AutoModelForCausalLM.from_pretrained\
            .assert_not_called()

        self.assertFalse(self.qwen.is_loaded)


    # Verify simulated response generation
    # without downloading the real model

    def test_simulated_generation(self):

        self.qwen.tokenizer = Mock()

        self.qwen.model = Mock()

        self.qwen.torch = SimpleNamespace(
            inference_mode=nullcontext
        )

        self.qwen.tokenizer.apply_chat_template.return_value = (
            "Test conversation"
        )

        self.qwen.tokenizer.return_value = FakeInputs()

        self.qwen.model.device = "cuda:0"


        # First two tokens represent input.
        # Final two tokens represent generated output.

        self.qwen.model.generate.return_value = [
            [1, 2, 3, 4]
        ]

        self.qwen.tokenizer.decode.return_value = (
            "  नमस्ते किसान साथी!  "
        )


        # Generate simulated answer

        answer = self.qwen.generate(
            "नमस्ते",
            self.memory
        )


        # Verify response cleaning

        self.assertEqual(
            answer,
            "नमस्ते किसान साथी!"
        )


        # Verify that only generated tokens are decoded

        self.qwen.tokenizer.decode.assert_called_once_with(
            [3, 4],
            skip_special_tokens=True
        )

        self.assertTrue(self.qwen.is_loaded)


        # Verify improved generation configuration

        self.qwen.model.generate.assert_called_once()

        generation_options = (
            self.qwen.model.generate.call_args.kwargs
        )

        expected_options = {

            "max_new_tokens": 256,

            "do_sample": True,

            "temperature": 0.7,

            "top_p": 0.8,

            "top_k": 20,

            "repetition_penalty": 1.12,

            "no_repeat_ngram_size": 5

        }

        for option, expected in expected_options.items():

            with self.subTest(option=option):

                self.assertEqual(
                    generation_options[option],
                    expected
                )


# ==================================================
# RUN TESTS
# ==================================================

if __name__ == "__main__":

    unittest.main()