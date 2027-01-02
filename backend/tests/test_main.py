import json
import logging
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient
from httpx import Request, Response
from openai import APIStatusError, AuthenticationError, RateLimitError

from app.main import (
    GROQ_SCHEMA_KEYS,
    GROQ_RESPONSE_SCHEMA,
    MAX_COMPLETION_TOKENS,
    LearningAssistantResponse,
    LearningAssistantRequest,
    ResumeAssessment,
    app,
    get_groq_client,
    get_optional_groq_client,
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
    app.dependency_overrides[get_optional_groq_client] = lambda: None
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


def test_resume_intelligence_extracts_text_from_pdf(monkeypatch):
    class FakePdfReader:
        def __init__(self, _file):
            self.pages = [
                SimpleNamespace(
                    extract_text=lambda: (
                        "Education\nBachelor of Science\nExperience\n"
                        "Data Analyst\nProjects\nPython SQL project"
                    )
                )
            ]

    monkeypatch.setattr("app.main.PdfReader", FakePdfReader)

    response = client.post(
        "/api/resume/intelligence",
        files={"resume": ("candidate.pdf", b"pdf fixture bytes", "application/pdf")},
    )

    assert response.status_code == 200
    result = response.json()
    assert "Python" in result["skills"]
    assert "SQL" in result["skills"]
    assert result["education"]
    assert result["experience"]
    assert result["projects"]


def resume_text():
    return (
        "Education\nBachelor of Technology, Computer Science\n"
        "Experience\nSoftware Engineering Intern\n"
        "Projects\nBuilt a React dashboard with Python and SQL\n"
        "Skills: JavaScript, Git, Machine Learning"
    )


def valid_resume_assessment():
    return ResumeAssessment.model_validate(
        {
            "quality_score": 74,
            "score_explanation": "Relevant projects and skills are present, but outcomes need clearer evidence.",
            "readability_assessment": "The extracted text has readable section labels.",
            "limitations": ["Visual layout was not assessed."],
            "strengths": [
                {
                    "title": "Relevant project experience",
                    "detail": "The resume describes a React project.",
                    "priority": "high",
                }
            ],
            "improvements": [
                {
                    "title": "Add verified project outcomes",
                    "detail": "Add a real metric where available.",
                    "priority": "high",
                }
            ],
            "bullet_rewrites": [
                {
                    "original": "Built a React dashboard with Python and SQL",
                    "suggested": "Built [specific dashboard feature] using React, Python, and SQL, resulting in [verified outcome].",
                    "note": "Replace bracketed content with facts you can verify.",
                }
            ],
            "learning_recommendations": [
                {
                    "skill": "JavaScript",
                    "priority": "high",
                    "why_it_matters": "It is a core skill in this career map.",
                    "suggested_action": "Build a small interactive page.",
                }
            ],
            "next_steps": ["Add a verified result to one project bullet."],
        }
    )


def test_resume_assessment_fallback_is_actionable_and_uses_profile_skill_gaps():
    response = client.post(
        "/api/resume/intelligence",
        data={
            "student_context": json.dumps(
                {
                    "career_goal": "Web Developer",
                    "experience_level": "Beginner",
                    "existing_skills": ["Python"],
                    "skill_gaps": [
                        {
                            "skill": "JavaScript",
                            "status": "missing",
                            "priority": "high",
                            "why": "It adds behavior to web applications.",
                        }
                    ],
                }
            )
        },
        files={"resume": ("resume.txt", resume_text(), "text/plain")},
    )

    assert response.status_code == 200
    result = response.json()
    assert result["analysis_source"] == "local_fallback"
    assert 0 <= result["assessment"]["quality_score"] <= 100
    assert result["assessment"]["strengths"]
    assert result["assessment"]["improvements"]
    assert result["assessment"]["bullet_rewrites"][0]["original"]
    assert "[verified outcome" in result["assessment"]["bullet_rewrites"][0]["suggested"]
    assert result["assessment"]["learning_recommendations"][0]["skill"] == "JavaScript"
    assert result["opportunities"]
    assert all("verified" in item["verification_note"].lower() for item in result["opportunities"])
    assert any("visual" in limitation.lower() for limitation in result["assessment"]["limitations"])


def test_resume_uses_mocked_groq_review_and_retains_all_required_sections():
    assessment = valid_resume_assessment()
    message = SimpleNamespace(content=assessment.model_dump_json())
    completion = SimpleNamespace(
        choices=[SimpleNamespace(message=message, finish_reason="stop")]
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=Mock(return_value=completion))
        )
    )
    app.dependency_overrides[get_optional_groq_client] = lambda: fake_client

    response = client.post(
        "/api/resume/intelligence",
        data={
            "student_context": json.dumps(
                {
                    "career_goal": "Web Developer",
                    "experience_level": "Beginner",
                    "skill_gaps": [
                        {
                            "skill": "JavaScript",
                            "status": "missing",
                            "priority": "high",
                            "why": "Core web skill.",
                        }
                    ],
                }
            )
        },
        files={"resume": ("resume.txt", resume_text(), "text/plain")},
    )

    assert response.status_code == 200
    result = response.json()
    assert result["analysis_source"] == "groq"
    assert result["assessment"]["quality_score"] == 74
    assert result["education"]
    assert result["experience"]
    assert result["projects"]
    assert result["certifications"] == []
    assert result["opportunities"]
    call = fake_client.chat.completions.create.call_args.kwargs
    assert call["model"] == "openai/gpt-oss-120b"
    assert call["response_format"]["json_schema"]["strict"] is True
    schema = call["response_format"]["json_schema"]["schema"]
    assert set(schema["required"]) == set(schema["properties"])
    assert "resume_text" in json.loads(call["messages"][0]["content"])


