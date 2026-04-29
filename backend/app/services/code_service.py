"""
Code execution via subprocess — no external API needed.
Python uses the local interpreter; JS needs Node.js; C++ needs clang++/g++; Java needs JDK.
"""

import logging
import os
import re
import shutil
import subprocess
import tempfile

logger = logging.getLogger(__name__)

TIMEOUT = 10  # seconds per execution


def _run(cmd: list[str], stdin: str, cwd: str | None = None) -> dict:
    try:
        result = subprocess.run(
            cmd,
            input=stdin,
            capture_output=True,
            text=True,
            timeout=TIMEOUT,
            cwd=cwd,
        )
        return {"stdout": result.stdout, "stderr": result.stderr, "code": result.returncode}
    except subprocess.TimeoutExpired:
        return {"stdout": "", "stderr": "Execution timed out (10s limit)", "code": 1}
    except FileNotFoundError:
        return {"stdout": "", "stderr": f"Runtime not found: {cmd[0]}", "code": 1}


def _python(code: str, stdin: str) -> dict:
    with tempfile.NamedTemporaryFile(suffix=".py", mode="w", delete=False) as f:
        f.write(code)
        name = f.name
    try:
        return _run(["python3", name], stdin)
    finally:
        os.unlink(name)


def _javascript(code: str, stdin: str) -> dict:
    node = shutil.which("node") or shutil.which("nodejs")
    if not node:
        return {"stdout": "", "stderr": "Node.js not found — install it to run JavaScript", "code": 1}
    with tempfile.NamedTemporaryFile(suffix=".js", mode="w", delete=False) as f:
        f.write(code)
        name = f.name
    try:
        return _run([node, name], stdin)
    finally:
        os.unlink(name)


def _java(code: str, stdin: str) -> dict:
    javac = shutil.which("javac")
    java = shutil.which("java")
    if not javac or not java:
        return {"stdout": "", "stderr": "JDK not found — install Java to run Java code", "code": 1}

    match = re.search(r'public\s+class\s+(\w+)', code)
    class_name = match.group(1) if match else "Main"

    tmpdir = tempfile.mkdtemp()
    try:
        src = os.path.join(tmpdir, f"{class_name}.java")
        with open(src, "w") as f:
            f.write(code)

        compile_res = _run([javac, src], "", cwd=tmpdir)
        if compile_res["code"] != 0:
            return {"stdout": "", "stderr": compile_res["stderr"], "code": compile_res["code"]}

        return _run([java, "-cp", tmpdir, class_name], stdin)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _cpp(code: str, stdin: str) -> dict:
    compiler = shutil.which("g++") or shutil.which("clang++")
    if not compiler:
        return {"stdout": "", "stderr": "g++ / clang++ not found — install Xcode CLI tools to run C++", "code": 1}

    tmpdir = tempfile.mkdtemp()
    try:
        src = os.path.join(tmpdir, "solution.cpp")
        out = os.path.join(tmpdir, "solution")
        with open(src, "w") as f:
            f.write(code)

        compile_res = _run([compiler, src, "-o", out, "-std=c++17", "-O2"], "", cwd=tmpdir)
        if compile_res["code"] != 0:
            return {"stdout": "", "stderr": compile_res["stderr"], "code": compile_res["code"]}

        return _run([out], stdin)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


_HANDLERS = {
    "python": _python,
    "javascript": _javascript,
    "java": _java,
    "cpp": _cpp,
}


def run_code(code: str, language: str, stdin: str = "") -> dict:
    handler = _HANDLERS.get(language)
    if not handler:
        return {"stdout": "", "stderr": f"Unsupported language: {language}", "code": 1, "language": language}
    try:
        result = handler(code, stdin)
        result["language"] = language
        return result
    except Exception as e:
        logger.error("Code execution error: %s", e)
        return {"stdout": "", "stderr": f"Execution error: {e}", "code": 1, "language": language}
