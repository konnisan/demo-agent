"use client";

import {
  BookOpen,
  Bot,
  CheckCircle2,
  FilePlus2,
  Lock,
  LogOut,
  MessageSquareText,
  Send,
  Sparkles,
  Upload,
  UserRound
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type KnowledgeItem = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
};

type Source = {
  title: string;
  excerpt: string;
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

const DEMO_EMAIL = "demo@intern.dev";
const DEMO_PASSWORD = "intern2026";

const starterKnowledge: KnowledgeItem[] = [
  {
    id: "starter-1",
    title: "InternAgent project brief",
    content:
      "InternAgent is a simple internship portfolio project. It demonstrates user login, knowledge base upload, retrieval augmented chat, and a production-like AI assistant interface. The project is designed for fast deployment on Vercel.",
    createdAt: new Date().toISOString()
  },
  {
    id: "starter-2",
    title: "Demo account",
    content:
      "The demo account is demo@intern.dev with password intern2026. Authentication is intentionally lightweight for interview demonstration. It can be replaced with Supabase Auth or Clerk later.",
    createdAt: new Date().toISOString()
  }
];

function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1);
}

function findSources(question: string, items: KnowledgeItem[]) {
  const words = new Set(tokenize(question));

  return items
    .map((item) => {
      const tokens = tokenize(`${item.title} ${item.content}`);
      const score = tokens.reduce((total, token) => total + (words.has(token) ? 1 : 0), 0);
      return {
        title: item.title,
        excerpt: item.content.slice(0, 650),
        score
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ title, excerpt }) => ({ title, excerpt }));
}

function safeId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