def post_resume_with_groq_content(content):
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(
                create=Mock(
                    return_value=SimpleNamespace(
                        choices=[
                            SimpleNamespace(
                                message=SimpleNamespace(content=content),
                                finish_reason="stop",
                            )
                        ]
                    )
                )
            )
        )
    )
    app.dependency_overrides[get_optional_groq_client] = lambda: fake_client
    response = client.post(
        "/api/resume/intelligence",
        files={"resume": ("resume.txt", resume_text(), "text/plain")},
    )
    return response, fake_client


def test_resume_groq_response_defaults_missing_optional_fields():
    response, _ = post_resume_with_groq_content(json.dumps({"quality_score": 61}))

    assert response.status_code == 200
    result = response.json()
    assert result["analysis_source"] == "groq"
    assert result["assessment"]["quality_score"] == 61
    assert result["assessment"]["strengths"] == []
    assert result["assessment"]["improvements"] == []
    assert result["assessment"]["bullet_rewrites"] == []
    assert result["assessment"]["learning_recommendations"] == []
    assert result["assessment"]["next_steps"] == []
    assert result["assessment"]["limitations"]
    assert result["assessment"]["score_explanation"]
    assert result["assessment"]["readability_assessment"]
    assert result["opportunities"]


def test_resume_groq_missing_required_field_uses_complete_local_fallback():
    response, _ = post_resume_with_groq_content(
        json.dumps({"score_explanation": "A score was omitted."})
    )

    assert response.status_code == 200
    result = response.json()
    assert result["analysis_source"] == "local_fallback"
    assert 0 <= result["assessment"]["quality_score"] <= 100
    assert result["assessment"]["score_explanation"]
    assert result["assessment"]["readability_assessment"]
    assert result["assessment"]["next_steps"]


def test_resume_groq_extracts_fenced_json_and_falls_back_on_malformed_json():
    complete_json = valid_resume_assessment().model_dump_json()
    fenced_response, _ = post_resume_with_groq_content(
        f"Assessment follows:\n```json\n{complete_json}\n```"
    )
    malformed_response, _ = post_resume_with_groq_content(
        '{"quality_score": 75, "strengths": [ broken json'
    )

    assert fenced_response.status_code == 200
    assert fenced_response.json()["analysis_source"] == "groq"
    assert fenced_response.json()["assessment"]["quality_score"] == 74
    assert malformed_response.status_code == 200
    assert malformed_response.json()["analysis_source"] == "local_fallback"
    assert malformed_response.json()["assessment"]["next_steps"]


def test_resume_falls_back_when_groq_is_unavailable_without_logging_resume_text(
    caplog,
):
    sensitive_text = resume_text() + "\nPrivate token phrase"
    provider_error = APIStatusError(
        "provider failure",
        response=Response(
            503,
            request=Request("POST", "https://api.groq.com/openai/v1/chat/completions"),
        ),
        body={"error": {"message": "failed on Private token phrase", "code": "unavailable"}},
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=Mock(side_effect=provider_error))
        )
    )
    app.dependency_overrides[get_optional_groq_client] = lambda: fake_client

    with caplog.at_level(logging.ERROR, logger="app.main"):
        response = client.post(
            "/api/resume/intelligence",
            files={"resume": ("resume.txt", sensitive_text, "text/plain")},
        )

    assert response.status_code == 200
    assert response.json()["analysis_source"] == "local_fallback"
    assert "Private token phrase" not in caplog.text
    assert "server-test-key" not in caplog.text


@pytest.mark.parametrize(
    ("filename", "content_type", "content", "expected_status"),
    [
        ("resume.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", b"docx", 415),
        ("empty.txt", "text/plain", b"x", 422),
    ],
)
def test_resume_rejects_invalid_or_unreadable_uploads(
    filename,
    content_type,
    content,
    expected_status,
):
    response = client.post(
        "/api/resume/intelligence",
        files={"resume": (filename, content, content_type)},
    )

    assert response.status_code == expected_status


def test_resume_rejects_uploads_over_size_limit():
    response = client.post(
        "/api/resume/intelligence",
        files={"resume": ("resume.txt", b"x" * (5 * 1024 * 1024 + 1), "text/plain")},
    )

    assert response.status_code == 413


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


