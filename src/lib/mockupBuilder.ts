import { INITIAL_PROJECT_STATE } from "../data/mockupState";
import type {
  MockupAction,
  MockupProjectState,
  WorkspaceFile,
} from "../types/ai";

const HTML_FILE_PATH = "mockup/index.html";
const CSS_FILE_PATH = "mockup/styles.css";

const BASE_CSS = `
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  min-height: 100%;
}

body {
  font-family: "Space Grotesk", "Avenir Next", "Segoe UI", sans-serif;
  color: var(--text-strong);
  background:
    radial-gradient(circle at 12% 16%, var(--hero-glow), transparent 28%),
    radial-gradient(circle at 88% 20%, rgba(45, 106, 91, 0.16), transparent 30%),
    linear-gradient(180deg, #fbf6eb 0%, var(--page-bg) 100%);
}

body::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(var(--page-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--page-grid) 1px, transparent 1px);
  background-size: 26px 26px;
  mask-image: radial-gradient(circle at center, black 34%, transparent 100%);
}

.mockup-page {
  min-height: 100vh;
  padding: 40px;
}

.mockup-shell {
  position: relative;
  max-width: 1240px;
  margin: 0 auto;
  border-radius: 32px;
  border: 1px solid var(--card-border);
  background: linear-gradient(180deg, rgba(255, 252, 246, 0.88) 0%, rgba(255, 248, 236, 0.82) 100%);
  box-shadow: var(--shadow);
  overflow: hidden;
}

.mockup-topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 24px;
  border-bottom: 1px solid var(--card-border);
  background: rgba(255, 255, 255, 0.46);
  backdrop-filter: blur(14px);
}

.mockup-topbar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font: 600 12px/1.2 "IBM Plex Mono", monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.mockup-topbar-brand-dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--accent), var(--accent-secondary));
  box-shadow: 0 0 0 6px rgba(216, 93, 47, 0.08);
}

.mockup-topbar-meta {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.mockup-pill {
  border-radius: 999px;
  padding: 8px 12px;
  border: 1px solid var(--card-border);
  background: rgba(255, 255, 255, 0.76);
  font: 500 12px/1 "IBM Plex Mono", monospace;
  color: var(--text-muted);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.9fr);
  gap: 28px;
  padding: 30px 30px 18px;
}

.hero-copy-block,
.insight-panel,
.feature-card {
  position: relative;
  border: 1px solid var(--card-border);
  border-radius: 28px;
  background: var(--surface);
  backdrop-filter: blur(16px);
}

.hero-copy-block {
  padding: 34px;
}

.hero-copy-block::after {
  content: "";
  position: absolute;
  right: -28px;
  top: 20px;
  width: 200px;
  height: 200px;
  border-radius: 999px;
  background: radial-gradient(circle, var(--hero-glow), transparent 72%);
  pointer-events: none;
}

.hero-kicker {
  margin: 0;
  font: 600 13px/1.1 "IBM Plex Mono", monospace;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--accent-secondary);
}

.hero-title {
  max-width: 10ch;
  margin: 18px 0 0;
  font-size: 64px;
  line-height: 0.94;
  letter-spacing: -0.06em;
}

.hero-copy {
  max-width: 560px;
  margin: 18px 0 0;
  font-size: 18px;
  line-height: 1.65;
  color: var(--text-muted);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 26px;
}

.mockup-button {
  border: none;
  border-radius: 999px;
  padding: 13px 18px;
  font: inherit;
  font-size: 15px;
  cursor: pointer;
  transition: transform 180ms ease, box-shadow 180ms ease, background-color 180ms ease;
}

.mockup-button:hover {
  transform: translateY(-1px);
}

.mockup-button.is-primary {
  color: var(--accent-contrast);
  background: linear-gradient(135deg, var(--accent), var(--accent-secondary));
  box-shadow: 0 16px 32px rgba(45, 106, 91, 0.2);
}

.mockup-button.is-secondary {
  color: var(--text-strong);
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid var(--card-border);
}

.insight-panel {
  display: grid;
  gap: 18px;
  padding: 28px;
  align-content: start;
  background:
    linear-gradient(160deg, rgba(255, 255, 255, 0.86) 0%, rgba(255, 247, 238, 0.7) 100%);
}

.insight-eyebrow {
  margin: 0;
  font: 600 12px/1.1 "IBM Plex Mono", monospace;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.insight-value {
  margin: 0;
  font-size: 34px;
  line-height: 1;
  letter-spacing: -0.04em;
}

.insight-copy {
  margin: 0;
  font-size: 15px;
  line-height: 1.7;
  color: var(--text-muted);
}

.signal-list {
  display: grid;
  gap: 10px;
}

.signal-chip {
  padding: 12px 14px;
  border-radius: 18px;
  border: 1px solid var(--card-border);
  background: rgba(255, 255, 255, 0.78);
  font: 500 13px/1.4 "IBM Plex Mono", monospace;
  color: var(--text-strong);
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  padding: 0 30px 30px;
}

.feature-card {
  padding: 24px;
  min-height: 210px;
}

.feature-title {
  margin: 0 0 12px;
  font-size: 24px;
  letter-spacing: -0.04em;
}

.feature-copy {
  margin: 0;
  font-size: 15px;
  line-height: 1.75;
  color: var(--text-muted);
}

@media (max-width: 980px) {
  .mockup-page {
    padding: 22px;
  }

  .hero-grid,
  .feature-grid {
    grid-template-columns: 1fr;
  }

  .hero-title {
    max-width: none;
    font-size: 48px;
  }
}

@media (max-width: 720px) {
  .mockup-page {
    padding: 14px;
  }

  .mockup-topbar,
  .hero-grid,
  .feature-grid {
    padding-left: 18px;
    padding-right: 18px;
  }

  .hero-copy-block,
  .insight-panel,
  .feature-card {
    border-radius: 22px;
  }

  .hero-copy-block {
    padding: 22px;
  }

  .hero-title {
    font-size: 40px;
  }
}
`;

