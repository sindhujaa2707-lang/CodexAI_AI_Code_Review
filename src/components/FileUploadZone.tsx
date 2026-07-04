import { useState, useCallback, useRef } from "react";
import { Upload, FileArchive, File, Loader2, Github, ClipboardPaste, FolderOpen } from "lucide-react";
import JSZip from "jszip";
import { CodeFile, FileTreeNode } from "@/data/mockData";
import { isTextFile, getLanguage, buildFileTree, generateBasicIssues } from "@/components/upload/fileAnalysis";
import { Textarea } from "@/components/ui/textarea";

interface FileUploadZoneProps {
  onFilesLoaded: (files: CodeFile[], tree: FileTreeNode[]) => void;
}

type InputTab = "files" | "paste" | "github";

export const FileUploadZone = ({ onFilesLoaded }: FileUploadZoneProps) => {
  const [activeTab, setActiveTab] = useState<InputTab>("files");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pasteCode, setPasteCode] = useState("");
  const [pasteFilename, setPasteFilename] = useState("untitled.ts");
  const [githubUrl, setGithubUrl] = useState("");
  const [githubError, setGithubError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(async (fileList: FileList | File[]) => {
    setLoading(true);
    const codeFiles: CodeFile[] = [];

    try {
      for (const file of Array.from(fileList)) {
        if (file.name.endsWith(".zip")) {
          const zip = await JSZip.loadAsync(file);
          const entries = Object.entries(zip.files).filter(([path, entry]) => !entry.dir && isTextFile(path));

          for (const [path, entry] of entries) {
            const content = await entry.async("string");
            const name = path.split("/").pop() || path;
            codeFiles.push({
              id: path, name, path,
              language: getLanguage(name), content,
              issues: generateBasicIssues(path, content, name),
            });
          }
        } else if (isTextFile(file.name)) {
          const content = await file.text();
          const path = (file as any).webkitRelativePath || file.name;
          codeFiles.push({
            id: path, name: file.name, path,
            language: getLanguage(file.name), content,
            issues: generateBasicIssues(path, content, file.name),
          });
        }
      }

      if (codeFiles.length > 0) {
        const tree = buildFileTree(codeFiles.map((f) => f.path));
        onFilesLoaded(codeFiles, tree);
      }
    } finally {
      setLoading(false);
    }
  }, [onFilesLoaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) processFiles(e.dataTransfer.files);
  }, [processFiles]);

  const handlePasteSubmit = useCallback(() => {
    if (!pasteCode.trim()) return;
    setLoading(true);
    const name = pasteFilename || "untitled.ts";
    const file: CodeFile = {
      id: name, name, path: name,
      language: getLanguage(name), content: pasteCode,
      issues: generateBasicIssues(name, pasteCode, name),
    };
    const tree = buildFileTree([name]);
    onFilesLoaded([file], tree);
    setLoading(false);
  }, [pasteCode, pasteFilename, onFilesLoaded]);

  const handleGithubSubmit = useCallback(async () => {
    setGithubError("");
    const match = githubUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (!match) {
      setGithubError("Invalid GitHub URL. Use: https://github.com/owner/repo");
      return;
    }
    const [, owner, repo] = match;
    const repoName = repo.replace(/\.git$/, "");
    setLoading(true);

    try {
      const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}`);
      if (!repoRes.ok) throw new Error("Repository not found or is private.");
      const repoData = await repoRes.json();
      const branch = repoData.default_branch || "main";

      const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/git/trees/${branch}?recursive=1`);
      if (!treeRes.ok) throw new Error("Could not fetch repository tree.");
      const treeData = await treeRes.json();

      const textFiles = treeData.tree
        .filter((item: any) => item.type === "blob" && isTextFile(item.path) && item.size < 500000)
        .slice(0, 50);

      const codeFiles: CodeFile[] = [];
      for (const item of textFiles) {
        try {
          const contentRes = await fetch(`https://raw.githubusercontent.com/${owner}/${repoName}/${branch}/${item.path}`);
          if (!contentRes.ok) continue;
          const content = await contentRes.text();
          const name = item.path.split("/").pop() || item.path;
          codeFiles.push({
            id: item.path, name, path: item.path,
            language: getLanguage(name), content,
            issues: generateBasicIssues(item.path, content, name),
          });
        } catch {
          // skip
        }
      }

      if (codeFiles.length === 0) throw new Error("No analyzable files found.");
      const tree = buildFileTree(codeFiles.map((f) => f.path));
      onFilesLoaded(codeFiles, tree);
    } catch (err: any) {
      setGithubError(err.message || "Failed to fetch repository.");
    } finally {
      setLoading(false);
    }
  }, [githubUrl, onFilesLoaded]);

  const tabs: { id: InputTab; label: string; icon: React.ReactNode }[] = [
    { id: "files", label: "Files / ZIP", icon: <Upload className="w-3.5 h-3.5" /> },
    { id: "paste", label: "Paste Code", icon: <ClipboardPaste className="w-3.5 h-3.5" /> },
    { id: "github", label: "GitHub Repo", icon: <Github className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 mode-transition">
      {/* Tab selector */}
      <div className="flex gap-1 mb-6 p-1 rounded-lg glass">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium transition-all ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground glow-blue-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* File / Folder / ZIP drop zone */}
      {activeTab === "files" && (
        <div className="w-full max-w-lg">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
              dragging
                ? "border-primary bg-primary/5 glow-blue"
                : "border-border hover:border-primary/50 hover:bg-secondary/30"
            }`}
          >
            {loading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
                <p className="text-sm text-muted-foreground">Analyzing files…</p>
              </div>
            ) : (
              <>
                <div className="flex justify-center gap-3 mb-4">
                  <File className="w-8 h-8 text-muted-foreground" />
                  <FolderOpen className="w-8 h-8 text-primary" />
                  <FileArchive className="w-8 h-8 text-accent" />
                </div>
                <p className="text-sm font-medium mb-1">Drop files, folders, or a ZIP archive</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Supports .ts, .tsx, .js, .jsx, .py, .java, .go, .css, .html, .json and more
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium transition-all neon-btn glow-blue-sm"
                  >
                    <Upload className="w-3.5 h-3.5" /> Browse Files
                  </button>
                  <button
                    onClick={() => folderInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md glass text-foreground text-xs font-medium transition-all hover:bg-secondary/60 neon-btn"
                  >
                    <FolderOpen className="w-3.5 h-3.5" /> Browse Folder
                  </button>
                </div>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".ts,.tsx,.js,.jsx,.py,.java,.go,.rs,.rb,.php,.css,.scss,.html,.json,.yaml,.yml,.xml,.md,.txt,.sh,.sql,.c,.cpp,.h,.cs,.swift,.kt,.dart,.zip"
            className="hidden"
            onChange={(e) => e.target.files && processFiles(e.target.files)}
          />
          <input
            ref={folderInputRef}
            type="file"
            className="hidden"
            {...({ webkitdirectory: "true", directory: "true" } as any)}
            onChange={(e) => e.target.files && processFiles(e.target.files)}
          />
        </div>
      )}

      {/* Paste code */}
      {activeTab === "paste" && (
        <div className="w-full max-w-lg space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={pasteFilename}
              onChange={(e) => setPasteFilename(e.target.value)}
              placeholder="filename.ts"
              className="flex-1 rounded-md glass px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <Textarea
            value={pasteCode}
            onChange={(e) => setPasteCode(e.target.value)}
            placeholder="Paste your code here..."
            className="min-h-[240px] font-mono text-xs bg-card border-border"
          />
          <button
            onClick={handlePasteSubmit}
            disabled={!pasteCode.trim() || loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-primary text-primary-foreground text-xs font-medium transition-all neon-btn glow-blue-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ClipboardPaste className="w-3.5 h-3.5" />}
            Analyze Code
          </button>
        </div>
      )}

      {/* GitHub repo */}
      {activeTab === "github" && (
        <div className="w-full max-w-lg space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={githubUrl}
              onChange={(e) => { setGithubUrl(e.target.value); setGithubError(""); }}
              placeholder="https://github.com/owner/repo"
              className="flex-1 rounded-md glass px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          {githubError && (
            <p className="text-xs text-destructive">{githubError}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Public repositories only. Fetches up to 50 text files for analysis.
          </p>
          <button
            onClick={handleGithubSubmit}
            disabled={!githubUrl.trim() || loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-primary text-primary-foreground text-xs font-medium transition-all neon-btn glow-blue-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Github className="w-3.5 h-3.5" />}
            {loading ? "Fetching repository…" : "Analyze Repository"}
          </button>
        </div>
      )}
    </div>
  );
};
