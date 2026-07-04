import { useState, useEffect } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode,
  CheckCircle2,
  XCircle,
  Sparkles,
  AlertTriangle,
  Download,
  Package,
} from "lucide-react";

interface Improvement {
  fileId: string;
  fileName: string;
  original: string;
  improved: string;
  changes: ChangeDetail[];
}

export interface ChangeDetail {
  line: number;
  title: string;
  description: string;
  before: string;
  after: string;
}

interface ImproveModeProps {
  improvements: Improvement[];
  onApply: (improvements: Improvement[]) => void;
  onCancel: () => void;
  applied?: boolean;
  onDownload?: (type: "original" | "improved") => void;
}

/* ── skeleton loader ─────────────────────────────────────────────── */
function SkeletonLoader() {
  return (
    <div className="flex-1 overflow-auto p-4 space-y-4 mode-transition">
      <div className="glass-card rounded-xl p-5 glow-blue-sm animate-pulse space-y-3">
        <div className="h-5 w-48 bg-muted/30 rounded" />
        <div className="h-3 w-32 bg-muted/20 rounded" />
      </div>
      {[1, 2].map((i) => (
        <div key={i} className="glass-card rounded-xl p-4 animate-pulse space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-muted/20 rounded" />
            <div className="h-4 w-36 bg-muted/20 rounded" />
          </div>
          <div className="space-y-2 pl-6">
            <div className="h-3 w-full bg-muted/10 rounded" />
            <div className="h-3 w-3/4 bg-muted/10 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── main component ──────────────────────────────────────────────── */
export const ImproveMode = ({
  improvements,
  onApply,
  onCancel,
  applied = false,
  onDownload,
}: ImproveModeProps) => {
  const [expandedFile, setExpandedFile] = useState<string | null>(
    improvements[0]?.fileId ?? null
  );
  const [expandedChange, setExpandedChange] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);

  if (loading) return <SkeletonLoader />;

  /* empty state */
  if (improvements.length === 0 && !applied) {
    return (
      <div className="flex-1 flex items-center justify-center mode-transition">
        <div className="text-center text-muted-foreground glass-card rounded-2xl p-8">
          <CheckCircle2 className="w-12 h-12 mx-auto text-primary/30 mb-3" />
          <p className="text-sm">No auto-fixable issues found</p>
          <p className="text-xs mt-1">All issues require manual review</p>
        </div>
      </div>
    );
  }

  /* ── success state after apply ─────────────────────────────────── */
  if (applied) {
    return (
      <div className="flex-1 overflow-auto p-4 space-y-4 mode-transition">
        <div className="glass-card rounded-xl p-6 glow-blue-sm text-center space-y-3">
          <CheckCircle2 className="w-14 h-14 mx-auto text-primary animate-[scale-in_0.4s_ease]" />
          <h2 className="text-lg font-bold">Improvements Applied!</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            All changes have been applied to your code. The review dashboard has
            been updated with the new scores.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            {onDownload && (
              <>
                <button
                  onClick={() => onDownload("improved")}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium neon-btn glow-blue-sm transition-all"
                >
                  <Download className="w-3.5 h-3.5" /> Download Improved
                </button>
                <button
                  onClick={() => onDownload("original")}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-md glass text-foreground text-xs font-medium transition-all hover:bg-secondary/60"
                >
                  <Package className="w-3.5 h-3.5" /> Download Original
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ── preview state (waiting for confirmation) ──────────────────── */
  const totalChanges = improvements.reduce((s, i) => s + i.changes.length, 0);

  return (
    <div className="flex-1 overflow-auto p-4 space-y-4 mode-transition">
      {/* summary header */}
      <div className="glass-card rounded-xl p-4 glow-blue-sm">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold">Proposed Improvements</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          {totalChanges} improvement{totalChanges !== 1 && "s"} across{" "}
          {improvements.length} file{improvements.length !== 1 && "s"}
        </p>

        <div className="flex items-center gap-3 mt-3 p-3 rounded-lg bg-accent/5 border border-accent/20">
          <AlertTriangle className="w-4 h-4 text-accent shrink-0" />
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Review each change below before applying. Type{" "}
            <code className="bg-background/50 px-1 rounded text-[10px]">
              apply
            </code>{" "}
            in the chat or click <strong>Apply All</strong> to confirm.
          </p>
        </div>

        <div className="flex gap-2 mt-3">
          <button
            onClick={() => onApply(improvements)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium transition-all neon-btn glow-blue-sm"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Apply All
          </button>
          <button
            onClick={onCancel}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md glass text-foreground text-xs font-medium transition-all hover:bg-secondary/60"
          >
            <XCircle className="w-3.5 h-3.5" /> Discard
          </button>
        </div>
      </div>

      {/* file-level cards */}
      {improvements.map((imp) => {
        const isExpanded = expandedFile === imp.fileId;
        return (
          <div
            key={imp.fileId}
            className="glass-card rounded-xl overflow-hidden hover-lift"
          >
            {/* file header */}
            <button
              onClick={() => setExpandedFile(isExpanded ? null : imp.fileId)}
              className="w-full flex items-center gap-2 p-3 text-left hover:bg-secondary/30 transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              <FileCode className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium flex-1">
                {imp.fileName}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-accent/10 text-accent text-[10px] font-medium">
                {imp.changes.length} change{imp.changes.length !== 1 && "s"}
              </span>
            </button>

            {isExpanded && (
              <div className="border-t border-border/30 mode-transition">
                {imp.changes.map((change, ci) => {
                  const changeKey = `${imp.fileId}-${ci}`;
                  const isOpen = expandedChange === changeKey;
                  return (
                    <div
                      key={ci}
                      className="border-b border-border/20 last:border-0"
                    >
                      {/* change header */}
                      <button
                        onClick={() =>
                          setExpandedChange(isOpen ? null : changeKey)
                        }
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-left hover:bg-secondary/20 transition-colors"
                      >
                        {isOpen ? (
                          <ChevronDown className="w-3 h-3 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="w-3 h-3 text-muted-foreground" />
                        )}
                        <Sparkles className="w-3 h-3 text-primary" />
                        <span className="text-[11px] font-medium flex-1">
                          {change.title}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Line {change.line}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="px-4 pb-3 space-y-2 mode-transition">
                          {/* explanation */}
                          <p className="text-[11px] text-muted-foreground leading-relaxed pl-5">
                            💡 {change.description}
                          </p>

                          {/* before / after */}
                          <div className="grid grid-cols-2 gap-2 pl-5">
                            <div className="rounded-lg bg-destructive/5 border border-destructive/20 p-2 overflow-x-auto">
                              <p className="text-[9px] font-semibold text-destructive/70 mb-1">
                                ❌ BEFORE
                              </p>
                              <pre className="font-mono text-[11px] leading-5 text-destructive/80 whitespace-pre">
                                <code>{change.before}</code>
                              </pre>
                            </div>
                            <div className="rounded-lg bg-primary/5 border border-primary/20 p-2 overflow-x-auto">
                              <p className="text-[9px] font-semibold text-primary/70 mb-1">
                                ✅ AFTER
                              </p>
                              <pre className="font-mono text-[11px] leading-5 text-primary/80 whitespace-pre">
                                <code>{change.after}</code>
                              </pre>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* full diff toggle */}
                <details className="group">
                  <summary className="px-4 py-2 text-[10px] font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                    Show full diff view
                  </summary>
                  <div className="overflow-auto max-h-96">
                    <DiffView
                      original={imp.original}
                      improved={imp.improved}
                    />
                  </div>
                </details>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/* ── diff viewer ─────────────────────────────────────────────────── */
function DiffView({
  original,
  improved,
}: {
  original: string;
  improved: string;
}) {
  const origLines = original.split("\n");
  const impLines = improved.split("\n");
  const maxLen = Math.max(origLines.length, impLines.length);

  return (
    <div className="font-mono text-[11px] leading-5">
      {Array.from({ length: maxLen }, (_, idx) => {
        const origLine = origLines[idx] ?? "";
        const impLine = impLines[idx] ?? "";
        const changed = origLine !== impLine;

        return (
          <div
            key={idx}
            className={`flex ${changed ? "bg-primary/5" : ""}`}
          >
            <span className="w-10 shrink-0 text-right pr-3 text-muted-foreground/50 select-none">
              {idx + 1}
            </span>
            {changed ? (
              <div className="flex-1 overflow-x-auto">
                <div className="text-destructive/70 line-through bg-destructive/5">
                  <pre>
                    <code>{origLine || " "}</code>
                  </pre>
                </div>
                <div className="text-primary bg-primary/5">
                  <pre>
                    <code>{impLine || " "}</code>
                  </pre>
                </div>
              </div>
            ) : (
              <pre className="flex-1 whitespace-pre overflow-x-auto">
                <code>{origLine || " "}</code>
              </pre>
            )}
          </div>
        );
      })}
    </div>
  );
}