export default function Home() {
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [isAuthed, setIsAuthed] = useState(false);
  const [authError, setAuthError] = useState("");
  const [knowledge, setKnowledge] = useState<KnowledgeItem[]>(starterKnowledge);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi, I am InternAgent. Upload notes or documents, then ask me questions. I will answer from the knowledge base and show the sources I used."
    }
  ]);
  const [question, setQuestion] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const session = localStorage.getItem("intern-agent-session");
    const savedKnowledge = localStorage.getItem("intern-agent-knowledge");

    if (session === "active") {
      setIsAuthed(true);
    }

    if (savedKnowledge) {
      setKnowledge(JSON.parse(savedKnowledge) as KnowledgeItem[]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("intern-agent-knowledge", JSON.stringify(knowledge));
  }, [knowledge]);

  const totalWords = useMemo(
    () => knowledge.reduce((total, item) => total + tokenize(item.content).length, 0),
    [knowledge]
  );

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (email.trim() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      localStorage.setItem("intern-agent-session", "active");
      setIsAuthed(true);
      setAuthError("");
      return;
    }

    setAuthError("Use the demo credentials to enter the workspace.");
  }

  function handleLogout() {
    localStorage.removeItem("intern-agent-session");
    setIsAuthed(false);
  }

  async function handleFiles(files: FileList | null) {
    if (!files?.length) {
      return;
    }

    const loaded = await Promise.all(
      Array.from(files).map(async (file) => ({
        id: safeId(),
        title: file.name,
        content: await file.text(),
        createdAt: new Date().toISOString()
      }))
    );

    setKnowledge((current) => [...loaded, ...current]);
  }

  async function askAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isThinking) {
      return;
    }

    const sources = findSources(trimmedQuestion, knowledge);
    const userMessage: Message = {
      id: safeId(),
      role: "user",
      content: trimmedQuestion,
      sources
    };

    setMessages((current) => [...current, userMessage]);
    setQuestion("");
    setIsThinking(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: trimmedQuestion,
          sources,
          history: messages
        })
      });

      const data = await response.json();
      const assistantMessage: Message = {
        id: safeId(),
        role: "assistant",
        content: data.answer || data.error || "I could not generate an answer.",
        sources
      };

      setMessages((current) => [...current, assistantMessage]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: safeId(),
          role: "assistant",
          content: "The chat endpoint is unavailable. Please try again after the dev server is running."
        }
      ]);
    } finally {
      setIsThinking(false);
    }
  }

  if (!isAuthed) {
    return (
      <main className="login-shell">
        <section className="login-panel">
          <div className="brand-lockup">
            <span className="brand-mark">
              <Bot size={24} />
            </span>
            <div>
              <h1>InternAgent</h1>
              <p>Internship-ready AI agent workspace</p>
            </div>
          </div>

          <form className="login-form" onSubmit={handleLogin}>
            <label>
              Email
              <input value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {authError ? <p className="form-error">{authError}</p> : null}
            <button type="submit">
              <Lock size={18} />
              Sign in
            </button>
          </form>

          <div className="demo-note">
            <CheckCircle2 size={18} />
            <span>Demo account: {DEMO_EMAIL} / {DEMO_PASSWORD}</span>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup compact">
          <span className="brand-mark">
            <Bot size={22} />
          </span>
          <div>
            <h1>InternAgent</h1>
            <p>AI portfolio project</p>
          </div>
        </div>

        <button className="upload-button" onClick={() => fileInputRef.current?.click()}>
          <Upload size={18} />
          Upload Documents
        </button>
        <input
          ref={fileInputRef}
          className="hidden-input"
          type="file"
          multiple
          accept=".txt,.md,.csv,.json"
          onChange={(event) => handleFiles(event.target.files)}
        />

        <section className="sidebar-section">
          <div className="section-title">
            <BookOpen size={16} />
            Knowledge Base
          </div>
          <div className="knowledge-list">
            {knowledge.map((item) => (
              <article className="knowledge-row" key={item.id}>
                <FilePlus2 size={16} />
                <div>
                  <strong>{item.title}</strong>
                  <span>{tokenize(item.content).length} words</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </aside>

      <section className="chat-column">
        <header className="topbar">
          <div>
            <h2>Ask your agent</h2>
            <p>Signed in as {DEMO_EMAIL}</p>
          </div>
          <button className="ghost-button" onClick={handleLogout}>
            <LogOut size={17} />
            Sign out
          </button>
        </header>

        <div className="messages">
          {messages.map((message) => (
            <article className={`message ${message.role}`} key={message.id}>
              <span className="message-icon">
                {message.role === "assistant" ? <Sparkles size={16} /> : <UserRound size={16} />}
              </span>
              <div>
                <p>{message.content}</p>
                {message.sources?.length ? (
                  <div className="inline-sources">
                    {message.sources.map((source) => (
                      <span key={`${message.id}-${source.title}`}>{source.title}</span>
                    ))}
                  </div>
                ) : null}
              </div>
            </article>
          ))}
          {isThinking ? (
            <article className="message assistant">
              <span className="message-icon">
                <Sparkles size={16} />
              </span>
              <div>
                <p>Thinking through the knowledge base...</p>
              </div>
            </article>
          ) : null}
        </div>

        <form className="composer" onSubmit={askAgent}>
          <MessageSquareText size={20} />
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about your uploaded notes, resume, docs, or project brief..."
          />
          <button disabled={!question.trim() || isThinking} type="submit">
            <Send size={18} />
            Send
          </button>
        </form>
      </section>

      <aside className="inspector">
        <section>
          <h3>Project Status</h3>
          <div className="status-list">
            <div>
              <span>Auth</span>
              <strong>Demo login</strong>
            </div>
            <div>
              <span>Model</span>
              <strong>OpenAI ready</strong>
            </div>
            <div>
              <span>Storage</span>
              <strong>Browser local</strong>
            </div>
          </div>
        </section>

        <section>
          <h3>Sources</h3>
          <div className="source-card">
            <strong>{knowledge.length} documents</strong>
            <span>{totalWords} searchable words</span>
          </div>
          <p className="muted-copy">
            Upload `.txt`, `.md`, `.csv`, or `.json` files. The app retrieves the best snippets before
            calling the chat endpoint.
          </p>
        </section>
      </aside>
    </main>
  );
}
