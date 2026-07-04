import { CodeFile, CodeIssue, FileTreeNode } from "@/data/mockData";

const TEXT_EXTENSIONS = new Set([
  "ts", "tsx", "js", "jsx", "py", "java", "go", "rs", "rb", "php",
  "css", "scss", "html", "json", "yaml", "yml", "toml", "xml",
  "md", "txt", "sh", "bash", "sql", "graphql", "svelte", "vue",
  "c", "cpp", "h", "hpp", "cs", "swift", "kt", "dart", "lua",
  "env", "gitignore", "dockerfile", "makefile",
]);

export function getExtension(name: string): string {
  const parts = name.split(".");
  return parts.length > 1 ? parts.pop()!.toLowerCase() : "";
}

export function getLanguage(name: string): string {
  const ext = getExtension(name);
  const map: Record<string, string> = {
    ts: "ts", tsx: "tsx", js: "js", jsx: "jsx", py: "python",
    java: "java", go: "go", rs: "rust", rb: "ruby", php: "php",
    css: "css", scss: "scss", html: "html", json: "json",
    yaml: "yaml", yml: "yaml", xml: "xml", md: "markdown",
    sql: "sql", sh: "bash", c: "c", cpp: "cpp", cs: "csharp",
    swift: "swift", kt: "kotlin", dart: "dart",
  };
  return map[ext] || ext || "text";
}

export function isTextFile(name: string): boolean {
  const ext = getExtension(name);
  const baseName = name.split("/").pop()?.toLowerCase() || "";
  return TEXT_EXTENSIONS.has(ext) || ["makefile", "dockerfile", ".gitignore", ".env"].includes(baseName);
}

export function buildFileTree(paths: string[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];

  for (const path of paths) {
    const parts = path.split("/");
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const name = parts[i];
      const isFile = i === parts.length - 1;

      if (isFile) {
        current.push({ name, type: "file", fileId: path });
      } else {
        let folder = current.find((n) => n.name === name && n.type === "folder");
        if (!folder) {
          folder = { name, type: "folder", children: [] };
          current.push(folder);
        }
        current = folder.children!;
      }
    }
  }

  return root;
}

export function generateBasicIssues(fileId: string, content: string, fileName: string): CodeIssue[] {
  const issues: CodeIssue[] = [];
  const lines = content.split("\n");
  let issueCounter = 0;

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const trimmed = line.trim();

    if (/(['"])sk[-_]/.test(trimmed) || /api[_-]?key\s*[:=]\s*['"][^'"]{8,}/i.test(trimmed) || /password\s*[:=]\s*['"][^'"]+/i.test(trimmed)) {
      issues.push({
        id: `${fileId}-${issueCounter++}`, fileId, line: lineNum, severity: "error", category: "Security",
        title: "Potential hardcoded secret",
        description: "Hardcoded credentials or API keys should be moved to environment variables.",
        suggestion: "Use environment variables instead of hardcoded values.",
      });
    }

    if (/console\.(log|debug|info)\(/.test(trimmed)) {
      issues.push({
        id: `${fileId}-${issueCounter++}`, fileId, line: lineNum, severity: "warning", category: "Code Smell",
        title: "Console statement found",
        description: "Console statements should be removed before production.",
        suggestion: "Remove or replace with a proper logging utility.",
        autoFixable: true,
      });
    }

    if (/^var\s/.test(trimmed)) {
      issues.push({
        id: `${fileId}-${issueCounter++}`, fileId, line: lineNum, severity: "suggestion", category: "Modernization",
        title: "Use 'const' or 'let' instead of 'var'",
        description: "'var' has function-level scoping which can cause bugs.",
        suggestion: "Replace 'var' with 'const' or 'let'.",
        autoFixable: true,
      });
    }

    if (/:\s*any\b/.test(trimmed)) {
      issues.push({
        id: `${fileId}-${issueCounter++}`, fileId, line: lineNum, severity: "warning", category: "Type Safety",
        title: "Avoid using 'any' type",
        description: "Using 'any' disables TypeScript type checking.",
        suggestion: "Define a proper type or interface.",
        autoFixable: false,
      });
    }

    if (/[^=!]==[^=]/.test(trimmed) && !/===/.test(trimmed)) {
      issues.push({
        id: `${fileId}-${issueCounter++}`, fileId, line: lineNum, severity: "suggestion", category: "Best Practice",
        title: "Use strict equality (===)",
        description: "Loose equality can cause unexpected type coercion.",
        suggestion: "Replace '==' with '==='.",
        autoFixable: true,
      });
    }

    if (/\/\/\s*(TODO|FIXME|HACK|XXX)/i.test(trimmed)) {
      issues.push({
        id: `${fileId}-${issueCounter++}`, fileId, line: lineNum, severity: "suggestion", category: "Code Smell",
        title: "TODO/FIXME comment found",
        description: "Unresolved TODO comments indicate incomplete work.",
      });
    }

    if (line.length > 200) {
      issues.push({
        id: `${fileId}-${issueCounter++}`, fileId, line: lineNum, severity: "suggestion", category: "Readability",
        title: "Line too long",
        description: `Line is ${line.length} characters. Consider breaking it up for readability.`,
      });
    }
  });

  const emptyCatch = /catch\s*\([^)]*\)\s*\{\s*\}/g;
  let match;
  while ((match = emptyCatch.exec(content)) !== null) {
    const lineNum = content.substring(0, match.index).split("\n").length;
    issues.push({
      id: `${fileId}-${issueCounter++}`, fileId, line: lineNum, severity: "warning", category: "Error Handling",
      title: "Empty catch block",
      description: "Silently swallowing errors makes debugging difficult.",
      suggestion: "Add error handling or logging inside the catch block.",
    });
  }

  return issues;
}
