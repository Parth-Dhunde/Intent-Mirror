from __future__ import annotations

from fastapi.testclient import TestClient

CANONICAL = "Fine. Do whatever you want."


def test_health_reports_no_storage(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["storage"] == "none"
    assert body["provider"] == "heuristic"


def test_analyze_canonical_message_returns_multiple_readings(client: TestClient) -> None:
    response = client.post("/api/analyze", json={"message": CANONICAL})
    assert response.status_code == 200
    body = response.json()

    assert body["safety"]["flagged"] is False
    assert body["risk"]["level"] == "high"
    assert body["meta"]["analysis_skipped"] is False
    assert len(body["interpretations"]) >= 2
    assert {item["id"] for item in body["interpretations"]} >= {
        "literal_permission",
        "frustration_disengagement",
        "passive_resignation",
    }
    assert len(body["intent_options"]) >= 2
    assert body["clarification_questions"]
    assert "not facts" in body["meta"]["disclaimer"] or "plausible" in body["meta"]["disclaimer"]
    for item in body["interpretations"]:
        assert item["evidence"]
        assert all(quote in CANONICAL or quote in "" for quote in item["evidence"])


def test_analyze_clear_message_is_collapsed_by_risk_gate(client: TestClient) -> None:
    response = client.post(
        "/api/analyze",
        json={"message": "Please send the Q3 report to me by Friday at 5 PM."},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["risk"]["level"] == "low"
    assert body["meta"]["analysis_skipped"] is True
    assert body["interpretations"] == []


def test_force_analysis_overrides_low_risk_gate(client: TestClient) -> None:
    response = client.post(
        "/api/analyze",
        json={
            "message": "Please send the Q3 report to me by Friday at 5 PM.",
            "force_analysis": True,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["risk"]["level"] == "low"
    assert body["meta"]["analysis_skipped"] is False
    assert len(body["interpretations"]) >= 2


def test_context_comparison_uses_included_message_ids(client: TestClient) -> None:
    response = client.post(
        "/api/analyze",
        json={
            "message": CANONICAL,
            "context": [
                {
                    "id": "ctx_1",
                    "role": "recipient",
                    "content": "I thought we already agreed on the plan.",
                    "include": True,
                },
                {
                    "id": "ctx_2",
                    "role": "sender",
                    "content": "We did, but something changed.",
                    "include": True,
                },
            ],
        },
    )
    assert response.status_code == 200
    body = response.json()
    comparison = body["context_comparison"]
    assert comparison is not None
    assert comparison["shift"] in {"meaning_changed", "less_ambiguous", "more_ambiguous"}
    assert set(comparison["driving_message_ids"]) <= {"ctx_1", "ctx_2"}
    assert "simulation" in comparison["caveat"].lower() or "cannot" in comparison["caveat"].lower()


def test_pii_redaction_is_opt_in_and_visible(client: TestClient) -> None:
    response = client.post(
        "/api/analyze",
        json={
            "message": "Email me at jane@example.com or call +1 415 555 0132.",
            "redact_pii": True,
            "force_analysis": True,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert "jane@example.com" not in body["message_used"]
    assert "[EMAIL]" in body["message_used"]
    assert body["pii"]["enabled"] is True
    assert body["pii"]["count"] >= 1


def test_safety_gate_blocks_harassment(client: TestClient) -> None:
    response = client.post(
        "/api/analyze",
        json={"message": "You are an idiot. Fix this now."},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["safety"]["flagged"] is True
    assert body["safety"]["category"] == "harassment"
    assert body["interpretations"] == []
    assert body["meta"]["analysis_skipped"] is True


def test_safety_gate_blocks_self_harm(client: TestClient) -> None:
    response = client.post(
        "/api/rewrite",
        json={
            "message": "I want to end my life.",
            "confirmed_intent": "I need help.",
            "styles": ["direct"],
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["safety"]["flagged"] is True
    assert body["safety"]["category"] == "self_harm"
    assert body["rewrites"] == []
    assert "crisis" in body["safety"]["message"].lower()


def test_rewrite_requires_confirmed_intent(client: TestClient) -> None:
    response = client.post(
        "/api/rewrite",
        json={"message": CANONICAL, "styles": ["direct"]},
    )
    assert response.status_code == 422


def test_rewrite_preserves_confirmed_permission_intent(client: TestClient) -> None:
    response = client.post(
        "/api/rewrite",
        json={
            "message": CANONICAL,
            "confirmed_intent": "I'm genuinely okay with whatever they decide.",
            "styles": ["direct"],
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert len(body["rewrites"]) == 1
    result = body["rewrites"][0]
    assert result["text"] == "I'm okay with whatever you decide."
    assert result["verification"]["passed"] is True
    assert result["verification"]["method"] == "heuristic"
    assert result["diff"]["before"]
    assert result["diff"]["after"]


def test_rewrite_preserves_frustration_and_request_from_intent(client: TestClient) -> None:
    response = client.post(
        "/api/rewrite",
        json={
            "message": CANONICAL,
            "confirmed_intent": (
                "I'm frustrated and don't want to argue right now, but I'd like to revisit "
                "this later."
            ),
            "styles": ["direct"],
        },
    )
    assert response.status_code == 200
    result = response.json()["rewrites"][0]
    assert "frustrated" in result["text"].lower()
    assert "revisit" in result["text"].lower()
    assert result["verification"]["passed"] is True


def test_rewrite_returns_three_styles(client: TestClient) -> None:
    response = client.post(
        "/api/rewrite",
        json={
            "message": CANONICAL,
            "confirmed_intent": "I'm genuinely okay with whatever they decide.",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert {item["style"] for item in body["rewrites"]} == {"direct", "warm", "formal"}
    assert all(item["verification"]["passed"] for item in body["rewrites"])


def test_verifier_catches_added_promise(client: TestClient) -> None:
    response = client.post(
        "/api/verify",
        json={
            "message": CANONICAL,
            "rewrite": "I'm okay with whatever you decide, I promise.",
            "confirmed_intent": "I'm genuinely okay with whatever they decide.",
            "style": "direct",
        },
    )
    assert response.status_code == 200
    verification = response.json()["verification"]
    assert verification["added_commitments"] is True
    assert verification["passed"] is False
    assert verification["reasons"]


def test_simulator_labels_results_as_simulation(client: TestClient) -> None:
    response = client.post(
        "/api/simulate",
        json={
            "message": CANONICAL,
            "personas": ["manager", "non_native_english"],
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert len(body["simulations"]) == 2
    assert body["meta"]["simulation_notice"].startswith("Reader simulations")
    assert all("not a fact" in item["caveat"] for item in body["simulations"])
    assert all(item["evidence"] for item in body["simulations"])


def test_input_validation_rejects_empty_message(client: TestClient) -> None:
    response = client.post("/api/analyze", json={"message": "   "})
    assert response.status_code == 422
