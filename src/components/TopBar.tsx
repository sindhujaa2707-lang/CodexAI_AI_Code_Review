import { Upload, BarChart3, Code2, Zap, BookOpen, Search, Wand2, Download } from "lucide-react";
import type { AppMode } from "@/components/ChatPanel";

interface TopBarProps {
  view: "dashboard" | "editor";
  appMode: AppMode | null;
  onViewChange: (view: "dashboard" | "editor") => void;
  hasFiles: boolean;
  onUploadClick: () => void;
  onDownload?: () => void;
}

export const TopBar = ({ view, appMode, onViewChange, hasFiles, onUploadClick, onDownload }: TopBarProps) => {
  const modeConfig: Record<AppMode, { icon: React.ReactNode; label: string; color: string }> = {
    explain: { icon: <BookOpen className="w-3 h-3" />, label: "Explain", color: "text-primary" },
    review: { icon: <Search className="w-3 h-3" />, label: "Review", color: "text-accent" },
    improve: { icon: <Wand2 className="w-3 h-3" />, label: "Improve", color: "text-primary" },
  };

  return (
    <header className="h-12 border-b glass-panel flex items-center justify-between px-4 shrink-0 relative z-10">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-accent" style={{ filter: "drop-shadow(0 0 6px hsl(25 95% 55% / 0.5))" }} />
          <span className="font-bold text-sm tracking-tight">
            Codex<span className="text-primary glow-text-blue">AI</span>
          </span>
        </div>
        {hasFiles && (
          <>
            <div className="h-5 w-px bg-border mx-1" />
            <nav className="flex gap-1">
              <button
                onClick={() => onViewChange("dashboard")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all neon-btn ${
                  view === "dashboard" ? "bg-primary text-primary-foreground glow-blue-sm neon-underline" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> Dashboard
              </button>
              <button
                onClick={() => onViewChange("editor")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all neon-btn ${
                  view === "editor" ? "bg-primary text-primary-foreground glow-blue-sm neon-underline" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                <Code2 className="w-3.5 h-3.5" /> Code Review
              </button>
            </nav>
            {appMode && (
              <>
                <div className="h-5 w-px bg-border mx-1" />
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded glass text-xs font-medium ${modeConfig[appMode].color}`}>
                  {modeConfig[appMode].icon}
                  {modeConfig[appMode].label} Mode
                </div>
              </>
            )}
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        {hasFiles && onDownload && (
          <button
            onClick={onDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded glass text-xs font-medium text-foreground hover:bg-secondary/60 transition-all neon-btn"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        )}
        {hasFiles && (
          <button
            onClick={onUploadClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-accent text-accent-foreground text-xs font-medium transition-all neon-btn-orange glow-orange-sm"
          >
            <Upload className="w-3.5 h-3.5" /> New Analysis
          </button>
        )}
      </div>
    </header>
  );
};
