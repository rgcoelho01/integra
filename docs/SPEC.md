# Especificação do Produto — Guia Didático Interativo para Projetos Integradores Maker com IA Mediadora

> Documento consolidado a partir da sessão de definição (`/grill-me`).
> Este artefato serve como referência funcional, pedagógica e de pesquisa para o planejamento técnico (`/plan`) e implementação do MVP de validação em campo.

---

## 1. Visão Geral e Propósito

Desenvolver uma **aplicação web PWA** que atua como **guia didático interativo** para formação e autonomia docente no planejamento e implementação de **Projetos Integradores** com **uso crítico de Inteligência Artificial** no contexto da **Cultura Maker**.

- **Natureza do projeto:** Produto educacional / artefato de pesquisa de **Doutorado**, a ser validado em campo.
- **Público-alvo principal (validação inicial):** Docentes do **Ensino Médio** (rede estadual, até ~10 professores participantes no piloto), mas com estrutura curricular **agnóstica ao nível de ensino** (sem acoplamento rígido à BNCC), permitindo futura aplicação também no **Ensino Superior** ou EPT.
- **Fundamentação teórico-pedagógica:** **Construcionismo (Seymour Papert)** + **Cultura Maker** + **Andaime Progressivo (*Scaffolding*)**.
- **Foco do uso crítico de IA:** Voltado **ao docente** — o professor exercita postura crítica, reflexiva e autoral ao dialogar com a IA mediadora integrada ao guia, evitando dependência tecnológica ou terceirização pedagógica.

---

## 2. Jornada Pedagógica (5 Etapas Navegáveis)

O software organiza a autoria de um Projeto Integrador em **5 etapas navegáveis** (inspiradas no ciclo construcionista e na cultura maker):

1. **Problematização & Contexto Local**
   - Definição do problema real da escola/comunidade, perfil da turma, restrições de tempo/espaço e pergunta norteadora.
2. **Integração Curricular (Disciplinas & Valores)**
   - Registro livre das **disciplinas/áreas envolvidas**, objetivos/competências próprios do contexto (sem acoplamento obrigatório à BNCC, suportando Ensino Médio e Ensino Superior) e **valores a serem trabalhados** (ex.: ética tecnológica, sustentabilidade, inclusão, cidadania, empatia, pensamento crítico).
3. **Ideação & Mapeamento do Kit Disponível**
   - Seleção do(s) módulo(s) de kit maker da escola, marcação do que **realmente existe e funciona** e ideação de soluções coerentes com os recursos reais disponíveis.
4. **Prototipagem & Depuração (Ciclo Testar–Errar–Refinar)**
   - Planejamento do protótipo físico/eletrônico, lógica/código comentado quando aplicável, mapeamento de hipóteses de falha e estratégias de *debugging* (alinhado ao Construcionismo de Papert).
5. **Plano de Mediação, Socialização & Avaliação**
   - Organização das aulas/encontros, estratégias de mediação docente em sala, forma de socialização dos protótipos e critérios de avaliação formativa.

### Entrega Final Inicial do Grupo
Ao concluir o percurso, os docentes geram e exportam um **Roteiro de Aplicação** (PDF / visualização para impressão e consulta offline via PWA) pronto para levar à sala de aula com a turma.

---

## 3. IA Mediadora com *Scaffolding* Progressivo e Visível

A IA integrada **não** atua como geradora passiva de planos prontos, mas como **mediadora pedagógica e técnica** orientada à autonomia docente:

- **Andaime Progressivo (*Scaffolding*) e Visível:**
  - Níveis explícitos exibidos na interface (ex.: **Alto → Médio → Autônomo**) para promover **metacognição** sobre o grau de dependência/autonomia.
  - O suporte diminui progressivamente conforme o grupo avança nas etapas e demonstra autoria própria (mais estruturador/provocativo no início; mais sintético e questionador no final).
- **Mecanismos de Uso Crítico pelo Docente:**
  - Ações explícitas sobre intervenções/sugestões da IA: **Aceitar**, **Adaptar** ou **Rejeitar** (com espaço curto de justificativa reflexiva).
  - A IA explicita incertezas, limitações e respeita estritamente o inventário de componentes marcados como funcionais no kit da escola.
  - Chat **compartilhado** pelo grupo de professores dentro de cada projeto/etapa.

---

## 4. Coautoria em Tempo Real

Projetos Integradores são interdisciplinares; portanto, o sistema suporta **coautoria em tempo real por blocos/seções**:

- Múltiplos professores colaboram no mesmo Projeto Integrador simultaneamente.
- Atualizações instantâneas por seção/card (sem necessidade de CRDT caractere-a-caractere estilo Google Docs, garantindo maior estabilidade em redes escolares).
- Indicador visual de presença e de **quem está editando qual bloco** no momento.
- Comentários e **chat compartilhado com a IA mediadora**, preservando a autoria de cada docente.