function cloneNodeMap(state: MockupProjectState["nodes"]) {
  return Object.fromEntries(
    Object.entries(state).map(([nodeId, value]) => [
      nodeId,
      {
        text: value.text,
        styles: { ...value.styles },
      },
    ]),
  );
}

export function cloneProjectState(state: MockupProjectState): MockupProjectState {
  return {
    tokens: { ...state.tokens },
    nodes: cloneNodeMap(state.nodes),
  };
}

export function createInitialProjectState() {
  return cloneProjectState(INITIAL_PROJECT_STATE);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderTokenBlock(tokens: Record<string, string>) {
  const lines = Object.entries(tokens)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `  ${key}: ${value};`);
  return `:root {\n${lines.join("\n")}\n}`;
}

function renderNodeOverrides(state: MockupProjectState) {
  const entries = Object.entries(state.nodes)
    .filter(([, node]) => Object.keys(node.styles).length > 0)
    .sort(([a], [b]) => a.localeCompare(b));

  if (entries.length === 0) {
    return "/* No node overrides yet. */";
  }

  return entries
    .map(([nodeId, node]) => {
      const declarations = Object.entries(node.styles)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([property, value]) => `  ${property}: ${value};`)
        .join("\n");
      return `[data-ca-node="${nodeId}"] {\n${declarations}\n}`;
    })
    .join("\n\n");
}

function nodeText(state: MockupProjectState, nodeId: string) {
  return escapeHtml(state.nodes[nodeId]?.text ?? "");
}

function renderHtmlBody(state: MockupProjectState) {
  return `
    <div class="mockup-page" data-ca-node="page-shell">
      <main class="mockup-shell">
        <div class="mockup-topbar">
          <div class="mockup-topbar-brand">
            <span class="mockup-topbar-brand-dot"></span>
            <span>Castaly x Onlook HTML draft</span>
          </div>
          <div class="mockup-topbar-meta">
            <span class="mockup-pill">Inspectable DOM</span>
            <span class="mockup-pill">Patch-first edits</span>
            <span class="mockup-pill">Exportable source</span>
          </div>
        </div>

        <section class="hero-grid">
          <div class="hero-copy-block" data-ca-node="hero-copy-block">
            <p class="hero-kicker" data-ca-node="hero-kicker">${nodeText(state, "hero-kicker")}</p>
            <h1 class="hero-title" data-ca-node="hero-title">${nodeText(state, "hero-title")}</h1>
            <p class="hero-copy" data-ca-node="hero-copy">${nodeText(state, "hero-copy")}</p>
            <div class="hero-actions" data-ca-node="hero-actions">
              <button class="mockup-button is-primary" data-ca-node="primary-cta">${nodeText(state, "primary-cta")}</button>
              <button class="mockup-button is-secondary" data-ca-node="secondary-cta">${nodeText(state, "secondary-cta")}</button>
            </div>
          </div>

          <aside class="insight-panel" data-ca-node="insight-panel">
            <p class="insight-eyebrow" data-ca-node="insight-label">${nodeText(state, "insight-label")}</p>
            <h2 class="insight-value" data-ca-node="insight-value">${nodeText(state, "insight-value")}</h2>
            <p class="insight-copy" data-ca-node="insight-copy">${nodeText(state, "insight-copy")}</p>
            <div class="signal-list">
              <div class="signal-chip" data-ca-node="signal-one">${nodeText(state, "signal-one")}</div>
              <div class="signal-chip" data-ca-node="signal-two">${nodeText(state, "signal-two")}</div>
              <div class="signal-chip" data-ca-node="signal-three">${nodeText(state, "signal-three")}</div>
            </div>
          </aside>
        </section>

        <section class="feature-grid">
          <article class="feature-card" data-ca-node="feature-card-1">
            <h3 class="feature-title" data-ca-node="feature-title-1">${nodeText(state, "feature-title-1")}</h3>
            <p class="feature-copy" data-ca-node="feature-copy-1">${nodeText(state, "feature-copy-1")}</p>
          </article>

          <article class="feature-card" data-ca-node="feature-card-2">
            <h3 class="feature-title" data-ca-node="feature-title-2">${nodeText(state, "feature-title-2")}</h3>
            <p class="feature-copy" data-ca-node="feature-copy-2">${nodeText(state, "feature-copy-2")}</p>
          </article>

          <article class="feature-card" data-ca-node="feature-card-3">
            <h3 class="feature-title" data-ca-node="feature-title-3">${nodeText(state, "feature-title-3")}</h3>
            <p class="feature-copy" data-ca-node="feature-copy-3">${nodeText(state, "feature-copy-3")}</p>
          </article>
        </section>
      </main>
    </div>
  `.trim();
}

