import { NextResponse } from "next/server";

type Source = {
  title: string;
  excerpt: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatRequest = {
  question: string;
  sources: Source[];
  history: ChatMessage[];
};

const SYSTEM_PROMPT = `You are InternAgent, a concise AI assistant for an internship demo project.
Answer with practical, grounded help. Use the provided knowledge base excerpts when relevant.
If the excerpts do not contain enough information, say what is missing and give a reasonable next step.
Keep the answer readable and avoid pretending you accessed files that were not provided.`;

function fallbackAnswer(question: string, sources: Source[]) {
  const sourceLine =
    sources.length > 0
      ? `I found ${sources.length} relevant knowledge base item${sources.length === 1 ? "" : "s"}: ${sources
          .map((source) => source.title)
          .join(", ")}.`
      : "I did not find a matching knowledge base item yet.";

  return [
    "Demo mode response:",
    sourceLine,
    `For your question, "${question}", I would summarize the matched notes, cite the useful excerpts, and suggest the next concrete action. Add OPENAI_API_KEY to enable real model answers.`
  ].join("\n\n");
}

function buildPrompt({ question, sources, history }: ChatRequest) {
  const knowledge = sources.length
    ? sources
        .map((source, index) => `[${index + 1}] ${source.title}\n${source.excerpt}`)
        .join("\n\n")
    : "No knowledge base excerpts were provided.";

  const recentHistory = history
    .slice(-6)
    .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
    .join("\n");

  return `${SYSTEM_PROMPT}

Recent conversation:
${recentHistory || "None"}

Knowledge base excerpts:
${knowledge}

User question:
${question}`;
}

export async function POST(request: Request) {
  const body = (await request.json()) as ChatRequest;
  const question = body.question?.trim();
  const sources = Array.isArray(body.sources) ? body.sources.slice(0, 5) : [];
  const history = Array.isArray(body.history) ? body.history : [];

  if (!question) {
    return NextResponse.json({ error: "Question is required." }, { status: 400 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({
      answer: fallbackAnswer(question, sources),
      mode: "demo",
      sources
    });
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: buildPrompt({ question, sources, history }),
      temperature: 0.3
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    return NextResponse.json(
      {
        error: "Model request failed.",
        detail: errorText
      },
      { status: 502 }
    );
  }

  const data = await response.json();
  const answer =
    data.output_text ||
    data.output?.flatMap((item: { content?: Array<{ text?: string }> }) => item.content || [])
      .map((content: { text?: string }) => content.text)
      .filter(Boolean)
      .join("\n") ||
    "The model returned an empty response.";

  return NextResponse.json({
    answer,
    mode: "openai",
    sources
  });
}
