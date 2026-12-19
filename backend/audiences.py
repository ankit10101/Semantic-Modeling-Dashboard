"""Audience score summarization and candidate rule generation."""

import json
import os
from functools import lru_cache
from typing import Any

from azure.identity import DefaultAzureCredential
from langchain_azure_ai.chat_models import AzureAIOpenAIApiChatModel
from langchain_core.messages import HumanMessage, SystemMessage

from backend.config import DEFAULT_PROJECT_ENDPOINT, MODEL_NAME
from backend.schemas import AudienceRuleBatch, AudienceScoreRow, SemanticAttribute


@lru_cache(maxsize=1)
def get_audience_model() -> Any:
    model = AzureAIOpenAIApiChatModel(
        project_endpoint=os.getenv("AZURE_AI_PROJECT_ENDPOINT", DEFAULT_PROJECT_ENDPOINT),
        model=MODEL_NAME,
        credential=DefaultAzureCredential(),
        temperature=0,
    )
    return model.with_structured_output(AudienceRuleBatch)


def summarize_audience_scores(
    score_rows: list[AudienceScoreRow],
) -> dict[str, Any]:
    scores_by_attribute: dict[str, list[tuple[float, float]]] = {}
    for row in score_rows:
        for attribute_name, score in row.attribute_scores.items():
            if score is not None:
                scores_by_attribute.setdefault(attribute_name, []).append(
                    (score, row.confidence_score)
                )

    summaries = []
    for attribute_name, evidence in scores_by_attribute.items():
        confidence_total = sum(confidence for _, confidence in evidence)
        summaries.append(
            {
                "attribute_name": attribute_name,
                "scored_answer_option_count": len(evidence),
                "positive_answer_option_count": sum(score > 0 for score, _ in evidence),
                "negative_answer_option_count": sum(score < 0 for score, _ in evidence),
                "neutral_answer_option_count": sum(score == 0 for score, _ in evidence),
                "confidence_weighted_mean_score": (
                    round(
                        sum(score * confidence for score, confidence in evidence)
                        / confidence_total,
                        3,
                    )
                    if confidence_total
                    else None
                ),
                "strongest_positive_score": max(score for score, _ in evidence),
                "strongest_negative_score": min(score for score, _ in evidence),
            }
        )

    return {
        "scored_answer_option_count": len(score_rows),
        "attribute_evidence": sorted(
            summaries,
            key=lambda summary: (
                summary["scored_answer_option_count"],
                abs(summary["confidence_weighted_mean_score"] or 0),
            ),
            reverse=True,
        ),
    }


def audience_messages(
    score_summary: dict[str, Any],
    attribute_dictionary: list[SemanticAttribute],
) -> list[SystemMessage | HumanMessage]:
    system_prompt = f"""
Create 7 or 8 distinct, actionable audience rule definitions using the supplied
semantic score summary and the authoritative attribute dictionary.

Each definition must contain three distinct attribute conditions joined with
AND. Use only attributes with observed evidence in the score summary and exact
attribute names from the dictionary. Use a valid comparison operator and a
threshold between -1 and +1 that fits the observed score range; preserve the
meaning of signed evidence. Prefer useful, differentiated segments such as
purchase readiness, value or offer interest, education needs, comparison,
barriers, product affinity, and loyalty when supported by the evidence.
Do not fabricate signals, audience sizes, prevalence, conversions, or business
outcomes. The supplied counts describe scored answer options, not customers.
These are candidate rules for evaluating against a future aggregated customer
profile; they do not establish audience membership from answer options alone.

Use concise audience names, a clear business purpose, a practical recommended
activation, and priority 1 (highest) through 3. Avoid duplicating audience
definitions. Ensure the rules remain interpretable and are grounded in the
observed score summary.

The attribute dictionary is authoritative:
{json.dumps(
    [attribute.model_dump() for attribute in attribute_dictionary],
    ensure_ascii=False,
)}
""".strip()
    return [
        SystemMessage(content=system_prompt),
        HumanMessage(content=json.dumps(score_summary, ensure_ascii=False)),
    ]
