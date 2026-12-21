import sys
import unittest

from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import Mock, patch

from services.cpu_language_model import (
    CPUQwenLanguageModel
)

from services.memory import ConversationMemory

from services.prompts import SYSTEM_PROMPT


class TestCPUQwenLanguageModel(unittest.TestCase):

    def setUp(self):

        # Create a temporary directory
        self.temp_dir = TemporaryDirectory()

        self.addCleanup(self.temp_dir.cleanup)

        # Create a simulated GGUF model file
        self.model_path = (
            Path(self.temp_dir.name) / "qwen.gguf"
        )

        self.model_path.write_bytes(b"test model")

        self.language_model = CPUQwenLanguageModel(
            model_path=self.model_path
        )

        self.memory = ConversationMemory()

    def test_load_cpu_qwen(self):

        fake_model = Mock()

        llama_class = Mock(
            return_value=fake_model
        )

        fake_module = SimpleNamespace(
            Llama=llama_class
        )

        self.assertFalse(
            self.language_model.is_loaded
        )

        with patch.dict(
            sys.modules,
            {"llama_cpp": fake_module}
        ):

            self.language_model.load()

            # Prevent repeated model loading
            self.language_model.load()

        llama_class.assert_called_once_with(
            model_path=str(self.model_path),
            n_gpu_layers=0,
            n_ctx=4096,
            n_batch=128,
            n_threads=2,
            n_threads_batch=2,
            use_mmap=True,
            chat_format="chatml",
            verbose=False
        )

        self.assertTrue(
            self.language_model.is_loaded
        )

        self.assertIs(
            self.language_model.model,
            fake_model
        )

    def test_missing_model_file(self):

        self.model_path.unlink()

        with self.assertRaises(FileNotFoundError):

            self.language_model.load()

        self.assertFalse(
            self.language_model.is_loaded
        )

    def test_missing_dependency(self):

        with patch.dict(
            sys.modules,
            {"llama_cpp": None}
        ):

            with self.assertRaisesRegex(
                RuntimeError,
                "llama-cpp-python dependency is not installed"
            ):

                self.language_model.load()

        self.assertFalse(
            self.language_model.is_loaded
        )

    def test_generate_before_loading(self):

        with self.assertRaisesRegex(
            RuntimeError,
            "CPU Qwen model has not been loaded"
        ):

            self.language_model.generate(
                "धान खेती कसरी गर्ने?",
                self.memory
            )

    def test_empty_question(self):

        self.language_model.model = Mock()

        with self.assertRaises(ValueError):

            self.language_model.generate(
                "   ",
                self.memory
            )

        self.language_model.model.create_chat_completion.assert_not_called()

    def test_successful_generation(self):

        self.language_model.model = Mock()

        # Prepare previous conversation
        self.memory.add_exchange(
            "म किसान हुँ।",
            "तपाईंलाई स्वागत छ।"
        )

        # Simulate the Qwen response
        self.language_model.model.create_chat_completion.return_value = {
            "choices": [
                {
                    "message": {
                        "content": " धान खेतीका लागि उपयुक्त माटो आवश्यक हुन्छ। "
                    }
                }
            ]
        }

        result = self.language_model.generate(
            "धान खेती कसरी गर्ने?",
            self.memory
        )

        self.assertEqual(
            result,
            "धान खेतीका लागि उपयुक्त माटो आवश्यक हुन्छ।"
        )

        expected_messages = [
            {
                "role": "system",
                "content": SYSTEM_PROMPT
            },
            {
                "role": "user",
                "content": "म किसान हुँ।"
            },
            {
                "role": "assistant",
                "content": "तपाईंलाई स्वागत छ।"
            },
            {
                "role": "user",
                "content": "धान खेती कसरी गर्ने?"
            }
        ]

        self.language_model.model.create_chat_completion.assert_called_once_with(
            messages=expected_messages,
            max_tokens=256,
            temperature=0.7,
            top_p=0.8,
            top_k=20,
            min_p=0.0,
            repeat_penalty=1.12,
            stream=False
        )

    def test_invalid_response_structure(self):

        self.language_model.model = Mock()

        self.language_model.model.create_chat_completion.return_value = {
            "choices": []
        }

        with self.assertRaisesRegex(
            RuntimeError,
            "CPU Qwen returned an invalid response"
        ):

            self.language_model.generate(
                "धान खेती कसरी गर्ने?",
                self.memory
            )

    def test_invalid_answer_type(self):

        self.language_model.model = Mock()

        self.language_model.model.create_chat_completion.return_value = {
            "choices": [
                {
                    "message": {
                        "content": None
                    }
                }
            ]
        }

        with self.assertRaisesRegex(
            RuntimeError,
            "CPU Qwen returned an invalid answer"
        ):

            self.language_model.generate(
                "धान खेती कसरी गर्ने?",
                self.memory
            )

    def test_empty_generated_answer(self):

        self.language_model.model = Mock()

        self.language_model.model.create_chat_completion.return_value = {
            "choices": [
                {
                    "message": {
                        "content": "   "
                    }
                }
            ]
        }

        with self.assertRaisesRegex(
            RuntimeError,
            "CPU Qwen returned an empty answer"
        ):

            self.language_model.generate(
                "धान खेती कसरी गर्ने?",
                self.memory
            )


if __name__ == "__main__":

    unittest.main()