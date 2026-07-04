import { useState, useEffect } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode,
  FunctionSquare,
  Braces,
  ArrowRight,
  Lightbulb,
  Zap,
  Eye,
  Code2,
  Layers,
  Activity,
  GitBranch,
  BookOpen,
} from "lucide-react";
import type { CodeFile } from "@/data/mockData";

interface ExplainModeProps {
  files: CodeFile[];
}

interface FunctionInfo {
  name: string;
  line: number;
  type: string;
  body: string;
  params: string;
}

function extractFunctions(content: string): FunctionInfo[] {
  const fns: FunctionInfo[] = [];
  const lines = content.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let match = l.match(/function\s+(\w+)\s*\(([^)]*)\)/);
    if (match) {
      fns.push({ name: match[1], line: i + 1, type: "function", params: match[2], body: extractBody(lines, i) });
      continue;
    }
    match = l.match(/(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*(?:=>|{)/);
    if (match) {
      fns.push({ name: match[1], line: i + 1, type: "arrow fn", params: match[2], body: extractBody(lines, i) });
      continue;
    }
    match = l.match(/(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?(\w+)\s*=>/);
    if (match && !fns.find((f) => f.name === match![1])) {
      fns.push({ name: match[1], line: i + 1, type: "arrow fn", params: match[2], body: extractBody(lines, i) });
    }
  }
  return fns;
}

function extractBody(lines: string[], startIdx: number): string {
  const slice = lines.slice(startIdx, Math.min(startIdx + 15, lines.length));
  return slice.join("\n");
}

function guessFilePurpose(file: CodeFile): string {
  const name = file.name.toLowerCase();
  const content = file.content.toLowerCase();
  if (name.includes("test") || name.includes("spec")) return "Test file containing unit/integration tests";
  if (name.includes("config")) return "Configuration file for project settings";
  if (name.includes("util") || name.includes("helper")) return "Utility/helper functions used across the project";
  if (name.includes("index")) return "Entry point or barrel export file";
  if (name.includes("component") || content.includes("react") || content.includes("jsx")) return "UI component for rendering interface elements";
  if (name.includes("hook") || name.startsWith("use")) return "Custom React hook for reusable logic";
  if (name.includes("style") || name.includes("css")) return "Stylesheet for component/page styling";
  if (name.includes("api") || name.includes("service")) return "API service layer for data fetching";
  if (name.includes("model") || name.includes("type")) return "Type definitions and data models";
  return "Source code file contributing to the project";
}

function generateInsights(files: CodeFile[]): { text: string; type: "tip" | "perf" | "pattern" }[] {
  const insights: { text: string; type: "tip" | "perf" | "pattern" }[] = [];
  const totalLines = files.reduce((s, f) => s + f.content.split("\n").length, 0);
  const totalIssues = files.reduce((s, f) => s + f.issues.length, 0);

  if (files.length === 1) insights.push({ text: "Single-file project — consider splitting into modules as it grows", type: "tip" });
  if (files.length > 5) insights.push({ text: "Well-modularized project with good file separation", type: "pattern" });
  if (totalLines > 500) insights.push({ text: "Large codebase — ensure functions stay under 30 lines for readability", type: "tip" });
  if (totalIssues === 0) insights.push({ text: "No issues detected — clean code practices observed!", type: "pattern" });
  if (totalIssues > 10) insights.push({ text: `${totalIssues} issues found — consider running Improve Mode to auto-fix`, type: "perf" });

  for (const f of files) {
    const content = f.content;
    if (/\bvar\b/.test(content)) insights.push({ text: `'var' usage in ${f.name} — prefer 'const' or 'let' for block scoping`, type: "tip" });
    if (/console\.log/.test(content)) insights.push({ text: `Console statements in ${f.name} — remove before production`, type: "perf" });
    if (content.split("\n").some((l) => l.length > 120)) insights.push({ text: `Long lines in ${f.name} — break for readability`, type: "tip" });
  }

  return insights.slice(0, 6);
}

// Skeleton loader for sections
function SectionSkeleton() {
  return (
    <div className="glass-card rounded-xl p-4 space-y-3 animate-pulse">
      <div className="h-5 w-40 bg-secondary rounded" />
      <div className="space-y-2">
        <div className="h-3 w-full bg-secondary/60 rounded" />
        <div className="h-3 w-3/4 bg-secondary/60 rounded" />
        <div className="h-3 w-1/2 bg-secondary/60 rounded" />
      </div>
    </div>
  );
}

export const ExplainMode = ({ files }: ExplainModeProps) => {
  const [loading, setLoading] = useState(true);
  const [expandedFile, setExpandedFile] = useState<string | null>(null);
  const [selectedFunction, setSelectedFunction] = useState<{ fileId: string; fnName: string } | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    overview: true,
    files: true,
    functions: false,
    flow: false,
    insights: false,
  });

  const languages = [...new Set(files.map((f) => f.language))];
  const totalLines = files.reduce((s, f) => s + f.content.split("\n").length, 0);
  const allFunctions = files.flatMap((f) => extractFunctions(f.content).map((fn) => ({ ...fn, fileId: f.id, fileName: f.name })));
  const insights = generateInsights(files);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(t);
  }, [files]);

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFunctionClick = (fileId: string, fnName: string) => {
    setSelectedFunction((prev) => (prev?.fileId === fileId && prev?.fnName === fnName ? null : { fileId, fnName }));
    setTimeout(() => {
      document.getElementById(`fn-detail-${fileId}-${fnName}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  if (loading) {
    return (
      <div className="flex-1 overflow-auto p-4 space-y-4 mode-transition">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center glow-blue-sm">
            <BookOpen className="w-4 h-4 text-primary animate-pulse" />
          </div>
          <div>
            <p className="text-sm font-semibold">Generating explanation...</p>
            <div className="w-32 h-1.5 rounded-full overflow-hidden bg-secondary mt-1">
              <div className="h-full shimmer rounded-full" />
            </div>
          </div>
        </div>
        <SectionSkeleton />
        <SectionSkeleton />
        <SectionSkeleton />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-4 space-y-4 mode-transition">
      {/* ─── Section Header ─── */}
      <SectionCard
        icon={<Braces className="w-5 h-5 text-primary" />}
        title="Project Overview"
        sectionKey="overview"
        expanded={expandedSections.overview}
        onToggle={toggleSection}
        delay={0}
      >
        <div className="grid grid-cols-3 gap-4 mt-3">
          <StatCard value={files.length} label="Files" color="primary" />
          <StatCard value={totalLines} label="Lines" color="accent" />
          <StatCard value={languages.length} label="Languages" color="primary" />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {languages.map((l) => (
            <span key={l} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-medium border border-primary/20">
              {l}
            </span>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <MiniStat icon={<Activity className="w-3.5 h-3.5 text-accent" />} label="Total Issues" value={files.reduce((s, f) => s + f.issues.length, 0)} />
          <MiniStat icon={<FunctionSquare className="w-3.5 h-3.5 text-primary" />} label="Functions" value={allFunctions.length} />
        </div>
      </SectionCard>

      {/* ─── File Structure ─── */}
      <SectionCard
        icon={<Layers className="w-5 h-5 text-accent" />}
        title="File Structure"
        sectionKey="files"
        expanded={expandedSections.files}
        onToggle={toggleSection}
        delay={1}
      >
        <div className="space-y-2 mt-2">
          {files.map((file) => {
            const isExpanded = expandedFile === file.id;
            const lines = file.content.split("\n");
            const functions = extractFunctions(file.content);
            const imports = lines.filter((l) => /^import\s/.test(l.trim()));
            const purpose = guessFilePurpose(file);

            return (
              <div key={file.id} className={`glass rounded-lg overflow-hidden transition-all duration-300 ${isExpanded ? "glow-blue-sm" : "hover-lift"}`}>
                <button
                  onClick={() => setExpandedFile(isExpanded ? null : file.id)}
                  className="w-full flex items-center gap-2 p-3 text-left hover:bg-secondary/30 transition-colors"
                >
                  {isExpanded ? <ChevronDown className="w-4 h-4 text-primary" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                  <FileCode className="w-4 h-4 text-primary" />
                  <span className="text-xs font-medium flex-1 truncate">{file.path}</span>
                  <span className="text-[10px] text-muted-foreground code-font">{lines.length} ln</span>
                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px]">{file.language}</span>
                </button>

                {isExpanded && (
                  <div className="px-3 pb-3 space-y-3 border-t border-border/20 mode-transition">
                    <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1.5">
                      <Eye className="w-3 h-3" /> {purpose}
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      <MiniStat icon={<Code2 className="w-3 h-3 text-primary" />} label="Imports" value={imports.length} />
                      <MiniStat icon={<FunctionSquare className="w-3 h-3 text-accent" />} label="Functions" value={functions.length} />
                      <MiniStat icon={<GitBranch className="w-3 h-3 text-primary" />} label="Issues" value={file.issues.length} />
                    </div>

                    {functions.length > 0 && (
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">Click to explain</p>
                        <div className="space-y-1">
                          {functions.map((fn) => {
                            const isSelected = selectedFunction?.fileId === file.id && selectedFunction?.fnName === fn.name;
                            return (
                              <div key={`${file.id}-${fn.name}-${fn.line}`}>
                                <button
                                  onClick={() => handleFunctionClick(file.id, fn.name)}
                                  className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded transition-all ${
                                    isSelected
                                      ? "bg-primary/15 border border-primary/30 glow-blue-sm"
                                      : "glass hover:bg-secondary/50"
                                  }`}
                                >
                                  <FunctionSquare className={`w-3 h-3 ${isSelected ? "text-primary" : "text-accent"}`} />
                                  <span className="text-xs code-font flex-1">{fn.name}</span>
                                  <span className="text-[10px] text-muted-foreground">L{fn.line} · {fn.type}</span>
                                </button>
                                {isSelected && (
                                  <div
                                    id={`fn-detail-${file.id}-${fn.name}`}
                                    className="mt-1.5 ml-5 p-3 rounded-lg glass border border-primary/20 mode-transition"
                                  >
                                    <p className="text-[11px] font-semibold text-primary mb-1">
                                      {fn.name}({fn.params || ""})
                                    </p>
                                    <p className="text-[10px] text-muted-foreground mb-2">
                                      {fn.type === "arrow fn" ? "Arrow function" : "Named function"} defined at line {fn.line}
                                      {fn.params ? `. Takes parameters: ${fn.params}` : ". No parameters."}
                                    </p>
                                    <pre className="text-[10px] code-font bg-background/60 rounded p-2 overflow-x-auto max-h-40 border border-border/30">
                                      {fn.body}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* ─── Function Breakdown ─── */}
      <SectionCard
        icon={<FunctionSquare className="w-5 h-5 text-accent" />}
        title={`Function Breakdown (${allFunctions.length})`}
        sectionKey="functions"
        expanded={expandedSections.functions}
        onToggle={toggleSection}
        delay={2}
      >
        {allFunctions.length === 0 ? (
          <p className="text-xs text-muted-foreground mt-2">No functions detected.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
            {allFunctions.map((fn, idx) => {
              const isSelected = selectedFunction?.fileId === fn.fileId && selectedFunction?.fnName === fn.name;
              return (
                <button
                  key={`${fn.fileId}-${fn.name}-${fn.line}-${idx}`}
                  onClick={() => handleFunctionClick(fn.fileId, fn.name)}
                  className={`text-left p-3 rounded-lg transition-all ${
                    isSelected ? "glass border border-primary/30 glow-blue-sm" : "glass hover-lift"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <FunctionSquare className={`w-3.5 h-3.5 ${isSelected ? "text-primary" : "text-accent"}`} />
                    <span className="text-xs font-medium code-font truncate">{fn.name}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {fn.fileName} · Line {fn.line} · {fn.type}
                  </p>
                  {fn.params && (
                    <p className="text-[10px] text-muted-foreground mt-0.5 code-font truncate">
                      ({fn.params})
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* ─── Execution Flow ─── */}
      <SectionCard
        icon={<ArrowRight className="w-5 h-5 text-primary" />}
        title="Execution Flow"
        sectionKey="flow"
        expanded={expandedSections.flow}
        onToggle={toggleSection}
        delay={3}
      >
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mt-3 px-1">
          {files.slice(0, 10).map((f, i) => (
            <div key={f.id} className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  setExpandedFile(f.id);
                  setExpandedSections((p) => ({ ...p, files: true }));
                }}
                className="px-3 py-1.5 rounded-lg glass text-[11px] code-font hover:bg-primary/10 hover:border-primary/30 transition-all neon-btn border border-transparent"
              >
                {f.name}
              </button>
              {i < Math.min(files.length, 10) - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-primary/50" />
              )}
            </div>
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground mt-2 px-1">
          Click a file above to jump to its breakdown. The flow shows how files are connected in the project architecture.
        </p>
      </SectionCard>

      {/* ─── Smart Insights ─── */}
      <SectionCard
        icon={<Lightbulb className="w-5 h-5 text-warning" />}
        title="Smart Insights"
        sectionKey="insights"
        expanded={expandedSections.insights}
        onToggle={toggleSection}
        delay={4}
      >
        {insights.length === 0 ? (
          <p className="text-xs text-muted-foreground mt-2">No additional insights at this time.</p>
        ) : (
          <div className="space-y-2 mt-2">
            {insights.map((insight, i) => (
              <div
                key={i}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg glass border transition-all ${
                  insight.type === "perf"
                    ? "border-accent/20"
                    : insight.type === "pattern"
                    ? "border-success/20"
                    : "border-primary/20"
                }`}
              >
                {insight.type === "perf" ? (
                  <Zap className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                ) : insight.type === "pattern" ? (
                  <Eye className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" />
                ) : (
                  <Lightbulb className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                )}
                <p className="text-[11px] text-foreground/80 leading-relaxed">{insight.text}</p>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
};

/* ─── Reusable Sub-Components ─── */

function SectionCard({
  icon,
  title,
  sectionKey,
  expanded,
  onToggle,
  delay,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  sectionKey: string;
  expanded: boolean;
  onToggle: (key: string) => void;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <div
      className="glass-card rounded-xl overflow-hidden hover-lift"
      style={{ animationDelay: `${delay * 80}ms` }}
    >
      <button
        onClick={() => onToggle(sectionKey)}
        className="w-full flex items-center gap-2.5 p-4 text-left hover:bg-secondary/20 transition-colors"
      >
        {icon}
        <h2 className="text-sm font-bold flex-1">{title}</h2>
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform" />
        ) : (
          <ChevronRight className="w-4 h-4 text-muted-foreground transition-transform" />
        )}
      </button>
      {expanded && <div className="px-4 pb-4 mode-transition">{children}</div>}
    </div>
  );
}

function StatCard({ value, label, color }: { value: number; label: string; color: "primary" | "accent" }) {
  return (
    <div className="text-center p-3 rounded-lg glass hover-lift">
      <p className={`text-2xl font-bold code-font ${color === "primary" ? "text-primary glow-text-blue" : "text-accent glow-text-orange"}`}>
        {value}
      </p>
      <p className="text-[10px] text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}

function MiniStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2 p-2 rounded glass">
      {icon}
      <div>
        <p className="text-xs font-bold code-font">{value}</p>
        <p className="text-[9px] text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
