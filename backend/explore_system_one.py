import argparse
import csv
import json
from pathlib import Path
import sys
from typing import Any

from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from typesafe_sdk import TypeSafeClient

from backend.main import (
    ATTRIBUTE_DICTIONARY,
    EVIDENCE_SCORES,
    SYSTEM_ONE_ENDPOINT,
    SYSTEM_ONE_MODEL,
    SYSTEM_ONE_TIMEOUT_SECONDS,
    SYSTEM_ONE_TOKEN_SCOPE,
    QuestionAnswer,
    SemanticAttribute,
    system_one_questions,
)

ROOT = Path(__file__).resolve().parents[1]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Inspect raw System One choices and confidence for CSV answers."
    )
    parser.add_argument(
        "--csv",
        type=Path,
        default=ROOT / "public" / "question_answer_input.csv",
        help="Input CSV (default: public/question_answer_input.csv).",
    )
    parser.add_argument(
        "--limit",
        type=int,
        help="Optionally evaluate only the first N rows.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT / "data" / "examples" / "system_one_exploration_output.json",
        help="JSON output file (default: data/examples/system_one_exploration_output.json).",
    )
    return parser.parse_args()


def load_answers(csv_path: Path, limit: int | None) -> list[QuestionAnswer]:
    with csv_path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        expected_headers = {"question_id", "question", "answer_id", "answer"}
        if reader.fieldnames is None or set(reader.fieldnames) != expected_headers:
            raise ValueError(
                "CSV must have exactly these columns: "
                "question_id, question, answer_id, answer."
            )
        rows = list(reader)

    if limit is not None:
        if limit < 1:
            raise ValueError("--limit must be at least 1.")
        rows = rows[:limit]
    if not rows:
        raise ValueError("CSV contains no answer rows to evaluate.")

    answers: list[QuestionAnswer] = []
    for row_number, row in enumerate(rows, start=2):
        if None in row or any(not (row.get(field) or "").strip() for field in expected_headers):
            raise ValueError(f"CSV row {row_number} has missing or extra fields.")
        answers.append(QuestionAnswer.model_validate({
            field: row[field].strip() for field in expected_headers
        }))

    answer_ids = [answer.answer_id for answer in answers]
    if len(answer_ids) != len(set(answer_ids)):
        raise ValueError("CSV contains duplicate answer_id values.")
    return answers


def run(answers: list[QuestionAnswer]) -> list[dict[str, Any]]:
    attributes = [
        SemanticAttribute.model_validate(item) for item in ATTRIBUTE_DICTIONARY
    ]
    questions, attribute_keys = system_one_questions(attributes)
    results: list[dict[str, Any]] = []

    with DefaultAzureCredential() as credential:
        token_provider = get_bearer_token_provider(
            credential, SYSTEM_ONE_TOKEN_SCOPE
        )
        with TypeSafeClient(
            api_key=token_provider(),
            base_url=SYSTEM_ONE_ENDPOINT,
            model=SYSTEM_ONE_MODEL,
            timeout=SYSTEM_ONE_TIMEOUT_SECONDS,
        ) as client:
            for answer in answers:
                result = client.system_one(
                    state={"question": answer.question, "answer": answer.answer},
                    questions=questions,
                )
                missing_choices = set(questions).difference(result.choices)
                if missing_choices:
                    raise RuntimeError(
                        f"System One returned an incomplete response for "
                        f"{answer.answer_id}: {sorted(missing_choices)}"
                    )

                choices = []
                for key in questions:
                    selected = result.choices[key]
                    choice: dict[str, Any] = {
                        "field": key,
                        "selected_choice": selected.choice,
                        "confidence": selected.confidence,
                    }
                    if key in attribute_keys:
                        choice["attribute_name"] = attribute_keys[key].attribute_name
                        choice["signed_score"] = EVIDENCE_SCORES.get(selected.choice)
                    choices.append(choice)

                results.append({
                    "answer_id": answer.answer_id,
                    "model": SYSTEM_ONE_MODEL,
                    "question": answer.question,
                    "answer": answer.answer,
                    "choices": choices,
                })
    return results


def main() -> None:
    args = parse_args()
    answers = load_answers(args.csv, args.limit)
    output = run(answers)
    serialized = json.dumps(output, indent=2, ensure_ascii=False) + "\n"
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(serialized, encoding="utf-8")
    print(serialized, end="")
    print(f"Saved JSON output to {args.output}", file=sys.stderr)


if __name__ == "__main__":
    main()
