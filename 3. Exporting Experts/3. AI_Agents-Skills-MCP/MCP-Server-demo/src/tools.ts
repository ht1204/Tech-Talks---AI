/**
 * MCP-Server-demo — tools & resources
 *
 * A small, self-contained set of capabilities:
 *  - Mock tools (no external service): echo, calculator, random_number
 *  - Real tools (live data): get_time (system clock), get_weather (Open-Meteo),
 *    translate (MyMemory with automatic Google fallback)
 *  - Resources: demo://readme (mock), demo://status (real server state)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const WEATHER_CODES: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  95: "Thunderstorm",
};

function weatherCodeToText(code: number): string {
  return WEATHER_CODES[code] ?? `Weather code ${code}`;
}

/**
 * Safely evaluate a simple arithmetic expression.
 * Only digits, operators, parentheses and whitespace are allowed.
 */
function safeCalculate(expression: string): number {
  if (!/^[\d+\-*/().\s]+$/.test(expression)) {
    throw new Error("Expression contains unsupported characters");
  }
  const result: unknown = new Function(`"use strict"; return (${expression});`)();
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error("Expression did not evaluate to a finite number");
  }
  return result;
}

const MATCH_THRESHOLD = 0.7;

interface MyMemoryResult {
  translated: string;
  match: number;
}

/**
 * Translate via the free MyMemory API (no key required).
 * Returns the translation plus its translation-memory match score (0–1).
 */
async function translateWithMyMemory(text: string, source: string, target: string): Promise<MyMemoryResult> {
  const url =
    `https://mymemory.translated.net/api/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${source}|${target}`)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`MyMemory responded ${response.status}`);
  }
  const data = (await response.json()) as {
    responseData?: { translatedText?: string; match?: number };
    responseStatus?: number | string;
    responseDetails?: string;
    quotaFinished?: boolean;
  };
  const translated = data.responseData?.translatedText;
  if (data.quotaFinished || translated?.startsWith("MYMEMORY WARNING")) {
    throw new Error("MyMemory daily free quota exhausted");
  }
  if (Number(data.responseStatus) !== 200 || !translated) {
    const details = data.responseDetails || "no translation returned";
    throw new Error(`MyMemory error: ${details}`);
  }
  return { translated, match: data.responseData?.match ?? 0 };
}

function collectStrings(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap(collectStrings);
  }
  return typeof value === "string" ? [value] : [];
}

/**
 * Translate via a free Google endpoint (no key required, unofficial).
 * Response is a JSON array of translated strings.
 */
async function translateWithGoogle(text: string, source: string, target: string): Promise<string> {
  const url =
    `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(source)}&tl=${encodeURIComponent(target)}&q=${encodeURIComponent(text)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Google fallback responded ${response.status}`);
  }
  const data = (await response.json()) as unknown;
  const parts = collectStrings(data);
  if (parts.length === 0) {
    throw new Error("Google fallback returned no translation");
  }
  return parts.join(" ");
}

