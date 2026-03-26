import fs from "node:fs";
import path from "node:path";
import {
  buildWorkspaceFiles,
  cloneProjectState,
  createInitialProjectState,
} from "../src/lib/mockupBuilder";
import type { MockupProjectState, WorkspaceFile } from "../src/types/ai";

const workspaceRoot = path.resolve(process.cwd(), "workspace");
const workspaceStatePath = path.join(workspaceRoot, "mockup.state.json");

function ensureDirectory(dirPath: string) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function readJsonFile<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) {
    return null;
  }

  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return null;
  }
}

function writeWorkspaceFiles(files: WorkspaceFile[]) {
  for (const file of files) {
    const absolutePath = path.join(workspaceRoot, file.path);
    ensureDirectory(path.dirname(absolutePath));
    fs.writeFileSync(absolutePath, file.content, "utf8");
  }
}

export function loadWorkspaceState(): MockupProjectState {
  const persisted = readJsonFile<MockupProjectState>(workspaceStatePath);
  if (persisted) {
    return persisted;
  }

  const initialState = createInitialProjectState();
  persistWorkspaceState(initialState);
  return initialState;
}

export function persistWorkspaceState(state: MockupProjectState) {
  ensureDirectory(workspaceRoot);
  const normalizedState = cloneProjectState(state);
  const files = buildWorkspaceFiles(normalizedState);
  fs.writeFileSync(workspaceStatePath, JSON.stringify(normalizedState, null, 2), "utf8");
  writeWorkspaceFiles(files);
  return {
    state: normalizedState,
    files,
    revision: Date.now(),
  };
}

export function getWorkspaceSnapshot() {
  const state = loadWorkspaceState();
  const files = buildWorkspaceFiles(state);
  writeWorkspaceFiles(files);

  return {
    state,
    files,
    revision: fs.existsSync(workspaceStatePath)
      ? fs.statSync(workspaceStatePath).mtimeMs
      : Date.now(),
  };
}

export function getWorkspaceRoot() {
  return workspaceRoot;
}
