// ─── Types ───────────────────────────────────────────────────────────
// All types live here as the single source of truth.

export interface CodeFile {
  id: string;
  name: string;
  path: string;
  language: string;
  content: string;
  issues: CodeIssue[];
}

export interface CodeIssue {
  id: string;
  fileId: string;
  line: number;
  endLine?: number;
  severity: "error" | "warning" | "suggestion";
  category: string;
  title: string;
  description: string;
  suggestion?: string;
  autoFixable?: boolean;
}

export interface FileTreeNode {
  name: string;
  type: "file" | "folder";
  children?: FileTreeNode[];
  fileId?: string;
}

// ─── Analytics types ─────────────────────────────────────────────────
// Previously computed inline in Index.tsx — now a proper shared type.

export interface AnalyticsData {
  issuesPerFile: { file: string; errors: number; warnings: number; suggestions: number }[];
  issueDistribution: { name: string; value: number; color: string }[];
  radarData: { metric: string; value: number; fullMark: number }[];
  qualityMetrics: QualityMetrics;
  totalFiles: number;
  totalIssues: number;
}

export interface QualityMetrics {
  overall: number;
  readability: number;
  performance: number;
  maintainability: number;
  security: number;
  complexity: number;
}
