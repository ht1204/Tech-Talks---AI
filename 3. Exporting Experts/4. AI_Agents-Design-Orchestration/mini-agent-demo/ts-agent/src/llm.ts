/**
 * Multi-provider LLM client for the mini-agent (TypeScript port).
 *
 * Supported providers
 * -------------------
 * - claude   -> Anthropic Messages API      (key: ANTHROPIC_API_KEY)
 * - gpt      -> OpenAI Chat Completions     (key: OPENAI_API_KEY)
 * - deepseek -> DeepSeek Chat Completions   (key: DEEPSEEK_API_KEY)
 * - glm      -> Z.AI (GLM) Chat Completions (key: GLM_API_KEY)
 * - mock     -> deterministic offline brain used for expo fallback
 *
 * gpt / deepseek / glm speak the OpenAI-compatible format, so they share one
 * code path; only claude uses the Anthropic wire format. Every provider is
 * reachable through the same `Brain` interface, so the agent loop never knows
 * which brain it is talking to.
 */

import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** mini-agent-demo root (this file lives at ts-agent/dist/llm.js). */
export const ROOT = path.resolve(__dirname, "..", "..");

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ProviderConfig {
  style: "anthropic" | "openai";
  baseUrl: string;
  defaultModel: string;
  keyEnv: string;
}

export const PROVIDERS: Record<string, ProviderConfig> = {
  claude: {
    style: "anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-sonnet-5-5",
    keyEnv: "ANTHROPIC_API_KEY",
  },
  gpt: {
    style: "openai",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-5.5",
    keyEnv: "OPENAI_API_KEY",
  },
  deepseek: {
    style: "openai",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-v4-pro",
    keyEnv: "DEEPSEEK_API_KEY",
  },
  glm: {
    style: "openai",
    baseUrl: "https://api.z.ai/api/paas/v4",
    defaultModel: "glm-5.4",
    keyEnv: "GLM_API_KEY",
  },
};

const AUTO_DETECT_ORDER = ["claude", "glm", "deepseek", "gpt"];

/**
 * Well-known model ids per provider — used by the interactive selector.
 * Verified against each provider's GET /models listing.
 */
export const MODEL_CATALOG: Record<string, string[]> = {
  claude: ["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"],
  gpt: ["gpt-5.5", "gpt-5.5-pro", "gpt-5.4-mini"],
  deepseek: ["deepseek-v4-pro", "deepseek-flash"],
  glm: ["glm-5.4", "glm-5.3", "glm-5.3-flash"],
};

/** Load KEY=VALUE pairs from mini-agent-demo/.env without any dependency. */
export function loadEnvFile(): void {
  for (const candidate of [path.join(ROOT, ".env"), path.join(process.cwd(), ".env")]) {
    let text: string;
    try {
      text = readFileSync(candidate, "utf8");
    } catch {
      continue;
    }
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#") || !line.includes("=")) continue;
      const eq = line.indexOf("=");
      const key = line.slice(0, eq).trim();
      const value = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (key && process.env[key] === undefined) process.env[key] = value;
    }
  }
}

/** Provider precedence: CLI flag > LLM_PROVIDER env > auto-detect > mock. */
export function resolveProvider(cliProvider: string | undefined): string {
  const known = Object.keys(PROVIDERS).concat("mock");
  if (cliProvider) {
    if (!known.includes(cliProvider)) {
      throw new Error(`Unknown provider '${cliProvider}'. Choose one of: ${known.join(", ")}`);
    }
    return cliProvider;
  }
  const envProvider = (process.env.LLM_PROVIDER ?? "").trim().toLowerCase();
  if (envProvider) {
    if (!known.includes(envProvider)) throw new Error(`Invalid LLM_PROVIDER '${envProvider}'.`);
    return envProvider;
  }
  for (const name of AUTO_DETECT_ORDER) {
    if (process.env[PROVIDERS[name].keyEnv]) return name;
  }
  console.log(
    "[warn] No API key found (ANTHROPIC_API_KEY / GLM_API_KEY / DEEPSEEK_API_KEY / OPENAI_API_KEY). Falling back to --mock.",
  );
  return "mock";
}

/** Providers that have an API key loaded (env or .env), in menu order. */
export function availableProviders(): string[] {
  return AUTO_DETECT_ORDER.filter((name) => process.env[PROVIDERS[name].keyEnv]);
}

