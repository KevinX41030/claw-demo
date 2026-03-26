import { useState } from "react";
import { useIframeInspector } from "../hooks/useIframeInspector";
import type {
  SelectedElementContext,
  SelectionAnchor,
  SelectionRestoreState,
} from "../types/ai";

interface DemoPreviewProps {
  url: string;
  inspectorEnabled: boolean;
  selectionAnchor: SelectionAnchor | null;
  ancestorSelectRequest: number | null;
  onSelectionChange: (
    selection: SelectedElementContext,
    anchor: SelectionAnchor,
  ) => void;
  onSelectionCleared: () => void;
  onSelectionRestore: (state: SelectionRestoreState) => void;
  onInspectorEscape: () => void;
}

export function DemoPreview({
  url,
  inspectorEnabled,
  selectionAnchor,
  ancestorSelectRequest,
  onSelectionChange,
  onSelectionCleared,
  onSelectionRestore,
  onInspectorEscape,
}: DemoPreviewProps) {
  const [iframeNode, setIframeNode] = useState<HTMLIFrameElement | null>(null);

  useIframeInspector({
    iframe: iframeNode,
    enabled: inspectorEnabled,
    selectionAnchor,
    ancestorSelectRequest,
    quickStyleRequest: null,
    onSelectionChange,
    onSelectionCleared,
    onRestoreStateChange: onSelectionRestore,
    onRequestDisable: onInspectorEscape,
  });

  return (
    <section className={`preview-frame-shell${inspectorEnabled ? " is-inspecting" : ""}`}>
      <div className="workspace-panel-header">
        <div>
          <strong>Canvas</strong>
          <span>Real HTML rendered inside an inspectable iframe.</span>
        </div>
        <span className="workspace-panel-pill">Onlook-style canvas</span>
      </div>
      {inspectorEnabled && (
        <div className="preview-inspector-banner">
          AI Inspect 已开启。移动鼠标高亮节点，点击后会把对应的 HTML block 锁定到右侧对话。
        </div>
      )}
      <iframe
        key={url}
        ref={setIframeNode}
        className="preview-frame"
        src={url}
        title="HTML Mockup Preview"
      />
    </section>
  );
}
