export interface SelectionRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface SelectedNodeSummary {
  tagName: string;
  id: string | null;
  classList: string[];
}

export interface AncestorSummary extends SelectedNodeSummary {
  depth: number;
  textSnippet: string;
}

export interface SelectedElementContext {
  pageUrl: string;
  nodeId: string | null;
  tagName: string;
  id: string | null;
  classList: string[];
  textSnippet: string;
  rect: SelectionRect;
  selectorCandidates: string[];
  ancestorChain: AncestorSummary[];
  outerHTMLExcerpt: string;
  computedStyleSample: Record<string, string>;
}

export interface SelectionAnchor {
  pageUrl: string;
  nodeId: string | null;
  domPath: number[];
  selectorCandidates: string[];
  textSnippet: string;
  tagName: string;
  classFingerprint: string[];
  nthOfType: number;
  ancestorFingerprints: Array<{
    tagName: string;
    id: string | null;
    classList: string[];
  }>;
}

export type SelectionRestoreState = "idle" | "restoring" | "restored" | "stale";

export interface MockupNodeState {
  text?: string;
  styles: Record<string, string>;
}

export interface MockupProjectState {
  tokens: Record<string, string>;
  nodes: Record<string, MockupNodeState>;
}

export interface WorkspaceFile {
  path: string;
  language: "html" | "css" | "json";
  content: string;
}

export type MockupAction =
  | {
      type: "set-theme-vars";
      vars: Record<string, string>;
      reason: string;
    }
  | {
      type: "set-node-styles";
      nodeId: string;
      styles: Record<string, string>;
      reason: string;
    }
  | {
      type: "set-node-text";
      nodeId: string;
      text: string;
      reason: string;
    };

export interface PatchPreview {
  id: string;
  status: "draft" | "applied" | "reverted";
  summary: string;
  assistantText: string;
  diffText: string;
  changedFiles: string[];
  createdAt: string;
  actions: MockupAction[];
  beforeState: MockupProjectState;
  afterState: MockupProjectState;
}

export interface AiMessage {
  id: string;
  role: "user" | "assistant" | "system";
  kind: string;
  content: {
    text?: string;
    instruction?: string;
    summary?: string;
    nodeId?: string | null;
    changedFiles?: string[];
  };
  createdAt: string;
}

export interface ProposalResult {
  summary: string;
  assistantText: string;
  actions: MockupAction[];
}
