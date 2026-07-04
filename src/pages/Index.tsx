import { useState, useCallback, useRef } from "react";
import { TopBar } from "@/components/TopBar";
import { FileExplorer } from "@/components/FileExplorer";
import { CodeViewer } from "@/components/CodeViewer";
import { IssuesPanel } from "@/components/IssuesPanel";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { FileUploadZone } from "@/components/FileUploadZone";
import { ChatPanel, type AppMode, generateImprovement } from "@/components/ChatPanel";
import { ExplainMode } from "@/components/ExplainMode";
import { ImproveMode } from "@/components/ImproveMode";
import { LoadingAnalysis } from "@/components/LoadingAnalysis";
import { UpdateNotification } from "@/components/UpdateNotification";
import { useAnalytics } from "@/hooks/useAnalytics";
import JSZip from "jszip";
import type { CodeFile, FileTreeNode } from "@/data/mockData";

const Index = () => {
  const [view, setView] = useState<"dashboard" | "editor">("dashboard");
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [originalFiles, setOriginalFiles] = useState<CodeFile[]>([]);
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([]);
  const [appMode, setAppMode] = useState<AppMode | null>(null);
  const [improvements, setImprovements] = useState<ReturnType<typeof generateImprovement>["improvements"]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showUpdateNotification, setShowUpdateNotification] = useState(false);
  const [improvementsApplied, setImprovementsApplied] = useState(false);
  const notificationKey = useRef(0);

  const hasFiles = files.length > 0;
  const selectedFile = files.find((f) => f.id === selectedFileId) ?? null;
  const analytics = useAnalytics(files);

  const handleFilesLoaded = useCallback((newFiles: CodeFile[], tree: FileTreeNode[]) => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setFiles(newFiles);
      setOriginalFiles(newFiles.map((f) => ({ ...f })));
      setFileTree(tree);
      setSelectedFileId(newFiles[0]?.id ?? null);
      setView("editor");
      setAppMode(null);
      setImprovements([]);
      setImprovementsApplied(false);
      setIsAnalyzing(false);
    }, 800);
  }, []);

  const handleNavigateToLine = useCallback((fileId: string, line: number) => {
    setSelectedFileId(fileId);
    setHighlightedLine(line);
    setView("editor");
    requestAnimationFrame(() => {
      document.getElementById(`line-${line}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, []);

  const handleReset = useCallback(() => {
    setFiles([]);
    setOriginalFiles([]);
    setFileTree([]);
    setSelectedFileId(null);
    setHighlightedLine(null);
    setView("dashboard");
    setAppMode(null);
    setImprovements([]);
    setImprovementsApplied(false);
  }, []);

  const handleModeChange = useCallback((mode: AppMode) => {
    setAppMode(mode);
    setImprovementsApplied(false);
    if (mode === "review") setView("dashboard");
    if (mode === "improve") {
      const result = generateImprovement(files);
      setImprovements(result.improvements);
    }
  }, [files]);

  const triggerUpdateNotification = useCallback(() => {
    notificationKey.current += 1;
    setShowUpdateNotification(false);
    setTimeout(() => setShowUpdateNotification(true), 50);
  }, []);

  const handleApplyImprovements = useCallback(() => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setFiles((prev) =>
        prev.map((f) => {
          const imp = improvements.find((i) => i.fileId === f.id);
          return imp ? { ...f, content: imp.improved, issues: [] } : f;
        })
      );
      setImprovements([]);
      setImprovementsApplied(true);
      setAppMode("review");
      setView("dashboard");
      setIsAnalyzing(false);
      triggerUpdateNotification();
    }, 600);
  }, [improvements, triggerUpdateNotification]);

  const handleCancelImprovements = useCallback(() => {
    setImprovements([]);
    setAppMode("review");
    setView("dashboard");
  }, []);

  const handleDownload = useCallback(async (type: "original" | "improved" = "improved") => {
    const filesToDownload = type === "original" ? originalFiles : files;
    if (filesToDownload.length === 1) {
      const file = filesToDownload[0];
      const blob = new Blob([file.content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const zip = new JSZip();
      for (const file of filesToDownload) {
        zip.file(file.path, file.content);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}-codexai.zip`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [files, originalFiles]);

  const renderMainContent = () => {
    if (isAnalyzing) return <LoadingAnalysis />;
    if (!hasFiles) return <FileUploadZone onFilesLoaded={handleFilesLoaded} />;

    if (appMode === "explain") return <ExplainMode files={files} />;

    if (appMode === "improve" && improvements.length > 0) {
      return (
        <ImproveMode
          improvements={improvements}
          onApply={() => handleApplyImprovements()}
          onCancel={handleCancelImprovements}
          onDownload={handleDownload}
        />
      );
    }

    if (view === "dashboard") {
      return (
        <div className="flex-1 overflow-auto">
          {analytics && <AnalyticsDashboard analytics={analytics} />}
          <div className="max-w-5xl mx-auto px-4 pb-6">
            <IssuesPanel file={null} allFiles={files} onNavigateToLine={handleNavigateToLine} />
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 flex overflow-hidden">
        <div className="w-56 shrink-0">
          <FileExplorer tree={fileTree} selectedFileId={selectedFileId} onSelectFile={setSelectedFileId} />
        </div>
        <CodeViewer file={selectedFile} highlightedLine={highlightedLine} />
        <div className="w-80 shrink-0">
          <IssuesPanel file={selectedFile} allFiles={files} onNavigateToLine={handleNavigateToLine} />
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <UpdateNotification key={notificationKey.current} show={showUpdateNotification} />
      <TopBar
        view={view}
        appMode={appMode}
        onViewChange={setView}
        hasFiles={hasFiles}
        onUploadClick={handleReset}
        onDownload={hasFiles ? () => handleDownload("improved") : undefined}
      />
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          {renderMainContent()}
        </div>
        {hasFiles && (
          <ChatPanel
            files={files}
            originalFiles={originalFiles}
            analytics={analytics}
            currentMode={appMode}
            onModeChange={handleModeChange}
            onDownload={handleDownload}
            onApplyImprovements={handleApplyImprovements}
            onCancelImprovements={handleCancelImprovements}
            pendingImprovements={improvements.length > 0}
            applied={improvementsApplied}
          />
        )}
      </div>
    </div>
  );
};

export default Index;
