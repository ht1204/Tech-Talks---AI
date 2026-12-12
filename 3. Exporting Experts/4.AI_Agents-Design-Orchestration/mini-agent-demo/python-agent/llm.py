"""Multi-provider LLM client for the mini-agent.

Supported providers
-------------------
- claude   -> Anthropic Messages API      (key: ANTHROPIC_API_KEY)
- gpt      -> OpenAI Chat Completions     (key: OPENAI_API_KEY)
- deepseek -> DeepSeek Chat Completions   (key: DEEPSEEK_API_KEY)
- glm      -> Z.AI (GLM) Chat Completions (key: GLM_API_KEY)
- mock     -> deterministic offline brain used for expo fallback

gpt / deepseek / glm all speak the OpenAI-compatible format, so they share one
code path. Only claude uses the Anthropic wire format.

Every provider is reachable through the same interface:

    llm.chat(system, messages) -> str

so the agent loop never knows which brain it is talking to.
"""

from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

PROVIDERS = {
    "claude": {
        "style": "anthropic",
        "base_url": "https://api.anthropic.com/v1",
        "default_model": "claude-sonnet-5-5",
        "key_env": "ANTHROPIC_API_KEY",
    },
    "gpt": {
        "style": "openai",
        "base_url": "https://api.openai.com/v1",
        "default_model": "gpt-5.5",
        "key_env": "OPENAI_API_KEY",
    },
    "deepseek": {
        "style": "openai",
        "base_url": "https://api.deepseek.com/v1",
        "default_model": "deepseek-v4-pro",
        "key_env": "DEEPSEEK_API_KEY",
    },
    "glm": {
        "style": "openai",
        "base_url": "https://api.z.ai/api/paas/v4",
        "default_model": "glm-5.4",
        "key_env": "GLM_API_KEY",
    },
}

AUTO_DETECT_ORDER = ("claude", "glm", "deepseek", "gpt")
HTTP_TIMEOUT = 120

#: Well-known model ids per provider — used by the interactive selector.
#: Verified against each provider's GET /models listing.
MODEL_CATALOG = {
    "claude": ["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"],
    "gpt": ["gpt-5.5", "gpt-5.5-pro", "gpt-5.4-mini"],
    "deepseek": ["deepseek-v4-pro", "deepseek-flash"],
    "glm": ["glm-5.4", "glm-5.3", "glm-5.3-flash"],
}


def load_env_file() -> None:
    """Load KEY=VALUE pairs from mini-agent-demo/.env (no dependencies).

    Existing environment variables always win, so a .env file never
    overrides your real shell configuration.
    """
    candidates = [ROOT / ".env", Path.cwd() / ".env"]
    for path in candidates:
        if not path.is_file():
            continue
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value


def resolve_provider(cli_provider: str | None) -> str:
    """Provider precedence: CLI flag > LLM_PROVIDER env > auto-detect > mock."""
    if cli_provider:
        if cli_provider not in PROVIDERS and cli_provider != "mock":
            raise SystemExit(
                f"Unknown provider '{cli_provider}'. "
                f"Choose one of: {', '.join(list(PROVIDERS) + ['mock'])}"
            )
        return cli_provider
    env_provider = os.environ.get("LLM_PROVIDER", "").strip().lower()
    if env_provider:
        if env_provider not in PROVIDERS and env_provider != "mock":
            raise SystemExit(f"Invalid LLM_PROVIDER '{env_provider}' in environment.")
        return env_provider
    for name in AUTO_DETECT_ORDER:
        if os.environ.get(PROVIDERS[name]["key_env"]):
            return name
    print(
        "[warn] No API key found (ANTHROPIC_API_KEY / GLM_API_KEY / "
        "DEEPSEEK_API_KEY / OPENAI_API_KEY). Falling back to --mock."
    )
    return "mock"


def available_providers() -> list[str]:
    """Providers that have an API key loaded (env or .env), in menu order."""
    return [
        name for name in AUTO_DETECT_ORDER if os.environ.get(PROVIDERS[name]["key_env"])
    ]


