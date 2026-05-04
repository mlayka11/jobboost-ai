"""Tests for internal services logic."""
import json
import pytest
from unittest.mock import MagicMock, patch
from fastapi import HTTPException

from app.services.ai_service import _lang_instruction, _parse_json_response, _chat, analyze_cv


def test_lang_instruction():
    assert _lang_instruction("en") == ""
    assert "French" in _lang_instruction("fr")
    assert "Spanish" in _lang_instruction("es")
    assert "English" in _lang_instruction("invalid")


def test_parse_json_response_clean():
    raw = '{"key": "value"}'
    assert _parse_json_response(raw) == {"key": "value"}


def test_parse_json_response_markdown():
    raw = '```json\n{"key": "value"}\n```'
    assert _parse_json_response(raw) == {"key": "value"}


def test_parse_json_response_invalid():
    raw = 'Not JSON'
    result = _parse_json_response(raw)
    assert "parse_error" in result
    assert result["raw_response"] == "Not JSON"


@patch("app.services.ai_service._get_client")
def test_chat_success(mock_get_client):
    mock_client = MagicMock()
    mock_get_client.return_value = mock_client
    mock_client.chat.complete.return_value.choices[0].message.content = '{"result": "ok"}'
    
    result = _chat("system", "user")
    assert result == '{"result": "ok"}'


@patch("app.services.ai_service._get_client")
def test_chat_rate_limit(mock_get_client):
    mock_client = MagicMock()
    mock_get_client.return_value = mock_client
    
    from mistralai import SDKError
    mock_client.chat.complete.side_effect = SDKError(message="Rate limit", status_code=429)
    
    with pytest.raises(HTTPException) as exc:
        _chat("system", "user")
    assert exc.value.status_code == 429


@patch("app.services.ai_service._chat")
def test_analyze_cv_calls_chat(mock_chat):
    mock_chat.return_value = json.dumps({
        "overall_score": 100,
        "summary": "Excellent CV.",
        "strengths": ["Clear impact"],
        "weaknesses": [],
        "structure": {"score": 100, "feedback": "Well organized."},
        "clarity": {"score": 100, "feedback": "Very clear."},
        "keywords": {"found": ["Python"], "missing": []},
        "action_items": [],
    })
    result = analyze_cv("cv text")
    assert result["overall_score"] == 100
    assert "_model" in result
    assert "_prompt_version" in result
    mock_chat.assert_called_once()
