/**
 * Monid (https://monid.ai) client: one key, pay-per-call tools for agents.
 * Used ONLY to fetch public study resources (web / YouTube search) for the contest demo.
 * Never receives student names, grades or timetable data: the query is the school subject only.
 * Docs: POST https://api.monid.ai/v1/run  {provider, endpoint, input:{queryParams}, maxCost}
 */
export type Resource = { title: string; source: string; url: string };

const BASE = "https://api.monid.ai";
const MAX_COST = 0.002; // USD per call cap (tools cost ~$0.00015 each)

async function run(provider: string, endpoint: string, queryParams: Record<string, string>): Promise<unknown> {
  try {
    return await runOnce(provider, endpoint, queryParams);
  } catch (e) {
    return await runOnce(provider, endpoint, queryParams); // one retry: Monid tools can be slow on a cold call
  }
}

async function runOnce(provider: string, endpoint: string, queryParams: Record<string, string>): Promise<unknown> {
  const key = process.env.MONID_API_KEY;
  if (!key) throw new Error("MONID_API_KEY is not set");
  const res = await fetch(`${BASE}/v1/run`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ provider, endpoint, input: { queryParams }, maxCost: MAX_COST }),
    signal: AbortSignal.timeout(20000),
  });
  const json: any = await res.json().catch(() => null);
  if (!res.ok || json?.status !== "COMPLETED") {
    throw new Error(`Monid ${provider}${endpoint}: ${res.status} ${json?.status ?? ""} ${json?.reason ?? ""}`.trim());
  }
  return json.output;
}

/** Output shapes differ per tool: walk it and keep objects that look like a link with a title. */
export function extractLinks(output: unknown, source: string, limit = 4): Resource[] {
  const out: Resource[] = [];
  const seen = new Set<string>();
  const visit = (v: any, depth: number) => {
    if (!v || depth > 5 || out.length >= limit) return;
    if (Array.isArray(v)) return v.forEach((x) => visit(x, depth + 1));
    if (typeof v !== "object") return;
    const url = v.url ?? v.link ?? v.href;
    const title = v.title ?? v.name;
    if (typeof url === "string" && /^https?:\/\//.test(url) && typeof title === "string" && !seen.has(url)) {
      seen.add(url);
      out.push({ title: title.slice(0, 90), source, url });
    }
    Object.values(v).forEach((x) => visit(x, depth + 1));
  };
  visit(output, 0);
  return out.slice(0, limit);
}

export async function searchResources(subject: string): Promise<Resource[]> {
  const q = `${subject} lesson explained for students`;
  const [web, yt] = await Promise.allSettled([
    run("litescrape", "/google/search", { q }),
    run("litescrape", "/youtube/search", { q }),
  ]);
  const items: Resource[] = [];
  if (web.status === "fulfilled") items.push(...extractLinks(web.value, "Web", 3));
  else console.warn("[monid] web", String(web.reason).slice(0, 200));
  if (yt.status === "fulfilled") items.push(...extractLinks(yt.value, "YouTube", 3));
  else console.warn("[monid] youtube", String(yt.reason).slice(0, 200));
  return items;
}

export const SUBJECTS = ["math", "physics", "chemistry", "english", "history"];
export function subjectOf(question: string): string | null {
  const t = question.toLowerCase();
  if (!/(resource|study|revise|revision|learn|video|tutorial|material|tài liệu|ôn)/.test(t)) return null;
  return SUBJECTS.find((s) => t.includes(s)) ?? null;
}