function menuChoice(raw: string, options: string[]): string {
  if (!raw) return options[0];
  if (/^\d+$/.test(raw)) {
    const index = Number(raw) - 1;
    if (index >= 0 && index < options.length) return options[index];
  }
  if (options.includes(raw.toLowerCase())) return raw.toLowerCase();
  return options[0];
}

/**
 * Interactive provider/model picker for live demos.
 *
 * Shows one numbered menu for the provider (only providers whose key is
 * present, plus the offline mock) and a second one for the model (catalog
 * suggestions, or type any model ID). Returns the chosen provider and model
 * (model undefined = use the provider default).
 *
 * Great for an expo: let the audience pick the brain.
 */
export async function selectLlmInteractively(): Promise<{
  provider: string;
  model?: string;
}> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const options = [...availableProviders(), "mock"];
    console.log("");
    console.log("=".repeat(56));
    console.log("  Choose the LLM brain for this run");
    console.log("=".repeat(56));
    options.forEach((name, index) => {
      if (name === "mock") {
        console.log(`  ${index + 1}. ${name}  (offline, deterministic)`);
      } else {
        console.log(`  ${index + 1}. ${name}  (default model: ${PROVIDERS[name].defaultModel})`);
      }
    });
    const rawProvider = (
      await rl.question(`  Provider [1-${options.length}, Enter = 1, or type its name]: `)
    ).trim();
    const provider = menuChoice(rawProvider, options);
    if (provider === "mock") return { provider };

    const models = MODEL_CATALOG[provider] ?? [];
    const defaultModel = PROVIDERS[provider].defaultModel;
    console.log("");
    console.log(`  ${provider} models:`);
    models.forEach((model, index) => {
      const marker = model === defaultModel ? "  <- default" : "";
      console.log(`  ${index + 1}. ${model}${marker}`);
    });
    const rawModel = (
      await rl.question("  Model [number, Enter = default, or type any model ID]: ")
    ).trim();
    if (!rawModel) return { provider };
    if (/^\d+$/.test(rawModel)) {
      const index = Number(rawModel) - 1;
      if (index >= 0 && index < models.length) return { provider, model: models[index] };
    }
    return { provider, model: rawModel };
  } finally {
    rl.close();
  }
}

export class LLMClient {
  readonly provider: string;
  readonly model: string;
  private readonly style: "anthropic" | "openai";
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(provider: string, model?: string, baseUrl?: string) {
    const conf = PROVIDERS[provider];
    if (!conf) throw new Error(`LLMClient does not support provider '${provider}'`);
    this.provider = provider;
    this.style = conf.style;
    this.model = model ?? process.env.LLM_MODEL ?? conf.defaultModel;
    this.baseUrl =
      baseUrl ?? process.env[`${provider.toUpperCase()}_BASE_URL`] ?? conf.baseUrl;
    this.apiKey = process.env[conf.keyEnv] ?? "";
    if (!this.apiKey) {
      throw new Error(
        `Missing ${conf.keyEnv} for provider '${provider}'. Set it in the environment or in mini-agent-demo/.env (see .env.example), or run with --provider mock.`,
      );
    }
  }

