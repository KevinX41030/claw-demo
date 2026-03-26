import type { SelectedElementContext } from "../types/ai";

interface AiSelectionSummaryProps {
  selection: SelectedElementContext | null;
  restoreState: "idle" | "restoring" | "restored" | "stale";
  onClear: () => void;
  onAncestorSelect?: (depth: number) => void;
  tokenMatches?: Record<string, string[]> | null;
}

const STYLE_LAYOUT: Array<{
  key: string;
  label: string;
  kind: "swatch" | "text";
}> = [
  { key: "color", label: "颜色", kind: "swatch" },
  { key: "backgroundColor", label: "背景", kind: "swatch" },
  { key: "fontSize", label: "字号", kind: "text" },
  { key: "fontWeight", label: "字重", kind: "text" },
  { key: "display", label: "显示", kind: "text" },
  { key: "padding", label: "内距", kind: "text" },
  { key: "margin", label: "外距", kind: "text" },
  { key: "gap", label: "间隙", kind: "text" },
  { key: "borderRadius", label: "圆角", kind: "text" },
];

function shortenTokenName(name: string) {
  return name.replace(/^--ca-/, "").replaceAll("-", ".");
}

export function AiSelectionSummary({
  selection,
  restoreState,
  onClear,
  onAncestorSelect,
  tokenMatches,
}: AiSelectionSummaryProps) {
  if (!selection) {
    return (
      <div className="ai-selection-empty">
        <p>未选中元素</p>
        <span>开启 AI Inspect 后，点击页面中的目标区域即可选中。</span>
      </div>
    );
  }

  const styles = selection.computedStyleSample;

  return (
    <section className="ai-selection-card">
      <div className="ai-selection-header">
        <strong>{`<${selection.tagName}>`}</strong>
        <div className="ai-selection-header-right">
          <span className={`ai-restore-pill is-${restoreState}`}>{restoreState}</span>
          <button type="button" className="ai-clear-button" onClick={onClear} title="取消选择">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <line x1="2" y1="2" x2="10" y2="10" />
              <line x1="10" y1="2" x2="2" y2="10" />
            </svg>
          </button>
        </div>
      </div>
      <p className="ai-selection-text">{selection.textSnippet || "无文本摘要"}</p>
      <div className="ai-selection-meta">
        {selection.nodeId && <code>{selection.nodeId}</code>}
        {selection.selectorCandidates.slice(0, 2).map((selector) => (
          <code key={selector}>{selector}</code>
        ))}
      </div>

      <div className="ai-style-grid">
        {STYLE_LAYOUT.map(({ key, label, kind }) => {
          const value = styles[key];
          if (!value) return null;
          const tokens = tokenMatches?.[key];
          return (
            <div key={key} className="ai-style-item">
              <span className="ai-style-label">{label}</span>
              {kind === "swatch" && (
                <span className="ai-style-swatch" style={{ background: value }} />
              )}
              <span className="ai-style-value">{value}</span>
              {tokens && tokens.length > 0 && (
                <span className="ai-token-pill" title={tokens[0]}>
                  {shortenTokenName(tokens[0])}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="ai-selection-ancestors">
        {selection.ancestorChain.map((ancestor) => {
          const isSelf = ancestor.depth === 0;
          return (
            <button
              key={`${ancestor.depth}-${ancestor.tagName}-${ancestor.id || "no-id"}`}
              className={`ai-ancestor-chip${isSelf ? " is-current" : ""}`}
              type="button"
              disabled={isSelf || !onAncestorSelect}
              title={ancestor.textSnippet}
              onClick={!isSelf && onAncestorSelect ? () => onAncestorSelect(ancestor.depth) : undefined}
            >
              {ancestor.tagName}
            </button>
          );
        })}
      </div>
    </section>
  );
}
