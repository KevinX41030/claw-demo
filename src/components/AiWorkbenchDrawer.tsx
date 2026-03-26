import { useEffect, useRef, useState } from "react";
import { AiSelectionSummary } from "./AiSelectionSummary";
import type {
  AiMessage,
  PatchPreview,
  SelectedElementContext,
  SelectionRestoreState,
} from "../types/ai";

interface AiWorkbenchDrawerProps {
  open: boolean;
  selection: SelectedElementContext | null;
  restoreState: SelectionRestoreState;
  providerConfigured: boolean;
  providerLabel: string;
  messages: AiMessage[];
  composerText: string;
  pendingInstruction: string | null;
  streamingText: string | null;
  submitting: boolean;
  pendingPatch: PatchPreview | null;
  patchHistory: PatchPreview[];
  canRevertLastPatch: boolean;
  onAncestorSelect: (depth: number) => void;
  onComposerChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  onApplyPatch: () => void;
  onDiscardPatch: () => void;
  onRevertLastPatch: () => void;
  onClearSelection: () => void;
}

function getMessageText(message: AiMessage) {
  if (typeof message.content.text === "string") {
    return message.content.text;
  }
  if (typeof message.content.instruction === "string") {
    return message.content.instruction;
  }
  if (typeof message.content.summary === "string") {
    return message.content.summary;
  }
  return "";
}

