import { Loader2 } from "lucide-react";

interface LoadingAnalysisProps {
  message?: string;
}

export const LoadingAnalysis = ({ message = "Analyzing code..." }: LoadingAnalysisProps) => {
  return (
    <div className="flex-1 flex items-center justify-center mode-transition">
      <div className="glass-card rounded-2xl p-8 flex flex-col items-center gap-4 glow-blue-sm">
        <div className="relative">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <div className="absolute inset-0 rounded-full glow-blue opacity-50" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold">{message}</p>
          <div className="mt-3 w-48 h-1.5 rounded-full overflow-hidden bg-secondary">
            <div className="h-full shimmer rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
