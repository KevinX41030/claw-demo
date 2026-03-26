import type {
  MockupAction,
  MockupProjectState,
  ProposalResult,
  SelectedElementContext,
} from "../types/ai";

function normalize(input: string) {
  return input.trim().toLowerCase();
}

function includesAny(source: string, patterns: string[]) {
  return patterns.some((pattern) => source.includes(pattern));
}

function readQuotedText(instruction: string) {
  const match = instruction.match(/["“](.+?)["”]/);
  return match?.[1]?.trim() || null;
}

function targetTextLike(selection: SelectedElementContext) {
  return ["h1", "h2", "h3", "p", "span", "button"].includes(selection.tagName);
}

function buildThemeAction(instruction: string): MockupAction | null {
  const text = normalize(instruction);

  if (includesAny(text, ["premium", "luxury", "cinematic", "midnight", "dark", "夜", "深色"])) {
    return {
      type: "set-theme-vars",
      reason: "Shift the mockup into a darker, premium palette.",
      vars: {
        "--page-bg": "#111111",
        "--page-grid": "rgba(255, 255, 255, 0.06)",
        "--surface": "rgba(28, 27, 27, 0.78)",
        "--surface-strong": "#1a1919",
        "--surface-accent": "rgba(212, 175, 55, 0.14)",
        "--text-strong": "#f4efe8",
        "--text-muted": "rgba(244, 239, 232, 0.72)",
        "--accent": "#d4af37",
        "--accent-strong": "#9f7a13",
        "--accent-contrast": "#171411",
        "--accent-secondary": "#7ab8a2",
        "--card-border": "rgba(255, 255, 255, 0.12)",
        "--hero-glow": "rgba(212, 175, 55, 0.18)",
        "--shadow": "0 28px 70px rgba(0, 0, 0, 0.42)",
      },
    };
  }

  if (includesAny(text, ["editorial", "airy", "clean", "bright", "light", "轻", "通透"])) {
    return {
      type: "set-theme-vars",
      reason: "Open up the page with a lighter editorial palette.",
      vars: {
        "--page-bg": "#f4efe5",
        "--page-grid": "rgba(63, 57, 49, 0.05)",
        "--surface": "rgba(255, 255, 255, 0.88)",
        "--surface-strong": "#ffffff",
        "--surface-accent": "rgba(98, 129, 255, 0.08)",
        "--text-strong": "#171411",
        "--text-muted": "rgba(23, 20, 17, 0.64)",
        "--accent": "#5a6ff2",
        "--accent-strong": "#3c51d4",
        "--accent-contrast": "#ffffff",
        "--accent-secondary": "#335fbb",
        "--card-border": "rgba(23, 20, 17, 0.1)",
        "--hero-glow": "rgba(90, 111, 242, 0.18)",
        "--shadow": "0 24px 60px rgba(89, 84, 74, 0.14)",
      },
    };
  }

  if (includesAny(text, ["green", "emerald", "mint", "forest", "绿", "薄荷"])) {
    return {
      type: "set-theme-vars",
      reason: "Retune the accent system toward emerald.",
      vars: {
        "--accent": "#1e8c74",
        "--accent-strong": "#145e4e",
        "--accent-contrast": "#f4fffb",
        "--accent-secondary": "#6aa37c",
        "--hero-glow": "rgba(30, 140, 116, 0.16)",
      },
    };
  }

  if (includesAny(text, ["blue", "cobalt", "ocean", "sapphire", "蓝"])) {
    return {
      type: "set-theme-vars",
      reason: "Shift the accent system toward cobalt.",
      vars: {
        "--accent": "#3466f6",
        "--accent-strong": "#2246ab",
        "--accent-contrast": "#f8fbff",
        "--accent-secondary": "#5da1cb",
        "--hero-glow": "rgba(52, 102, 246, 0.16)",
      },
    };
  }

  return null;
}

