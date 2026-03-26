import type {
  MockupProjectState,
  ProposalResult,
  SelectedElementContext,
  WorkspaceFile,
} from "../types/ai";

export interface WorkspaceSnapshot {
  state: MockupProjectState;
  files: WorkspaceFile[];
  revision: number;
}

export interface ApiConfig {
  providerConfigured: boolean;
  model: string | null;
  baseUrl: string | null;
  providerConfigPath: string;
  workspaceRoot: string;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (!response.ok) {
    throw new Error(data?.error || `Request failed with ${response.status}`);
  }

  return data as T;
}

export async function fetchApiConfig() {
  return parseResponse<ApiConfig>(await fetch("/api/config"));
}

export async function fetchWorkspace() {
  return parseResponse<WorkspaceSnapshot>(await fetch("/api/workspace"));
}

export async function saveWorkspace(state: MockupProjectState) {
  return parseResponse<WorkspaceSnapshot>(
    await fetch("/api/workspace", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ state }),
    }),
  );
}

export async function createProposal(input: {
  instruction: string;
  selection: SelectedElementContext;
  state: MockupProjectState;
  files: WorkspaceFile[];
}) {
  return parseResponse<{ proposal: ProposalResult }>(
    await fetch("/api/proposals", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    }),
  );
}