def select_llm_interactively() -> tuple[str, str | None]:
    """Interactive provider/model picker for live demos.

    Shows one numbered menu for the provider (only providers whose key is
    present, plus the offline mock) and a second one for the model (catalog
    suggestions, or type any model ID). Returns (provider, model or None);
    a None model means "use the provider default".

    Great for an expo: let the audience pick the brain.
    """
    options = available_providers() + ["mock"]
    print()
    print("=" * 56)
    print("  Choose the LLM brain for this run")
    print("=" * 56)
    for index, name in enumerate(options, start=1):
        if name == "mock":
            print(f"  {index}. {name}  (offline, deterministic)")
        else:
            print(f"  {index}. {name}  (default model: {PROVIDERS[name]['default_model']})")

    raw = input(f"  Provider [1-{len(options)}, Enter = 1, or type its name]: ").strip()
    choice = _menu_choice(raw, options)
    if choice == "mock":
        return choice, None

    models = MODEL_CATALOG.get(choice, [])
    default_model = PROVIDERS[choice]["default_model"]
    print()
    print(f"  {choice} models:")
    for index, model in enumerate(models, start=1):
        marker = "  <- default" if model == default_model else ""
        print(f"  {index}. {model}{marker}")
    raw = input("  Model [number, Enter = default, or type any model ID]: ").strip()
    if not raw:
        return choice, None
    if raw.isdigit():
        index = int(raw) - 1
        if 0 <= index < len(models):
            return choice, models[index]
    return choice, raw


def _menu_choice(raw: str, options: list[str]) -> str:
    """Turn a menu answer (number, name, or empty) into a valid option."""
    if not raw:
        return options[0]
    if raw.isdigit():
        index = int(raw) - 1
        if 0 <= index < len(options):
            return options[index]
    if raw.lower() in options:
        return raw.lower()
    return options[0]


class LLMClient:
    """HTTP client for claude / gpt / deepseek / glm."""

    def __init__(self, provider: str, model: str | None = None, base_url: str | None = None):
        if provider not in PROVIDERS:
            raise ValueError(f"LLMClient does not support provider '{provider}'")
        self.provider = provider
        conf = PROVIDERS[provider]
        self.style = conf["style"]
        self.model = model or os.environ.get("LLM_MODEL") or conf["default_model"]
        self.base_url = base_url or os.environ.get(f"{provider.upper()}_BASE_URL") or conf["base_url"]
        self.api_key = os.environ.get(conf["key_env"], "")
        if not self.api_key:
            raise SystemExit(
                f"Missing {conf['key_env']} for provider '{provider}'. "
                "Set it in the environment or in mini-agent-demo/.env "
                "(see .env.example), or run with --provider mock."
            )

    def chat(self, system: str, messages: list[dict], max_tokens: int = 3000) -> str:
        """One round-trip. `messages` alternate user/assistant plain-text turns."""
        if self.style == "anthropic":
            url = f"{self.base_url}/messages"
            payload = {
                "model": self.model,
                "max_tokens": max_tokens,
                "temperature": 0,
                "system": system,
                "messages": messages,
            }
            headers = {
                "content-type": "application/json",
                "x-api-key": self.api_key,
                "anthropic-version": "2023-06-01",
            }
            extract = lambda data: "".join(
                block.get("text", "") for block in data.get("content", [])
            )
        else:
            url = f"{self.base_url}/chat/completions"
            payload = {
                "model": self.model,
                "temperature": 0,
                "messages": [{"role": "system", "content": system}, *messages],
            }
            headers = {
                "content-type": "application/json",
                "authorization": f"Bearer {self.api_key}",
            }
            extract = lambda data: data["choices"][0]["message"]["content"]

        body = json.dumps(payload).encode("utf-8")
        last_error: Exception | None = None
        detail = ""
        attempts = 0
        while attempts < 3:
            attempts += 1
            try:
                request = urllib.request.Request(url, data=body, headers=headers)
                with urllib.request.urlopen(request, timeout=HTTP_TIMEOUT) as response:
                    data = json.loads(response.read().decode("utf-8"))
                text = extract(data)
                if not text.strip():
                    raise ValueError("LLM returned an empty message")
                return text
            except (urllib.error.HTTPError, urllib.error.URLError, ValueError, KeyError) as exc:
                last_error = exc
                detail = ""
                status_code = exc.code if isinstance(exc, urllib.error.HTTPError) else None
                if status_code is not None:
                    detail = f" HTTP {status_code}: {exc.read().decode('utf-8', 'replace')[:500]}"
                # Some models (e.g. gpt-5.5) only accept the default
                # temperature: drop the parameter and retry as-is.
                if status_code == 400 and "temperature" in detail and "temperature" in payload:
                    payload.pop("temperature", None)
                    body = json.dumps(payload).encode("utf-8")
                    continue
                if attempts < 3 and (status_code is None or status_code in (429, 500, 502, 503, 529)):
                    time.sleep(2)
                    continue
                break
        raise RuntimeError(f"LLM call failed (provider={self.provider}): {last_error}{detail}")


