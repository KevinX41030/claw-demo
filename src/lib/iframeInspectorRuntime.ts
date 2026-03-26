import type {
  AncestorSummary,
  SelectedElementContext,
  SelectionAnchor,
} from "../types/ai";

const OVERLAY_ROOT_ID = "ca-ai-inspector-root";
const HOVER_BOX_ID = "ca-ai-hover-box";
const SELECTED_BOX_ID = "ca-ai-selected-box";
const LABEL_ID = "ca-ai-inspector-label";
const SKIPPED_TAGS = new Set([
  "HTML",
  "BODY",
  "HEAD",
  "SCRIPT",
  "STYLE",
  "META",
  "LINK",
  "TITLE",
  "NOSCRIPT",
]);

export interface InspectorCallbacks {
  onSelectionChange: (
    selection: SelectedElementContext,
    anchor: SelectionAnchor,
  ) => void;
  onSelectionCleared: () => void;
  onRestoreStateChange: (state: "idle" | "restoring" | "restored" | "stale") => void;
  onRequestDisable: () => void;
}

export interface InspectorRuntime {
  setEnabled(enabled: boolean): void;
  restoreSelection(anchor: SelectionAnchor | null): void;
  clearSelection(): void;
  selectAncestorByDepth(depth: number): void;
  applyQuickStyle(property: string, value: string): void;
  detach(): void;
}

function isHtmlElement(element: Element | null): element is HTMLElement {
  return Boolean(element && element.nodeType === Node.ELEMENT_NODE);
}

function sanitizeText(value: string | null | undefined, maxLength = 160) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function buildSelectorCandidates(element: Element) {
  const selectors = [];
  const htmlElement = isHtmlElement(element) ? element : null;

  const nodeId = htmlElement?.getAttribute("data-ca-node");
  if (nodeId) {
    selectors.push(`[data-ca-node="${CSS.escape(nodeId)}"]`);
  }

  if (htmlElement?.id) {
    selectors.push(`#${CSS.escape(htmlElement.id)}`);
  }

  for (const attributeName of ["data-ca-id", "data-testid", "data-test", "name"]) {
    const attributeValue = htmlElement?.getAttribute(attributeName);
    if (attributeValue) {
      selectors.push(`${element.tagName.toLowerCase()}[${attributeName}="${CSS.escape(attributeValue)}"]`);
    }
  }

  const classNames = Array.from(htmlElement?.classList || []).filter(Boolean).slice(0, 3);
  if (classNames.length > 0) {
    selectors.push(
      `${element.tagName.toLowerCase()}.${classNames.map((name) => CSS.escape(name)).join(".")}`,
    );
  }

  return Array.from(new Set(selectors)).slice(0, 5);
}

function getDomPath(element: Element) {
  const path = [];
  let current = element;

  while (current.parentElement) {
    const siblings = Array.from(current.parentElement.children);
    path.unshift(siblings.indexOf(current));
    current = current.parentElement;
  }

  return path;
}

function nthOfType(element: Element) {
  const siblings = Array.from(element.parentElement?.children || []).filter(
    (child) => child.tagName === element.tagName,
  );
  return Math.max(0, siblings.indexOf(element));
}

