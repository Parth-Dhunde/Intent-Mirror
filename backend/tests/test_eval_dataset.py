from __future__ import annotations

from scripts.seed_eval_dataset import generate_records


def test_seed_dataset_has_200_unique_records() -> None:
    records = generate_records(200)
    assert len(records) == 200
    assert len({record["id"] for record in records}) == 200
    assert {record["domain"] for record in records} == {"workplace", "support", "personal"}


def test_seed_records_have_labels_and_context_controls() -> None:
    records = generate_records(200)
    for record in records:
        assert record["message"]
        assert record["intended_meaning"]
        assert record["expected_risk"] in {"low", "medium", "high"}
        assert isinstance(record["context"], list)
        for message in record["context"]:
            assert message["role"] in {"sender", "recipient", "other"}
            assert message["include"] is True
        assert set(record["labels"]) == {
            "interpretation_plausibility",
            "interpretation_coverage",
            "meaning_preservation",
            "clarity_improvement",
        }


def test_seed_dataset_is_deterministic() -> None:
    first = generate_records(200)
    second = generate_records(200)
    assert first == second
