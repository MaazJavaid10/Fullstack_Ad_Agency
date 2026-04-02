import { useState } from "react";
import { aiBase } from "../lib/ai";

type CopyOut = { headline: string; body: string; cta: string };

export function QuickCopyGenerator() {
  const [product, setProduct] = useState("");
  const [tone, setTone] = useState("confident");
  const [platform, setPlatform] = useState("meta");
  const [loading, setLoading] = useState(false);
  const [out, setOut] = useState<CopyOut | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function generate() {
    if (!product.trim()) return;
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch(`${aiBase}/generate/copy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: product.trim(),
          tone,
          platform,
          word_limit: 140,
        }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = (await r.json()) as CopyOut;
      setOut(data);
    } catch {
      setErr("Could not reach the AI service. Is it running on port 8001?");
      setOut(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mb-8 overflow-hidden rounded-3xl border border-violet-200/60 bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 p-6 shadow-sm dark:border-violet-900/40 dark:from-violet-950/50 dark:via-slate-950 dark:to-fuchsia-950/30">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            AI copilot
          </p>
          <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            Instant ad copy
          </h3>
          <p className="mt-1 max-w-xl text-sm text-slate-600 dark:text-slate-400">
            Uses your OpenAI key on the AI microservice: headline, body, and CTA for any product or
            campaign line — no brief wizard required.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-violet-800 shadow-sm dark:bg-slate-900/80 dark:text-violet-200">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          Live generation
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex min-w-[200px] flex-1 flex-col text-xs font-medium text-slate-600 dark:text-slate-400">
          Product or offer
          <input
            className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            placeholder="e.g. Eco water bottle — 24h cold"
            value={product}
            onChange={(e) => setProduct(e.target.value)}
          />
        </label>
        <label className="flex flex-col text-xs font-medium text-slate-600 dark:text-slate-400">
          Tone
          <select
            className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
          >
            {["professional", "playful", "bold", "luxury", "urgent"].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-xs font-medium text-slate-600 dark:text-slate-400">
          Platform
          <select
            className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          >
            {["meta", "google", "tiktok", "linkedin", "youtube"].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={loading || !product.trim()}
          onClick={() => void generate()}
          className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-violet-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Writing…" : "Generate copy"}
        </button>
      </div>

      {err && (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-100">
          {err}
        </p>
      )}

      {out && (
        <div className="mt-5 rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-inner dark:border-slate-700 dark:bg-slate-900/80">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Headline</p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">{out.headline}</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Body</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{out.body}</p>
          <p className="mt-4 inline-flex rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-900 dark:bg-violet-900/50 dark:text-violet-100">
            CTA: {out.cta}
          </p>
        </div>
      )}
    </section>
  );
}
