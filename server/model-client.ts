import { loadProviderConfig } from "./provider-config";
import type {
  MockupAction,
  MockupProjectState,
  ProposalResult,
  SelectedElementContext,
  WorkspaceFile,
} from "../src/types/ai";

function extractTextContent(content: unknown): string {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (
          item &&
          typeof item === "object" &&
          "text" in item &&
          typeof item.text === "string"
        ) {
          return item.text;
        }

        return "";
      })
      .join("\n")
      .trim();
  }

  return "";
}

function extractJsonObject(raw: string) {
  const fenced = raw.match(/```json\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = raw.indexOf("{");
  const lastBrace = raw.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return raw.slice(firstBrace, lastBrace + 1);
  }

  return raw.trim();
}

function buildSystemPrompt() {
  return [
    "You are a design-to-HTML mockup assistant.",
    "You do not output prose outside JSON.",
    "Your job is to convert a design instruction into structured actions against an existing HTML mockup state.",
    "",
    "Return exactly one JSON object with this shape:",
    "{",
    '  "summary": "short patch summary",',
    '  "assistantText": "brief explanation for the designer",',
    '  "actions": [',
    "    {",
    '      "type": "set-theme-vars",',
    '      "reason": "why",',
    '      "vars": { "--token-name": "value" }',
    "    },",
    "    {",
    '      "type": "set-node-styles",',
    '      "nodeId": "existing-node-id",',
    '      "reason": "why",',
    '      "styles": { "background": "#111", "padding": "24px" }',
    "    },",
    "    {",
    '      "type": "set-node-text",',
    '      "nodeId": "existing-node-id",',
    '      "reason": "why",',
    '      "text": "new copy"',
    "    }",
    "  ]",
    "}",
    "",
    "Rules:",
    "- Use only node ids that already exist.",
    "- Use only theme variable names that already exist.",
    "- Prefer small, coherent edits over sweeping rewrites.",
    "- CSS values must be valid CSS strings.",
    "- Do not invent HTML, files, or extra schema fields.",
    "- If the instruction mentions quoted replacement copy, use set-node-text.",
    "- Keep actions under 6 items unless clearly necessary.",
  ].join("\n");
}

function buildUserPayload(input: {
  instruction: string;
  selection: SelectedElementContext;
  state: MockupProjectState;
  files: WorkspaceFile[];
}) {
  const { instruction, selection, state, files } = input;

  return JSON.stringify(
    {
      instruction,
      selection,
      availableThemeVars: Object.keys(state.tokens),
      availableNodeIds: Object.keys(state.nodes),
      currentState: state,
      workspaceFiles: files,
    },
    null,
    2,
  );
}

function validateActions(
  state: MockupProjectState,
  actions: unknown,
): MockupAction[] {
  if (!Array.isArray(actions)) {
    return [];
  }

  const allowedNodes = new Set(Object.keys(state.nodes));
  const allowedTokens = new Set(Object.keys(state.tokens));
  const result: MockupAction[] = [];

  for (const action of actions) {
    if (!action || typeof action !== "object" || !("type" in action)) {
      continue;
    }

    const type = String(action.type || "");
    const reason = String("reason" in action ? action.reason : "").trim() || "Model generated change.";

    if (type === "set-theme-vars") {
      const vars = Object.fromEntries(
        Object.entries(
          ("vars" in action && action.vars && typeof action.vars === "object"
            ? action.vars
            : {}) as Record<string, unknown>,
        )
          .filter(([key, value]) => allowedTokens.has(key) && typeof value === "string" && value.trim())
          .map(([key, value]) => [key, String(value).trim()]),
      );

      if (Object.keys(vars).length > 0) {
        result.push({
          type,
          reason,
          vars,
        });
      }
      continue;
    }

    const nodeId = String("nodeId" in action ? action.nodeId : "").trim();
    if (!allowedNodes.has(nodeId)) {
      continue;
    }

    if (type === "set-node-styles") {
      const styles = Object.fromEntries(
        Object.entries(
          ("styles" in action && action.styles && typeof action.styles === "object"
            ? action.styles
            : {}) as Record<string, unknown>,
        )
          .filter(([key, value]) => key.trim() && typeof value === "string" && value.trim())
          .map(([key, value]) => [key.trim(), String(value).trim()]),
      );

      if (Object.keys(styles).length > 0) {
        result.push({
          type,
          nodeId,
          reason,
          styles,
        });
      }
      continue;
    }

    if (type === "set-node-text") {
      const text = String("text" in action ? action.text : "").trim();
      if (text) {
        result.push({
          type,
          nodeId,
          reason,
          text,
        });
      }
    }
  }

  return result;
}

export async function generateRealProposal(input: {
  instruction: string;
  selection: SelectedElementContext;
  state: MockupProjectState;
  files: WorkspaceFile[];
}): Promise<ProposalResult> {
  const config = loadProviderConfig();
  if (!config) {
    throw new Error(
      "AI provider is not configured. Set OPENAI_API_KEY (and optionally OPENAI_BASE_URL / OPENAI_MODEL), or create .ai-workbench/provider.json.",
    );
  }

  const payload: Record<string, unknown> = {
    model: config.model,
    temperature: 0.2,
    messages: [
      {
        role: "system",
        content: buildSystemPrompt(),
      },
      {
        role: "user",
        content: buildUserPayload(input),
      },
    ],
  };

  if (config.reasoningEffort) {
    payload.reasoning_effort = config.reasoningEffort;
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`AI request failed (${response.status}): ${detail.slice(0, 500)}`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  const message = ((data.choices as Array<Record<string, unknown>> | undefined)?.[0]
    ?.message ?? {}) as Record<string, unknown>;
  const rawText = extractTextContent(message.content);
  const jsonText = extractJsonObject(rawText);
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  const actions = validateActions(input.state, parsed.actions);

  if (actions.length === 0) {
    throw new Error("Model returned no valid actions for the current mockup state.");
  }

  return {
    summary: String(parsed.summary || "Generated style patch").trim(),
    assistantText: String(parsed.assistantText || "Prepared a style proposal.").trim(),
    actions,
  };
}
