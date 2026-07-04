import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell,
  ResponsiveContainer,
} from "recharts";
import { CodeStrengthGauge } from "./CodeStrengthGauge";
import type { AnalyticsData } from "@/data/mockData";

const CHART_TOOLTIP_STYLE = {
  background: "hsl(222, 47%, 8%)",
  border: "1px solid hsl(222, 30%, 20%)",
  borderRadius: 8,
  fontSize: 12,
  backdropFilter: "blur(12px)",
};

const CHART_TICK_STYLE = { fill: "hsl(210, 40%, 70%)", fontSize: 11 };

interface AnalyticsDashboardProps {
  analytics: AnalyticsData;
}

export const AnalyticsDashboard = ({ analytics }: AnalyticsDashboardProps) => {
  const { qualityMetrics, radarData, issuesPerFile, issueDistribution, totalFiles, totalIssues } = analytics;

  return (
    <div className="p-4 space-y-4 mode-transition">
      <div className="flex items-center gap-3 mb-2">
        <h2 className="text-lg font-bold">Code Analytics</h2>
        <span className="text-xs text-muted-foreground code-font">
          {totalFiles} files analyzed • {totalIssues} issues found
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="glass-card rounded-xl p-4 flex flex-col items-center justify-center glow-blue-sm hover-lift" style={{ animation: "chart-scale-in 0.5s ease-out" }}>
          <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wider">Code Strength</p>
          <CodeStrengthGauge score={qualityMetrics.overall} />
        </div>

        <div className="glass-card rounded-xl p-4 hover-lift" style={{ animation: "chart-scale-in 0.6s ease-out" }}>
          <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Quality Dimensions</p>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="hsl(222, 30%, 20%)" />
              <PolarAngleAxis dataKey="metric" tick={{ ...CHART_TICK_STYLE, fontSize: 10 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar name="Score" dataKey="value" stroke="hsl(217, 91%, 60%)" fill="hsl(217, 91%, 60%)" fillOpacity={0.2} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card rounded-xl p-4 hover-lift" style={{ animation: "chart-scale-in 0.7s ease-out" }}>
          <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Issue Distribution</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={issueDistribution} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={4}>
                {issueDistribution.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-1">
            {issueDistribution.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-muted-foreground">{d.name} ({d.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-xl p-4 hover-lift" style={{ animation: "chart-scale-in 0.8s ease-out" }}>
        <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Issues per File</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={issuesPerFile} barGap={2}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 14%)" />
            <XAxis dataKey="file" tick={CHART_TICK_STYLE} />
            <YAxis tick={CHART_TICK_STYLE} />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Bar dataKey="errors" fill="hsl(0, 72%, 51%)" radius={[3, 3, 0, 0]} />
            <Bar dataKey="warnings" fill="hsl(38, 92%, 50%)" radius={[3, 3, 0, 0]} />
            <Bar dataKey="suggestions" fill="hsl(217, 91%, 60%)" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-5 gap-3">
        {(["readability", "performance", "maintainability", "security", "complexity"] as const).map((key, i) => {
          const val = qualityMetrics[key];
          const color = val >= 70 ? "text-success" : val >= 50 ? "text-warning" : "text-destructive";
          return (
            <button
              key={key}
              onClick={() => (window as any).__codexai_chat_metric?.(key)}
              className="glass-card rounded-xl p-3 text-center hover-lift cursor-pointer transition-all"
              style={{ animation: `chart-scale-in ${0.5 + i * 0.1}s ease-out` }}
            >
              <p className="text-xs text-muted-foreground capitalize">{key}</p>
              <p className={`text-xl font-bold code-font ${color}`}>{val}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