  /** One round-trip. `messages` alternate user/assistant plain-text turns. */
  async chat(system: string, messages: ChatMessage[]): Promise<string> {
    const { url, payload, headers } = this.buildRequest(system, messages);

    let lastError: unknown = "";
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(120_000),
        });
        if (!response.ok) {
          const detail = await response.text().catch(() => "");
          // Some models (e.g. gpt-5.5) only accept the default temperature:
          // drop the parameter and retry as-is.
          if (
            response.status === 400 &&
            detail.includes("temperature") &&
            "temperature" in payload
          ) {
            delete payload.temperature;
            continue;
          }
          if (attempt < 3 && [429, 500, 502, 503, 529].includes(response.status)) {
            lastError = `HTTP ${response.status}: ${detail.slice(0, 500)}`;
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
          throw new Error(`HTTP ${response.status}: ${detail.slice(0, 500)}`);
        }
        const data = (await response.json()) as Record<string, unknown>;
        const text = this.extract(data);
        if (!text.trim()) throw new Error("LLM returned an empty message");
        return text;
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
        if (attempt < 3 && !(error instanceof Error && error.message.startsWith("HTTP"))) {
          await new Promise((r) => setTimeout(r, 2000));
          continue;
        }
        throw new Error(`LLM call failed (provider=${this.provider}): ${lastError}`);
      }
    }
    throw new Error(`LLM call failed (provider=${this.provider}): ${lastError}`);
  }

  private buildRequest(
    system: string,
    messages: ChatMessage[],
  ): { url: string; payload: Record<string, unknown>; headers: Record<string, string> } {
    if (this.style === "anthropic") {
      return {
        url: `${this.baseUrl}/messages`,
        payload: {
          model: this.model,
          max_tokens: 3000,
          temperature: 0,
          system,
          messages,
        },
        headers: {
          "content-type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        } as Record<string, string>,
      };
    }
    return {
      url: `${this.baseUrl}/chat/completions`,
      payload: {
        model: this.model,
        temperature: 0,
        messages: [{ role: "system", content: system }, ...messages],
      },
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.apiKey}`,
      } as Record<string, string>,
    };
  }

  private extract(data: Record<string, unknown>): string {
    if (this.style === "anthropic") {
      const blocks = (data.content ?? []) as Array<{ text?: string }>;
      return blocks.map((block) => block.text ?? "").join("");
    }
    const choices = data.choices as Array<{ message?: { content?: string } }>;
    return choices?.[0]?.message?.content ?? "";
  }
}

/**
 * Deterministic offline brain used as the expo fallback. It replies in the
 * same ReAct text format a real LLM uses, so the agent loop, parser and tools
 * run end-to-end without any network: baseline tests -> read the file ->
 * apply the known-good solution -> re-run tests -> final answer.
 */
export class MockLLM {
  private readonly ticketPath: string;
  private readonly taskRoot: string;
  private readonly lang: string;

  constructor(ticketPath: string, lang: string) {
    this.ticketPath = path.resolve(ticketPath);
    this.taskRoot = path.dirname(this.ticketPath);
    this.lang = lang;
  }

  private countActions(messages: ChatMessage[], tool: string): number {
    let done = 0;
    for (const message of messages) {
      if (message.role === "assistant") {
        const found = message.content.match(new RegExp(`^Action:\\s*${tool}\\b`, "m"));
        if (found) done += 1;
      }
    }
    return done;
  }

  private targetFile(): string | null {
    const ticket = readFileSync(this.ticketPath, "utf8");
    const match = ticket.match(new RegExp(`-\\s*` + "`" + `?${this.lang}/[^\\s` + "`" + `]+` + "`" + `?`));
    if (!match) return null;
    const rel = match[0].replace(/^-\s*/, "").replace(/`/g, "");
    return path.join(this.taskRoot, ...rel.split("/"));
  }

  async chat(_system: string, messages: ChatMessage[]): Promise<string> {
    const tests = this.countActions(messages, "run_tests");
    const reads = this.countActions(messages, "read_file");
    const fixes = this.countActions(messages, "apply_fix");
    const target = this.targetFile();
    const rel = target ? path.relative(this.taskRoot, target).split(path.sep).join("/") : "<unknown>";

    if (tests === 0) {
      return [
        "Thought: I will first run the test suite to establish a red baseline before touching any code.",
        "Action: run_tests",
        "Action Input: {}",
      ].join("\n");
    }
    if (reads === 0 && target) {
      return [
        `Thought: The baseline confirms the bug. Now I need to inspect the implementation file mentioned in the ticket: ${rel}.`,
        "Action: read_file",
        `Action Input: {"path": "${rel}"}`,
      ].join("\n");
    }
    if (fixes === 0 && target) {
      const solution = path.join(this.taskRoot, "solution", this.lang, path.basename(target));
      const content = readFileSync(solution, "utf8");
      const payload = JSON.stringify({ path: rel, content });
      return [
        "Thought: I can see the defect now. I will apply a minimal fix that satisfies every acceptance criterion in the ticket.",
        "Action: apply_fix",
        `Action Input: ${payload}`,
      ].join("\n");
    }
    if (tests === 1) {
      return [
        "Thought: The fix is applied. I must re-run the test suite to verify the change before reporting back.",
        "Action: run_tests",
        "Action Input: {}",
      ].join("\n");
    }
    return (
      `Final Answer: Fixed ${rel}. The failing behaviour described in the ticket is corrected ` +
      "and the full test suite passes. One file changed, no public API touched."
    );
  }

  async qaReview(_context: unknown): Promise<string> {
    return (
      "APPROVE — I reviewed the ticket, the original code, the patched file and the final " +
      "test run. The acceptance criteria are covered and the suite is green."
    );
  }
}
