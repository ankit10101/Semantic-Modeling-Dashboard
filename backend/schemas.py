"""Pydantic schemas for scoring and audience rule API endpoints."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from backend.config import (
    ATTRIBUTE_DICTIONARY,
    ATTRIBUTE_FAMILIES,
    MAX_ANSWERS,
    MAX_ATTRIBUTES,
    MIN_ATTRIBUTES,
)


class QuestionAnswer(BaseModel):
    question_id: str = Field(min_length=1, max_length=100)
    question: str = Field(min_length=1, max_length=1000)
    answer_id: str = Field(min_length=1, max_length=100)
    answer: str = Field(min_length=1, max_length=4000)


class ScoreRequest(BaseModel):
    answers: list[QuestionAnswer] = Field(min_length=1, max_length=MAX_ANSWERS)

    @model_validator(mode="after")
    def validate_answer_ids(self) -> "ScoreRequest":
        answer_ids = [answer.answer_id for answer in self.answers]
        if len(answer_ids) != len(set(answer_ids)):
            raise ValueError("answer_id values must be unique.")
        return self


class AttributeScore(BaseModel):
    attribute_name: str = Field(description="Exact name from the generated attribute dictionary.")
    score: float = Field(ge=-1, le=1, description="Signed evidence score from -1 to +1.")
    rationale: str = Field(max_length=500, description="Brief evidence-based reason for the score.")


class SemanticAttribute(BaseModel):
    attribute_name: str = Field(min_length=2, max_length=100)
    attribute_family: str = Field(min_length=1, max_length=100)
    definition: str = Field(min_length=10, max_length=500)
    audience_use: str = Field(min_length=5, max_length=300)
    score_interpretation: str = (
        "-1 = strong contrary evidence; blank = no evidence; "
        "0 = explicit neutral evidence; +1 = strong supporting evidence"
    )

    @field_validator("attribute_family")
    @classmethod
    def validate_attribute_family(cls, value: str) -> str:
        if value not in ATTRIBUTE_FAMILIES:
            raise ValueError("Attribute family must be one of the known families.")
        return value


class AttributeBatch(BaseModel):
    attributes: list[SemanticAttribute] = Field(
        min_length=MIN_ATTRIBUTES, max_length=MAX_ATTRIBUTES
    )

    @model_validator(mode="after")
    def validate_unique_attribute_names(self) -> "AttributeBatch":
        names = [attribute.attribute_name.casefold() for attribute in self.attributes]
        if len(names) != len(set(names)):
            raise ValueError("Generated attribute names must be unique.")
        return self


class ScoredAnswer(BaseModel):
    answer_id: str
    journey_stage: str
    next_best_action: str
    confidence_score: float = Field(ge=0, le=1)
    specificity_score: float = Field(ge=0, le=1)
    attribute_scores: list[AttributeScore] = Field(max_length=MAX_ATTRIBUTES)


class AudienceScoreRow(BaseModel):
    answer_id: str = Field(min_length=1, max_length=100)
    confidence_score: float = Field(ge=0, le=1)
    attribute_scores: dict[str, float | None]

    @field_validator("attribute_scores")
    @classmethod
    def validate_score_range(
        cls, attribute_scores: dict[str, float | None]
    ) -> dict[str, float | None]:
        if any(
            score is not None and not -1 <= score <= 1
            for score in attribute_scores.values()
        ):
            raise ValueError("Attribute scores must be between -1 and +1.")
        return attribute_scores


class AudienceRequest(BaseModel):
    score_rows: list[AudienceScoreRow] = Field(min_length=1, max_length=MAX_ANSWERS)
    attribute_dictionary: list[SemanticAttribute] = Field(
        min_length=3,
        max_length=len(ATTRIBUTE_DICTIONARY),
        default_factory=lambda: [
            SemanticAttribute.model_validate(attribute)
            for attribute in ATTRIBUTE_DICTIONARY
        ],
    )

    @model_validator(mode="after")
    def validate_unique_answer_ids(self) -> "AudienceRequest":
        answer_ids = [row.answer_id for row in self.score_rows]
        if len(answer_ids) != len(set(answer_ids)):
            raise ValueError("answer_id values must be unique.")
        attribute_names = [
            attribute.attribute_name.casefold()
            for attribute in self.attribute_dictionary
        ]
        if len(attribute_names) != len(set(attribute_names)):
            raise ValueError("Attribute dictionary names must be unique.")
        return self


class AudienceRule(BaseModel):
    audience_name: str = Field(min_length=1, max_length=100)
    business_purpose: str = Field(min_length=1, max_length=300)
    rule_1_attribute: str
    operator_1: Literal[">=", "<=", ">", "<"]
    threshold_1: float = Field(ge=-1, le=1)
    rule_2_attribute: str
    operator_2: Literal[">=", "<=", ">", "<"]
    threshold_2: float = Field(ge=-1, le=1)
    rule_3_attribute: str
    operator_3: Literal[">=", "<=", ">", "<"]
    threshold_3: float = Field(ge=-1, le=1)
    recommended_activation: str = Field(min_length=1, max_length=300)
    priority: int = Field(ge=1, le=3)

    @model_validator(mode="after")
    def validate_distinct_attributes(self) -> "AudienceRule":
        attributes = {
            self.rule_1_attribute,
            self.rule_2_attribute,
            self.rule_3_attribute,
        }
        if len(attributes) != 3:
            raise ValueError("Audience rules must use three distinct attributes.")
        return self


class AudienceRuleBatch(BaseModel):
    audiences: list[AudienceRule] = Field(min_length=7, max_length=8)
