import { useState, useMemo } from "react";
import type { CodeIssue, CodeFile } from "@/data/mockData";
import { AlertCircle, AlertTriangle, Lightbulb, ChevronDown, ChevronRight, Wand2 } from "lucide-react";

const severityConfig = {
  error: { icon: AlertCircle, label: "Error", className: "text-destructive", bg: "bg-destructive/10" },
  warning: { icon: AlertTriangle, label: "Warning", className: "text-warning", bg: "bg-warning/10" },
  suggestion: { icon: Lightbulb, label: "Suggestion", className: "text-primary", bg: "bg-primary/10" },
};

interface IssuesPanelProps {
  file: CodeFile | null;
  allFiles: CodeFile[];
  onNavigateToLine: (fileId: string, line: number) => void;
}

const IssueCard = ({ issue, onNavigate }: { issue: CodeIssue; onNavigate: () => void }) => {
  const [expanded, setExpanded] = useState(false);
  const config = severityConfig[issue.severity];
  const Icon = config.icon;

  return (
    <div className={`glass-card rounded-lg overflow-hidden ${config.bg} transition-all hover-lift`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start gap-2 p-2.5 text-left hover:bg-secondary/30 transition-colors"
      >
        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${config.className}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium">{issue.title}</span>
            {issue.autoFixable && <Wand2 className="w-3 h-3 text-accent" />}
          </div>
          <span className="text-[10px] text-muted-foreground code-font">Line {issue.line} • {issue.category}</span>
        </div>
        {expanded ? <ChevronDown className="w-3.5 h-3.5 mt-0.5 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-2 mode-transition">
          <p className="text-xs text-muted-foreground leading-relaxed">{issue.description}</p>
          {issue.suggestion && (
            <div className="rounded glass p-2">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Suggestion</p>
              <p className="text-xs code-font text-foreground">{issue.suggestion}</p>
            </div>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onNavigate(); }}
            className="text-[10px] text-primary hover:underline code-font"
          >
            → Go to line {issue.line}
          </button>
        </div>
      )}
    </div>
  );
};

export const IssuesPanel = ({ file, allFiles, onNavigateToLine }: IssuesPanelProps) => {
  const [filter, setFilter] = useState<"all" | "error" | "warning" | "suggestion">("all");

  const issues = useMemo(
    () => (file ? file.issues : allFiles.flatMap((f) => f.issues)),
    [file, allFiles]
  );

  const counts = useMemo(() => ({
    error: issues.filter((i) => i.severity === "error").length,
    warning: issues.filter((i) => i.severity === "warning").length,
    suggestion: issues.filter((i) => i.severity === "suggestion").length,
  }), [issues]);

  const filtered = useMemo(
    () => (filter === "all" ? issues : issues.filter((i) => i.severity === filter)),
    [issues, filter]
  );

  return (
    <div className="h-full border-l glass-panel overflow-y-auto">
      <div className="p-3 border-b border-border/30">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {file ? "File Issues" : "All Issues"}
        </h3>
        <div className="flex gap-1.5 mt-2">
          {(["all", "error", "warning", "suggestion"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${
                filter === f
                  ? "bg-primary text-primary-foreground glow-blue-sm"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {f === "all" ? `All (${issues.length})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${counts[f as keyof typeof counts]})`}
            </button>
          ))}
        </div>
      </div>

      <div className="p-2 space-y-2">
        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">No issues found</p>
        ) : (
          filtered.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              onNavigate={() => onNavigateToLine(issue.fileId, issue.line)}
            />
          ))
        )}
      </div>
    </div>
  );
};
