interface ToolbarProps {
  selectedPath: string;
  statusText: string;
  inspectorEnabled: boolean;
  aiStatusText: string;
  rawPageUrl: string | null;
  onInspectorToggle: () => void;
}

export function Toolbar({
  selectedPath,
  statusText,
  inspectorEnabled,
  aiStatusText,
  rawPageUrl,
  onInspectorToggle,
}: ToolbarProps) {
  return (
    <header className="toolbar">
      <div className="toolbar-brand">
        <div className="toolbar-brand-mark" aria-hidden="true">
          <span></span>
        </div>
        <div className="toolbar-brand-copy">
          <strong>Castaly Onlook HTML Demo</strong>
          <span>Conversation to mockup workbench</span>
        </div>
      </div>

      <div className="toolbar-info">
        <strong>{selectedPath}</strong>
        <span className="toolbar-status">{statusText}</span>
      </div>

      <button
        className={`inspector-toggle${inspectorEnabled ? " is-active" : ""}`}
        type="button"
        onClick={onInspectorToggle}
      >
        <svg className="inspector-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <circle cx="8" cy="8" r="5.5" />
          <circle cx="8" cy="8" r="1.5" />
          <line x1="8" y1="0.5" x2="8" y2="3" />
          <line x1="8" y1="13" x2="8" y2="15.5" />
          <line x1="0.5" y1="8" x2="3" y2="8" />
          <line x1="13" y1="8" x2="15.5" y2="8" />
        </svg>
        <span className="inspector-label">AI Inspect</span>
        <span className="inspector-status">{aiStatusText}</span>
      </button>

      <a
        className="raw-link"
        href={rawPageUrl || "#"}
        target="_blank"
        rel="noreferrer"
        aria-disabled={rawPageUrl ? "false" : "true"}
      >
        打开原始 HTML
      </a>
    </header>
  );
}
