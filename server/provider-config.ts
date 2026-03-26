import "dotenv/config";
import fs from "node:fs";
import path from "node:path";

export interface ProviderConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  reasoningEffort: string;
}

const providerConfigPath = path.resolve(process.cwd(), ".ai-workbench", "provider.json");

function normalizeConfig(input: Record<string, unknown> | null | undefined): ProviderConfig | null {
  if (!input) {
    return null;
  }

  const apiKey = String(input.apiKey || input.api_key || "").trim();
  const baseUrl = String(input.baseUrl || input.base_url || "https://api.openai.com/v1")
    .trim()
    .replace(/\/$/, "")
    .replace(/\/responses$/, "");
  const model = String(input.model || "").trim() || "gpt-4.1-mini";
  const reasoningEffort = String(
    input.reasoningEffort || input.reasoning_effort || "",
  ).trim();

  if (!apiKey) {
    return null;
  }

  return {
    apiKey,
    baseUrl,
    model,
    reasoningEffort,
  };
}

export function getProviderConfigPath() {
  return providerConfigPath;
}

export function loadProviderConfig() {
  const envConfig = normalizeConfig({
    apiKey: process.env.AI_PROVIDER_API_KEY || process.env.OPENAI_API_KEY,
    baseUrl: process.env.AI_PROVIDER_BASE_URL || process.env.OPENAI_BASE_URL,
    model: process.env.AI_PROVIDER_MODEL || process.env.OPENAI_MODEL,
    reasoningEffort:
      process.env.AI_PROVIDER_REASONING_EFFORT ||
      process.env.OPENAI_MODEL_REASONING_EFFORT,
  });

  if (envConfig) {
    return envConfig;
  }

  if (!fs.existsSync(providerConfigPath)) {
    return null;
  }

  try {
    return normalizeConfig(JSON.parse(fs.readFileSync(providerConfigPath, "utf8")));
  } catch {
    return null;
  }
}
