import { useEffect, useMemo, useState } from "react";
import { AiWorkbenchDrawer } from "./components/AiWorkbenchDrawer";
import { DemoPreview } from "./components/DemoPreview";
import { SourcePanel } from "./components/SourcePanel";
import { Toolbar } from "./components/Toolbar";
import {
  createProposal,
  fetchApiConfig,
  fetchWorkspace,
  saveWorkspace,
  type ApiConfig,
} from "./lib/apiClient";
import {
  applyMockupActions,
  buildWorkspaceDiff,
  buildWorkspaceFiles,
  cloneProjectState,
} from "./lib/mockupBuilder";
import type {
  AiMessage,
  MockupProjectState,
  PatchPreview,
  SelectedElementContext,
  SelectionAnchor,
  SelectionRestoreState,
  WorkspaceFile,
} from "./types/ai";

function createMessage(
  role: AiMessage["role"],
  kind: string,
  content: AiMessage["content"],
): AiMessage {
  return {
    id: crypto.randomUUID(),
    role,
    kind,
    content,
    createdAt: new Date().toISOString(),
  };
}

export default function App() {
  const [projectState, setProjectState] = useState<MockupProjectState | null>(null);
  const [workspaceFiles, setWorkspaceFiles] = useState<WorkspaceFile[]>([]);
  const [workspaceRevision, setWorkspaceRevision] = useState<number>(0);
  const [apiConfig, setApiConfig] = useState<ApiConfig | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(true);
  const [inspectorEnabled, setInspectorEnabled] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [selection, setSelection] = useState<SelectedElementContext | null>(null);
  const [selectionAnchor, setSelectionAnchor] = useState<SelectionAnchor | null>(null);
  const [restoreState, setRestoreState] = useState<SelectionRestoreState>("idle");
  const [ancestorSelectRequest, setAncestorSelectRequest] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([
    createMessage("assistant", "welcome", {
      text: "这个 demo 先聚焦一件事：选中 HTML 节点，通过对话生成样式稿提案，再审阅 diff 并应用。",
    }),
  ]);
  const [composerText, setComposerText] = useState("");
  const [pendingPatch, setPendingPatch] = useState<PatchPreview | null>(null);
  const [patchHistory, setPatchHistory] = useState<PatchPreview[]>([]);
  const [jobState, setJobState] = useState<"idle" | "streaming" | "waitingConfirm">("idle");
  const [pendingInstruction, setPendingInstruction] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const [sourceTab, setSourceTab] = useState("mockup/index.html");

  const actionLogFile = useMemo<WorkspaceFile>(() => ({
    path: "mockup/actions.json",
    language: "json",
    content: JSON.stringify(
      patchHistory.map((patch) => ({
        id: patch.id,
        status: patch.status,
        summary: patch.summary,
        createdAt: patch.createdAt,
        changedFiles: patch.changedFiles,
        actions: patch.actions,
      })),
      null,
      2,
    ),
  }), [patchHistory]);

  const sourceFiles = useMemo(() => [...workspaceFiles, actionLogFile], [workspaceFiles, actionLogFile]);

  useEffect(() => {
    void (async () => {
      try {
        const [config, workspace] = await Promise.all([
          fetchApiConfig(),
          fetchWorkspace(),
        ]);
        setApiConfig(config);
        setProjectState(workspace.state);
        setWorkspaceFiles(workspace.files);
        setWorkspaceRevision(workspace.revision);
        setWorkspaceError(null);
      } catch (error) {
        setWorkspaceError(error instanceof Error ? error.message : "Failed to load workspace");
      } finally {
        setIsWorkspaceLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (sourceFiles.length > 0 && !sourceFiles.some((file) => file.path === sourceTab)) {
      setSourceTab(sourceFiles[0].path);
    }
  }, [sourceFiles, sourceTab]);

  const aiStatusText = (() => {
    if (jobState === "streaming") {
      return "处理中";
    }
    if (pendingPatch) {
      return "待确认";
    }
    if (selection) {
      return inspectorEnabled ? "已锁定元素" : "保留选区";
    }
    return inspectorEnabled ? "点击页面元素" : "待机";
  })();

  const statusText = `${workspaceFiles.length} 个真实源文件 + action log · ${patchHistory.length} 次已应用修改`;

  const previewUrl = workspaceRevision > 0
    ? `/preview/mockup/index.html?v=${workspaceRevision}`
    : "/preview/mockup/index.html";

  if (isWorkspaceLoading) {
    return (
      <div className="shell loading-shell">
        <div className="loading-card">
          <strong>Loading workspace…</strong>
          <span>正在连接本地 HTML demo server 并读取真实 mockup 文件。</span>
        </div>
      </div>
    );
  }

  if (workspaceError || !projectState) {
    return (
      <div className="shell loading-shell">
        <div className="loading-card is-error">
          <strong>Workspace unavailable</strong>
          <span>{workspaceError || "Unknown workspace error"}</span>
          <pre>{`需要先启动:\nnpm run dev:server`}</pre>
        </div>
      </div>
    );
  }

  async function handleSubmit() {
    if (!selection || !composerText.trim() || !projectState) {
      return;
    }

    const instruction = composerText.trim();
    const stateSnapshot = cloneProjectState(projectState);
    const selectionSnapshot = selection;
    const beforeFiles = workspaceFiles.length > 0 ? workspaceFiles : buildWorkspaceFiles(stateSnapshot);

    setMessages((current) => [
      ...current,
      createMessage("user", "instruction", {
        instruction,
        nodeId: selectionSnapshot.nodeId,
      }),
    ]);
    setComposerText("");
    setPendingPatch(null);
    setPendingInstruction(instruction);
    setStreamingText("正在调用真实模型生成结构化样式提案…");
    setJobState("streaming");

    try {
      const { proposal } = await createProposal({
        instruction,
        selection: selectionSnapshot,
        state: stateSnapshot,
        files: beforeFiles,
      });
      const afterState = applyMockupActions(stateSnapshot, proposal.actions);
      const afterFiles = buildWorkspaceFiles(afterState);
      const patch: PatchPreview = {
        id: crypto.randomUUID(),
        status: "draft",
        summary: proposal.summary,
        assistantText: proposal.assistantText,
        diffText: buildWorkspaceDiff(beforeFiles, afterFiles),
        changedFiles: afterFiles
          .filter((file, index) => file.content !== beforeFiles[index]?.content)
          .map((file) => file.path),
        createdAt: new Date().toISOString(),
        actions: proposal.actions,
        beforeState: stateSnapshot,
        afterState,
      };

      setPendingPatch(patch);
      setPendingInstruction(null);
      setStreamingText(null);
      setJobState("waitingConfirm");
      setMessages((current) => [
        ...current,
        createMessage("assistant", "diff_summary", {
          text: proposal.assistantText,
          summary: proposal.summary,
          changedFiles: patch.changedFiles,
        }),
      ]);
    } catch (error) {
      setPendingInstruction(null);
      setStreamingText(null);
      setJobState("idle");
      setMessages((current) => [
        ...current,
        createMessage("system", "error", {
          text: error instanceof Error ? error.message : "Failed to generate proposal",
        }),
      ]);
    }
  }

  async function handleApplyPatch() {
    if (!pendingPatch) {
      return;
    }

    try {
      const appliedPatch: PatchPreview = {
        ...pendingPatch,
        status: "applied",
      };

      const snapshot = await saveWorkspace(appliedPatch.afterState);
      setProjectState(snapshot.state);
      setWorkspaceFiles(snapshot.files);
      setWorkspaceRevision(snapshot.revision);
      setPatchHistory((current) => [...current, appliedPatch]);
      setPendingPatch(null);
      setJobState("idle");
      setMessages((current) => [
        ...current,
        createMessage("assistant", "apply_result", {
          text: `已把提案写入 ${appliedPatch.changedFiles.join("、")}。`,
        }),
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        createMessage("system", "error", {
          text: error instanceof Error ? error.message : "Failed to apply patch",
        }),
      ]);
      setJobState("idle");
    }
  }

  function handleDiscardPatch() {
    if (!pendingPatch) {
      return;
    }

    setMessages((current) => [
      ...current,
      createMessage("system", "discard", {
        text: `已丢弃提案：${pendingPatch.summary}`,
      }),
    ]);
    setPendingPatch(null);
    setJobState("idle");
  }

  async function handleRevertLastPatch() {
    const revertIndex = [...patchHistory].map((patch) => patch.status).lastIndexOf("applied");
    if (revertIndex === -1) {
      return;
    }

    try {
      const targetPatch = patchHistory[revertIndex];
      const snapshot = await saveWorkspace(targetPatch.beforeState);
      setProjectState(snapshot.state);
      setWorkspaceFiles(snapshot.files);
      setWorkspaceRevision(snapshot.revision);
      setPatchHistory((current) =>
        current.map((patch, index) =>
          index === revertIndex
            ? {
                ...patch,
                status: "reverted",
              }
            : patch,
        ),
      );
      setMessages((current) => [
        ...current,
        createMessage("assistant", "apply_result", {
          text: `已恢复到应用 “${targetPatch.summary}” 之前的状态。`,
        }),
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        createMessage("system", "error", {
          text: error instanceof Error ? error.message : "Failed to revert patch",
        }),
      ]);
    }
  }

  return (
    <div className="shell">
      <Toolbar
        selectedPath="mockup/index.html + mockup/styles.css"
        statusText={statusText}
        inspectorEnabled={inspectorEnabled}
        aiStatusText={aiStatusText}
        rawPageUrl="/preview/mockup/index.html"
        onInspectorToggle={() => {
          setInspectorEnabled((value) => !value);
          setDrawerOpen(true);
        }}
      />

      <main className={`preview-panel${drawerOpen ? " has-ai-drawer" : ""}`}>
        <section className="workspace-stage">
          <DemoPreview
            url={previewUrl}
            inspectorEnabled={inspectorEnabled}
            selectionAnchor={selectionAnchor}
            ancestorSelectRequest={ancestorSelectRequest}
            onSelectionChange={(nextSelection, anchor) => {
              setSelection(nextSelection);
              setSelectionAnchor(anchor);
              setAncestorSelectRequest(null);
              setDrawerOpen(true);
            }}
            onSelectionCleared={() => {
              setSelection(null);
              setSelectionAnchor(null);
              setRestoreState("idle");
            }}
            onSelectionRestore={setRestoreState}
            onInspectorEscape={() => setInspectorEnabled(false)}
          />

          <SourcePanel
            files={sourceFiles}
            activePath={sourceTab}
            onTabChange={setSourceTab}
          />
        </section>

        <AiWorkbenchDrawer
          open={drawerOpen}
          selection={selection}
          restoreState={restoreState}
          providerConfigured={Boolean(apiConfig?.providerConfigured)}
          providerLabel={
            apiConfig?.providerConfigured
              ? `Model: ${apiConfig.model ?? "configured"}`
              : "Provider not configured"
          }
          messages={messages}
          composerText={composerText}
          pendingInstruction={pendingInstruction}
          streamingText={streamingText}
          submitting={jobState === "streaming"}
          pendingPatch={pendingPatch}
          patchHistory={patchHistory}
          canRevertLastPatch={patchHistory.some((patch) => patch.status === "applied")}
          onAncestorSelect={(depth) => setAncestorSelectRequest(depth)}
          onComposerChange={setComposerText}
          onClose={() => setDrawerOpen(false)}
          onSubmit={() => {
            void handleSubmit();
          }}
          onApplyPatch={handleApplyPatch}
          onDiscardPatch={handleDiscardPatch}
          onRevertLastPatch={handleRevertLastPatch}
          onClearSelection={() => {
            setSelection(null);
            setSelectionAnchor(null);
            setRestoreState("idle");
          }}
        />
      </main>
    </div>
  );
}
