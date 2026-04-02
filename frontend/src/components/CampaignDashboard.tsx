import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import mockRaw from "../data/campaigns.json";
import { useDebounce } from "../hooks/useDebounce";
import type { CampaignRow, MockBundle } from "../types";
import { QuickCopyGenerator } from "./QuickCopyGenerator";

type RangeKey = "7d" | "30d" | "90d" | "custom";

function ctr(c: CampaignRow) {
  return c.impressions ? (c.clicks / c.impressions) * 100 : 0;
}

function roas(c: CampaignRow) {
  return c.spend ? c.revenue / c.spend : 0;
}

type Props = {
  data: MockBundle;
};

export function CampaignDashboard({ data }: Props) {
  const [clientFilter, setClientFilter] = useState<string | "all">("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [sortKey, setSortKey] = useState<keyof CampaignRow | "ctr" | "roas">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [range, setRange] = useState<RangeKey>("30d");

  const filtered = useMemo(() => {
    let rows = [...data.campaigns];
    if (clientFilter !== "all") rows = rows.filter((c) => c.client === clientFilter);
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.client.toLowerCase().includes(q) ||
          c.status.toLowerCase().includes(q),
      );
    }
    rows.sort((a, b) => {
      const av =
        sortKey === "ctr"
          ? ctr(a)
          : sortKey === "roas"
            ? roas(a)
            : (a[sortKey as keyof CampaignRow] as string | number);
      const bv =
        sortKey === "ctr"
          ? ctr(b)
          : sortKey === "roas"
            ? roas(b)
            : (b[sortKey as keyof CampaignRow] as string | number);
      if (typeof av === "string" && typeof bv === "string") {
        return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      const an = Number(av);
      const bn = Number(bv);
      return sortDir === "asc" ? an - bn : bn - an;
    });
    return rows;
  }, [data.campaigns, clientFilter, debouncedSearch, sortKey, sortDir]);

  const kpis = useMemo(() => {
    const imp = filtered.reduce((s, c) => s + c.impressions, 0);
    const clk = filtered.reduce((s, c) => s + c.clicks, 0);
    const conv = filtered.reduce((s, c) => s + c.conversions, 0);
    const spend = filtered.reduce((s, c) => s + c.spend, 0);
    const rev = filtered.reduce((s, c) => s + c.revenue, 0);
    return {
      impressions: imp,
      clicks: clk,
      ctr: imp ? (clk / imp) * 100 : 0,
      conversions: conv,
      spend,
      roas: spend ? rev / spend : 0,
    };
  }, [filtered]);

  const chartData = useMemo(() => {
    const base = filtered[0]?.trend ?? (mockRaw as MockBundle).campaigns[0].trend;
    const take =
      range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : base.length;
    const slice = base.slice(0, Math.min(take, base.length));
    return slice.map((d) => ({
      ...d,
      impressions: d.impressions * (range === "90d" ? 3 : 1),
    }));
  }, [filtered, range]);

  function toggleSort(key: typeof sortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  return (
    <div className="space-y-6">
      <QuickCopyGenerator />
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-slate-600 dark:text-slate-400">
          Date range
          <select
            className="ml-2 rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
            value={range}
            onChange={(e) => setRange(e.target.value as RangeKey)}
          >
            <option value="7d">Last 7d</option>
            <option value="30d">Last 30d</option>
            <option value="90d">Last 90d</option>
            <option value="custom">Custom (demo)</option>
          </select>
        </label>
        <label className="text-sm text-slate-600 dark:text-slate-400">
          Client
          <select
            className="ml-2 rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value as typeof clientFilter)}
          >
            <option value="all">All</option>
            {data.clients.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <input
          className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm dark:border-slate-700 dark:bg-slate-900"
          placeholder="Search (debounced)…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {(
          [
            ["Impressions", kpis.impressions.toLocaleString()],
            ["Clicks", kpis.clicks.toLocaleString()],
            ["CTR", `${kpis.ctr.toFixed(2)}%`],
            ["Conversions", kpis.conversions.toLocaleString()],
            ["Spend", `$${kpis.spend.toLocaleString()}`],
            ["ROAS", kpis.roas.toFixed(2)],
          ] as const
        ).map(([k, v]) => (
          <div
            key={k}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-xs uppercase tracking-wide text-slate-500">{k}</p>
            <p className="mt-1 text-2xl font-semibold">{v}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-4 text-lg font-semibold">Trend</h3>
        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="impressions" stroke="#6366f1" dot={false} />
              <Line type="monotone" dataKey="clicks" stroke="#22c55e" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-100 dark:bg-slate-800">
            <tr>
              {(
                [
                  ["name", "Campaign"],
                  ["client", "Client"],
                  ["status", "Status"],
                  ["spend", "Spend"],
                  ["ctr", "CTR"],
                  ["roas", "ROAS"],
                ] as const
              ).map(([key, label]) => (
                <th key={key} className="cursor-pointer px-3 py-2 font-medium" onClick={() => toggleSort(key)}>
                  {label}
                  {sortKey === key ? (sortDir === "asc" ? " ▲" : " ▼") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-3 py-2 font-medium">{c.name}</td>
                <td className="px-3 py-2">{c.client}</td>
                <td className="px-3 py-2">
                  <span
                    className={
                      c.status === "active"
                        ? "rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                        : "rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                    }
                  >
                    {c.status}
                  </span>
                </td>
                <td className="px-3 py-2">${c.spend.toLocaleString()}</td>
                <td className="px-3 py-2">{ctr(c).toFixed(2)}%</td>
                <td className="px-3 py-2">{roas(c).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
