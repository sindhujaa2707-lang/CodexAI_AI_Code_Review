import { useMemo } from "react";
import type { CodeFile, AnalyticsData } from "@/data/mockData";

/**
 * Extracts analytics computation into a custom hook.
 *
 * WHY: The analytics calculation was ~40 lines inside Index.tsx,
 * making the page component harder to read. Custom hooks let you
 * co-locate related logic and reuse it if needed.
 */
export function useAnalytics(files: CodeFile[]): AnalyticsData | null {
  return useMemo(() => {
    if (files.length === 0) return null;

    const allIssues = files.flatMap((f) => f.issues);
    const errors = allIssues.filter((i) => i.severity === "error").length;
    const warnings = allIssues.filter((i) => i.severity === "warning").length;
    const suggestions = allIssues.filter((i) => i.severity === "suggestion").length;

    const issuesPerFile = files.map((f) => ({
      file: f.name,
      errors: f.issues.filter((i) => i.severity === "error").length,
      warnings: f.issues.filter((i) => i.severity === "warning").length,
      suggestions: f.issues.filter((i) => i.severity === "suggestion").length,
    }));

    const issueDistribution = [
      { name: "Errors", value: errors, color: "hsl(0, 72%, 51%)" },
      { name: "Warnings", value: warnings, color: "hsl(38, 92%, 50%)" },
      { name: "Suggestions", value: suggestions, color: "hsl(217, 91%, 60%)" },
    ];

    // Penalty-based scoring: each error/warning/suggestion deducts points
    const penalty = Math.min(50, errors * 10 + warnings * 4 + suggestions);
    const overall = Math.max(10, 100 - penalty);

    const radarData = [
      { metric: "Readability", value: Math.max(20, 85 - suggestions * 3), fullMark: 100 },
      { metric: "Performance", value: Math.max(20, 80 - warnings * 5), fullMark: 100 },
      { metric: "Maintainability", value: Math.max(20, 75 - allIssues.length * 2), fullMark: 100 },
      { metric: "Security", value: Math.max(20, 90 - errors * 15), fullMark: 100 },
      { metric: "Complexity", value: Math.max(20, 70 - allIssues.length), fullMark: 100 },
      { metric: "Best Practices", value: Math.max(20, 80 - (warnings + suggestions) * 2), fullMark: 100 },
    ];

    const qualityMetrics = {
      overall,
      readability: radarData[0].value,
      performance: radarData[1].value,
      maintainability: radarData[2].value,
      security: radarData[3].value,
      complexity: radarData[4].value,
    };

    return {
      issuesPerFile,
      issueDistribution,
      radarData,
      qualityMetrics,
      totalFiles: files.length,
      totalIssues: allIssues.length,
    };
  }, [files]);
}
