import logging
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient
from httpx import Request, Response
from openai import APIStatusError, AuthenticationError, RateLimitError
import logging

from app.main import (
    GROQ_SCHEMA_KEYS,
    GROQ_RESPONSE_SCHEMA,
    MAX_COMPLETION_TOKENS,
    LearningAssistantResponse,
    LearningAssistantRequest,
    app,
    get_groq_client,
    _log_provider_error,
)

client = TestClient(app)

PROFILE = {
    "career_goal": "Web Developer",
    "experience_level": "Beginner",
    "existing_skills": ["HTML & CSS"],
    "skill_ratings": {"html-css": "partial"},
    "missing_skills": ["JavaScript", "Git"],
    "weekly_availability": "2–4 hours",
    "learning_preference": "Projects",
    "completed_learning_tasks": ["Build a semantic HTML profile page"],
}


def valid_ai_response():
    return LearningAssistantResponse.model_validate(
        {
            "analysis_summary": "Build JavaScript foundations next.",
            "skill_gaps": [
                {
                    "skill": "JavaScript",
                    "status": "strong",
                    "priority": "high",
                    "why_it_matters": "It powers interactive web behavior.",
                    "recommended_action": "Practice DOM events in a small page.",
                    "resources": [
                        {
                            "resource_type": "official_documentation",
                            "title": "MDN JavaScript guide",
                            "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting",
                            "description": "Study the JavaScript language and browser scripting.",
                        },
                        {
                            "resource_type": "youtube_search",
                            "title": "JavaScript tutorials",
                            "url": "https://www.youtube.com/watch?v=not-a-specific-video",
                            "description": "Search for beginner tutorials.",
                        },
                    ],
                }
            ],
            "recommended_next_skills": ["JavaScript", "Git"],
            "weekly_schedule": [
                {
                    "week": 1,
                    "objective": "Practice JavaScript foundations.",
                    "planned_hours": 3,
                    "tasks": [
                        {
                            "skill": "JavaScript",
                            "title": "Practice basic interactions",
                            "objective": "Build and test a small interactive page.",
                            "estimated_hours": 2,
                            "resources": [
                                {
                                    "resource_type": "practice_platform",
                                    "title": "Untrusted resource",
                                    "url": "https://example.invalid/course",
                                    "description": "Practice basic scripting.",
                                }
                            ],
                        }
                    ],
                }
            ],
            "guidance": ["Keep each practice session short and focused."],
        }
    )


class FakeOpenAIClient:
    def __init__(self, parsed_response):
        message = SimpleNamespace(
            refusal=None,
            content=parsed_response.model_dump_json(),
        )
        completion = SimpleNamespace(choices=[SimpleNamespace(message=message)])
        self.chat = SimpleNamespace(
            completions=SimpleNamespace(create=Mock(return_value=completion))
        )


@pytest.fixture(autouse=True)
def clear_dependency_overrides(monkeypatch):
    app.dependency_overrides.clear()
    monkeypatch.setenv("GROQ_API_KEY", "test-key-not-a-real-secret")
    yield
    app.dependency_overrides.clear()


def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_missing_groq_api_key_returns_configuration_error_without_provider_call(
    monkeypatch,
):
    monkeypatch.delenv("GROQ_API_KEY")

    response = client.post("/api/learning-assistant", json=PROFILE)

    assert response.status_code == 503
    assert "GROQ_API_KEY" in response.json()["detail"]


def test_groq_client_uses_groq_base_url_and_server_side_key(monkeypatch):
    captured = {}
    fake_instance = object()

    def fake_openai(**kwargs):
        captured.update(kwargs)
        return fake_instance

    monkeypatch.setenv("GROQ_API_KEY", "test-key-not-a-real-secret")
    monkeypatch.setattr("app.main.OpenAI", fake_openai)

    result = get_groq_client()

    assert result is fake_instance
    assert captured["base_url"] == "https://api.groq.com/openai/v1"
    assert captured["api_key"] == "test-key-not-a-real-secret"


def test_generates_structured_response_and_sanitizes_resource_urls(monkeypatch):
    monkeypatch.setenv("GROQ_MODEL", "test-model")
    fake_client = FakeOpenAIClient(valid_ai_response())
    app.dependency_overrides[get_groq_client] = lambda: fake_client

    response = client.post("/api/learning-assistant", json=PROFILE)
    result = response.json()

    assert response.status_code == 200
    assert set(result) == {
        "analysis_summary",
        "skill_gaps",
        "recommended_next_skills",
        "weekly_schedule",
        "guidance",
    }
    assert result["analysis_summary"] == "Build JavaScript foundations next."
    assert result["skill_gaps"][0]["status"] == "missing"
    assert result["weekly_schedule"][0]["planned_hours"] == 3
    assert result["weekly_schedule"][0]["tasks"]
    assert (
        result["skill_gaps"][0]["resources"][1]["url"]
        == "https://www.youtube.com/results?search_query=JavaScript+tutorial"
    )
    assert (
        result["weekly_schedule"][0]["tasks"][0]["resources"][0]["url"]
        .startswith("https://www.youtube.com/results?search_query=")
    )
    assert (
        fake_client.chat.completions.create.call_args.kwargs["model"] == "test-model"
    )
    call_args = fake_client.chat.completions.create.call_args.kwargs
    assert call_args["max_completion_tokens"] == MAX_COMPLETION_TOKENS
    assert MAX_COMPLETION_TOKENS == 8192
    assert call_args["response_format"]["json_schema"]["strict"] is True

    def assert_groq_compatible_schema(node):
        if isinstance(node, dict):
            assert set(node).issubset(GROQ_SCHEMA_KEYS)
            if node.get("type") == "object":
                assert node.get("additionalProperties") is False
                assert set(node["required"]) == set(node["properties"])
            for key, value in node.items():
                if key == "properties":
                    for property_schema in value.values():
                        assert_groq_compatible_schema(property_schema)
                else:
                    assert_groq_compatible_schema(value)
        elif isinstance(node, list):
            for value in node:
                assert_groq_compatible_schema(value)

    assert call_args["response_format"]["json_schema"]["schema"] == GROQ_RESPONSE_SCHEMA
    assert_groq_compatible_schema(GROQ_RESPONSE_SCHEMA)