---

## 5. Catálogo Modular de Kits Maker

A infraestrutura maker varia entre escolas (ex.: kit estadual com Arduino vs. escolas com ESP32). Por isso, o catálogo de hardware deve ser **modular e fácil de editar**:

- **Perfis/Módulos de Kit:** suporte nativo a múltiplos módulos (ex.: *Kit Estadual Arduino*, *Kit ESP32 / IoT*, *Componentes Gerais / Low-Tech* e kits personalizados).
- **Fácil manutenção:** catálogos definidos em estrutura simples (ex.: arquivos JSON/seed + interface administrativa ou edição por projeto/escola).
- **Status real do inventário na escola:** dentro do projeto, o docente marca cada componente como **disponível e funcionando**, **indisponível/quebrado** ou **não utilizado**.
- **Integração com a IA:** o contexto enviado à IA mediadora inclui apenas os componentes marcados como **funcionais**, evitando sugestões inviáveis para a realidade da escola.

---

## 6. Coleta de Dados e Requisitos de Pesquisa (Doutorado)

O sistema deve ser instrumentado desde o início com **coleta ampla e estruturada de dados**, viabilizando diferentes recortes analíticos e publicações de artigos (ex.: autonomia docente, uso crítico de IA, colaboração interdisciplinar, aprendizagem maker com recursos restritos):

- **Ética e Privacidade:**
  - Tela de aceite do **TCLE** no primeiro acesso (com registro de versão e timestamp).
  - **Pseudonimização** automática na exportação de dados (`DOCENTE_01`, `GRUPO_A`, etc.).
- **Dados Coletados (Log de Eventos *append-only* + Histórico Relacional):**
  - Sessões de uso, tempo gasto por etapa e navegação entre etapas.
  - Histórico completo de conversas com a IA mediadora (incluindo etapa, prompt de sistema/nível de *scaffolding* ativo, provedor/modelo utilizado e latência).
  - Decisões críticas sobre sugestões da IA (*Aceitar / Adaptar / Rejeitar* + justificativa textual).
  - Histórico de revisões/edições por seção e por autor (permitindo rastrear coautoria e evolução da escrita autoral vs. intervenções da IA).
  - Interações de coautoria (participação por disciplina/docente, comentários).
  - Inventário de kit selecionado (o que existe, o que está com defeito, o que entrou no protótipo final).
  - Snapshots do Roteiro de Aplicação exportado.
- **Exportação para o Pesquisador:**
  - Painel restrito ao pesquisador com exportação em **JSON** e **CSV** (anonimizado).

---

## 7. Arquitetura, IA Desacoplada e Hospedagem

### Stack e Infraestrutura (Escala Piloto: até 10 docentes)
- **Frontend & Backend Web:** **Next.js (TypeScript)** configurado como **PWA** (instalável em PC/celular, com leitura offline do Roteiro de Aplicação gerado).
- **Hospedagem da Aplicação:** **Vercel** (tier gratuito atende com folga à escala piloto).
- **Autenticação, Banco Relacional e Realtime:** **Supabase** (PostgreSQL + Supabase Auth com **E-mail/Senha e Login com Google** + Supabase Realtime para presença, atualização por blocos e chat compartilhado).

### Camada de IA Desacoplada (Adapter Pattern)
- Toda comunicação com LLM passa por uma **interface única desacoplada** no backend (compatível com padrão OpenAI/Ollama/Gemini/Groq), trocável via variáveis de ambiente.
- **Provedor Principal (Local / Privado):** **Ollama** rodando no **Mac Mini** do pesquisador.
  - Exposição segura para a Vercel via túnel HTTPS autenticado (ex.: **Cloudflare Tunnel** com token secreto).
  - Uso obrigatório de **streaming** nas respostas para boa UX e evitar timeouts de funções serverless.
  - **Vantagem ética (CEP/LGPD):** dados dos professores processados localmente sob controle do pesquisador, sem envio a terceiros.
- **Fallback Configurável:** possibilidade de alternar rapidamente via configuração para um provedor em nuvem (ex.: Gemini API / Groq / OpenAI) caso o Mac Mini ou o túnel fique indisponível durante uma oficina em campo.

---

## 8. Fora de Escopo do MVP (v1)

Para manter o foco na validação em campo com até 10 professores:
- Edição colaborativa caractere-a-caractere (CRDT estilo Google Docs).
- Acesso direto de estudantes do Ensino Médio/Superior à plataforma (o usuário da v1 é exclusivamente o docente e o pesquisador).
- Simulador eletrônico embutido (ex.: Wokwi/Tinkercad integrado — pode ser apenas linkado/referenciado no roteiro).
- Edição colaborativa 100% offline com sincronização complexa de conflitos (offline na v1 foca na consulta do Roteiro de Aplicação).
