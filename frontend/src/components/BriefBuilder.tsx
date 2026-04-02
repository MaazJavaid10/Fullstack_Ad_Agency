import { useState } from "react";
import { useForm } from "react-hook-form";
import { jsPDF } from "jspdf";
import { aiBase } from "../lib/ai";

type FormValues = {
  clientName: string;
  industry: string;
  objective: string;
  audience: string;
  budget: number;
  tone: string;
  formats: string;
  channels: string;
};

type BriefPack = {
  headlines: string[];
  captions: string[];
  hashtags: string[];
  ad_copy: { headline: string; body: string; cta: string };
  channel_mix: Record<string, number>;
  hero_visual: string;
  tone_guide: string;
};

const steps = [
  { n: 1, title: "Client", hint: "Who you are creating for" },
  { n: 2, title: "Strategy", hint: "Goals & audience" },
  { n: 3, title: "Creative", hint: "Tone & formats" },
  { n: 4, title: "Generate", hint: "AI brief pack" },
] as const;

export function BriefBuilder() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BriefPack | null>(null);
  const { register, handleSubmit, watch } = useForm<FormValues>({
    defaultValues: {
      clientName: "",
      industry: "",
      objective: "",
      audience: "",
      budget: 10000,
      tone: "professional",
      formats: "video, static",
      channels: "meta, google, tiktok",
    },
  });
  const clientPreview = watch("clientName");

  async function onSubmit(values: FormValues) {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${aiBase}/generate/brief-pack`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: values.clientName,
          industry: values.industry,
          objective: values.objective,
          audience: values.audience,
          budget: values.budget,
          tone: values.tone,
          formats: values.formats,
          channels: values.channels,
        }),
      });
      if (!r.ok) {
        const t = await r.text();
        throw new Error(t || `HTTP ${r.status}`);
      }
      const data = (await r.json()) as BriefPack;
      setResult(data);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not generate brief. Check the AI service (port 8001) and OPENAI_API_KEY.",
      );
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function exportPdf() {
    if (!result) return;
    const doc = new jsPDF();
    let y = 14;
    doc.setFontSize(16);
    doc.text(`Creative brief — ${clientPreview || "Client"}`, 14, y);
    y += 10;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Ad copy", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.text(`Headline: ${result.ad_copy.headline}`, 14, y);
    y += 6;
    const bodyLines = doc.splitTextToSize(result.ad_copy.body, 180);
    doc.text(bodyLines, 14, y);
    y += bodyLines.length * 5 + 4;
    doc.text(`CTA: ${result.ad_copy.cta}`, 14, y);
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.text("Headlines (alt)", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    result.headlines.forEach((h, i) => {
      doc.text(`${i + 1}. ${h}`, 18, y);
      y += 6;
    });
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.text("Social captions", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    result.captions.forEach((c, i) => {
      const lines = doc.splitTextToSize(`${i + 1}. ${c}`, 180);
      doc.text(lines, 14, y);
      y += lines.length * 5 + 2;
    });
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.text("Hashtags", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.text(result.hashtags.join("  "), 14, y, { maxWidth: 180 });
    y += 12;
    doc.setFont("helvetica", "bold");
    doc.text("Tone guide", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    const toneLines = doc.splitTextToSize(result.tone_guide, 180);
    doc.text(toneLines, 14, y);
    y += toneLines.length * 5 + 8;
    doc.setFont("helvetica", "bold");
    doc.text("Channel mix", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    Object.entries(result.channel_mix).forEach(([k, v]) => {
      doc.text(`${k}: ${v}%`, 18, y);
      y += 6;
    });
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.text("Hero visual", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    const heroLines = doc.splitTextToSize(result.hero_visual, 180);
    doc.text(heroLines, 14, y);
    doc.save("creative-brief.pdf");
  }

  const input =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-1 focus:ring-violet-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-r from-slate-50 to-violet-50/50 p-6 dark:border-slate-800 dark:from-slate-900 dark:to-violet-950/30">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">AI creative brief</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          With an OpenAI key on the <strong className="font-semibold text-slate-800 dark:text-slate-200">AI service</strong>, one click
          produces ad copy, five social captions, ten hashtags, channel mix, art direction, and a tone guide — ready to export
          as PDF or hand to your team.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {steps.map((s) => (
          <button
            key={s.n}
            type="button"
            className={`flex flex-col rounded-2xl border px-4 py-2 text-left transition sm:min-w-[140px] ${
              step === s.n
                ? "border-violet-500 bg-violet-600 text-white shadow-md dark:border-violet-400"
                : "border-slate-200 bg-white hover:border-violet-300 dark:border-slate-700 dark:bg-slate-900"
            }`}
            onClick={() => setStep(s.n)}
          >
            <span className={`text-xs font-semibold ${step === s.n ? "text-violet-100" : "text-violet-600 dark:text-violet-400"}`}>
              Step {s.n}
            </span>
            <span className={`text-sm font-bold ${step === s.n ? "" : "text-slate-900 dark:text-white"}`}>{s.title}</span>
            <span className={`text-[11px] ${step === s.n ? "text-violet-200" : "text-slate-500"}`}>{s.hint}</span>
          </button>
        ))}
      </div>

      <form className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/50" onSubmit={handleSubmit(onSubmit)}>
        {step === 1 && (
          <div className="grid gap-4 md:grid-cols-2">
            <h3 className="md:col-span-2 text-lg font-semibold text-slate-900 dark:text-white">Client details</h3>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Client name
              <input className={input} placeholder="Acme Co" {...register("clientName", { required: true })} />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Industry
              <input className={input} placeholder="Consumer packaged goods" {...register("industry", { required: true })} />
            </label>
          </div>
        )}
        {step === 2 && (
          <div className="grid gap-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Objective & audience</h3>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Objective
              <textarea className={input} rows={3} placeholder="Launch awareness for…" {...register("objective", { required: true })} />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Audience
              <textarea className={input} rows={3} placeholder="25–40 urban commuters who…" {...register("audience", { required: true })} />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Budget (USD)
              <input type="number" className={input} {...register("budget", { valueAsNumber: true })} />
            </label>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-4 md:grid-cols-2">
            <h3 className="md:col-span-2 text-lg font-semibold text-slate-900 dark:text-white">Creative preferences</h3>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Tone
              <input className={input} {...register("tone")} />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Channels
              <input className={input} placeholder="meta, google, tiktok" {...register("channels")} />
            </label>
            <label className="md:col-span-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              Formats
              <input className={input} placeholder="video, static, UGC" {...register("formats")} />
            </label>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Generate full brief pack</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Calls <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">POST /generate/brief-pack</code> on the AI microservice —
              one round-trip for copy, captions, hashtags, mix, and visual direction.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-50"
            >
              {loading ? "Generating your brief…" : "Generate with AI"}
            </button>
          </div>
        )}

        <div className="flex justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            className="text-sm font-medium text-slate-600 hover:text-violet-600 dark:text-slate-400"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            ← Back
          </button>
          {step < 4 && (
            <button
              type="button"
              className="text-sm font-semibold text-violet-600 hover:text-violet-500"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
            >
              Next →
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-violet-200/60 bg-gradient-to-br from-white to-violet-50/50 p-6 shadow-md dark:border-violet-900/40 dark:from-slate-900 dark:to-violet-950/20">
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">Primary ad copy</h4>
            <p className="mt-2 text-xl font-semibold text-violet-900 dark:text-violet-200">{result.ad_copy.headline}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{result.ad_copy.body}</p>
            <p className="mt-4 inline-flex rounded-full bg-violet-600 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
              {result.ad_copy.cta}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">More headlines</h5>
              <ul className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-800 dark:text-slate-200">
                {result.headlines.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Channel mix</h5>
              <ul className="mt-2 space-y-2 text-sm">
                {Object.entries(result.channel_mix).map(([k, v]) => (
                  <li key={k} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/80">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{k}</span>
                    <span className="font-mono text-violet-600 dark:text-violet-400">{v}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Social captions</h5>
            <ul className="mt-3 space-y-3">
              {result.captions.map((c) => (
                <li key={c} className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-800/50">
                  {c}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Hashtags</h5>
            <p className="mt-2 flex flex-wrap gap-2">
              {result.hashtags.map((t) => (
                <span key={t} className="rounded-full bg-fuchsia-100 px-2.5 py-1 text-xs font-medium text-fuchsia-900 dark:bg-fuchsia-950/60 dark:text-fuchsia-200">
                  {t}
                </span>
              ))}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Tone & hero visual</h5>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{result.tone_guide}</p>
            <p className="mt-3 text-sm italic text-slate-600 dark:text-slate-400">{result.hero_visual}</p>
            <button
              type="button"
              className="mt-4 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={exportPdf}
            >
              Export full brief as PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
