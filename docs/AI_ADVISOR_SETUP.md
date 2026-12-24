# Setting up the AI advisor

The advisor runs through the Supabase Edge Function `ai` (`supabase/functions/ai/index.ts`). The AI keys live there as Supabase secrets, so they never appear in the app's code or in the browser. Until the steps below are done, the app shows "The advisor isn't set up on the server yet".

The advisor is also **off in the app** until you turn it on in **Settings → AI advisor**. Nothing is sent from an area until you tick that area.

## 1. Free accounts and keys

- **Cloudflare Workers AI** (used first):
  1. Create a free Cloudflare account.
  2. Note your **Account ID** (dashboard sidebar, or _Workers & Pages → Overview_).
  3. Create an **API token** with the _Workers AI: Read_ and _Workers AI: Edit_ permissions (_My Profile → API Tokens_).
  4. The free tier gives 10,000 Neurons a day. Cloudflare says it doesn't train on your content.
- **Groq** (used when Cloudflare is busy or over its limit): create a free account at console.groq.com and make an **API key**.

One provider is enough. With both, Groq takes over when Cloudflare's daily allowance runs out.

## 2. Add them as Supabase secrets

In **Supabase → Edge Functions → Secrets** (the same place as the push keys), add:

| Secret          | Value                      |
| --------------- | -------------------------- |
| `CF_ACCOUNT_ID` | your Cloudflare Account ID |
| `CF_API_TOKEN`  | your Cloudflare API token  |
| `GROQ_API_KEY`  | your Groq API key          |

Optional:

| Secret           | Default                     | What it does                                               |
| ---------------- | --------------------------- | ---------------------------------------------------------- |
| `AI_DAILY_LIMIT` | `50`                        | questions per day for your account                         |
| `CF_MODEL`       | `@cf/zai-org/glm-4.7-flash` | the Cloudflare model                                       |
| `GROQ_MODEL`     | `openai/gpt-oss-120b`       | the Groq model                                             |
| `AI_DISABLED`    | unset                       | set to `1` to switch the advisor off for everyone, at once |

## 3. Create the usage table

Run `supabase/migrations/20261210000000_ai.sql` in **Supabase → SQL Editor**. It's safe to run more than once. It creates `ai_usage`, which keeps only a count of questions per day: no questions, answers or item names.

## 4. Deploy the function

With the Supabase CLI, from the project folder:

```
supabase functions deploy ai
```

Or paste both `supabase/functions/ai/index.ts` and `supabase/functions/_shared/ai-chain.ts` into a new function named `ai` in the dashboard. Keep **Verify JWT** on: the function also checks the signed-in user itself.

## What is sent, and what isn't

- **Sent:** for each question, the app picks up to about 40 open tasks, 8 notes and 15 habits from the areas you allowed (matching your words, or due within a week). It shows you every line before you press **Ask**. Only those lines and your question are sent.
- **Never sent:** journal entries (private or not), the Vault, finished tasks, other areas, or the database as a whole.
- **Not kept:** the server stores no questions or answers. The answer is shown once and isn't saved in the app either.
