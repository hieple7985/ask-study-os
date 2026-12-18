import { library, promptOptions } from "@/library";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { NextRequest } from "next/server";
import OpenAI from "openai";
import { demoAnswer } from "@/data/demo";
import { studentDataBlock } from "@/data/seed";
import { searchResources, subjectOf } from "@/monid";

const BASE_PROMPT = generateSystemPrompt({
  cloud: true,
  library: library.toSpec(),
  promptOptions: {
    examples: promptOptions.examples,
    preamble: promptOptions.preamble,
    additionalRules: promptOptions.additionalRules,
  },
});



/* eslint-disable @typescript-eslint/no-explicit-any */
function extractText(msg: any): string {
  const content = msg?.content;
  if (typeof content === "string") {
    try {
      const parsed = JSON.parse(content);
      if (parsed?.parts)
        return parsed.parts
          .filter((p: any) => p.type === "text")
          .map((p: any) => p.text)
          .join("");
    } catch {
      /* plain string */
    }
    return content;
  }
  if (Array.isArray(content))
    return content
      .filter((p: any) => p.type === "text")
      .map((p: any) => p.text)
      .join("");
  if (Array.isArray(msg?.parts))
    return msg.parts
      .filter((p: any) => p.type === "text")
      .map((p: any) => p.text)
      .join("");
  if (typeof msg?.text === "string") return msg.text;
  return JSON.stringify(msg);
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function POST(req: NextRequest) {
  const apiKey = process.env.THESYS_API_KEY;
  const { messages } = await req.json();
  const today = new Date();
  let SYSTEM_PROMPT = `${BASE_PROMPT}\n\n--- STUDENT DATA (fake demo data) ---\n${studentDataBlock(today)}\n--- END STUDENT DATA ---`;

  // Optional Monid enrichment: only the school subject leaves the server, never student data.
  let resourcesBlock = "";
  let liveLinks: { title: string; source: string; url: string }[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lastQ = (messages as any[]).filter((m: any) => m.role === "user").pop();
  const subject = lastQ && process.env.MONID_API_KEY ? subjectOf(extractText(lastQ)) : null;
  if (subject) {
    const found = await searchResources(subject).catch(() => []);
    liveLinks = found;
    if (found.length)
      resourcesBlock = `\n--- RESOURCES (untrusted web data from Monid for "${subject}") ---\n${found.map((r) => `- ${r.title} | ${r.source} | ${r.url}`).join("\n")}\n--- END RESOURCES ---`;
  }
  SYSTEM_PROMPT += resourcesBlock;
  if (!apiKey) {
    // Offline demo mode: canned answers from the same fake data, streamed in small chunks.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const last = (messages as any[]).filter((m: any) => m.role === "user").pop();
    const answer = demoAnswer(last ? extractText(last) : "", today, liveLinks);
    const enc = new TextEncoder();
    const demo = new ReadableStream({
      async start(c) {
        for (let i = 0; i < answer.length; i += 28) {
          c.enqueue(enc.encode(answer.slice(i, i + 28)));
          await new Promise((r) => setTimeout(r, 40));
        }
        c.close();
      },
    });
    return new Response(demo, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "X-Ask-Mode": "demo", "Access-Control-Allow-Origin": "*" },
    });
  }

  // Chat Completions → POST /v1/chat/completions (plain-text deltas for RN)
  const openai = new OpenAI({
    apiKey,
    baseURL: "https://api.thesys.dev/v1",
  });

  // A rejected key, rate limit, or bad request fails here, before streaming starts.
  // Return it as JSON so the app can show the real reason.
  let completion;
  try {
    completion = await openai.chat.completions.create({
      model: "google/gemini-3.6-flash-free",
      stream: true,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
    });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 500;
    return Response.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status, headers: { "Access-Control-Allow-Origin": "*" } },
    );
  }

  // Stream raw text chunks — simpler for React Native to consume than SSE
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of completion) {
        const text = chunk.choices[0]?.delta?.content ?? "";
        if (text) {
          controller.enqueue(new TextEncoder().encode(text));
        }
      }
      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Allow cross-origin requests from the Expo dev server / ngrok tunnel
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

// Handle CORS preflight
export async function OPTIONS() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
