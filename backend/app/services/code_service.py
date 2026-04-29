"""
Code execution via Piston API (https://emkc.org/api/v2/piston).
Free, no API key required, supports Python, JS, Java, C++.
"""

import httpx
import logging

logger = logging.getLogger(__name__)

PISTON_URL = "https://emkc.org/api/v2/piston/execute"
TIMEOUT = 15.0

LANGUAGE_MAP = {
    "python":     {"language": "python",     "version": "3.10.0"},
    "javascript": {"language": "javascript", "version": "18.15.0"},
    "java":       {"language": "java",       "version": "15.0.2"},
    "cpp":        {"language": "c++",        "version": "10.2.0"},
}


def run_code(code: str, language: str, stdin: str = "") -> dict:
    lang_cfg = LANGUAGE_MAP.get(language)
    if not lang_cfg:
        return {"stdout": "", "stderr": f"Unsupported language: {language}", "code": 1}

    payload = {
        "language": lang_cfg["language"],
        "version": lang_cfg["version"],
        "files": [{"content": code}],
        "stdin": stdin,
        "run_timeout": 10000,
        "compile_timeout": 10000,
    }

    try:
        with httpx.Client(timeout=TIMEOUT) as client:
            resp = client.post(PISTON_URL, json=payload)
            resp.raise_for_status()
            data = resp.json()
            run = data.get("run", {})
            compile_info = data.get("compile") or {}
            return {
                "stdout": run.get("stdout", ""),
                "stderr": (compile_info.get("stderr", "") + run.get("stderr", "")).strip(),
                "code": run.get("code", 0),
                "language": language,
            }
    except httpx.TimeoutException:
        return {"stdout": "", "stderr": "Execution timed out (10s limit)", "code": 1}
    except Exception as e:
        logger.error("Code execution error: %s", e)
        return {"stdout": "", "stderr": f"Execution service unavailable: {e}", "code": 1}
