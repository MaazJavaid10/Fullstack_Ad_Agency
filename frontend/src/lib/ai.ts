export const aiBase = import.meta.env.VITE_AI_URL || "http://localhost:8001";

export type AiHealth = {
  status: string;
  model: string;
  openai_configured: boolean;
};

export async function fetchAiHealth(): Promise<AiHealth | null> {
  try {
    const r = await fetch(`${aiBase}/health`);
    if (!r.ok) return null;
    return (await r.json()) as AiHealth;
  } catch {
    return null;
  }
}
