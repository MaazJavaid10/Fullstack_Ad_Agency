import { useEffect, useMemo, useState } from "react";
import type { AlertItem } from "../types";
import { api } from "../lib/api";

const wsBase = import.meta.env.VITE_WS_URL || "ws://localhost:8000";

type Props = {
  token: string | null;
};

export function NotificationBell({ token }: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AlertItem[]>([]);

  const unread = useMemo(() => items.filter((a) => !a.read_at).length, [items]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get<AlertItem[]>("/alerts?limit=50");
        if (!cancelled) setItems(data);
      } catch {
        /* offline demo */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const base = wsBase.replace(/\/$/, "");
    const full = `${base}/ws/notifications?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(full);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as string);
        if (msg.type === "alert" && msg.alert) {
          setItems((prev) => [msg.alert as AlertItem, ...prev]);
        }
      } catch {
        /* ignore */
      }
    };
    return () => ws.close();
  }, [token]);

  async function markRead(id: number) {
    try {
      const { data } = await api.post<AlertItem>(`/alerts/${id}/read`);
      setItems((prev) => prev.map((a) => (a.id === id ? data : a)));
    } catch {
      /* noop */
    }
  }

  async function markAll() {
    try {
      await api.post("/alerts/read-all");
      const { data } = await api.get<AlertItem[]>("/alerts?limit=50");
      setItems(data);
    } catch {
      /* noop */
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="relative rounded-lg p-2 hover:bg-slate-200 dark:hover:bg-slate-800"
        aria-label="Notifications"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="text-xl">🔔</span>
        {unread > 0 && (
          <span className="absolute right-0 top-0 min-h-[1.1rem] min-w-[1.1rem] rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-h-96 overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 dark:border-slate-700">
            <span className="text-sm font-semibold">Alerts</span>
            <button type="button" className="text-xs text-indigo-600" onClick={() => void markAll()}>
              Mark all read
            </button>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-slate-500">No alerts yet</li>
            )}
            {items.map((a) => (
              <li key={a.id} className="px-3 py-2 text-sm">
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => void markRead(a.id)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800 dark:text-slate-100">{a.severity}</span>
                    <span className="text-xs text-slate-500">
                      {new Date(a.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{a.message}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
