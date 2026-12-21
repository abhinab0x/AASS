import unittest

from utils.text_cleaner import clean_ai_answer


class TestTextCleaner(unittest.TestCase):

    def test_markdown_and_emoji(self):
        text = "## सुझाव\n1. **धान** रोप्नुहोस्। 🌾"

        expected = "सुझाव धान रोप्नुहोस्।"

        self.assertEqual(
            clean_ai_answer(text),
            expected
        )

    def test_extra_spaces(self):
        text = "  नमस्ते!    म एग्रोसेन्स हुँ।  "

        self.assertEqual(
            clean_ai_answer(text),
            "नमस्ते! म एग्रोसेन्स हुँ।"
        )

    def test_empty_text(self):
        self.assertEqual(clean_ai_answer(""), "")

    def test_preserve_temperature(self):
        text = "तापक्रम २५.५°C छ।"

        self.assertEqual(
            clean_ai_answer(text),
            text
        )

    def test_preserve_all_sentences(self):
        text = "पहिलो। दोस्रो। तेस्रो। चौथो।"

        self.assertEqual(
            clean_ai_answer(text),
            text
        )


if __name__ == "__main__":
    unittest.main()