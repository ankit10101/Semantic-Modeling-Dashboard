"""FastAPI entrypoint for the Semantic Audience Scoring API."""

import asyncio
import logging
import os
from typing import Any

from azure.core.exceptions import AzureError
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.exceptions import OutputParserException
from openai import APIError
from pydantic import ValidationError

from backend.audiences import (
    audience_messages,
    get_audience_model,
    summarize_audience_scores,
)
from backend.config import (
    ATTRIBUTE_DICTIONARY,
    EVIDENCE_SCORES,
    MAX_CONCURRENT_SYSTEM_ONE_REQUESTS,
    MODEL_TIMEOUT_SECONDS,
    SYSTEM_ONE_ENDPOINT,
    SYSTEM_ONE_MODEL,
    SYSTEM_ONE_TIMEOUT_SECONDS,
    SYSTEM_ONE_TOKEN_SCOPE,
)
from backend.schemas import (
    AttributeBatch,
    AttributeScore,
    AudienceRequest,
    AudienceRule,
    AudienceRuleBatch,
    AudienceScoreRow,
    QuestionAnswer,
    ScoredAnswer,
    ScoreRequest,
    SemanticAttribute,
)
from backend.scoring import (
    call_system_one,
    generate_attributes,
    make_dashboard_data,
    score_answer,
    system_one_questions,
)

logger = logging.getLogger(__name__)

app = FastAPI(title="Semantic Audience Scoring API")
allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "SEMANTIC_SCORING_ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/score")
async def generate_semantic_scores(
    request: ScoreRequest,
) -> dict[str, Any]:
    attributes = await generate_attributes(request.answers)
    semaphore = asyncio.Semaphore(MAX_CONCURRENT_SYSTEM_ONE_REQUESTS)

    async def score_with_limit(
        answer: QuestionAnswer, answer_number: int
    ) -> ScoredAnswer:
        async with semaphore:
            return await score_answer(answer, attributes, answer_number)

    scored_answers = await asyncio.gather(
        *(
            score_with_limit(answer, answer_number)
            for answer_number, answer in enumerate(request.answers, start=1)
        )
    )
    return make_dashboard_data(request.answers, scored_answers, attributes)


@app.post("/api/audiences")
async def generate_audience_rules(
    request: AudienceRequest,
) -> dict[str, list[dict[str, Any]]]:
    observed_attributes = {
        attribute_name
        for row in request.score_rows
        for attribute_name, score in row.attribute_scores.items()
        if score is not None
    }
    allowed_attributes = {
        attribute.attribute_name for attribute in request.attribute_dictionary
    }
    if not observed_attributes.issubset(allowed_attributes):
        raise HTTPException(
            status_code=422,
            detail="Audience score rows contain attributes outside the semantic dictionary.",
        )
    if len(observed_attributes) < 3:
        raise HTTPException(
            status_code=422,
            detail="At least three scored attributes are needed to create audience rules.",
        )

    model = get_audience_model()
    try:
        result = await asyncio.wait_for(
            model.ainvoke(
                audience_messages(
                    summarize_audience_scores(request.score_rows),
                    request.attribute_dictionary,
                )
            ),
            timeout=MODEL_TIMEOUT_SECONDS,
        )
    except TimeoutError as error:
        logger.warning("Audience rule generation timed out.")
        raise HTTPException(
            status_code=504,
            detail="Audience rule generation timed out. Please retry.",
        ) from error
    except (AzureError, APIError, OutputParserException) as error:
        logger.warning(
            "Audience rule generation failed (%s).",
            type(error).__name__,
        )
        raise HTTPException(
            status_code=502,
            detail="Audience rule generation failed. Check model access and retry.",
        ) from error

    try:
        batch = (
            result
            if isinstance(result, AudienceRuleBatch)
            else AudienceRuleBatch.model_validate(result)
        )
    except ValidationError as error:
        logger.warning("Audience rule generation returned invalid structured output.")
        raise HTTPException(
            status_code=502,
            detail="Audience rule generation returned invalid output. Please retry.",
        ) from error

    audience_names = [audience.audience_name for audience in batch.audiences]
    if len(audience_names) != len(set(audience_names)):
        raise HTTPException(
            status_code=502,
            detail="Audience rule generation returned duplicate audience names.",
        )
    for audience in batch.audiences:
        rule_attributes = {
            audience.rule_1_attribute,
            audience.rule_2_attribute,
            audience.rule_3_attribute,
        }
        if not rule_attributes.issubset(observed_attributes):
            raise HTTPException(
                status_code=502,
                detail="Audience rule generation used attributes without score evidence.",
            )

    return {"audiences": [audience.model_dump() for audience in batch.audiences]}


__all__ = [
    "ATTRIBUTE_DICTIONARY",
    "AttributeBatch",
    "AttributeScore",
    "AudienceRequest",
    "AudienceRule",
    "AudienceRuleBatch",
    "AudienceScoreRow",
    "EVIDENCE_SCORES",
    "QuestionAnswer",
    "ScoreRequest",
    "ScoredAnswer",
    "SemanticAttribute",
    "SYSTEM_ONE_ENDPOINT",
    "SYSTEM_ONE_MODEL",
    "SYSTEM_ONE_TIMEOUT_SECONDS",
    "SYSTEM_ONE_TOKEN_SCOPE",
    "app",
    "call_system_one",
    "generate_audience_rules",
    "generate_attributes",
    "generate_semantic_scores",
    "get_audience_model",
    "make_dashboard_data",
    "score_answer",
    "system_one_questions",
]