function buildNodeStyleUpdates(
  instruction: string,
  selection: SelectedElementContext,
) {
  const text = normalize(instruction);
  const styles: Record<string, string> = {};
  const targetIsText = targetTextLike(selection);

  if (includesAny(text, ["bigger", "larger", "bold", "stronger", "更大", "突出", "更醒目"])) {
    if (targetIsText) {
      styles["font-size"] = selection.tagName === "h1" ? "72px" : selection.tagName === "h3" ? "30px" : "20px";
      styles["line-height"] = selection.tagName === "p" ? "1.75" : "1";
      styles["letter-spacing"] = selection.tagName.startsWith("h") ? "-0.05em" : "0";
      styles["font-weight"] = selection.tagName === "p" ? "500" : "700";
    } else {
      styles.padding = "32px";
      styles.gap = "20px";
    }
  }

  if (includesAny(text, ["smaller", "tighter", "compact", "更紧凑", "更小"])) {
    styles.padding = "18px";
    styles.gap = "10px";
    if (targetIsText) {
      styles["font-size"] = selection.tagName.startsWith("h") ? "36px" : "14px";
      styles["line-height"] = "1.45";
    }
  }

  if (includesAny(text, ["space", "spacing", "roomy", "air", "留白", "呼吸感"])) {
    styles.padding = "30px";
    styles.gap = "18px";
    styles["margin-top"] = "18px";
  }

  if (includesAny(text, ["rounded", "rounder", "softer", "圆角", "更柔和"])) {
    styles["border-radius"] = "32px";
  }

  if (includesAny(text, ["glass", "frosted", "玻璃", "磨砂"])) {
    styles.background = "rgba(255, 255, 255, 0.62)";
    styles["backdrop-filter"] = "blur(18px)";
    styles.border = "1px solid rgba(255, 255, 255, 0.4)";
  }

  if (includesAny(text, ["card", "elevated", "shadow", "卡片", "悬浮"])) {
    styles.background = "var(--surface-strong)";
    styles["box-shadow"] = "0 18px 40px rgba(66, 43, 27, 0.16)";
    styles.border = "1px solid var(--card-border)";
  }

  if (includesAny(text, ["center", "centered", "居中"])) {
    styles["text-align"] = "center";
    styles["justify-items"] = "center";
  }

  if (includesAny(text, ["accent", "cta", "button", "强调按钮", "按钮"])) {
    styles.background = "linear-gradient(135deg, var(--accent), var(--accent-secondary))";
    styles.color = "var(--accent-contrast)";
    styles["box-shadow"] = "0 16px 32px rgba(45, 106, 91, 0.2)";
  }

  return styles;
}

function buildTextAction(
  instruction: string,
  selection: SelectedElementContext,
) {
  const quoted = readQuotedText(instruction);
  if (!quoted || !selection.nodeId || !targetTextLike(selection)) {
    return null;
  }

  return {
    type: "set-node-text",
    nodeId: selection.nodeId,
    text: quoted,
    reason: "Replace the selected text with the quoted copy from the prompt.",
  } satisfies MockupAction;
}

function defaultStyleAction(selection: SelectedElementContext) {
  if (!selection.nodeId) {
    return null;
  }

  if (targetTextLike(selection)) {
    const styles: Record<string, string> = {
      color: "var(--text-strong)",
      "font-weight": selection.tagName === "p" ? "500" : "700",
      "letter-spacing": selection.tagName.startsWith("h") ? "-0.04em" : "0",
    };
    return {
      type: "set-node-styles",
      nodeId: selection.nodeId,
      reason: "Nudge text hierarchy for clearer emphasis.",
      styles,
    } satisfies MockupAction;
  }

  const styles: Record<string, string> = {
    background: "var(--surface-strong)",
    border: "1px solid var(--card-border)",
    "box-shadow": "0 18px 40px rgba(66, 43, 27, 0.12)",
  };
  return {
    type: "set-node-styles",
    nodeId: selection.nodeId,
    reason: "Give the selected block more definition.",
    styles,
  } satisfies MockupAction;
}

function summarizeActions(actions: MockupAction[], selection: SelectedElementContext) {
  const touchedTheme = actions.some((action) => action.type === "set-theme-vars");
  const touchedText = actions.some((action) => action.type === "set-node-text");
  const touchedNode = actions.some((action) => action.type === "set-node-styles");
  const label = selection.nodeId ?? selection.tagName;
  const parts: string[] = [];

  if (touchedTheme) {
    parts.push("调整整体主题");
  }
  if (touchedNode) {
    parts.push(`强化 ${label} 的视觉层级`);
  }
  if (touchedText) {
    parts.push("更新选中文案");
  }

  return parts.join("，") || "生成基础样式提案";
}

export function createStyleMockupProposal(input: {
  instruction: string;
  selection: SelectedElementContext;
  state: MockupProjectState;
}): ProposalResult {
  const { instruction, selection } = input;
  const actions: MockupAction[] = [];
  const themeAction = buildThemeAction(instruction);

  if (themeAction) {
    actions.push(themeAction);
  }

  if (selection.nodeId) {
    const nodeStyles = buildNodeStyleUpdates(instruction, selection);
    if (Object.keys(nodeStyles).length > 0) {
      actions.push({
        type: "set-node-styles",
        nodeId: selection.nodeId,
        styles: nodeStyles,
        reason: "Apply inferred visual adjustments to the selected node.",
      });
    }
  }

  const textAction = buildTextAction(instruction, selection);
  if (textAction) {
    actions.push(textAction);
  }

  if (actions.length === 0) {
    const fallback = defaultStyleAction(selection);
    if (fallback) {
      actions.push(fallback);
    }
  }

  const summary = summarizeActions(actions, selection);
  const touchedParts = actions.map((action) => action.reason).join(" ");
  const assistantText = [
    `已为 ${selection.nodeId ?? `<${selection.tagName}>`} 准备一份样式稿提案。`,
    touchedParts,
    "这一步还没有直接写进画布，而是先生成可审阅的 HTML/CSS diff。",
  ].join(" ");

  return {
    summary,
    assistantText,
    actions,
  };
}
