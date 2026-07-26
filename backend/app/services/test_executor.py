import asyncio
import os
import re
import shutil
import tempfile
import uuid
from typing import Any, Dict


class TestExecutorService:
    """Service to execute AI-generated (or user-supplied) test suites in an
    isolated temp workspace across 9 supported programming languages.

    Each `_run_<language>` method writes the source/test files to disk using
    the toolchain's expected project layout, invokes the language's native
    test runner as a subprocess, and parses pass/fail counts from its output.
    Missing toolchains (e.g. `go`, `dotnet`, `phpunit` not installed) are
    reported as a clean "error" status instead of crashing the request.
    """

    SUPPORTED_LANGUAGES = ["python", "java", "javascript", "typescript", "c", "cpp", "csharp", "php", "go"]
    EXECUTION_TIMEOUT_SECONDS = 120

    async def execute_tests(self, language: str, test_code: str, source_code: str = "") -> Dict[str, Any]:
        """Executes test suites across Python, Java, JS, TS, C, C++, C#, PHP, or Go."""
        lang = language.lower().strip()
        if lang not in self.SUPPORTED_LANGUAGES:
            raise ValueError(f"Unsupported language '{language}'. Supported: {self.SUPPORTED_LANGUAGES}")

        workspace = tempfile.mkdtemp(prefix=f"testrun_{uuid.uuid4().hex[:8]}_")
        try:
            handler = {
                "python": self._run_python,
                "java": self._run_java,
                "javascript": self._run_node,
                "typescript": self._run_node,
                "c": self._run_c_cpp,
                "cpp": self._run_c_cpp,
                "csharp": self._run_dotnet,
                "php": self._run_php,
                "go": self._run_go,
            }[lang]
            result = await handler(workspace, test_code, source_code)
            result.setdefault("language", lang)
            return result
        finally:
            shutil.rmtree(workspace, ignore_errors=True)

    # ------------------------------------------------------------------ #
    # Shared helpers
    # ------------------------------------------------------------------ #

    async def _run_subprocess(self, cmd, cwd: str) -> Dict[str, Any]:
        """Runs a subprocess with a hard timeout, capturing stdout/stderr.
        Returns a dict describing whether the tool was even found."""
        try:
            process = await asyncio.create_subprocess_exec(
                *cmd,
                cwd=cwd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
        except FileNotFoundError:
            return {"found": False, "returncode": None, "stdout": "", "stderr": ""}

        try:
            stdout, stderr = await asyncio.wait_for(
                process.communicate(), timeout=self.EXECUTION_TIMEOUT_SECONDS
            )
        except asyncio.TimeoutError:
            process.kill()
            return {
                "found": True,
                "returncode": None,
                "stdout": "",
                "stderr": f"Execution timed out after {self.EXECUTION_TIMEOUT_SECONDS}s.",
                "timed_out": True,
            }

        return {
            "found": True,
            "returncode": process.returncode,
            "stdout": stdout.decode("utf-8", errors="ignore"),
            "stderr": stderr.decode("utf-8", errors="ignore"),
        }

    def _tool_missing_result(self, tool: str, framework: str) -> Dict[str, Any]:
        return {
            "status": "error",
            "framework": framework,
            "total_tests": 0,
            "passed_tests": 0,
            "failed_tests": 0,
            "execution_logs": (
                f"'{tool}' executable was not found on the server PATH. "
                f"Install the {tool} toolchain to enable execution for this language."
            ),
        }

    def _summary(self, status: str, framework: str, total: int, passed: int, failed: int, logs: str) -> Dict[str, Any]:
        return {
            "status": status,
            "framework": framework,
            "total_tests": total,
            "passed_tests": passed,
            "failed_tests": failed,
            "execution_logs": logs[-8000:],  # cap stored logs
        }

    # ------------------------------------------------------------------ #
    # Python (pytest)
    # ------------------------------------------------------------------ #

    async def _run_python(self, workspace: str, test_code: str, source_code: str) -> Dict[str, Any]:
        framework = "pytest"
        if source_code:
            with open(os.path.join(workspace, "solution.py"), "w", encoding="utf-8") as f:
                f.write(source_code)
        with open(os.path.join(workspace, "test_generated.py"), "w", encoding="utf-8") as f:
            f.write(test_code)

        result = await self._run_subprocess(["pytest", "-q", "--tb=short"], cwd=workspace)
        if not result["found"]:
            return self._tool_missing_result("pytest", framework)

        logs = result["stdout"] + "\n" + result["stderr"]
        passed = failed = errors = 0
        m = re.search(r"(\d+)\s+passed", logs)
        if m:
            passed = int(m.group(1))
        m = re.search(r"(\d+)\s+failed", logs)
        if m:
            failed = int(m.group(1))
        m = re.search(r"(\d+)\s+error", logs)
        if m:
            errors = int(m.group(1))

        total = passed + failed + errors
        status = "passed" if result["returncode"] == 0 else ("failed" if total > 0 else "error")
        return self._summary(status, framework, total, passed, failed + errors, logs)

    # ------------------------------------------------------------------ #
    # JavaScript / TypeScript (Jest)
    # ------------------------------------------------------------------ #

    async def _run_node(self, workspace: str, test_code: str, source_code: str) -> Dict[str, Any]:
        framework = "Jest"
        if not shutil.which("npx"):
            return self._tool_missing_result("npx / Node.js", framework)

        if source_code:
            with open(os.path.join(workspace, "solution.js"), "w", encoding="utf-8") as f:
                f.write(source_code)
        with open(os.path.join(workspace, "generated.test.js"), "w", encoding="utf-8") as f:
            f.write(test_code)
        with open(os.path.join(workspace, "package.json"), "w", encoding="utf-8") as f:
            f.write('{"name": "test-run", "version": "1.0.0", "private": true}')

        result = await self._run_subprocess(
            ["npx", "--yes", "jest", "--json", "--ci", "--silent"], cwd=workspace
        )
        if not result["found"]:
            return self._tool_missing_result("npx / Node.js", framework)

        logs = result["stdout"] + "\n" + result["stderr"]
        import json as _json

        try:
            json_start = result["stdout"].find("{")
            report = _json.loads(result["stdout"][json_start:]) if json_start != -1 else {}
            total = report.get("numTotalTests", 0)
            passed = report.get("numPassedTests", 0)
            failed = report.get("numFailedTests", 0)
            status = "passed" if report.get("success") else ("failed" if total > 0 else "error")
        except Exception:
            total = passed = failed = 0
            status = "error" if result["returncode"] not in (0, 1) else "failed"

        return self._summary(status, framework, total, passed, failed, logs)

    # ------------------------------------------------------------------ #
    # Java (JUnit Console Standalone)
    # ------------------------------------------------------------------ #

    async def _run_java(self, workspace: str, test_code: str, source_code: str) -> Dict[str, Any]:
        framework = "JUnit"
        junit_jar = os.environ.get("JUNIT_CONSOLE_JAR", "")
        if not shutil.which("javac") or not shutil.which("java"):
            return self._tool_missing_result("javac / java (JDK)", framework)
        if not junit_jar or not os.path.exists(junit_jar):
            return self._summary(
                "error", framework, 0, 0, 0,
                "JUNIT_CONSOLE_JAR environment variable is not configured. "
                "Point it to a junit-platform-console-standalone jar to enable Java execution.",
            )

        src_dir = os.path.join(workspace, "src")
        os.makedirs(src_dir, exist_ok=True)
        test_class_match = re.search(r"class\s+(\w+)", test_code)
        test_class_name = test_class_match.group(1) if test_class_match else "GeneratedTest"

        if source_code:
            src_class_match = re.search(r"class\s+(\w+)", source_code)
            src_class_name = src_class_match.group(1) if src_class_match else "Solution"
            with open(os.path.join(src_dir, f"{src_class_name}.java"), "w", encoding="utf-8") as f:
                f.write(source_code)
        with open(os.path.join(src_dir, f"{test_class_name}.java"), "w", encoding="utf-8") as f:
            f.write(test_code)

        compile_result = await self._run_subprocess(
            ["javac", "-cp", junit_jar, "-d", workspace] + [
                os.path.join(src_dir, f) for f in os.listdir(src_dir) if f.endswith(".java")
            ],
            cwd=workspace,
        )
        if compile_result["returncode"] != 0:
            return self._summary("error", framework, 0, 0, 0, compile_result["stderr"] or "Java compilation failed.")

        run_result = await self._run_subprocess(
            ["java", "-jar", junit_jar, "-cp", workspace, "-c", test_class_name, "--details=summary"],
            cwd=workspace,
        )
        logs = run_result["stdout"] + "\n" + run_result["stderr"]
        passed = failed = 0
        m = re.search(r"(\d+)\s+tests successful", logs)
        if m:
            passed = int(m.group(1))
        m = re.search(r"(\d+)\s+tests failed", logs)
        if m:
            failed = int(m.group(1))
        total = passed + failed
        status = "passed" if failed == 0 and total > 0 else ("failed" if total > 0 else "error")
        return self._summary(status, framework, total, passed, failed, logs)

    # ------------------------------------------------------------------ #
    # C / C++ (GoogleTest)
    # ------------------------------------------------------------------ #

    async def _run_c_cpp(self, workspace: str, test_code: str, source_code: str) -> Dict[str, Any]:
        framework = "GoogleTest"
        compiler = "g++"
        if not shutil.which(compiler):
            return self._tool_missing_result(compiler, framework)

        if source_code:
            with open(os.path.join(workspace, "solution.cpp"), "w", encoding="utf-8") as f:
                f.write(source_code)
        with open(os.path.join(workspace, "test_generated.cpp"), "w", encoding="utf-8") as f:
            f.write(test_code)

        binary_path = os.path.join(workspace, "test_binary")
        sources = [f for f in os.listdir(workspace) if f.endswith((".cpp", ".cc", ".cxx"))]
        compile_cmd = [compiler, "-std=c++17"] + sources + ["-lgtest", "-lgtest_main", "-pthread", "-o", binary_path]
        compile_result = await self._run_subprocess(compile_cmd, cwd=workspace)
        if not compile_result["found"]:
            return self._tool_missing_result(compiler, framework)
        if compile_result["returncode"] != 0:
            return self._summary(
                "error", framework, 0, 0, 0,
                compile_result["stderr"] or "GoogleTest compilation failed (is libgtest-dev installed?).",
            )

        run_result = await self._run_subprocess([binary_path], cwd=workspace)
        logs = run_result["stdout"] + "\n" + run_result["stderr"]
        passed = failed = 0
        m = re.search(r"\[\s*PASSED\s*\]\s*(\d+)\s+test", logs)
        if m:
            passed = int(m.group(1))
        m = re.search(r"\[\s*FAILED\s*\]\s*(\d+)\s+test", logs)
        if m:
            failed = int(m.group(1))
        total = passed + failed
        status = "passed" if failed == 0 and total > 0 else ("failed" if total > 0 else "error")
        return self._summary(status, framework, total, passed, failed, logs)

    # ------------------------------------------------------------------ #
    # C# (xUnit via dotnet CLI)
    # ------------------------------------------------------------------ #

    async def _run_dotnet(self, workspace: str, test_code: str, source_code: str) -> Dict[str, Any]:
        framework = "xUnit"
        if not shutil.which("dotnet"):
            return self._tool_missing_result("dotnet SDK", framework)

        new_result = await self._run_subprocess(
            ["dotnet", "new", "xunit", "-o", workspace, "--force"], cwd=workspace
        )
        if new_result["returncode"] != 0:
            return self._summary("error", framework, 0, 0, 0, new_result["stderr"] or "dotnet project scaffolding failed.")

        # Remove the default template test file, drop in the generated one.
        default_test = os.path.join(workspace, "UnitTest1.cs")
        if os.path.exists(default_test):
            os.remove(default_test)
        with open(os.path.join(workspace, "GeneratedTests.cs"), "w", encoding="utf-8") as f:
            f.write(test_code)
        if source_code:
            with open(os.path.join(workspace, "Solution.cs"), "w", encoding="utf-8") as f:
                f.write(source_code)

        run_result = await self._run_subprocess(["dotnet", "test", "--nologo"], cwd=workspace)
        logs = run_result["stdout"] + "\n" + run_result["stderr"]
        m = re.search(r"Failed:\s*(\d+),\s*Passed:\s*(\d+),\s*Skipped:\s*(\d+),\s*Total:\s*(\d+)", logs)
        if m:
            failed, passed, _skipped, total = (int(g) for g in m.groups())
        else:
            passed = 1 if "Passed!" in logs else 0
            failed = 0 if "Passed!" in logs else (1 if "Failed!" in logs else 0)
            total = passed + failed
        status = "passed" if failed == 0 and total > 0 else ("failed" if total > 0 else "error")
        return self._summary(status, framework, total, passed, failed, logs)

    # ------------------------------------------------------------------ #
    # PHP (PHPUnit)
    # ------------------------------------------------------------------ #

    async def _run_php(self, workspace: str, test_code: str, source_code: str) -> Dict[str, Any]:
        framework = "PHPUnit"
        phpunit_bin = shutil.which("phpunit")
        if not phpunit_bin:
            return self._tool_missing_result("phpunit", framework)

        if source_code:
            with open(os.path.join(workspace, "Solution.php"), "w", encoding="utf-8") as f:
                f.write(source_code)
        test_path = os.path.join(workspace, "GeneratedTest.php")
        with open(test_path, "w", encoding="utf-8") as f:
            f.write(test_code)

        result = await self._run_subprocess([phpunit_bin, test_path], cwd=workspace)
        logs = result["stdout"] + "\n" + result["stderr"]

        m = re.search(r"OK\s*\((\d+)\s+tests?,\s*(\d+)\s+assertions?\)", logs)
        if m:
            total = int(m.group(1))
            passed, failed = total, 0
        else:
            m = re.search(r"Tests:\s*(\d+),\s*Assertions:\s*(\d+)(?:,\s*Failures:\s*(\d+))?", logs)
            if m:
                total = int(m.group(1))
                failed = int(m.group(3)) if m.group(3) else 0
                passed = total - failed
            else:
                total = passed = failed = 0

        status = "passed" if failed == 0 and total > 0 else ("failed" if total > 0 else "error")
        return self._summary(status, framework, total, passed, failed, logs)

    # ------------------------------------------------------------------ #
    # Go (go test)
    # ------------------------------------------------------------------ #

    async def _run_go(self, workspace: str, test_code: str, source_code: str) -> Dict[str, Any]:
        framework = "go test"
        if not shutil.which("go"):
            return self._tool_missing_result("go", framework)

        with open(os.path.join(workspace, "go.mod"), "w", encoding="utf-8") as f:
            f.write("module generatedtest\n\ngo 1.21\n")
        if source_code:
            with open(os.path.join(workspace, "solution.go"), "w", encoding="utf-8") as f:
                f.write(source_code)
        with open(os.path.join(workspace, "generated_test.go"), "w", encoding="utf-8") as f:
            f.write(test_code)

        result = await self._run_subprocess(["go", "test", "-v", "./..."], cwd=workspace)
        logs = result["stdout"] + "\n" + result["stderr"]

        passed = len(re.findall(r"--- PASS:", logs))
        failed = len(re.findall(r"--- FAIL:", logs))
        total = passed + failed
        status = "passed" if result["returncode"] == 0 and total > 0 else ("failed" if total > 0 else "error")
        return self._summary(status, framework, total, passed, failed, logs)
