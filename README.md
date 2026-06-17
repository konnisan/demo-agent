# InternAgent

InternAgent is a small internship-ready AI agent web app. It includes a polished UI, demo login, a local knowledge base, basic retrieval, and a chat API that can call OpenAI when `OPENAI_API_KEY` is configured.

## Features

- Demo user login and protected app workspace
- Knowledge base document upload with browser-local storage
- Simple client-side retrieval over uploaded text
- Chat UI with source snippets
- `/api/chat` endpoint with OpenAI Responses API integration
- Mock answer fallback when no API key is configured
- Vercel-friendly deployment

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Demo login:

```text
Email: demo@intern.dev
Password: intern2026
```

## Enable Real Model Calls

Create `.env.local`:

```bash
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4.1-mini
```

Restart the dev server after changing environment variables.

## Deploy

1. Push this repository to GitHub.
2. Import it in Vercel.
3. Add `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in Vercel Environment Variables.
4. Deploy.

Without an API key, the site still works in demo mode and returns local mock responses.
