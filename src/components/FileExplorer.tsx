import { useState } from "react";
import { ChevronRight, ChevronDown, FileCode2, Folder, FolderOpen } from "lucide-react";
import { FileTreeNode } from "@/data/mockData";

interface FileExplorerProps {
  tree: FileTreeNode[];
  selectedFileId: string | null;
  onSelectFile: (fileId: string) => void;
}

const TreeItem = ({
  node,
  depth,
  selectedFileId,
  onSelectFile,
}: {
  node: FileTreeNode;
  depth: number;
  selectedFileId: string | null;
  onSelectFile: (fileId: string) => void;
}) => {
  const [open, setOpen] = useState(true);
  const isFolder = node.type === "folder";
  const isSelected = node.fileId === selectedFileId;

  return (
    <div>
      <button
        onClick={() => {
          if (isFolder) setOpen(!open);
          else if (node.fileId) onSelectFile(node.fileId);
        }}
        className={`w-full flex items-center gap-1.5 px-2 py-1 text-xs hover:bg-secondary/60 rounded transition-all ${
          isSelected ? "bg-primary/15 text-primary glow-blue-sm" : "text-sidebar-foreground"
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {isFolder ? (
          <>
            {open ? <ChevronDown className="w-3.5 h-3.5 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
            {open ? <FolderOpen className="w-3.5 h-3.5 shrink-0 text-accent" /> : <Folder className="w-3.5 h-3.5 shrink-0 text-accent" />}
          </>
        ) : (
          <>
            <span className="w-3.5" />
            <FileCode2 className="w-3.5 h-3.5 shrink-0 text-primary" />
          </>
        )}
        <span className="truncate code-font">{node.name}</span>
      </button>
      {isFolder && open && node.children?.map((child) => (
        <TreeItem key={child.name} node={child} depth={depth + 1} selectedFileId={selectedFileId} onSelectFile={onSelectFile} />
      ))}
    </div>
  );
};

export const FileExplorer = ({ tree, selectedFileId, onSelectFile }: FileExplorerProps) => {
  return (
    <div className="h-full glass-panel border-r overflow-y-auto">
      <div className="p-3 border-b border-border/30">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Explorer</h3>
      </div>
      <div className="py-1">
        {tree.map((node) => (
          <TreeItem key={node.name} node={node} depth={0} selectedFileId={selectedFileId} onSelectFile={onSelectFile} />
        ))}
      </div>
    </div>
  );
};
