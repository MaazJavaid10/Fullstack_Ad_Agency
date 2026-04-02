import { useEffect, useMemo, useState } from "react";
import { CampaignDashboard } from "./components/CampaignDashboard";
import { BriefBuilder } from "./components/BriefBuilder";
import { NotificationBell } from "./components/NotificationBell";
import { fetchAiHealth } from "./lib/ai";
import mockRaw from "./data/campaigns.json";
import { useDarkMode } from "./hooks/useDarkMode";
import { api, setAuthToken } from "./lib/api";
import type { MockBundle } from "./types";

type View = "dashboard" | "brief" | "settings";

const useApi = import.meta.env.VITE_USE_API === "true";

export default function App() {
  const { dark, setDark } = useDarkMode();
  const [view, setView] = useState<View>("dashboard");
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("demo12345");
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [remote, setRemote] = useState<MockBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiHealth, setAiHealth] = useState<{ model: string; openai_configured: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const h = await fetchAiHealth();
      if (!cancelled && h) setAiHealth({ model: h.model, openai_configured: h.openai_configured });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  useEffect(() => {
    if (!useApi || !token) {
      setRemote(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get<
          {
            id: number;
            name: string;
            client: string;
            status: string;
            budget: number;
            spend: number;
            impressions: number;
            clicks: number;
            conversions: number;
            revenue: number;
            trend_series: { day: string; impressions: number; clicks: number }[] | null;
          }[]
        >("/campaigns");
        if (cancelled) return;
        const clients = [...new Set(data.map((c) => c.client))];
        const campaigns = data.map((c) => ({
          id: String(c.id),
          name: c.name,
          client: c.client,
          status: c.status,
          budget: c.budget,
          spend: c.spend,
          impressions: c.impressions,
          clicks: c.clicks,
          conversions: c.conversions,
          revenue: c.revenue,
          trend:
            c.trend_series && c.trend_series.length
              ? c.trend_series.map((t, i) => ({
                  day: typeof t === "object" && t && "day" in t ? String(t.day) : `D${i + 1}`,
                  impressions: Number(t.impressions) || 0,
                  clicks: Number(t.clicks) || 0,
                }))
              : (mockRaw as MockBundle).campaigns[0].trend,
        }));
        setRemote({ clients, campaigns });
      } catch (e) {
        setError("Could not load campaigns (is the API running?)");
        setRemote(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, useApi]);

  const bundle = useMemo<MockBundle>(() => {
    if (remote) return remote;
    return mockRaw as MockBundle;
  }, [remote]);

  async function login() {
    setError(null);
    try {
      const { data } = await api.post<{ access_token: string }>("/auth/login", { email, password });
      setToken(data.access_token);
      setAuthToken(data.access_token);
    } catch {
      setError("Login failed");
    }
  }

  function logout() {
    setToken(null);
    setAuthToken(null);
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-lg font-bold tracking-tight text-transparent dark:from-violet-400 dark:to-fuchsia-400">
              Ad Agency
            </span>
            {aiHealth && (
              <span
                className={`hidden rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline ${
                  aiHealth.openai_configured
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
                    : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
                title="AI microservice /health"
              >
                AI {aiHealth.openai_configured ? "live" : "mock"} · {aiHealth.model}
              </span>
            )}
            <nav className="hidden gap-2 sm:flex">
              {(
                [
                  ["dashboard", "Dashboard"],
                  ["brief", "Brief builder"],
                  ["settings", "Settings"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`rounded-lg px-3 py-1 text-sm ${
                    view === id
                      ? "bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
                  }`}
                  onClick={() => setView(id)}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            {useApi && token && <NotificationBell token={token} />}
            <button
              type="button"
              className="rounded-lg border border-slate-200 px-2 py-1 text-sm dark:border-slate-700"
              onClick={() => setDark(!dark)}
            >
              {dark ? "Light" : "Dark"}
            </button>
            {useApi && (
              <>
                {!token ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      className="w-36 rounded border border-slate-200 px-2 py-1 text-xs dark:border-slate-700"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <input
                      type="password"
                      className="w-28 rounded border border-slate-200 px-2 py-1 text-xs dark:border-slate-700"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="rounded-lg bg-indigo-600 px-2 py-1 text-xs text-white"
                      onClick={() => void login()}
                    >
                      Login
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="text-xs text-slate-600 underline"
                    onClick={logout}
                  >
                    Log out
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {error && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
            {error}
          </div>
        )}
        {view === "dashboard" && (
          <div>
            <h2 className="mb-4 text-2xl font-semibold">Campaign dashboard</h2>
            <CampaignDashboard data={bundle} />
          </div>
        )}
        {view === "brief" && <BriefBuilder />}
        {view === "settings" && (
          <div className="mx-auto max-w-2xl space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Settings & AI</h2>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <h3 className="font-semibold text-slate-900 dark:text-white">What the AI layer does</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">Campaign API (8000)</strong> — auth, campaigns,
                  alerts, WebSockets.
                </li>
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">AI microservice (8001)</strong> — creative tools:
                  ad copy (JSON or SSE), social captions, hashtags, and a one-shot{" "}
                  <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">brief-pack</code> for the brief builder.
                </li>
                <li>
                  Set <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">OPENAI_API_KEY</code> in Compose or{" "}
                  <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">ai_service/.env</code>; the UI badge shows{" "}
                  <em>live</em> when the key is configured.
                </li>
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <h3 className="font-semibold text-slate-900 dark:text-white">App preferences</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Toggle dark mode in the header. Use <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">VITE_USE_API=true</code>{" "}
                for live campaigns and WebSocket notifications after login.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
