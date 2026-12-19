"""Configuration, constants, choice scales, and bundled starter data."""

import json
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / "backend" / ".env")

DEFAULT_PROJECT_ENDPOINT = (
    "https://ms-learn-training-foundry.services.ai.azure.com/api/projects/proj-default"
)
MODEL_NAME = os.getenv("AZURE_AI_MODEL", "gpt-5.6-terra")
SYSTEM_ONE_ENDPOINT = os.getenv(
    "SYSTEM_ONE_ENDPOINT",
    "https://ms-learn-training-foundry.services.ai.azure.com/providers/microsoft",
)
SYSTEM_ONE_MODEL = os.getenv("SYSTEM_ONE_MODEL", "Decision-1")
SYSTEM_ONE_TOKEN_SCOPE = "https://ai.azure.com/.default"

MODEL_TIMEOUT_SECONDS = 120
SYSTEM_ONE_TIMEOUT_SECONDS = 60
MAX_CONCURRENT_SYSTEM_ONE_REQUESTS = 3
MAX_ANSWERS = 250
MIN_ATTRIBUTES = 30
MAX_ATTRIBUTES = 40

DATA_DIR = ROOT / "lib" / "data"

with (DATA_DIR / "attributeDictionary.json").open(encoding="utf-8") as _file:
    ATTRIBUTE_DICTIONARY: list[dict[str, str]] = json.load(_file)
with (DATA_DIR / "qaScoring.json").open(encoding="utf-8") as _file:
    QA_SCORING_DEFAULTS: list[dict[str, Any]] = json.load(_file)
with (DATA_DIR / "longMapping.json").open(encoding="utf-8") as _file:
    MAPPING_DEFAULTS: list[dict[str, Any]] = json.load(_file)

ATTRIBUTE_FAMILIES = {
    attribute["attribute_family"] for attribute in ATTRIBUTE_DICTIONARY
}
VALID_JOURNEY_STAGES = {row["journey_stage"] for row in QA_SCORING_DEFAULTS}
VALID_NEXT_BEST_ACTIONS = {row["next_best_action"] for row in MAPPING_DEFAULTS}

EVIDENCE_CHOICES: dict[str, str] = {
    "no_evidence": "The question and answer do not provide direct evidence for or against this attribute.",
    "strongly_contrary": "Strong, explicit evidence against this attribute; score -1.00.",
    "substantially_contrary": "Substantial evidence against this attribute; score -0.75.",
    "moderately_contrary": "Moderate evidence against this attribute; score -0.50.",
    "weakly_contrary": "Weak evidence against this attribute; score -0.25.",
    "explicitly_neutral": "Directly relevant evidence that is explicitly neutral; score 0.00.",
    "weakly_supporting": "Weak evidence supporting this attribute; score +0.25.",
    "moderately_supporting": "Moderate evidence supporting this attribute; score +0.50.",
    "substantially_supporting": "Substantial evidence supporting this attribute; score +0.75.",
    "strongly_supporting": "Strong, explicit evidence supporting this attribute; score +1.00.",
}

EVIDENCE_SCORES: dict[str, float] = {
    "strongly_contrary": -1.0,
    "substantially_contrary": -0.75,
    "moderately_contrary": -0.5,
    "weakly_contrary": -0.25,
    "explicitly_neutral": 0.0,
    "weakly_supporting": 0.25,
    "moderately_supporting": 0.5,
    "substantially_supporting": 0.75,
    "strongly_supporting": 1.0,
}

JOURNEY_STAGE_CHOICES: dict[str, str] = {
    "Awareness": "The person is learning about or recognizing the category or brand.",
    "Consideration": "The person is researching, comparing, or evaluating options.",
    "Decision": "The person expresses clear readiness or intent to purchase or act.",
}

NEXT_BEST_ACTION_CHOICES: dict[str, str] = {
    "Compare products": "Help evaluate and compare products or alternatives.",
    "Explain / educate": "Provide educational information that addresses a knowledge need.",
    "Explore content": "Offer relevant discovery content without assuming purchase readiness.",
    "Loyalty journey": "Support an established customer relationship or repeat purchase.",
    "Purchase / product detail": "Provide product or purchase details for explicit intent.",
    "Show offer": "Present a relevant promotion or offer when supported by the answer.",
}

SPECIFICITY_CHOICES: dict[str, str] = {
    "generic": "A vague or broad answer with little detail about a need or action.",
    "somewhat_specific": "A discernible preference or need, but not a narrowly defined action.",
    "highly_specific": "A narrowly defined need, preference, or intended action.",
}

SPECIFICITY_SCORES: dict[str, float] = {
    "generic": 0.2,
    "somewhat_specific": 0.6,
    "highly_specific": 1.0,
}
