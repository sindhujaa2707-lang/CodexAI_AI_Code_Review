import { useMemo } from "react";
import type { CodeFile, CodeIssue } from "@/data/mockData";
import { AlertCircle, AlertTriangle, Lightbulb } from "lucide-react";

const SEVERITY_CONFIG = {
  error: {
    icon: <AlertCircle className="w-3 h-3 text-destructive" />,
    bg: "bg-destructive/10 border-l-2 border-l-destructive",
  },
  warning: {
    icon: <AlertTriangle className="w-3 h-3 text-warning" />,
    bg: "bg-warning/10 border-l-2 border-l-warning",
  },
  suggestion: {
    icon: <Lightbulb className="w-3 h-3 text-primary" />,
    bg: "bg-primary/10 border-l-2 border-l-primary",
  },
} as const;

interface CodeViewerProps {
  file: CodeFile | null;
  onIssueLineClick?: (issue: CodeIssue) => void;
  highlightedLine?: number | null;
}

export const CodeViewer = ({ file, highlightedLine }: CodeViewerProps) => {
  const issuesByLine = useMemo(() => {
    if (!file) return new Map<number, CodeIssue[]>();
    const map = new Map<number, CodeIssue[]>();
    for (const issue of file.issues) {
      const existing = map.get(issue.line);
      if (existing) existing.push(issue);
      else map.set(issue.line, [issue]);
    }
    return map;
  }, [file]);

  if (!file) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center text-muted-foreground glass-card rounded-2xl p-8">
          <FileIcon />
          <p className="mt-3 text-sm">Select a file to view</p>
          <p className="text-xs mt-1">or upload a project to analyze</p>
        </div>
      </div>
    );
  }

  const lines = file.content.split("\n");

  return (
    <div className="flex-1 overflow-auto bg-background">
      <div className="flex items-center border-b border-border/30 px-4 py-1.5 glass-panel">
        <span className="text-xs code-font text-muted-foreground">{file.path}</span>
        <span className="ml-2 text-xs text-muted-foreground">
          — {file.issues.length} issue{file.issues.length !== 1 && "s"}
        </span>
      </div>

      <div className="font-mono text-[13px] leading-6">
        {lines.map((line, idx) => {
          const lineNum = idx + 1;
          const lineIssues = issuesByLine.get(lineNum);
          const isHighlighted = highlightedLine === lineNum;
          const config = lineIssues ? SEVERITY_CONFIG[lineIssues[0].severity] : null;

          return (
            <div key={idx}>
              <div
                className={`flex hover:bg-secondary/30 transition-colors ${config?.bg ?? ""} ${
                  isHighlighted ? "ring-1 ring-primary bg-primary/10" : ""
                }`}
                id={`line-${lineNum}`}
              >
                <span className="w-12 shrink-0 text-right pr-4 text-muted-foreground/50 select-none text-xs leading-6">
                  {lineNum}
                </span>
                <span className="flex items-center gap-1.5 pr-2">
                  {config?.icon}
                </span>
                <pre className="flex-1 whitespace-pre overflow-x-auto">
                  <code>{line || " "}</code>
                </pre>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

function FileIcon() {
  return (
    <svg className="w-12 h-12 mx-auto text-muted-foreground/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}
