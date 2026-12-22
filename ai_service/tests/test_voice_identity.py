
import unittest

from services.memory import ConversationMemory


class TestSpokenIdentityRegression(unittest.TestCase):

    def test_spoken_name_recall_variations(self):

        memory = ConversationMemory(name="सामिप्य")

        questions = [
            "मेरो नाम के हो?",
            "मेरो चाहि नाम के हो।",
            "मेरो चाहिँ नाम के हो?",
            "मेरो नाम चाहिँ के हो?",
            "मीरो नाम के हो",
            "मिरो नाम के हो"
        ]

        for question in questions:

            with self.subTest(question=question):

                self.assertEqual(
                    memory.handle_identity_question(
                        question
                    ),
                    "तपाईंको नाम सामिप्य हो।"
                )

    def test_unknown_name_with_whisper_spelling(self):

        memory = ConversationMemory()

        self.assertEqual(
            memory.handle_identity_question(
                "मीरो नाम के हो"
            ),
            "तपाईंले आफ्नो नाम बताउनुभएको छैन।"
        )

    def test_repeated_ho_in_introduction(self):

        memory = ConversationMemory()

        answer = memory.handle_identity_question(
            "मेरो नाम सामिप्य हो हो।"
        )

        self.assertEqual(
            memory.name,
            "सामिप्य"
        )

        self.assertEqual(
            answer,
            "नमस्ते सामिप्य! "
            "म तपाईंलाई कसरी सहयोग गर्न सक्छु?"
        )

    def test_unclear_merged_name(self):

        for previous_name in (None, "राम"):

            with self.subTest(
                previous_name=previous_name
            ):

                memory = ConversationMemory(
                    name=previous_name
                )

                answer = (
                    memory.handle_identity_question(
                        "मेरो नाम सामि प्योहो"
                    )
                )

                self.assertEqual(
                    memory.name,
                    previous_name
                )

                self.assertEqual(
                    answer,
                    "मैले तपाईंको नाम स्पष्ट बुझिनँ। "
                    "कृपया नाम लेख्नुहोस् वा बिस्तारै फेरि भन्नुहोस्।"
                )

    def test_introduction_with_spoken_variation(self):

        memory = ConversationMemory()

        answer = memory.handle_identity_question(
            "मेरो चाहिँ नाम राम हो।"
        )

        self.assertEqual(memory.name, "राम")

        self.assertEqual(
            answer,
            "नमस्ते राम! "
            "म तपाईंलाई कसरी सहयोग गर्न सक्छु?"
        )

    def test_general_question_not_intercepted(self):

        memory = ConversationMemory(
            name="सामिप्य"
        )

        answer = memory.handle_identity_question(
            "गोलभेँडा खेती कसरी गर्ने?"
        )

        self.assertIsNone(answer)

        self.assertEqual(
            memory.name,
            "सामिप्य"
        )


if __name__ == "__main__":
    unittest.main()