function getRect(element: Element) {
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

function elementTextSnippet(element: Element) {
  const htmlElement = isHtmlElement(element) ? element : null;
  return sanitizeText(htmlElement?.innerText || element.textContent || "", 180);
}

function buildAncestorChain(element: Element) {
  const chain: AncestorSummary[] = [];
  let current: Element | null = element;
  let depth = 0;

  while (current && depth < 5) {
    const htmlElement = isHtmlElement(current) ? current : null;
    chain.push({
      depth,
      tagName: current.tagName.toLowerCase(),
      id: htmlElement?.id || null,
      classList: Array.from(htmlElement?.classList || []).slice(0, 6),
      textSnippet: elementTextSnippet(current),
    });
    current = current.parentElement;
    depth += 1;
  }

  return chain;
}

function createSelectionAnchor(element: Element, pageUrl: string): SelectionAnchor {
  const htmlElement = isHtmlElement(element) ? element : null;
  return {
    pageUrl,
    nodeId: htmlElement?.getAttribute("data-ca-node") || null,
    domPath: getDomPath(element),
    selectorCandidates: buildSelectorCandidates(element),
    textSnippet: elementTextSnippet(element),
    tagName: element.tagName.toLowerCase(),
    classFingerprint: Array.from(htmlElement?.classList || []).slice(0, 6),
    nthOfType: nthOfType(element),
    ancestorFingerprints: buildAncestorChain(element).map((ancestor) => ({
      tagName: ancestor.tagName,
      id: ancestor.id,
      classList: ancestor.classList,
    })),
  };
}

function createSelectionContext(element: Element, pageUrl: string): SelectedElementContext {
  const view = element.ownerDocument.defaultView ?? window;
  const computedStyle = view.getComputedStyle(element);
  const htmlElement = isHtmlElement(element) ? element : null;

  return {
    pageUrl,
    nodeId: htmlElement?.getAttribute("data-ca-node") || null,
    tagName: element.tagName.toLowerCase(),
    id: htmlElement?.id || null,
    classList: Array.from(htmlElement?.classList || []).slice(0, 10),
    textSnippet: elementTextSnippet(element),
    rect: getRect(element),
    selectorCandidates: buildSelectorCandidates(element),
    ancestorChain: buildAncestorChain(element),
    outerHTMLExcerpt: sanitizeText(htmlElement?.outerHTML || "", 480),
    computedStyleSample: {
      color: computedStyle.color,
      backgroundColor: computedStyle.backgroundColor,
      fontSize: computedStyle.fontSize,
      fontWeight: computedStyle.fontWeight,
      display: computedStyle.display,
      gap: computedStyle.gap,
      padding: computedStyle.padding,
      margin: computedStyle.margin,
      borderRadius: computedStyle.borderRadius,
    },
  };
}

function isSelectableElement(element: Element | null) {
  if (!isHtmlElement(element)) {
    return false;
  }

  if (element.id === OVERLAY_ROOT_ID || element.closest(`#${OVERLAY_ROOT_ID}`)) {
    return false;
  }

  if (SKIPPED_TAGS.has(element.tagName)) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return rect.width >= 4 && rect.height >= 4;
}

function pickElementFromPoint(document: Document, x: number, y: number) {
  const stack = document.elementsFromPoint(x, y);
  for (const element of stack) {
    if (isSelectableElement(element)) {
      return element;
    }
  }

  const fallback = document.elementFromPoint(x, y);
  return isSelectableElement(fallback) ? fallback : null;
}

function updateBox(box: HTMLElement, element: Element | null) {
  if (!element) {
    box.style.opacity = "0";
    return;
  }

  const rect = element.getBoundingClientRect();
  box.style.opacity = "1";
  box.style.transform = `translate(${rect.left}px, ${rect.top}px)`;
  box.style.width = `${rect.width}px`;
  box.style.height = `${rect.height}px`;
}

function ensureOverlay(document: Document) {
  let overlayRoot = document.getElementById(OVERLAY_ROOT_ID);
  if (overlayRoot) {
    return overlayRoot;
  }

  overlayRoot = document.createElement("div");
  overlayRoot.id = OVERLAY_ROOT_ID;
  overlayRoot.setAttribute("aria-hidden", "true");
  overlayRoot.style.position = "fixed";
  overlayRoot.style.inset = "0";
  overlayRoot.style.pointerEvents = "none";
  overlayRoot.style.zIndex = "2147483646";

  const hoverBox = document.createElement("div");
  hoverBox.id = HOVER_BOX_ID;
  hoverBox.style.position = "fixed";
  hoverBox.style.border = "1.5px dashed rgba(216, 93, 47, 0.7)";
  hoverBox.style.background = "rgba(216, 93, 47, 0.05)";
  hoverBox.style.borderRadius = "4px";
  hoverBox.style.transition = "transform 100ms cubic-bezier(.4,0,.2,1), width 100ms cubic-bezier(.4,0,.2,1), height 100ms cubic-bezier(.4,0,.2,1), opacity 140ms ease";
  hoverBox.style.opacity = "0";

  const selectedBox = document.createElement("div");
  selectedBox.id = SELECTED_BOX_ID;
  selectedBox.style.position = "fixed";
  selectedBox.style.border = "2px solid rgba(45, 106, 91, 0.85)";
  selectedBox.style.background = "rgba(45, 106, 91, 0.06)";
  selectedBox.style.borderRadius = "4px";
  selectedBox.style.boxShadow = "0 0 0 1px rgba(255,255,255,0.7), 0 2px 12px rgba(45, 106, 91, 0.18)";
  selectedBox.style.transition = "transform 100ms cubic-bezier(.4,0,.2,1), width 100ms cubic-bezier(.4,0,.2,1), height 100ms cubic-bezier(.4,0,.2,1), opacity 140ms ease";
  selectedBox.style.opacity = "0";

  const label = document.createElement("div");
  label.id = LABEL_ID;
  label.style.position = "fixed";
  label.style.top = "14px";
  label.style.right = "14px";
  label.style.display = "flex";
  label.style.alignItems = "center";
  label.style.gap = "7px";
  label.style.padding = "7px 14px 7px 11px";
  label.style.borderRadius = "999px";
  label.style.background = "rgba(23, 20, 17, 0.78)";
  label.style.backdropFilter = "blur(12px)";
  label.style.color = "#fff";
  label.style.font = '600 11px/1 "IBM Plex Mono", monospace';
  label.style.letterSpacing = "0.06em";
  label.style.textTransform = "uppercase";
  label.style.boxShadow = "0 2px 12px rgba(0,0,0,0.18)";
  label.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="rgba(45,185,140,0.9)" stroke-width="1.4" stroke-linecap="round"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="1.5"/><line x1="8" y1="0.5" x2="8" y2="3"/><line x1="8" y1="13" x2="8" y2="15.5"/><line x1="0.5" y1="8" x2="3" y2="8"/><line x1="13" y1="8" x2="15.5" y2="8"/></svg><span>AI Inspect</span>';

  overlayRoot.appendChild(hoverBox);
  overlayRoot.appendChild(selectedBox);
  overlayRoot.appendChild(label);
  document.body.appendChild(overlayRoot);

  return overlayRoot;
}

function getPathTarget(document: Document, domPath: number[]) {
  let current: Element | null = document.documentElement;
  for (const index of domPath) {
    if (!current?.children?.[index]) {
      return null;
    }
    current = current.children[index];
  }
  return current;
}

function matchesAnchor(element: Element, anchor: SelectionAnchor) {
  const nodeId = isHtmlElement(element) ? element.getAttribute("data-ca-node") : null;
  if (anchor.nodeId && nodeId) {
    return anchor.nodeId === nodeId;
  }

  const textMatch = anchor.textSnippet
    ? elementTextSnippet(element).includes(anchor.textSnippet.slice(0, 24))
    : true;
  const tagMatch = element.tagName.toLowerCase() === anchor.tagName;
  return textMatch && tagMatch;
}

function restoreElement(document: Document, anchor: SelectionAnchor | null) {
  if (!anchor) {
    return null;
  }

  if (anchor.nodeId) {
    const byNodeId = document.querySelector(`[data-ca-node="${CSS.escape(anchor.nodeId)}"]`);
    if (byNodeId && matchesAnchor(byNodeId, anchor)) {
      return byNodeId;
    }
  }

  for (const selector of anchor.selectorCandidates) {
    try {
      const match = document.querySelector(selector);
      if (match && matchesAnchor(match, anchor)) {
        return match;
      }
    } catch {
      // Ignore malformed selector candidates from dynamic pages.
    }
  }

  const byPath = getPathTarget(document, anchor.domPath);
  if (byPath && matchesAnchor(byPath, anchor)) {
    return byPath;
  }

  const fallback = Array.from(document.querySelectorAll(anchor.tagName)).find((element) =>
    matchesAnchor(element, anchor),
  );
  return fallback || null;
}

export function createIframeInspectorRuntime(
  frameWindow: Window,
  callbacks: InspectorCallbacks,
): InspectorRuntime {
  const { document } = frameWindow;
  const overlayRoot = ensureOverlay(document);
  const hoverBox = document.getElementById(HOVER_BOX_ID) as HTMLElement;
  const selectedBox = document.getElementById(SELECTED_BOX_ID) as HTMLElement;
  const label = document.getElementById(LABEL_ID) as HTMLElement;

  let enabled = false;
  let hoverElement: Element | null = null;
  let selectedElement: Element | null = null;

  function syncOverlay() {
    updateBox(hoverBox, enabled ? hoverElement : null);
    updateBox(selectedBox, selectedElement);
    label.style.display = enabled ? "block" : "none";
  }

  function selectElement(element: Element | null) {
    if (!element) {
      return;
    }

    selectedElement = element;
    hoverElement = element;
    syncOverlay();
    callbacks.onSelectionChange(
      createSelectionContext(element, frameWindow.location.pathname),
      createSelectionAnchor(element, frameWindow.location.pathname),
    );
  }

  function handlePointerMove(event: PointerEvent) {
    if (!enabled) {
      return;
    }

    hoverElement = pickElementFromPoint(document, event.clientX, event.clientY);
    syncOverlay();
  }

  function handleClick(event: MouseEvent) {
    if (!enabled) {
      return;
    }

    const target = pickElementFromPoint(document, event.clientX, event.clientY);
    if (!target) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (target === selectedElement) {
      selectedElement = null;
      hoverElement = target;
      syncOverlay();
      callbacks.onSelectionCleared();
      return;
    }

    selectElement(target);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && enabled) {
      event.preventDefault();
      callbacks.onRequestDisable();
    }
  }

  function handleViewportChange() {
    syncOverlay();
  }

  document.addEventListener("pointermove", handlePointerMove, true);
  document.addEventListener("click", handleClick, true);
  frameWindow.addEventListener("keydown", handleKeyDown, true);
  frameWindow.addEventListener("scroll", handleViewportChange, true);
  frameWindow.addEventListener("resize", handleViewportChange, true);

  syncOverlay();

  return {
    setEnabled(nextEnabled) {
      enabled = nextEnabled;
      if (!enabled) {
        hoverElement = null;
      }
      syncOverlay();
    },
    restoreSelection(anchor) {
      callbacks.onRestoreStateChange("restoring");
      const element = restoreElement(document, anchor);
      if (!element) {
        callbacks.onRestoreStateChange("stale");
        return;
      }

      selectedElement = element;
      hoverElement = element;
      syncOverlay();
      callbacks.onRestoreStateChange("restored");
      callbacks.onSelectionChange(
        createSelectionContext(element, frameWindow.location.pathname),
        anchor ?? createSelectionAnchor(element, frameWindow.location.pathname),
      );
    },
    clearSelection() {
      selectedElement = null;
      hoverElement = null;
      syncOverlay();
    },
    selectAncestorByDepth(depth) {
      if (!selectedElement) return;
      let target: Element | null = selectedElement;
      for (let i = 0; i < depth && target; i++) {
        target = target.parentElement;
      }
      if (target && isSelectableElement(target)) {
        selectElement(target);
      }
    },
    applyQuickStyle(property, value) {
      if (!selectedElement || !isHtmlElement(selectedElement)) return;
      selectedElement.style.setProperty(property, value);
      callbacks.onSelectionChange(
        createSelectionContext(selectedElement, frameWindow.location.pathname),
        createSelectionAnchor(selectedElement, frameWindow.location.pathname),
      );
    },
    detach() {
      document.removeEventListener("pointermove", handlePointerMove, true);
      document.removeEventListener("click", handleClick, true);
      frameWindow.removeEventListener("keydown", handleKeyDown, true);
      frameWindow.removeEventListener("scroll", handleViewportChange, true);
      frameWindow.removeEventListener("resize", handleViewportChange, true);
      overlayRoot.remove();
    },
  };
}
