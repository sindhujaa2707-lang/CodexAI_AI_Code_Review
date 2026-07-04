import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Bot, User, Sparkles, BookOpen, Search, Wand2, Download } from "lucide-react";
import JSZip from "jszip";
import type { CodeFile } from "@/data/mockData";
import type { AnalyticsData } from "@/data/mockData";
import type { ChangeDetail } from "@/components/ImproveMode";

export type AppMode = "explain" | "review" | "improve";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  options?: { label: string; value: string; icon?: React.ReactNode }[];
}

interface ChatPanelProps {
  files: CodeFile[];
  originalFiles: CodeFile[];
  analytics: AnalyticsData | null;
  currentMode: AppMode | null;
  onModeChange: (mode: AppMode) => void;
  onDownload?: (type: "original" | "improved") => void;
  onApplyImprovements?: () => void;
  onCancelImprovements?: () => void;
  pendingImprovements?: boolean;
  applied?: boolean;
}

const MODE_OPTIONS = [
  { label: "Explain the code", value: "1", icon: <BookOpen className="w-3.5 h-3.5" /> },
  { label: "Review the code", value: "2", icon: <Search className="w-3.5 h-3.5" /> },
  { label: "Improve the code", value: "3", icon: <Wand2 className="w-3.5 h-3.5" /> },
];

