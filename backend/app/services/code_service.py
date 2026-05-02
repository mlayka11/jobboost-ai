"""
Code execution via Piston API (https://emkc.org/api/v2/piston).
User code runs in an isolated sandbox — never on this server's process.
"""

import logging

import httpx

logger = logging.getLogger(__name__)

PISTON_URL = "https://emkc.org/api/v2/piston/execute"
TIMEOUT = 15.0  # seconds

# Piston language identifiers and pinned versions
_LANG_MAP = {
    "python": ("python", "3.10.0"),
    "javascript": ("javascript", "18.15.0"),
    "java": ("java", "15.0.2"),
    "cpp": ("c++", "10.2.0"),
}


def run_code(code: str, language: str, stdin: str = "") -> dict:
    lang_entry = _LANG_MAP.get(language)
    if not lang_entry:
        return {"stdout": "", "stderr": f"Unsupported language: {language}", "code": 1, "language": language}

    piston_lang, piston_version = lang_entry
    payload = {
        "language": piston_lang,
        "version": piston_version,
        "files": [{"content": code}],
        "stdin": stdin,
    }

    try:
        resp = httpx.post(PISTON_URL, json=payload, timeout=TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        run = data.get("run", {})
        return {
            "stdout": run.get("stdout", ""),
            "stderr": run.get("stderr", ""),
            "code": run.get("code", 1),
            "language": language,
        }
    except httpx.TimeoutException:
        return {"stdout": "", "stderr": "Execution timed out", "code": 1, "language": language}
    except httpx.HTTPStatusError as e:
        logger.error("Piston API HTTP error: %s", e)
        return {"stdout": "", "stderr": "Code execution service unavailable", "code": 1, "language": language}
    except Exception as e:
        logger.error("Code execution error: %s", e)
        return {"stdout": "", "stderr": "Code execution service unavailable", "code": 1, "language": language}