export function registerTools(server: McpServer): void {
  server.registerTool(
    "echo",
    {
      description: "Echo back the provided text (mock — no external service).",
      inputSchema: {
        text: z.string().describe("Text to echo"),
      },
    },
    ({ text }) => ({ content: [{ type: "text", text }] }),
  );

  server.registerTool(
    "calculator",
    {
      description: "Evaluate a simple arithmetic expression, e.g. '3 * (4 + 2)' (mock).",
      inputSchema: {
        expression: z.string().describe("Arithmetic expression"),
      },
    },
    ({ expression }) => {
      try {
        const result = safeCalculate(expression);
        return { content: [{ type: "text", text: `${expression} = ${result}` }] };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `Error: ${message}` }], isError: true };
      }
    },
  );

  server.registerTool(
    "random_number",
    {
      description: "Return a random integer within a range (mock).",
      inputSchema: {
        min: z.number().describe("Minimum (inclusive)"),
        max: z.number().describe("Maximum (inclusive)"),
      },
    },
    ({ min, max }) => {
      if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
        return {
          content: [{ type: "text", text: "Error: min and max must be integers with min <= max" }],
          isError: true,
        };
      }
      const value = Math.floor(Math.random() * (max - min + 1)) + min;
      return { content: [{ type: "text", text: `Random number between ${min} and ${max}: ${value}` }] };
    },
  );

  server.registerTool(
    "get_time",
    {
      description: "Get the current time in a timezone (real system clock).",
      inputSchema: {
        zone: z.string().optional().describe("IANA timezone, e.g. UTC or Europe/Madrid"),
      },
    },
    ({ zone }) => {
      const tz = zone ?? "UTC";
      try {
        const time = new Intl.DateTimeFormat("en-US", {
          timeZone: tz,
          dateStyle: "full",
          timeStyle: "long",
        }).format(new Date());
        return { content: [{ type: "text", text: `Current time (${tz}): ${time}` }] };
      } catch {
        return { content: [{ type: "text", text: `Error: invalid timezone "${tz}"` }], isError: true };
      }
    },
  );

  server.registerTool(
    "get_weather",
    {
      description: "Fetch current weather for a location from Open-Meteo (real API, no key required).",
      inputSchema: {
        latitude: z.number().describe("Latitude"),
        longitude: z.number().describe("Longitude"),
      },
    },
    async ({ latitude, longitude }) => {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Open-Meteo responded ${response.status}`);
        }
        const data = (await response.json()) as {
          current_weather?: {
            temperature: number;
            temperature_unit?: string;
            windspeed: number;
            weathercode: number;
          };
        };
        const cw = data.current_weather;
        if (!cw) {
          throw new Error("No current_weather in response");
        }
        const text =
          `Current weather at (${latitude}, ${longitude}): ${cw.temperature}${cw.temperature_unit ?? "°C"}, ` +
          `${cw.windspeed} km/h wind, ${weatherCodeToText(cw.weathercode)}.`;
        return { content: [{ type: "text", text }] };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `Weather lookup failed: ${message}` }], isError: true };
      }
    },
  );

  server.registerTool(
    "translate",
    {
      description: "Translate text between any languages using free APIs — MyMemory with automatic Google fallback (no key required).",
      inputSchema: {
        text: z.string().describe("Text to translate (max 500 characters)"),
        source_language: z.string().describe("Source language code, e.g. 'en', 'es', 'fr'"),
        target_language: z.string().describe("Target language code, e.g. 'en', 'es', 'fr'"),
      },
    },
    async ({ text, source_language, target_language }) => {
      try {
        const source = source_language.trim();
        const target = target_language.trim();
        const langRe = /^[a-zA-Z]{2}(-[a-zA-Z]{2})?$/;
        if (!langRe.test(source)) {
          throw new Error(`Invalid source_language "${source_language}" — use an ISO code like 'en', 'es', 'fr'`);
        }
        if (!langRe.test(target)) {
          throw new Error(`Invalid target_language "${target_language}" — use an ISO code like 'en', 'es', 'fr'`);
        }
        if (source.toLowerCase() === target.toLowerCase()) {
          throw new Error("source_language and target_language must be different");
        }
        if (!text.trim()) {
          throw new Error("text must not be empty");
        }
        if (text.length > 500) {
          throw new Error(`text is ${text.length} characters — the maximum is 500 per request`);
        }

        let memory: MyMemoryResult | undefined;
        let memoryError: string | undefined;
        try {
          memory = await translateWithMyMemory(text, source, target);
        } catch (err) {
          memoryError = err instanceof Error ? err.message : String(err);
        }

        if (memory && memory.match >= MATCH_THRESHOLD) {
          return {
            content: [
              {
                type: "text",
                text: `Translation (${source} → ${target}): ${memory.translated} (MyMemory, ${Math.round(memory.match * 100)}% match)`,
              },
            ],
          };
        }

        try {
          const translated = await translateWithGoogle(text, source, target);
          return {
            content: [{ type: "text", text: `Translation (${source} → ${target}): ${translated} (Google fallback)` }],
          };
        } catch {
          // fallback failed — return the low-confidence MyMemory result below if we have one
        }

        if (memory) {
          return {
            content: [
              {
                type: "text",
                text: `Translation (${source} → ${target}): ${memory.translated} (low confidence: ${Math.round(memory.match * 100)}% — may be inaccurate)`,
              },
            ],
          };
        }

        throw new Error(memoryError ?? "all translation providers failed");
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `Translation failed: ${message}` }], isError: true };
      }
    },
  );
}

export function registerResources(server: McpServer): void {
  server.registerResource(
    "readme",
    "demo://readme",
    {
      title: "Demo README",
      description: "A mock resource containing markdown about this MCP server.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: [
            "# MCP-Server-demo",
            "",
            "This is a mock MCP resource. It demonstrates how an MCP server",
            "exposes read-only data that an agent can fetch by URI.",
            "",
            "Resources are great for: config files, schemas, knowledge bases, logs...",
          ].join("\n"),
        },
      ],
    }),
  );

  server.registerResource(
    "status",
    "demo://status",
    {
      title: "Server status",
      description: "A real resource exposing non-secret server state.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              name: "mcp-server-demo",
              version: "1.0.0",
              node: process.version,
              platform: process.platform,
              arch: process.arch,
              uptimeSeconds: Math.round(process.uptime()),
            },
            null,
            2,
          ),
        },
      ],
    }),
  );
}
