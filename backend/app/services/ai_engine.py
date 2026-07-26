import asyncio
import json
import logging
from typing import Any, Dict

from google import genai
from google.genai import types as genai_types

from app.core.config import settings

logger = logging.getLogger(__name__)


class AIEngineService:
    """Service to handle Google Gemini API integration for AI-powered unit test
    generation and static-analysis vulnerability remediation."""

    # Maps a detected project language to its idiomatic testing framework.
    FRAMEWORK_MAP = {
        "python": "pytest",
        "java": "JUnit",
        "javascript": "Jest",
        "typescript": "Jest",
        "c": "GoogleTest",
        "cpp": "GoogleTest",
        "c++": "GoogleTest",
        "csharp": "xUnit",
        "c#": "xUnit",
        "php": "PHPUnit",
        "go": "go test",
    }

    def __init__(self):
        self._client = None

    @property
    def client(self):
        """Lazily instantiates the Gemini client so a missing API key only
        raises when a generation call is actually attempted."""
        if not settings.GEMINI_API_KEY:
            raise RuntimeError(
                "GEMINI_API_KEY is not configured. Set GEMINI_API_KEY in the backend .env file."
            )
        if self._client is None:
            self._client = genai.Client(api_key=settings.GEMINI_API_KEY)
        return self._client

    def _framework_for(self, language: str) -> str:
        return self.FRAMEWORK_MAP.get((language or "").lower().strip(), "pytest")

    async def _generate_json(self, prompt: str) -> Dict[str, Any]:
        """Calls the Gemini API with a JSON-only instruction and robustly
        parses the resulting response, tolerating stray markdown fences.
        Retries transient failures (timeouts, rate limits, 5xx) with
        exponential backoff; fails fast on invalid API keys."""
        max_attempts = 3
        base_delay_seconds = 2.0
        last_error: Exception = RuntimeError("Gemini API request failed for an unknown reason.")

        for attempt in range(1, max_attempts + 1):
            try:
                response = await asyncio.wait_for(
                    asyncio.to_thread(
                        self.client.models.generate_content,
                        model=settings.GEMINI_MODEL,
                        contents=prompt,
                        config=genai_types.GenerateContentConfig(
                            temperature=0.2,
                            response_mime_type="application/json",
                        ),
                    ),
                    timeout=45.0,
                )
                return self._parse_json_response(response)

            except asyncio.TimeoutError:
                last_error = RuntimeError("Gemini API request timed out after 45s.")
                logger.warning(f"Gemini timeout on attempt {attempt}/{max_attempts}.")

            except json.JSONDecodeError:
                raise
            except RuntimeError:
                raise
            except Exception as e:
                status_code = (
                    getattr(e, "status_code", None)
                    or getattr(e, "code", None)
                    or getattr(getattr(e, "response", None), "status_code", None)
                )
                message = str(e)

                if status_code in (401, 403) or "API_KEY_INVALID" in message or "PERMISSION_DENIED" in message:
                    # Invalid/unauthorized API key -- do not retry.
                    raise RuntimeError(
                        "Gemini API rejected the request: invalid or unauthorized GEMINI_API_KEY."
                    )
                if status_code == 429 or "RESOURCE_EXHAUSTED" in message or "rate limit" in message.lower():
                    last_error = RuntimeError("Gemini API rate limit exceeded. Please retry shortly.")
                    logger.warning(f"Gemini rate-limited on attempt {attempt}/{max_attempts}.")
                elif status_code is not None and 400 <= status_code < 500:
                    # Other 4xx errors (e.g. malformed request) are not retryable.
                    raise RuntimeError(f"Gemini API request failed: {message}")
                else:
                    last_error = RuntimeError(f"Gemini API error: {message}")
                    logger.warning(f"Gemini error on attempt {attempt}/{max_attempts}: {message}")

            if attempt < max_attempts:
                await asyncio.sleep(base_delay_seconds * (2 ** (attempt - 1)))

        raise last_error

    def _parse_json_response(self, response) -> Dict[str, Any]:
        raw_text = (getattr(response, "text", None) or "").strip()
        if not raw_text:
            raise RuntimeError("Gemini API returned an empty response.")

        # Defensive cleanup in case the model wraps output in a code fence
        # despite the JSON-only instruction.
        if raw_text.startswith("```"):
            raw_text = raw_text.strip("`").strip()
            if raw_text.lower().startswith("json"):
                raw_text = raw_text[4:].strip()

        try:
            return json.loads(raw_text)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse Gemini JSON response: {raw_text[:300]}")
            raise RuntimeError(f"Gemini returned malformed JSON: {str(e)}")

    async def generate_unit_tests(
        self, code_snippet: str, language: str, context_notes: str = ""
    ) -> Dict[str, Any]:
        """Generates a unit test suite using Gemini across any of the 9 supported
        programming languages."""
        framework = self._framework_for(language)
        prompt = f"""You are a senior software test engineer writing production-quality unit tests.

Target language: {language}
Testing framework to use: {framework}
Additional context: {context_notes or "None provided."}

Source code under test:
```{language}
{code_snippet}
```

Write a complete, runnable unit test suite that covers normal cases, edge cases,
and error handling. Respond with ONLY a single valid JSON object (no markdown
fences, no commentary) with exactly these keys:
- "generated_test_code": string, the complete test file source code
- "framework": string, the testing framework used
- "explanation": string, a concise 3-5 sentence explanation of what the tests cover
"""
        result = await self._generate_json(prompt)
        return {
            "generated_test_code": result.get("generated_test_code", ""),
            "language": language,
            "framework": result.get("framework") or framework,
            "explanation": result.get("explanation", ""),
        }

    async def generate_vulnerability_fix(
        self, vulnerability_details: Dict[str, Any], code_snippet: str
    ) -> Dict[str, Any]:
        """Synthesizes a minimal, safe remediation patch for a static-analysis
        flagged security vulnerability using Gemini."""
        prompt = f"""You are a senior application security engineer. Remediate the
following vulnerability with the smallest safe code change possible.

Vulnerability details:
- Rule ID: {vulnerability_details.get('rule_id', 'unknown')}
- Bug name: {vulnerability_details.get('bug_name', 'unknown')}
- Severity: {vulnerability_details.get('severity', 'unknown')}
- Language: {vulnerability_details.get('programming_language', 'unknown')}
- File: {vulnerability_details.get('file_path', 'unknown')}
- Line: {vulnerability_details.get('line_number', 'unknown')}
- Description: {vulnerability_details.get('description', 'No description provided.')}

Vulnerable code snippet:
```
{code_snippet}
```

Respond with ONLY a single valid JSON object (no markdown fences, no commentary)
with exactly these keys:
- "fixed_code": string, the corrected code covering the same scope as the input snippet
- "explanation": string, 3-5 sentences explaining the vulnerability and why the fix resolves it
- "diff_summary": string, a short one-line summary of what changed
"""
        result = await self._generate_json(prompt)
        return {
            "fixed_code": result.get("fixed_code", ""),
            "explanation": result.get("explanation", ""),
            "diff_summary": result.get("diff_summary", ""),
        }
