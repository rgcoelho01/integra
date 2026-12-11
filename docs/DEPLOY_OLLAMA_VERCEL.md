# Guia de Deploy — Integra (Vercel + Supabase + Ollama no Mac Mini)

Este guia descreve como colocar o **Integra** no ar para a validação em campo (até ~10 docentes) usando o tier gratuito de **Vercel + Supabase** e o **Ollama (`qwen2.5`) rodando localmente no seu Mac Mini**.

---

## 1. Configurar o Supabase

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. No **SQL Editor**, cole e execute o conteúdo completo de:
   - `supabase/migrations/20261211000001_initial_schema.sql`
3. Em **Authentication → Providers**:
   - Mantenha **Email** habilitado.
   - Habilite **Google** (informando Client ID e Secret do Google Cloud Console) e adicione como Redirect URL:
     - `https://<seu-projeto>.supabase.co/auth/v1/callback`
4. Em **Authentication → URL Configuration**:
   - **Site URL:** `https://<seu-app>.vercel.app`
   - **Redirect URLs:** adicione `http://localhost:3000/auth/callback` e `https://<seu-app>.vercel.app/auth/callback`.
5. Após criar a **sua própria conta** no Integra, promova-a a pesquisador no SQL Editor para liberar o painel `/researcher`:

```sql
update public.profiles
set role = 'researcher'
where email = 'seu-email@dominio.com';
```

---

## 2. Expor o Ollama (`qwen2.5`) do Mac Mini para a Vercel

No Mac Mini:

1. Confirme que o modelo está baixado e respondendo:
   ```bash
   ollama list
   # deve listar qwen2.5
   ```
2. Instale o **Cloudflare Tunnel** (`cloudflared`):
   ```bash
   brew install cloudflared
   ```
3. Para testes rápidos (URL temporária HTTPS):
   ```bash
   cloudflared tunnel --url http://localhost:11434
   ```
4. Para a validação em campo (recomendado: túnel nomeado com domínio fixo e regra de segurança no Cloudflare Zero Trust exigindo o header `X-Tunnel-Token`):
   - Configure o túnel apontando para `http://localhost:11434`.
   - Defina um segredo forte em `OLLAMA_TUNNEL_TOKEN` na Vercel e valide o header no Cloudflare WAF / Access.

> **Vantagem ética (CEP/LGPD):** usando o Ollama do Mac Mini, todas as conversas dos docentes ficam sob controle direto do pesquisador, sem envio de texto a APIs externas de IA.

---

## 3. Deploy na Vercel

1. Suba o repositório para o GitHub e importe na [vercel.com](https://vercel.com).
2. Em **Settings → Environment Variables**, configure:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` = `https://<seu-app>.vercel.app`
   - `AI_PROVIDER` = `ollama`
   - `OLLAMA_BASE_URL` = `https://<seu-tunel-cloudflare>`
   - `OLLAMA_MODEL` = `qwen2.5`
   - `OLLAMA_TUNNEL_TOKEN` = `<seu-token-secreto>`
   - *(Opcional, recomendado como rede de segurança para o dia da oficina)*:
     - `AI_FALLBACK_PROVIDER` = `gemini` (ou `openai-compatible`)
     - `GEMINI_API_KEY` = `<sua-chave>`
3. Faça o deploy e verifique a saúde da IA acessando:
   - `https://<seu-app>.vercel.app/api/ai/health`