def test_resume_intelligence_extracts_text_resume_skills_and_sections():
    resume_text = (
        "Education\nBachelor of Technology, Computer Science\n"
        "Experience\nSoftware Engineering Intern\n"
        "Projects\nBuilt a React dashboard with Python and SQL\n"
        "Skills: JavaScript, Git, Machine Learning"
    )

    response = client.post(
        "/api/resume/intelligence",
        files={
            "resume": (
                "resume.txt",
                resume_text,
                "text/plain",
            )
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert "Python" in result["skills"]
    assert "JavaScript" in result["skills"]
    assert "Git" in result["skills"]
    assert "React" in result["skills"]
    assert "SQL" in result["skills"]
    assert result["education"]
    assert result["experience"]
    assert result["projects"]


def test_resume_intelligence_rejects_empty_resume():
    response = client.post(
        "/api/resume/intelligence",
        files={"resume": ("empty.txt", "x", "text/plain")},
    )

    assert response.status_code == 422


def test_mentor_returns_groq_response_without_fake_fallback():
    fake_content = "Start with Python fundamentals, then build one small data task."
    completion = SimpleNamespace(
        choices=[
            SimpleNamespace(
                message=SimpleNamespace(content=fake_content),
                finish_reason="stop",
            )
        ]
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=Mock(return_value=completion))
        )
    )
    app.dependency_overrides[get_groq_client] = lambda: fake_client

    response = client.post(
        "/api/mentor",
        json={
            "question": "What should I study next?",
            "student_context": {
                "career_goal": "AI/ML Engineer",
                "experience_level": "Beginner",
                "weekly_availability": "2–4 hours",
            },
            "history": [],
        },
    )

    assert response.status_code == 200
    assert response.json()["answer"] == fake_content
    assert response.json()["suggested_topics"]
    call = fake_client.chat.completions.create.call_args.kwargs
    assert call["model"] == "openai/gpt-oss-120b"
    assert call["max_completion_tokens"] == 4096
    assert call["reasoning_effort"] == "low"
    assert call["messages"][0]["role"] == "user"
    assert call["messages"][-1] == {
        "role": "user",
        "content": "What should I study next?",
    }
    instructions = json.loads(call["messages"][0]["content"])["instructions"].lower()
    assert "numbered lists" in instructions
    assert "practice question" in instructions
    assert "explain differently" in instructions
    assert "do not repeat earlier explanations" in instructions
    assert "never use markdown tables" in instructions
    assert "html tags" in instructions
    assert "5-7 main points" in instructions
    assert "do not generate a complete study plan unless asked" in instructions


def test_mentor_keeps_follow_up_history_and_specialization_context():
    completion = SimpleNamespace(
        choices=[
            SimpleNamespace(
                message=SimpleNamespace(content="## Simpler example\n1. A callback runs later."),
                finish_reason="stop",
            )
        ]
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=Mock(return_value=completion))
        )
    )
    app.dependency_overrides[get_groq_client] = lambda: fake_client

    response = client.post(
        "/api/mentor",
        json={
            "question": "Can you make that callback example smaller?",
            "student_context": {
                "career_goal": "Web Developer",
                "experience_level": "Beginner",
                "current_subtopic": "JavaScript callbacks",
            },
            "history": [
                {"role": "user", "content": "Explain callbacks simply."},
                {"role": "assistant", "content": "A callback is a function passed to another function."},
            ],
        },
    )

    assert response.status_code == 200
    messages = fake_client.chat.completions.create.call_args.kwargs["messages"]
    assert messages[-3:] == [
        {"role": "user", "content": "Explain callbacks simply."},
        {"role": "assistant", "content": "A callback is a function passed to another function."},
        {"role": "user", "content": "Can you make that callback example smaller?"},
    ]
    mentor_context = json.loads(messages[0]["content"])
    assert mentor_context["student_context"]["current_subtopic"] == "JavaScript callbacks"


@pytest.mark.parametrize(
    ("error_type", "status_code", "expected_status", "expected_detail"),
    [
        (RateLimitError, 429, 429, "Groq rate limit reached."),
        (
            APIStatusError,
            503,
            503,
            "Groq is temporarily unavailable.",
        ),
    ],
)
def test_mentor_maps_groq_provider_errors_safely(
    error_type,
    status_code,
    expected_status,
    expected_detail,
    caplog,
):
    provider_error = error_type(
        "Private context test text",
        response=Response(
            status_code,
            request=Request(
                "POST",
                "https://api.groq.com/openai/v1/chat/completions",
            ),
        ),
        body={"error": {"message": "Provider error", "code": "test_error"}},
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=Mock(side_effect=provider_error))
        )
    )
    app.dependency_overrides[get_groq_client] = lambda: fake_client

    with caplog.at_level(logging.ERROR, logger="app.main"):
        response = client.post(
            "/api/mentor",
            json={
                "question": "What should I learn after Python?",
                "student_context": {
                    "career_goal": "Private context test text",
                    "experience_level": "non-standard level",
                },
            },
        )

    assert response.status_code == expected_status
    assert expected_detail in response.json()["detail"]
    assert "Private context test text" not in caplog.text
