import asyncio
import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from backend.main import (
    AttributeBatch,
    ATTRIBUTE_DICTIONARY,
    AudienceRequest,
    AudienceRule,
    AudienceRuleBatch,
    AudienceScoreRow,
    app,
    QuestionAnswer,
    ScoreRequest,
    ScoredAnswer,
    AttributeScore,
    SemanticAttribute,
    call_system_one,
    generate_semantic_scores,
    make_dashboard_data,
    system_one_questions,
)


class DashboardScoringTests(unittest.TestCase):
    def test_builds_heatmap_and_mapping_rows(self) -> None:
        answer = QuestionAnswer(
            question_id="Q0",
            question="Have you purchased from us before?",
            answer_id="Q0_A1",
            answer="Yes",
        )
        scored = ScoredAnswer(
            answer_id="Q0_A1",
            journey_stage="Awareness",
            next_best_action="Explore content",
            confidence_score=0.9,
            specificity_score=0.8,
            attribute_scores=[
                AttributeScore(
                    attribute_name="Current Purchase History",
                    score=1,
                    rationale="The respondent confirms a previous purchase.",
                ),
                AttributeScore(
                    attribute_name="Competitive Purchase History",
                    score=0,
                    rationale="No competitive retailer is mentioned.",
                ),
            ],
        )

        result = make_dashboard_data([answer], [scored])

        self.assertEqual(len(result["qa_scoring"]), 1)
        self.assertEqual(result["qa_scoring"][0]["Current Purchase History"], 1)
        self.assertIsNone(result["qa_scoring"][0]["Brand Awareness"])
        self.assertEqual(len(result["mapping"]), 2)
        self.assertEqual(result["mapping"][0]["direction"], "Positive")
        self.assertEqual(result["mapping"][1]["direction"], "Neutral")
        self.assertNotIn("model_version", result)
        self.assertNotIn("model_version", result["mapping"][0])
        self.assertEqual(
            len(result["qa_scoring"][0]),
            8 + len(ATTRIBUTE_DICTIONARY),
        )

    def test_rejects_scores_outside_signed_range(self) -> None:
        with self.assertRaises(ValueError):
            AttributeScore(
                attribute_name="Current Purchase History",
                score=1.1,
                rationale="Invalid range.",
            )

    def test_rejects_duplicate_answer_ids_in_request(self) -> None:
        answer = {
            "question_id": "Q0",
            "question": "Question",
            "answer_id": "Q0_A1",
            "answer": "Yes",
        }
        with self.assertRaises(ValueError):
            ScoreRequest(answers=[answer, answer])

    def test_omitted_scores_are_blank_not_zero(self) -> None:
        answer = QuestionAnswer(
            question_id="Q0",
            question="Have you purchased from us before?",
            answer_id="Q0_A1",
            answer="Yes",
        )
        scored = ScoredAnswer(
            answer_id="Q0_A1",
            journey_stage="Awareness",
            next_best_action="Explore content",
            confidence_score=0.9,
            specificity_score=0.8,
            attribute_scores=[],
        )

        result = make_dashboard_data([answer], [scored])

        self.assertIsNone(result["qa_scoring"][0]["Current Purchase History"])
        self.assertEqual(result["mapping"], [])

    def test_api_scores_answers_and_returns_dashboard_shapes(self) -> None:
        attributes = [
            SemanticAttribute.model_validate(item)
            for item in ATTRIBUTE_DICTIONARY[:35]
        ]
        request = ScoreRequest(
            answers=[
                QuestionAnswer(
                    question_id="Q0",
                    question="Have you purchased from us before?",
                    answer_id="Q0_A1",
                    answer="Yes",
                )
            ]
        )

        async def fake_generate_attributes(answers: list[QuestionAnswer]):
            return attributes

        async def fake_score_answer(
            answer: QuestionAnswer,
            generated_attributes: list[SemanticAttribute],
            answer_number: int,
        ) -> ScoredAnswer:
            self.assertEqual(generated_attributes, attributes)
            self.assertEqual(answer_number, 1)
            return ScoredAnswer(
                answer_id=answer.answer_id,
                journey_stage="Awareness",
                next_best_action="Explore content",
                confidence_score=0.9,
                specificity_score=0.8,
                attribute_scores=[
                    AttributeScore(
                        attribute_name=attributes[0].attribute_name,
                        score=1,
                        rationale="Decision-1 selected strongly supporting evidence.",
                    )
                ],
            )

        with (
            patch(
                "backend.main.generate_attributes",
                side_effect=fake_generate_attributes,
            ),
            patch("backend.main.score_answer", side_effect=fake_score_answer),
        ):
            result = asyncio.run(generate_semantic_scores(request))

        self.assertEqual(len(result["qa_scoring"]), 1)
        self.assertEqual(result["qa_scoring"][0][attributes[0].attribute_name], 1)
        self.assertEqual(result["mapping"][0]["attribute_name"], attributes[0].attribute_name)
        self.assertEqual(result["attributes"], [item.model_dump() for item in attributes])

    def test_system_one_uses_choice_questions_for_each_attribute(self) -> None:
        attributes = [
            SemanticAttribute.model_validate(item)
            for item in ATTRIBUTE_DICTIONARY[:30]
        ]

        questions, attribute_keys = system_one_questions(attributes)

        self.assertEqual(len(attribute_keys), 30)
        self.assertEqual(len(questions), 33)
        self.assertTrue(all(question.type == "choice" for question in questions.values()))
        self.assertEqual(questions["attribute_00"].criteria["no_evidence"][:3], "The")
        self.assertIn("journey_stage", questions)
        self.assertIn("next_best_action", questions)
        self.assertIn("specificity", questions)

    def test_decision_one_choice_results_become_signed_scores(self) -> None:
        attributes = [
            SemanticAttribute.model_validate(item)
            for item in ATTRIBUTE_DICTIONARY[:30]
        ]
        answer = QuestionAnswer(
            question_id="Q0",
            question="Would you compare options?",
            answer_id="Q0_A1",
            answer="I am ready to buy the premium option.",
        )

        class FakeCredential:
            def __enter__(self):
                return self

            def __exit__(self, *_: object) -> None:
                return None

        class FakeClient:
            def __init__(self) -> None:
                self.options: dict[str, object] = {}
                self.state: dict[str, str] = {}
                self.questions: dict[str, object] = {}

            def __enter__(self):
                return self

            def __exit__(self, *_: object) -> None:
                return None

            def system_one(
                self,
                *,
                state: dict[str, str],
                questions: dict[str, object],
            ):
                self.state = state
                self.questions = questions
                choices = {
                    key: SimpleNamespace(
                        choice=(
                            "strongly_supporting"
                            if key == "attribute_00"
                            else "no_evidence"
                            if key.startswith("attribute_")
                            else "Awareness"
                            if key == "journey_stage"
                            else "Explore content"
                            if key == "next_best_action"
                            else "highly_specific"
                        ),
                        confidence=0.8,
                    )
                    for key in questions
                }
                return SimpleNamespace(choices=choices)

        fake_client = FakeClient()
        with (
            patch("backend.scoring.DefaultAzureCredential", return_value=FakeCredential()),
            patch(
                "backend.scoring.get_bearer_token_provider",
                return_value=lambda: "test-token",
            ),
            patch(
                "backend.scoring.TypeSafeClient",
                side_effect=lambda **options: (
                    setattr(fake_client, "options", options) or fake_client
                ),
            ),
        ):
            scored = call_system_one(answer, attributes)

        self.assertEqual(len(scored.attribute_scores), 1)
        self.assertEqual(scored.attribute_scores[0].score, 1)
        self.assertEqual(scored.attribute_scores[0].attribute_name, attributes[0].attribute_name)
        self.assertEqual(scored.confidence_score, 0.8)
        self.assertEqual(scored.specificity_score, 1)
        self.assertEqual(fake_client.state["answer"], answer.answer)
        self.assertEqual(fake_client.options["model"], "Decision-1")
        self.assertEqual(fake_client.options["api_key"], "test-token")

    def test_attribute_batch_requires_unique_names_and_known_families(self) -> None:
        attributes = [
            SemanticAttribute.model_validate(item).model_dump()
            for item in ATTRIBUTE_DICTIONARY[:30]
        ]
        attributes[-1]["attribute_name"] = attributes[0]["attribute_name"]

        with self.assertRaises(ValueError):
            AttributeBatch(attributes=attributes)

        attributes[-1]["attribute_name"] = "New attribute"
        attributes[-1]["attribute_family"] = "Unknown family"
        with self.assertRaises(ValueError):
            AttributeBatch(attributes=attributes)

    def test_audience_api_generates_rules_from_score_evidence(self) -> None:
        attribute_dictionary = [
            SemanticAttribute(
                attribute_name=f"Generated signal {index}",
                attribute_family=ATTRIBUTE_DICTIONARY[index]["attribute_family"],
                definition=f"Evidence for generated semantic signal {index}.",
                audience_use=f"Target customers with signal {index}.",
            )
            for index in range(3)
        ]
        attributes = [item.attribute_name for item in attribute_dictionary]
        score_row = AudienceScoreRow(
            answer_id="Q0_A1",
            confidence_score=0.9,
            attribute_scores={name: 0.75 for name in attributes},
        )
        audiences = [
            AudienceRule(
                audience_name=f"Audience {index}",
                business_purpose="Activate relevant content",
                rule_1_attribute=attributes[0],
                operator_1=">=",
                threshold_1=0.5,
                rule_2_attribute=attributes[1],
                operator_2=">=",
                threshold_2=0.5,
                rule_3_attribute=attributes[2],
                operator_3=">=",
                threshold_3=0.5,
                recommended_activation="Relevant content",
                priority=index % 3 + 1,
            )
            for index in range(7)
        ]

        class FakeAudienceModel:
            async def ainvoke(self, messages: list[object]) -> AudienceRuleBatch:
                summary = json.loads(messages[1].content)
                self.assertion = summary["attribute_evidence"][0]
                self.prompt = messages[0].content
                return AudienceRuleBatch(audiences=audiences)

        fake_model = FakeAudienceModel()
        with patch("backend.main.get_audience_model", return_value=fake_model):
            from fastapi.testclient import TestClient

            with TestClient(app) as client:
                response = client.post(
                    "/api/audiences",
                    json={
                        "score_rows": [score_row.model_dump()],
                        "attribute_dictionary": [
                            item.model_dump() for item in attribute_dictionary
                        ],
                    },
                )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["audiences"]), 7)
        self.assertEqual(fake_model.assertion["scored_answer_option_count"], 1)
        self.assertIn(attributes[0], fake_model.prompt)

    def test_audience_api_rejects_attributes_without_dictionary_support(self) -> None:
        from fastapi.testclient import TestClient

        with TestClient(app) as client:
            response = client.post(
                "/api/audiences",
                json={
                    "score_rows": [
                        {
                            "answer_id": "Q0_A1",
                            "confidence_score": 0.9,
                            "attribute_scores": {
                                "Unknown attribute": 0.75,
                                "Another unknown": 0.5,
                                "Third unknown": 0.25,
                            },
                        }
                    ]
                },
            )

        self.assertEqual(response.status_code, 422)

    def test_local_dashboard_origins_allow_nondefault_ports(self) -> None:
        from fastapi.testclient import TestClient

        with TestClient(app) as client:
            response = client.options(
                "/api/score",
                headers={
                    "Origin": "http://localhost:3001",
                    "Access-Control-Request-Method": "POST",
                    "Access-Control-Request-Headers": "content-type",
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["access-control-allow-origin"],
            "http://localhost:3001",
        )


if __name__ == "__main__":
    unittest.main()
