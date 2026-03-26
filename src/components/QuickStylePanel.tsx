import { useState } from "react";
import type { SelectedElementContext } from "../types/ai";

interface QuickStylePanelProps {
  selection: SelectedElementContext | null;
  onQuickStyle: (property: string, value: string) => void;
}

function parseRgba(raw: string): { r: number; g: number; b: number; a: number } {
  const match = raw.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/);
  if (!match) return { r: 0, g: 0, b: 0, a: 1 };
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] !== undefined ? Number(match[4]) : 1,
  };
}

function rgbaToHex({ r, g, b }: { r: number; g: number; b: number }): string {
  return (
    "#" +
    [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")
  );
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function formatRgba(r: number, g: number, b: number, a: number): string {
  if (a >= 1) return `rgb(${r}, ${g}, ${b})`;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function parsePixelValue(value: string): number {
  const match = value.match(/([\d.]+)px/);
  return match ? Math.round(Number(match[1])) : 0;
}

const COLOR_PROPS = [
  { property: "color", key: "color", label: "文字色" },
  { property: "background-color", key: "backgroundColor", label: "背景色" },
] as const;

const SIZE_PROPS = [
  { property: "font-size", key: "fontSize", label: "字号" },
  { property: "padding", key: "padding", label: "内距" },
  { property: "margin", key: "margin", label: "外距" },
  { property: "gap", key: "gap", label: "间隙" },
  { property: "border-radius", key: "borderRadius", label: "圆角" },
] as const;

function ColorInput({
  label,
  property,
  raw,
  onQuickStyle,
}: {
  label: string;
  property: string;
  raw: string;
  onQuickStyle: (property: string, value: string) => void;
}) {
  const parsed = parseRgba(raw);
  const [alpha, setAlpha] = useState(parsed.a);

  const handleColorChange = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    onQuickStyle(property, formatRgba(r, g, b, alpha));
  };

  const handleAlphaChange = (newAlpha: number) => {
    setAlpha(newAlpha);
    onQuickStyle(property, formatRgba(parsed.r, parsed.g, parsed.b, newAlpha));
  };

  return (
    <div className="ai-quick-style-color">
      <label className="ai-quick-style-row">
        <span className="ai-quick-style-label">{label}</span>
        <input
          type="color"
          value={rgbaToHex(parsed)}
          onChange={(e) => handleColorChange(e.target.value)}
        />
        <span className="ai-quick-style-hex">{rgbaToHex(parsed)}</span>
      </label>
      <label className="ai-quick-style-row ai-quick-style-alpha">
        <span className="ai-quick-style-label">透明</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={alpha}
          onChange={(e) => handleAlphaChange(Number(e.target.value))}
        />
        <span className="ai-quick-style-hex">{Math.round(alpha * 100)}%</span>
      </label>
    </div>
  );
}

export function QuickStylePanel({ selection, onQuickStyle }: QuickStylePanelProps) {
  if (!selection) return null;

  const styles = selection.computedStyleSample;

  return (
    <section className="ai-quick-style">
      <div className="ai-quick-style-header">快捷调整</div>
      <div className="ai-quick-style-grid">
        {COLOR_PROPS.map(({ property, key, label }) => (
          <ColorInput
            key={property}
            label={label}
            property={property}
            raw={styles[key] || ""}
            onQuickStyle={onQuickStyle}
          />
        ))}
        {SIZE_PROPS.map(({ property, key, label }) => {
          const raw = styles[key] || "0px";
          return (
            <label key={property} className="ai-quick-style-row">
              <span className="ai-quick-style-label">{label}</span>
              <input
                type="number"
                min={0}
                step={1}
                value={parsePixelValue(raw)}
                onChange={(e) => onQuickStyle(property, `${e.target.value}px`)}
              />
              <span className="ai-quick-style-unit">px</span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