class MockLLM:
    """Deterministic offline brain used as the expo fallback.

    It replies in exactly the same ReAct text format a real LLM uses, so the
    agent loop, parser and tools are exercised end-to-end without any network.
    The scripted plan: baseline tests -> read the file -> apply the known-good
    solution -> re-run tests -> final answer.
    """

    def __init__(self, ticket_path: Path, lang: str):
        self.ticket_path = Path(ticket_path).resolve()
        self.task_root = self.ticket_path.parent
        self.lang = lang

    # -- helpers ---------------------------------------------------------

    def _count_actions(self, messages: list[dict], tool: str) -> int:
        done = 0
        for message in messages:
            if message["role"] == "assistant" and re.search(rf"^Action:\s*{tool}\b", message["content"], re.MULTILINE):
                done += 1
        return done

    def _target_file(self) -> Path | None:
        ticket = self.ticket_path.read_text(encoding="utf-8")
        pattern = rf"-\s*`?{re.escape(self.lang)}/[^\s`]+`?"
        match = re.search(pattern, ticket)
        if not match:
            return None
        rel = match.group(0).lstrip("- ").strip("`")
        return self.task_root / rel

    def _solution_file(self, target: Path) -> Path:
        return self.task_root / "solution" / self.lang / target.name

    # -- agent-facing API -------------------------------------------------

    def chat(self, system: str, messages: list[dict], max_tokens: int = 3000) -> str:
        tests = self._count_actions(messages, "run_tests")
        reads = self._count_actions(messages, "read_file")
        fixes = self._count_actions(messages, "apply_fix")
        target = self._target_file()
        rel = target.relative_to(self.task_root) if target else "<unknown>"

        if tests == 0:
            return (
                "Thought: I will first run the test suite to establish a red "
                "baseline before touching any code.\n"
                "Action: run_tests\n"
                "Action Input: {}"
            )
        if reads == 0 and target:
            return (
                f"Thought: The baseline confirms the bug. Now I need to inspect "
                f"the implementation file mentioned in the ticket: {rel}.\n"
                f"Action: read_file\n"
                f'Action Input: {{"path": "{rel.as_posix()}"}}'
            )
        if fixes == 0 and target:
            solution = self._solution_file(target)
            content = solution.read_text(encoding="utf-8")
            payload = json.dumps({"path": rel.as_posix(), "content": content})
            return (
                "Thought: I can see the defect now. I will apply a minimal fix "
                "that satisfies every acceptance criterion in the ticket.\n"
                "Action: apply_fix\n"
                f"Action Input: {payload}"
            )
        if tests == 1:
            return (
                "Thought: The fix is applied. I must re-run the test suite to "
                "verify the change before reporting back.\n"
                "Action: run_tests\n"
                "Action Input: {}"
            )
        return (
            f"Final Answer: Fixed {rel.as_posix()}. The failing behaviour "
            "described in the ticket is corrected and the full test suite "
            "passes. One file changed, no public API touched."
        )

    def qa_review(self, context: dict) -> str:
        return (
            "APPROVE — I reviewed the ticket, the original code, the patched "
            "file and the final test run. The acceptance criteria are covered "
            "and the suite is green."
        )