function formatElapsed(seconds: number) {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}m ${remainder.toString().padStart(2, "0")}s`;
}

function useElapsedSeconds(active: boolean) {
  const [seconds, setSeconds] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    if (!active) {
      setSeconds(0);
      startRef.current = Date.now();
      return;
    }

    startRef.current = Date.now();
    setSeconds(0);

    const timer = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startRef.current) / 1000));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [active]);

  return seconds;
}

function MessageBubble({ message }: { message: AiMessage }) {
  const text = getMessageText(message);

  if (message.role === "system") {
    return (
      <div className="ai-message-system">
        <span className="ai-message-system-kind">{message.kind}</span>
        <span className="ai-message-system-text">{text}</span>
      </div>
    );
  }

  if (message.role === "user") {
    return (
      <article className="ai-message is-user is-compact">
        <div className="ai-message-instruction">{text}</div>
        {message.content.nodeId && <span className="ai-message-file">{message.content.nodeId}</span>}
      </article>
    );
  }

  return (
    <article className="ai-message is-assistant">
      <header>
        <strong>AI</strong>
        <span>{message.kind}</span>
      </header>
      <pre>{text}</pre>
      {message.content.changedFiles && message.content.changedFiles.length > 0 && (
        <div className="ai-selection-meta">
          {message.content.changedFiles.map((file) => (
            <code key={file}>{file}</code>
          ))}
        </div>
      )}
    </article>
  );
}

function PendingBubble({
  instruction,
  elapsed,
  streamingText,
}: {
  instruction: string;
  elapsed: number;
  streamingText: string | null;
}) {
  return (
    <div className="ai-pending-group">
      <article className="ai-message is-user is-pending">
        <header>
          <strong>你</strong>
          <span>instruction</span>
        </header>
        <pre>{instruction}</pre>
      </article>
      {streamingText && (
        <article className="ai-message is-assistant is-streaming">
          <header>
            <strong>AI</strong>
            <span className="ai-dot-pulse-inline" />
          </header>
          <pre>{streamingText}</pre>
        </article>
      )}
      <div className="ai-streaming-indicator">
        <span className="ai-dot-pulse" />
        <span>生成样式提案中 · {formatElapsed(elapsed)}</span>
      </div>
    </div>
  );
}

export function AiWorkbenchDrawer({
  open,
  selection,
  restoreState,
  providerConfigured,
  providerLabel,
  messages,
  composerText,
  pendingInstruction,
  streamingText,
  submitting,
  pendingPatch,
  patchHistory,
  canRevertLastPatch,
  onAncestorSelect,
  onComposerChange,
  onClose,
  onSubmit,
  onApplyPatch,
  onDiscardPatch,
  onRevertLastPatch,
  onClearSelection,
}: AiWorkbenchDrawerProps) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const elapsed = useElapsedSeconds(submitting && pendingInstruction !== null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, pendingInstruction, streamingText]);

  if (!open) {
    return null;
  }

  return (
    <aside className="ai-drawer">
      <header className="ai-drawer-header">
        <div className="ai-drawer-header-left">
          <div className="ai-drawer-icon">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <circle cx="8" cy="8" r="5.5" />
              <circle cx="8" cy="8" r="1.5" />
              <line x1="8" y1="0.5" x2="8" y2="3" />
              <line x1="8" y1="13" x2="8" y2="15.5" />
              <line x1="0.5" y1="8" x2="3" y2="8" />
              <line x1="13" y1="8" x2="15.5" y2="8" />
            </svg>
          </div>
          <div className="ai-drawer-header-text">
            <strong>AI Mockup Workbench</strong>
            <span>HTML canvas + source diff + local action log</span>
          </div>
        </div>
        <button type="button" className="ai-close-button" onClick={onClose} aria-label="关闭">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <line x1="3" y1="3" x2="11" y2="11" />
            <line x1="11" y1="3" x2="3" y2="11" />
          </svg>
        </button>
      </header>

      <div className="ai-drawer-body">
        <div className="ai-drawer-scroll" ref={scrollRef}>
          <AiSelectionSummary
            selection={selection}
            restoreState={restoreState}
            onClear={onClearSelection}
            onAncestorSelect={onAncestorSelect}
          />

          <section className="ai-capability-card">
            <span>{providerConfigured ? providerLabel : "Provider not configured"}</span>
            <span>Source model: real HTML + CSS files</span>
          </section>

          {messages.length === 0 && !pendingInstruction ? (
            <div className="ai-message-empty">
              <p>还没有消息</p>
              <span>先在画布里选中一个节点，再描述你希望它变成什么视觉方向。</span>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {pendingInstruction && (
                <PendingBubble
                  instruction={pendingInstruction}
                  elapsed={elapsed}
                  streamingText={streamingText}
                />
              )}
            </>
          )}

          {patchHistory.length > 0 && (
            <section className="ai-history-section">
              <button
                type="button"
                className="ai-history-toggle"
                onClick={() => setHistoryOpen((value) => !value)}
              >
                <svg className={`ai-round-chevron${historyOpen ? " is-open" : ""}`} width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3,2 7,5 3,8" />
                </svg>
                <span>变更记录</span>
                <span className="ai-round-count">{patchHistory.length}</span>
              </button>
              {historyOpen && (
                <div className="ai-history-list">
                  {patchHistory.map((patch) => (
                    <button
                      key={patch.id}
                      type="button"
                      className={`ai-history-item${expandedHistoryId === patch.id ? " is-expanded" : ""}`}
                      onClick={() => setExpandedHistoryId(expandedHistoryId === patch.id ? null : patch.id)}
                    >
                      <div className="ai-history-item-header">
                        <span className="ai-history-item-summary">{patch.summary}</span>
                        <span className={`ai-history-status is-${patch.status}`}>{patch.status}</span>
                      </div>
                      {expandedHistoryId === patch.id && (
                        <pre className="ai-history-diff">{patch.diffText}</pre>
                      )}
                    </button>
                  ))}
                </div>
              )}
              {canRevertLastPatch && (
                <div className="ai-composer-actions">
                  <button type="button" className="ai-secondary-button" onClick={onRevertLastPatch}>
                    撤回最近一次已应用提案
                  </button>
                </div>
              )}
            </section>
          )}
        </div>

        <div className="ai-drawer-bottom">
          <section className="ai-composer">
            <textarea
              value={composerText}
              onChange={(event) => onComposerChange(event.target.value)}
              placeholder="例如：让这个卡片更像高级产品发布页，深色一点，留白更大，按钮更醒目。"
            />
            <div className="ai-composer-actions">
              <button
                type="button"
                className="ai-primary-button"
                disabled={submitting || !selection || !composerText.trim()}
                onClick={onSubmit}
              >
                {submitting ? "生成中..." : "生成提案"}
              </button>
            </div>
          </section>

          {pendingPatch && (
            <section className="ai-patch-card">
              <header>
                <strong>{pendingPatch.summary}</strong>
                <span>{pendingPatch.status}</span>
              </header>
              <pre>{pendingPatch.diffText}</pre>
              <div className="ai-composer-actions">
                <button type="button" className="ai-primary-button" onClick={onApplyPatch}>
                  应用提案
                </button>
                <button type="button" className="ai-secondary-button" onClick={onDiscardPatch}>
                  丢弃提案
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </aside>
  );
}