function buildHtmlFileContent(state: MockupProjectState) {
  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "  <head>",
    '    <meta charset="UTF-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    "    <title>Castaly HTML Mockup</title>",
    '    <link rel="stylesheet" href="./styles.css" />',
    "  </head>",
    "  <body>",
    "    <!-- Generated from structured mockup state. -->",
    "    <!-- Each block keeps a stable data-ca-node id for inspect + patch loops. -->",
    renderHtmlBody(state)
      .split("\n")
      .map((line) => `    ${line}`)
      .join("\n"),
    "  </body>",
    "</html>",
  ].join("\n");
}

export function buildStylesFile(state: MockupProjectState) {
  return [renderTokenBlock(state.tokens), "", BASE_CSS.trim(), "", "/* Node overrides */", renderNodeOverrides(state)].join("\n\n");
}

export function buildWorkspaceFiles(state: MockupProjectState): WorkspaceFile[] {
  return [
    {
      path: HTML_FILE_PATH,
      language: "html",
      content: buildHtmlFileContent(state),
    },
    {
      path: CSS_FILE_PATH,
      language: "css",
      content: buildStylesFile(state),
    },
  ];
}

export function buildPreviewDocument(state: MockupProjectState) {
  const styles = buildStylesFile(state);
  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "  <head>",
    '    <meta charset="UTF-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    "    <title>Castaly HTML Mockup</title>",
    "    <style>",
    styles,
    "    </style>",
    "  </head>",
    "  <body>",
    renderHtmlBody(state),
    "  </body>",
    "</html>",
  ].join("\n");
}

export function applyMockupActions(
  state: MockupProjectState,
  actions: MockupAction[],
) {
  const nextState = cloneProjectState(state);

  for (const action of actions) {
    if (action.type === "set-theme-vars") {
      Object.assign(nextState.tokens, action.vars);
      continue;
    }

    const target = nextState.nodes[action.nodeId];
    if (!target) {
      continue;
    }

    if (action.type === "set-node-styles") {
      Object.assign(target.styles, action.styles);
      continue;
    }

    if (action.type === "set-node-text") {
      target.text = action.text;
    }
  }

  return nextState;
}

function createSingleFileDiff(path: string, previous: string, next: string) {
  if (previous === next) {
    return "";
  }

  const beforeLines = previous.split("\n");
  const afterLines = next.split("\n");
  let start = 0;

  while (
    start < beforeLines.length &&
    start < afterLines.length &&
    beforeLines[start] === afterLines[start]
  ) {
    start += 1;
  }

  let endBefore = beforeLines.length - 1;
  let endAfter = afterLines.length - 1;

  while (
    endBefore >= start &&
    endAfter >= start &&
    beforeLines[endBefore] === afterLines[endAfter]
  ) {
    endBefore -= 1;
    endAfter -= 1;
  }

  const removed = beforeLines.slice(start, endBefore + 1).map((line) => `-${line}`);
  const added = afterLines.slice(start, endAfter + 1).map((line) => `+${line}`);

  return [
    `--- ${path}`,
    `+++ ${path}`,
    `@@ line ${start + 1} @@`,
    ...removed,
    ...added,
  ].join("\n");
}

export function buildWorkspaceDiff(
  beforeFiles: WorkspaceFile[],
  afterFiles: WorkspaceFile[],
) {
  const beforeMap = new Map(beforeFiles.map((file) => [file.path, file.content]));
  return afterFiles
    .map((file) => createSingleFileDiff(file.path, beforeMap.get(file.path) ?? "", file.content))
    .filter(Boolean)
    .join("\n\n");
}
