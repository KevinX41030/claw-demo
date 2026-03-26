import type { WorkspaceFile } from "../types/ai";

interface SourcePanelProps {
  files: WorkspaceFile[];
  activePath: string;
  onTabChange: (path: string) => void;
}

export function SourcePanel({ files, activePath, onTabChange }: SourcePanelProps) {
  const activeFile = files.find((file) => file.path === activePath) ?? files[0];

  return (
    <section className="source-panel">
      <div className="workspace-panel-header">
        <div>
          <strong>Generated Source</strong>
          <span>Structured state renders into exportable HTML, CSS, and action history.</span>
        </div>
        <span className="workspace-panel-pill">Patch target</span>
      </div>

      <div className="source-tabs" role="tablist" aria-label="Generated source files">
        {files.map((file) => (
          <button
            key={file.path}
            type="button"
            className={`source-tab${file.path === activeFile.path ? " is-active" : ""}`}
            onClick={() => onTabChange(file.path)}
          >
            {file.path}
          </button>
        ))}
      </div>

      <div className="source-viewer">
        <pre>{activeFile.content}</pre>
      </div>
    </section>
  );
}
