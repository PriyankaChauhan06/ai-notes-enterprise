import { useEffect, useMemo } from "react";
import { AgGridReact } from "ag-grid-react";
import {
  themeQuartz,
  ModuleRegistry,
  _ColumnFilterModule,
  TooltipModule,
  type ColDef,
} from "ag-grid-community";
import { CheckCircle, XCircle, Activity, Clock, Coins } from "lucide-react";
import { StatsCard, Select } from "../components/common";
import type { AnalyticsRange } from "../types/analytics";
import { ANALYTICS } from "../constants/analytics";
import useAgentAnalytics from "../hooks/useAgentAnalytics";
import useAgentRuns from "../hooks/useAgentRuns";
import { formatCost, formatTokens } from "../utils/helpers";

ModuleRegistry.registerModules([
  _ColumnFilterModule,
  TooltipModule,
]);

function AIAnalytics() {
  const {
    analytics,
    analyticsRange,
    isAnalyticsLoading,
    // analyticsError,
    loadAnalytics,
    changeAnalyticsRange,
  } = useAgentAnalytics();

  const { runs, isLoading: isRunsLoading, loadRuns } = useAgentRuns();

  useEffect(() => {
    loadAnalytics();
    loadRuns();
  }, []);

  // Tool usage data
  const toolUsage = analytics
    ? [
        {
          name: "search_my_notes",
          calls: analytics.toolUsage.search_my_notes,
        },
        {
          name: "get_note",
          calls: analytics.toolUsage.get_note,
        },
        {
          name: "create_note",
          calls: analytics.toolUsage.create_note,
        },
        {
          name: "update_note",
          calls: analytics.toolUsage.update_note,
        },
        {
          name: "delete_note",
          calls: analytics.toolUsage.delete_note,
        },
      ]
    : [];

  const maxCalls = Math.max(1, ...toolUsage.map((tool) => tool.calls));

  const successRate =
    analytics && analytics.totalRuns > 0
      ? ((analytics.successfulRuns / analytics.totalRuns) * 100).toFixed(1)
      : "0";

  const inputPercentage =
    analytics && analytics.totalTokens > 0
      ? (analytics.totalInputTokens / analytics.totalTokens) * 100
      : 0;

  // AG Grid columns
  const columnDefs = useMemo<ColDef[]>(
    () => [
      {
        headerName: "Prompt",
        field: "question",
        flex: 2,
        minWidth: 180,
        sortable: true,
        filter: true,
        tooltipField: "question",
      },
      {
        headerName: "Model",
        field: "model",
        flex: 1.3,
        minWidth: 140,
        sortable: true,
        filter: true,
      },
      {
        headerName: "Duration",
        field: "durationMs",
        flex: 1,
        minWidth: 110,
        sortable: true,
        valueFormatter: (params: any) =>
          `${(params.value / 1000).toFixed(2)} s`,
      },
      {
        headerName: "Tokens",
        field: "totalTokens",
        flex: 1,
        minWidth: 100,
        sortable: true,
        valueFormatter: (params: any) => formatTokens(params.value),
      },
      {
        headerName: "Cost",
        field: "estimatedCost",
        flex: 1,
        minWidth: 110,
        sortable: true,
        valueFormatter: (params: any) => formatCost(params.value),
      },
      {
        headerName: "Status",
        field: "status",
        flex: 1,
        minWidth: 120,
        sortable: false,
        filter: true,
        cellRenderer: (params: { value: string }) => {
          const isSuccess = params.value === "success";

          return (
            <span
              className={`inline-flex h-full items-center gap-1.5 ${
                isSuccess ? "text-green-600" : "text-red-500"
              }`}
            >
              {isSuccess ? <CheckCircle size={15} /> : <XCircle size={15} />}
              {isSuccess ? "Success" : "Failed"}
            </span>
          );
        },
      },
    ],
    [],
  );

  // AG Grid theme
  const gridTheme = useMemo(
    () =>
      themeQuartz.withParams({
        // backgroundColor: "#ffffff",
        foregroundColor: "#1f2937",
        headerBackgroundColor: "#ffffff",
        // headerTextColor: "#6b7280",
        borderColor: "#e5e7eb",
        rowHoverColor: "#f9fafb",
        fontSize: 14,
        headerFontSize: 14,
        headerFontWeight: "bold",
        rowHeight: 47,
        headerHeight: 45,
      }),
    [],
  );

  return (
    <div className="flex flex-col h-full min-h-0 relative main-content">
      {/* Loading and Error */}
      {isAnalyticsLoading && (
        <p className="text-sm text-gray-400">Loading analytics...</p>
      )}

      {analytics && (
        <div>
          {/* Stats Cards */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
            <StatsCard
              title="Total runs"
              value={analytics.totalRuns}
              icon={<Activity size={20} />}
            />

            <StatsCard
              title="Success rate"
              value={`${successRate}%`}
              icon={<CheckCircle size={20} />}
              description={`${analytics.successfulRuns} successful runs`}
            />

            <StatsCard
              title="Avg duration"
              value={`${(analytics.averageDurationMs / 1000).toFixed(2)} s`}
              icon={<Clock size={20} />}
            />

            <StatsCard
              title="Est. cost"
              value={formatCost(analytics.totalEstimatedCost)}
              icon={<Coins size={20} />}
            />
          </section>

          {/* Token and Tool Usage */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-3 mt-3">
            {/* Token Usage */}
            <div className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <h3 className="mb-4 font-semibold text-blue-700">Tokens:</h3>

              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-500">
                <div
                  className="h-full bg-blue-500"
                  style={{ width: `${inputPercentage}%` }}
                />

                <div
                  className="h-full bg-gray-400"
                  style={{ width: `${100 - inputPercentage}%` }}
                />
              </div>

              <div className="mt-3 flex justify-between gap-2 text-sm text-gray-500">
                <span>Input {formatTokens(analytics.totalInputTokens)}</span>
                <span>Output {formatTokens(analytics.totalOutputTokens)}</span>
              </div>

              <p className="mt-auto pt-4 text-sm text-gray-400">
                Total {formatTokens(analytics.totalTokens)} tokens
              </p>
            </div>

            {/* Tool Usage */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <h3 className="mb-4 font-semibold text-blue-700">
                Tool usage ({analytics.totalToolCalls} calls):
              </h3>

              {toolUsage.length > 0 ? (
                <div className="space-y-3">
                  {toolUsage.map((tool) => (
                    <div
                      key={tool.name}
                      className="grid grid-cols-[110px_1fr_30px] items-center gap-3"
                    >
                      <span className="truncate text-sm text-gray-500">
                        {tool.name}
                      </span>

                      <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all"
                          style={{
                            width: `${(tool.calls / maxCalls) * 100}%`,
                          }}
                        />
                      </div>

                      <span className="text-right text-xs text-gray-500">
                        {tool.calls}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">
                  No tool usage available.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* AI Runs - AG Grid */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm mt-3">
        {/* Table Header */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 p-3">
          <h3 className="font-semibold text-blue-700">AI runs</h3>

          <div className="w-36">
            <Select
              value={analyticsRange ?? "all"}
              onChange={(e) => {
                const value = e.target.value;

                const nextRange: AnalyticsRange | undefined =
                  value === "all" ? undefined : (value as AnalyticsRange);

                changeAnalyticsRange(nextRange);
              }}
              disabled={isAnalyticsLoading}
              options={ANALYTICS}
            />
          </div>
        </div>

        {/* AG Grid */}
        {isRunsLoading ? (
          <p className="p-4 text-sm text-gray-500">Loading AI runs...</p>
        ) : runs.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">No AI runs found.</p>
        ) : (
          <div className="h-[500px] w-full">
            <AgGridReact
              theme={gridTheme}
              rowData={runs}
              columnDefs={columnDefs}
              getRowId={(params: any) => params.data.id}
              defaultColDef={{
                resizable: true,
                sortable: true,
              }}
              animateRows={true}
              suppressCellFocus={true}
            />
          </div>
        )}
      </section>
    </div>
  );
}

export default AIAnalytics;
