import { useEffect, useRef } from "react";
import { createIframeInspectorRuntime } from "../lib/iframeInspectorRuntime";
import type {
  SelectedElementContext,
  SelectionAnchor,
} from "../types/ai";

interface UseIframeInspectorOptions {
  iframe: HTMLIFrameElement | null;
  enabled: boolean;
  selectionAnchor: SelectionAnchor | null;
  ancestorSelectRequest: number | null;
  quickStyleRequest: { property: string; value: string } | null;
  onSelectionChange: (
    selection: SelectedElementContext,
    anchor: SelectionAnchor,
  ) => void;
  onSelectionCleared: () => void;
  onRestoreStateChange: (state: "idle" | "restoring" | "restored" | "stale") => void;
  onRequestDisable: () => void;
}

export function useIframeInspector({
  iframe,
  enabled,
  selectionAnchor,
  ancestorSelectRequest,
  quickStyleRequest,
  onSelectionChange,
  onSelectionCleared,
  onRestoreStateChange,
  onRequestDisable,
}: UseIframeInspectorOptions) {
  const runtimeRef = useRef<ReturnType<typeof createIframeInspectorRuntime> | null>(null);
  const anchorRef = useRef<SelectionAnchor | null>(selectionAnchor);

  useEffect(() => {
    anchorRef.current = selectionAnchor;
  }, [selectionAnchor]);

  useEffect(() => {
    if (!iframe) {
      return;
    }

    const attach = () => {
      const frameWindow = iframe.contentWindow;
      const frameDocument = iframe.contentDocument;
      if (!frameWindow || !frameDocument?.body) {
        return;
      }

      runtimeRef.current?.detach();
      runtimeRef.current = createIframeInspectorRuntime(frameWindow, {
        onSelectionChange,
        onSelectionCleared,
        onRestoreStateChange,
        onRequestDisable,
      });
      runtimeRef.current.setEnabled(enabled);

      if (anchorRef.current && frameWindow.location.pathname === anchorRef.current.pageUrl) {
        runtimeRef.current.restoreSelection(anchorRef.current);
      } else {
        onRestoreStateChange("idle");
      }
    };

    iframe.addEventListener("load", attach);
    attach();

    return () => {
      iframe.removeEventListener("load", attach);
      runtimeRef.current?.detach();
      runtimeRef.current = null;
    };
  }, [enabled, iframe, onRequestDisable, onRestoreStateChange, onSelectionChange, onSelectionCleared]);

  useEffect(() => {
    runtimeRef.current?.setEnabled(enabled);
  }, [enabled]);

  useEffect(() => {
    if (!selectionAnchor) {
      runtimeRef.current?.clearSelection();
      onRestoreStateChange("idle");
      return;
    }

    runtimeRef.current?.restoreSelection(selectionAnchor);
  }, [selectionAnchor, onRestoreStateChange]);

  useEffect(() => {
    if (ancestorSelectRequest !== null) {
      runtimeRef.current?.selectAncestorByDepth(ancestorSelectRequest);
    }
  }, [ancestorSelectRequest]);

  useEffect(() => {
    if (quickStyleRequest) {
      runtimeRef.current?.applyQuickStyle(quickStyleRequest.property, quickStyleRequest.value);
    }
  }, [quickStyleRequest]);
}
