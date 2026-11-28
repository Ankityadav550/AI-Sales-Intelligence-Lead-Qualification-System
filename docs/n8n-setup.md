# n8n Workflow Setup & Integration Guide

## Prerequisites

- Running `n8n` instance (local Node/CLI on `http://localhost:5678` or Docker container)
- Google Cloud OAuth2 credentials for **Google Sheets** and **Gmail**
- **Telegram** Bot token & target admin chat ID
- Website reader / HTTP header credentials (e.g., `r.jina.ai` reader endpoint)
- AI model provider credentials (e.g., Groq API key)

---

## Importing the Workflow

1. Open your `n8n` editor.
2. Choose **Import from File** and select:
   - **`n8n/AI Sales Intelligence & Lead Qualification System (Webhook Connected).json`** *(recommended for Next.js integration)*
   - *(Optional legacy reference)* `n8n/AI Sales Intelligence & Lead Qualification System (Form Trigger).json`
3. Configure credentials on:
   - `Google Sheets` (`googleSheetsOAuth2Api`)
   - `Gmail` (`gmailOAuth2`)
   - `Telegram` (`telegramApi`) — replace `YOUR_TELEGRAM_CHAT_ID` with your chat ID
   - `send email error` — replace `admin@example.com` with your admin recipient
   - `Return Company Website` (`httpHeaderAuth`)
   - `Groq Chat Model` / `Groq Chat Model1` (`groqApi`)

---

## Backend Callback Configuration

Both completion and failure HTTP callback nodes authenticate against Next.js using `x-callback-secret`:

1. Set `N8N_CALLBACK_SECRET` in `.env.local`.
2. In the n8n HTTP Request callback nodes (`Send Final Callback to Backend` and `Send Failure Callback to Backend`), set header `x-callback-secret` to match `N8N_CALLBACK_SECRET`.
3. Choose the callback base URL matching where `n8n` runs:
   - **Native Windows / macOS / Linux `n8n` (same machine):** `http://127.0.0.1:3000`
   - **Docker `n8n` talking to host Next.js:** `http://host.docker.internal:3000` (with Next.js listening on `0.0.0.0:3000`, already configured in `package.json`)
4. Endpoints:
   - Completion callback: `POST /api/webhooks/n8n/completed` (or unified `POST /api/webhooks/n8n`)
   - Failure callback: `POST /api/webhooks/n8n/failed` (or unified `POST /api/webhooks/n8n` with `processingStatus: "failed"`)

---

## Connecting Next.js to n8n

1. Open the **Webhook** node in n8n and copy its **Production URL** (e.g., `http://localhost:5678/webhook/ai-sales-lead`).
2. Add it to `.env.local`:
   ```env
   N8N_WEBHOOK_URL=http://localhost:5678/webhook/ai-sales-lead
   N8N_CALLBACK_SECRET=your-callback-secret
   ```
3. Activate the workflow in n8n (if using `/webhook/...` production URL) and restart Next.js if `.env.local` changed.

---

## Security Notes

- Never commit `.env.local`, API keys, OAuth tokens, or personal credentials to Git.
- Always keep `x-callback-secret` enabled on `/api/webhooks/n8n/*` routes in production.