def test_uses_groq_default_model_when_not_configured(monkeypatch):
    monkeypatch.delenv("GROQ_MODEL", raising=False)
    fake_client = FakeOpenAIClient(valid_ai_response())
    app.dependency_overrides[get_groq_client] = lambda: fake_client

    response = client.post("/api/learning-assistant", json=PROFILE)

    assert response.status_code == 200
    assert (
        fake_client.chat.completions.create.call_args.kwargs["model"]
        == "openai/gpt-oss-120b"
    )


def test_rejects_ai_schedule_over_weekly_time_limit():
    oversized = valid_ai_response().model_copy(
        update={
            "weekly_schedule": [
                valid_ai_response().weekly_schedule[0].model_copy(
                    update={"planned_hours": 5}
                )
            ]
        }
    )
    app.dependency_overrides[get_groq_client] = lambda: FakeOpenAIClient(
        oversized
    )

    response = client.post("/api/learning-assistant", json=PROFILE)

    assert response.status_code == 502
    assert "exceeded" in response.json()["detail"]


@pytest.mark.parametrize(
    (
        "error_type",
        "status_code",
        "expected_status",
        "expected_detail",
        "provider_message",
        "provider_code",
    ),
    [
        (
            AuthenticationError,
            401,
            502,
            "Groq authentication failed.",
            "Invalid Groq API key.",
            "authentication_error",
        ),
        (
            RateLimitError,
            429,
            429,
            "Groq rate limit reached.",
            "Rate limit exceeded.",
            "rate_limit_exceeded",
        ),
        (
            APIStatusError,
            400,
            502,
            "Groq rejected the learning-assistant request.",
            "Invalid JSON schema: $ref is unsupported in strict mode.",
            "invalid_json_schema",
        ),
        (
            APIStatusError,
            400,
            502,
            "Groq rejected the learning-assistant request.",
            "max completion tokens reached before generating a valid document. Required field missing due to truncation: weekly_schedule.",
            "json_validate_failed",
        ),
        (
            APIStatusError,
            503,
            503,
            "Groq is temporarily unavailable.",
            "Service unavailable.",
            "service_unavailable",
        ),
    ],
)
def test_provider_errors_are_safe_and_actionable(
    error_type,
    status_code,
    expected_status,
    expected_detail,
    provider_message,
    provider_code,
    caplog,
):
    error_response = Response(
        status_code,
        request=Request("POST", "https://api.groq.com/openai/v1/chat/completions"),
    )
    provider_error = error_type(
        provider_message,
        response=error_response,
        body={
            "error": {
                "message": provider_message,
                "code": provider_code,
            }
        },
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=Mock(side_effect=provider_error))
        )
    )
    app.dependency_overrides[get_groq_client] = lambda: fake_client

    with caplog.at_level(logging.ERROR, logger="app.main"):
        response = client.post("/api/learning-assistant", json=PROFILE)

    assert response.status_code == expected_status
    assert expected_detail in response.json()["detail"]
    assert "provider error" not in response.json()["detail"]
    assert "test-key-not-a-real-secret" not in response.text
    assert "test-key-not-a-real-secret" not in caplog.text
    if status_code == 400:
        assert provider_message in caplog.text
        assert provider_code in caplog.text


def test_provider_error_logging_redacts_student_data_and_api_key(caplog):
    error_response = Response(
        400,
        request=Request("POST", "https://api.groq.com/openai/v1/chat/completions"),
    )
    provider_error = APIStatusError(
        "provider error",
        response=error_response,
        body={
            "error": {
                "message": "Invalid schema for JavaScript with test-key-not-a-real-secret.",
                "code": "invalid_json_schema",
            }
        },
    )
    student = LearningAssistantRequest.model_validate(PROFILE)

    with caplog.at_level(logging.ERROR, logger="app.main"):
        _log_provider_error(provider_error, student)

    assert "Invalid schema for [REDACTED] with [REDACTED]." in caplog.text
    assert "invalid_json_schema" in caplog.text
    assert "JavaScript" not in caplog.text
    assert "test-key-not-a-real-secret" not in caplog.text


def test_rejects_invalid_profile_values_before_calling_openai():
    invalid_profile = {**PROFILE, "experience_level": "Expert"}

    response = client.post("/api/learning-assistant", json=invalid_profile)

    assert response.status_code == 422


def test_cors_allows_vite_development_origin():
    response = client.options(
        "/api/learning-assistant",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
