# Integra — Guia Didático Interativo para Projetos Integradores Maker com IA Mediadora

Software educacional **PWA** para formação e autonomia docente na implementação de **Projetos Integradores** na **Cultura Maker** com **uso crítico de Inteligência Artificial**, fundamentado no **Construcionismo (Seymour Papert)** e em **Andaime Progressivo (*Scaffolding*)**.

## Principais Recursos

- **5 Etapas Navegáveis:** Problematização → Integração Curricular (Disciplinas & Valores, sem acoplamento rígido à BNCC) → Ideação & Mapeamento do Kit → Prototipagem & Depuração → Plano de Mediação, Socialização & Avaliação.
- **Coautoria em Tempo Real:** presença ao vivo por bloco, histórico completo de revisões (`section_revisions`), comentários e chat compartilhado com a IA.
- **Catálogo Modular de Kits:** módulos editáveis em `data/kits/` (`arduino-estadual.json`, `esp32-iot.json`, `low-tech-geral.json`) + marcação do que **realmente funciona** na escola.
- **IA Mediadora Desacoplada:** interface `AIProvider` com streaming SSE apontando para **Ollama (`qwen2.5`) no Mac Mini** e fallback configurável em nuvem.
- **Uso Crítico & Scaffolding Visível:** progressão transparente (*Alto → Médio → Autônomo*) e registro explícito de *Aceitar / Adaptar / Rejeitar* com justificativa.
- **Roteiro de Aplicação & PWA Offline:** exportação em PDF/impressão ou Markdown e cache local para leitura offline em sala de aula.
- **Pesquisa & Ética:** aceite obrigatório de TCLE, telemetria *append-only* (`research_events`) e painel `/researcher` com exportação pseudonimizada (`DOCENTE_XX` / `GRUPO_XX`) em JSON e CSV.

## Como Rodar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env.local
# Preencha NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY e OLLAMA_BASE_URL

# 3. Rodar testes unitários e checagem de tipos
npm test
npm run typecheck

# 4. Iniciar servidor de desenvolvimento
npm run dev
```

## Documentação

- [Especificação do Produto](docs/SPEC.md)
- [Guia de Deploy (Vercel + Supabase + Ollama no Mac Mini)](docs/DEPLOY_OLLAMA_VERCEL.md)
- [Schema SQL e RLS (Supabase)](supabase/migrations/20261211000001_initial_schema.sql)