function generateExplanation(files: CodeFile[]): string {
  const fileList = files.map((f) => `- **${f.path}** (${f.language}, ${f.content.split("\n").length} lines)`).join("\n");
  const totalLines = files.reduce((s, f) => s + f.content.split("\n").length, 0);
  const languages = [...new Set(files.map((f) => f.language))];

  let explanation = `## 📁 Project Overview\n\n`;
  explanation += `This project contains **${files.length} files** with **${totalLines} lines** of code.\n`;
  explanation += `Languages: ${languages.join(", ")}\n\n`;
  explanation += `### File Structure\n${fileList}\n\n`;
  explanation += `### File-by-File Breakdown\n\n`;

  for (const file of files) {
    const lines = file.content.split("\n");
    const functions = lines.filter((l) => /function\s+\w+|const\s+\w+\s*=\s*(\(|async)|=>/.test(l));
    const imports = lines.filter((l) => /^import\s/.test(l.trim()));
    const exports = lines.filter((l) => /^export\s/.test(l.trim()));
    const loops = lines.filter((l) => /\b(for|while|forEach|map|filter|reduce)\b/.test(l));
    const conditions = lines.filter((l) => /\b(if|else|switch|case|ternary|\?)\b/.test(l));

    explanation += `#### 📄 ${file.name}\n`;
    explanation += `- **Path:** \`${file.path}\`\n`;
    explanation += `- **Language:** ${file.language}\n`;
    explanation += `- **Lines:** ${lines.length}\n`;
    if (imports.length) explanation += `- **Imports:** ${imports.length} import statements\n`;
    if (exports.length) explanation += `- **Exports:** ${exports.length} export statements\n`;
    if (functions.length) explanation += `- **Functions/Components:** ${functions.length} detected\n`;
    if (loops.length) explanation += `- **Loops:** ${loops.length} loop constructs\n`;
    if (conditions.length) explanation += `- **Conditions:** ${conditions.length} conditional blocks\n`;
    explanation += `\n`;
  }

  explanation += `### 🔄 Execution Flow\n\n`;
  explanation += `The application starts from the entry point and loads components based on the file structure. `;
  explanation += `Key patterns detected include component-based architecture with modular file organization.\n`;

  return explanation;
}

function generateReviewSummary(analytics: AnalyticsData): string {
  const { qualityMetrics, totalIssues, totalFiles } = analytics;
  let msg = `## 📊 Review Summary\n\n`;
  msg += `Analyzed **${totalFiles} files** and found **${totalIssues} issues**.\n\n`;
  msg += `**Overall Score: ${qualityMetrics.overall}/100**\n\n`;
  msg += `| Metric | Score |\n|---|---|\n`;
  msg += `| Readability | ${qualityMetrics.readability} |\n`;
  msg += `| Performance | ${qualityMetrics.performance} |\n`;
  msg += `| Maintainability | ${qualityMetrics.maintainability} |\n`;
  msg += `| Security | ${qualityMetrics.security} |\n`;
  msg += `| Complexity | ${qualityMetrics.complexity} |\n\n`;

  const weakest = Object.entries(qualityMetrics)
    .filter(([k]) => k !== "overall")
    .sort(([, a], [, b]) => a - b)[0];

  msg += `⚠️ **Weakest area: ${weakest[0]}** (${weakest[1]}/100). Click on any metric in the dashboard for more details.\n`;
  msg += `\nAsk me about any specific metric or issue!`;
  return msg;
}

function generateImprovement(files: CodeFile[]): { explanation: string; improvements: { fileId: string; fileName: string; original: string; improved: string; changes: ChangeDetail[] }[] } {
  const improvements: { fileId: string; fileName: string; original: string; improved: string; changes: ChangeDetail[] }[] = [];

  for (const file of files) {
    if (file.issues.length === 0) continue;
    let improved = file.content;
    const changes: ChangeDetail[] = [];

    for (const issue of file.issues) {
      if (issue.autoFixable) {
        const lines = improved.split("\n");
        const line = lines[issue.line - 1];
        if (!line) continue;

        if (issue.title.includes("console")) {
          const newLine = `// ${line.trim()} // Removed: ${issue.title}`;
          changes.push({
            line: issue.line,
            title: "Remove console statement",
            description: "Console statements should be removed in production code. They can leak sensitive information and degrade performance.",
            before: line,
            after: newLine,
          });
          lines[issue.line - 1] = newLine;
        } else if (issue.title.includes("var")) {
          const newLine = line.replace(/\bvar\s/, "const ");
          changes.push({
            line: issue.line,
            title: "Replace 'var' with 'const'",
            description: "'const' provides block-scoping and prevents accidental reassignment, improving code safety and readability.",
            before: line,
            after: newLine,
          });
          lines[issue.line - 1] = newLine;
        } else if (issue.title.includes("===")) {
          const newLine = line.replace(/([^=!])={2}([^=])/g, "$1===$2");
          changes.push({
            line: issue.line,
            title: "Use strict equality (===)",
            description: "Strict equality prevents type coercion bugs. '==' can produce unexpected results when comparing different types.",
            before: line,
            after: newLine,
          });
          lines[issue.line - 1] = newLine;
        }
        improved = lines.join("\n");
      }
    }

    if (changes.length > 0) {
      improvements.push({ fileId: file.id, fileName: file.name, original: file.content, improved, changes });
    }
  }

  let explanation = `## ✨ Code Improvements\n\n`;
  if (improvements.length === 0) {
    explanation += `No auto-fixable issues found. All issues require manual review.\n`;
  } else {
    const total = improvements.reduce((s, i) => s + i.changes.length, 0);
    explanation += `Found **${total} improvement${total !== 1 ? "s" : ""}** across **${improvements.length} file${improvements.length !== 1 ? "s" : ""}**.\n\n`;
    for (const imp of improvements) {
      explanation += `### ${imp.fileName}\n`;
      for (const c of imp.changes) {
        explanation += `- **Line ${c.line}:** ${c.title}\n`;
      }
      explanation += `\n`;
    }
    explanation += `Review each change in the main panel, then type **"apply"** to confirm or **"cancel"** to discard.`;
  }

  return { explanation, improvements };
}

function answerContextualQuestion(question: string, files: CodeFile[], analytics: AnalyticsData | null): string {
  const q = question.toLowerCase();

  if ((q.includes("score") || q.includes("current")) && analytics) {
    return `**Current Scores:**\n\n- **Overall: ${analytics.qualityMetrics.overall}/100**\n- Readability: ${analytics.qualityMetrics.readability}\n- Performance: ${analytics.qualityMetrics.performance}\n- Maintainability: ${analytics.qualityMetrics.maintainability}\n- Security: ${analytics.qualityMetrics.security}\n- Complexity: ${analytics.qualityMetrics.complexity}\n\n**${analytics.totalIssues} issues** across **${analytics.totalFiles} files**.`;
  }
  if (q.includes("performance") && analytics) {
    return `**Performance Score: ${analytics.qualityMetrics.performance}/100**\n\nPerformance is affected by warnings in your code. Each warning deducts points. Common causes:\n- Unnecessary re-renders\n- Missing memoization\n- Inefficient loops\n\nCheck the Review Dashboard for specific issues.`;
  }
  if (q.includes("readability") && analytics) {
    return `**Readability Score: ${analytics.qualityMetrics.readability}/100**\n\nReadability is impacted by code suggestions like long lines, missing documentation, and complex expressions.`;
  }
  if (q.includes("security") && analytics) {
    return `**Security Score: ${analytics.qualityMetrics.security}/100**\n\nSecurity issues include hardcoded secrets, API keys, and passwords in source code. Move secrets to environment variables.`;
  }
  if (q.includes("maintainability") && analytics) {
    return `**Maintainability Score: ${analytics.qualityMetrics.maintainability}/100**\n\nMaintainability is affected by the total number of issues. Reduce code complexity and extract reusable functions.`;
  }
  if (q.includes("complexity") && analytics) {
    return `**Complexity Score: ${analytics.qualityMetrics.complexity}/100**\n\nComplexity measures how tangled your code is. Deeply nested conditions, long functions, and many parameters increase complexity.`;
  }
  if (q.includes("explain") && q.includes("function")) {
    const functions: string[] = [];
    for (const f of files) {
      const lines = f.content.split("\n");
      for (const l of lines) {
        const match = l.match(/(?:function|const|let)\s+(\w+)/);
        if (match) functions.push(`\`${match[1]}\` in ${f.name}`);
      }
    }
    return `**Functions found:**\n${functions.slice(0, 15).map((f) => `- ${f}`).join("\n")}\n\nAsk about a specific function name for detailed explanation.`;
  }
  if (q.includes("fix") && q.includes("readability")) {
    return `To fix readability issues:\n1. Break long lines (>120 chars)\n2. Add JSDoc comments to functions\n3. Use descriptive variable names\n4. Extract complex expressions into named variables\n5. Keep functions under 30 lines\n\nSwitch to **Improve Mode** (type 3) to auto-fix some issues.`;
  }
  if (q.includes("download") || q.includes("export") || q.includes("give me") || q.includes("updated files")) {
    return `📥 **Download Options:**\n\nI can export your code for you. Which version?\n- Type **"download original"** for the original code\n- Type **"download improved"** for the improved version\n\nI'll generate a ZIP file for multi-file projects or a single file download.`;
  }

  return `I analyzed your code and here's what I found:\n- **${files.length} files** loaded\n- **${files.reduce((s, f) => s + f.issues.length, 0)} total issues** detected\n${analytics ? `- **Overall score: ${analytics.qualityMetrics.overall}/100**` : ""}\n\nTry asking:\n- "Why is performance low?"\n- "What is my current score?"\n- "Download code"\n\nOr type **1**, **2**, or **3** to switch modes.`;
}

async function downloadFiles(files: CodeFile[], prefix: string) {
  if (files.length === 1) {
    const file = files[0];
    const blob = new Blob([file.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  } else {
    const zip = new JSZip();
    for (const file of files) {
      zip.file(file.path, file.content);
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${prefix}-codexai.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const ChatPanel = ({
  files,
  originalFiles,
  analytics,
  currentMode,
  onModeChange,
  onDownload,
  onApplyImprovements,
  onCancelImprovements,
  pendingImprovements = false,
  applied = false,
}: ChatPanelProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasGreeted = useRef(false);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  useEffect(() => {
    if (files.length > 0 && !hasGreeted.current) {
      hasGreeted.current = true;
      setMessages([{
        id: "greeting",
        role: "assistant",
        content: `👋 Hi, I'm **CodexAI**! I've loaded **${files.length} files** for analysis.\n\nWhat would you like me to do?`,
        options: MODE_OPTIONS,
      }]);
    }
  }, [files]);

  useEffect(() => {
    if (files.length === 0) {
      hasGreeted.current = false;
      setMessages([]);
    }
  }, [files]);

  // Show success message when improvements are applied
  useEffect(() => {
    if (applied && currentMode === "review") {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-applied-${Date.now()}`,
          role: "assistant",
          content: `✅ **Improvements applied successfully!**\n\n🔄 Review updated after improvements. The dashboard now shows your new scores.\n\nYou can:\n- Type **"download improved"** to get the updated code\n- Type **2** to see the updated review\n- Type **"what is my current score?"** to check metrics`,
        },
      ]);
    }
  }, [applied, currentMode]);

  const addAssistantMessage = useCallback((content: string, options?: ChatMessage["options"]) => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages((prev) => [...prev, { id: `msg-${Date.now()}`, role: "assistant", content, options }]);
      setIsTyping(false);
    }, 600);
  }, []);

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text) return;
    setInput("");

    setMessages((prev) => [...prev, { id: `msg-${Date.now()}`, role: "user", content: text }]);

    const lowerText = text.toLowerCase();

    // Download commands
    if (lowerText.includes("download original") || lowerText.includes("export original")) {
      if (onDownload) onDownload("original");
      else downloadFiles(originalFiles, "original");
      addAssistantMessage("✅ Downloading **original** code...");
      return;
    }
    if (lowerText.includes("download improved") || lowerText.includes("download updated") || lowerText.includes("export improved") || lowerText.includes("export updated")) {
      if (onDownload) onDownload("improved");
      else downloadFiles(files, "improved");
      addAssistantMessage("✅ Downloading **improved** code...");
      return;
    }
    if (lowerText === "download code" || lowerText === "download" || lowerText === "export" || lowerText === "export code" || lowerText === "export project") {
      const answer = answerContextualQuestion("download", files, analytics);
      addAssistantMessage(answer);
      return;
    }

    // Apply / cancel in improve mode
    if (lowerText === "apply" && currentMode === "improve" && pendingImprovements) {
      onApplyImprovements?.();
      return;
    }
    if (lowerText === "cancel" && currentMode === "improve" && pendingImprovements) {
      onCancelImprovements?.();
      addAssistantMessage("❌ Changes discarded. Your original code is preserved.\n\nType **1**, **2**, or **3** to switch modes.");
      return;
    }

    // Mode switching
    if (text === "1" || lowerText.includes("explain")) {
      onModeChange("explain");
      addAssistantMessage(`Switching to **Explain Mode** 📖\n\nThe interactive explanation is now displayed in the main panel. You can expand sections, click files and functions to explore.\n\nAsk me about any specific function or concept!`);
      return;
    }
    if (text === "2" || lowerText.includes("review")) {
      onModeChange("review");
      const summary = analytics ? generateReviewSummary(analytics) : "Upload files first to see review data.";
      addAssistantMessage(`Switching to **Review Mode** 📊\n\n${summary}`);
      return;
    }
    if (text === "3" || lowerText.includes("improve")) {
      onModeChange("improve");
      const result = generateImprovement(files);
      addAssistantMessage(`Switching to **Improve Mode** ✨\n\n${result.explanation}`);
      return;
    }

    // Contextual Q&A
    const answer = answerContextualQuestion(text, files, analytics);
    addAssistantMessage(answer);
  }, [input, files, originalFiles, analytics, currentMode, pendingImprovements, onModeChange, onDownload, onApplyImprovements, onCancelImprovements, addAssistantMessage]);

  const handleOptionClick = useCallback((value: string) => {
    setInput("");
    setMessages((prev) => [...prev, { id: `msg-${Date.now()}`, role: "user", content: value === "1" ? "Explain the code" : value === "2" ? "Review the code" : "Improve the code" }]);

    if (value === "1") {
      onModeChange("explain");
      addAssistantMessage(`Switching to **Explain Mode** 📖\n\nExplore the interactive breakdown in the main panel. Click any file or function for details!\n\nAsk me if you need help understanding something.`);
    } else if (value === "2") {
      onModeChange("review");
      addAssistantMessage(`Switching to **Review Mode** 📊\n\n${analytics ? generateReviewSummary(analytics) : "No analytics yet."}`);
    } else if (value === "3") {
      onModeChange("improve");
      const result = generateImprovement(files);
      addAssistantMessage(`Switching to **Improve Mode** ✨\n\n${result.explanation}`);
    }
  }, [files, analytics, onModeChange, addAssistantMessage]);

  const handleMetricClick = useCallback((metric: string) => {
    const answer = answerContextualQuestion(`Why is ${metric} low?`, files, analytics);
    setMessages((prev) => [
      ...prev,
      { id: `msg-${Date.now()}`, role: "user", content: `Tell me about ${metric}` },
    ]);
    addAssistantMessage(answer);
  }, [files, analytics, addAssistantMessage]);

  useEffect(() => {
    (window as any).__codexai_chat_metric = handleMetricClick;
    return () => { delete (window as any).__codexai_chat_metric; };
  }, [handleMetricClick]);

  return (
    <div className="w-80 shrink-0 border-l glass-panel flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-border/30 flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center glow-blue-sm">
          <Bot className="w-4 h-4 text-primary" />
        </div>
        <div>
          <p className="text-xs font-semibold">CodexAI Chat</p>
          <p className="text-[10px] text-muted-foreground">
            {currentMode ? `${currentMode.charAt(0).toUpperCase() + currentMode.slice(1)} Mode` : "Ready"}
          </p>
        </div>
        {currentMode && (
          <div className="ml-auto flex gap-1">
            {(["explain", "review", "improve"] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  const val = m === "explain" ? "1" : m === "review" ? "2" : "3";
                  handleOptionClick(val);
                }}
                className={`px-1.5 py-0.5 rounded text-[9px] font-medium transition-all ${
                  currentMode === m ? "bg-primary text-primary-foreground glow-blue-sm" : "bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && (
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-3 h-3 text-primary" />
              </div>
            )}
            <div className={`max-w-[85%] ${msg.role === "user" ? "order-first" : ""}`}>
              <div
                className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground ml-auto"
                    : "glass text-foreground"
                }`}
              >
                <MessageContent content={msg.content} />
              </div>
              {msg.options && (
                <div className="mt-2 space-y-1.5">
                  {msg.options.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => handleOptionClick(opt.value)}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-md glass text-xs font-medium text-foreground hover:bg-primary/10 hover:border-primary/30 transition-all neon-btn"
                    >
                      {opt.icon} {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {msg.role === "user" && (
              <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-3 h-3 text-accent" />
              </div>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-3 h-3 text-primary animate-pulse" />
            </div>
            <div className="glass rounded-lg px-3 py-2">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-border/30">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={pendingImprovements ? 'Type "apply" or "cancel"...' : files.length ? "Ask about your code..." : "Upload code to start..."}
            disabled={files.length === 0}
            className="flex-1 rounded-md glass px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || files.length === 0}
            className="px-2.5 py-2 rounded-md bg-primary text-primary-foreground transition-all neon-btn disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-[9px] text-muted-foreground mt-1.5 text-center">
          {pendingImprovements
            ? 'Type "apply" to confirm · "cancel" to discard'
            : 'Type 1 (Explain) · 2 (Review) · 3 (Improve) · "download code"'}
        </p>
      </div>
    </div>
  );
};

function MessageContent({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (line.startsWith("## ")) return <p key={i} className="font-bold text-sm mt-2">{line.slice(3)}</p>;
        if (line.startsWith("### ")) return <p key={i} className="font-semibold text-xs mt-1.5">{line.slice(4)}</p>;
        if (line.startsWith("#### ")) return <p key={i} className="font-medium text-xs mt-1">{line.slice(5)}</p>;
        if (line.startsWith("- ")) return <p key={i} className="pl-2 text-xs">• {renderInline(line.slice(2))}</p>;
        if (line.startsWith("|")) return <p key={i} className="text-[10px] code-font">{line}</p>;
        if (line.trim() === "") return <br key={i} />;
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i} className="bg-background/50 px-1 rounded text-[10px] code-font">{part.slice(1, -1)}</code>;
    return <span key={i}>{part}</span>;
  });
}

export { generateImprovement };
