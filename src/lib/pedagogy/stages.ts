import type { StageNumber } from "@/types/domain";

export interface StageFieldDefinition {
  key: string;
  label: string;
  placeholder: string;
  rows?: number;
}

export interface StageSectionDefinition {
  key: string;
  title: string;
  description: string;
  fields: StageFieldDefinition[];
}

export interface StageDefinition {
  number: StageNumber;
  shortTitle: string;
  title: string;
  subtitle: string;
  papertPrinciple: string;
  sections: StageSectionDefinition[];
}

export const STAGES: StageDefinition[] = [
  {
    number: 1,
    shortTitle: "Problematização",
    title: "Etapa 1 — Problematização & Contexto Local",
    subtitle:
      "Ancore o Projeto Integrador em um problema real da escola ou comunidade.",
    papertPrinciple: "Aprendizagem situada e significativa (Construcionismo)",
    sections: [
      {
        key: "contexto_problema",
        title: "Contexto e Problema Real",
        description:
          "Descreva o cenário da turma, a situação-problema observada e por que ela importa para os estudantes.",
        fields: [
          {
            key: "turma_contexto",
            label: "Perfil da turma e contexto escolar",
            placeholder:
              "Ex.: 2º ano do Ensino Médio, 32 estudantes, 2 aulas semanais de laboratório...",
            rows: 3,
          },
          {
            key: "problema_real",
            label: "Problema real a ser investigado",
            placeholder:
              "Ex.: Desperdício de água na horta escolar / monitoramento térmico de salas...",
            rows: 4,
          },
          {
            key: "pergunta_norteadora",
            label: "Pergunta norteadora do projeto",
            placeholder:
              "Ex.: Como podemos construir um protótipo de baixo custo para monitorar e reduzir...?",
            rows: 2,
          },
        ],
      },
    ],
  },
  {
    number: 2,
    shortTitle: "Disciplinas & Valores",
    title: "Etapa 2 — Integração Curricular (Disciplinas & Valores)",
    subtitle:
      "Articule diferentes áreas do conhecimento, objetivos próprios do seu nível de ensino e valores humanos.",
    papertPrinciple: "Interdisciplinaridade e sentido ético da criação",
    sections: [
      {
        key: "integracao_curricular",
        title: "Disciplinas, Objetivos e Valores",
        description:
          "Defina como cada disciplina contribui e quais valores serão intencionalmente trabalhados.",
        fields: [
          {
            key: "disciplinas_envolvidas",
            label: "Disciplinas e contribuições de cada área",
            placeholder:
              "Ex.: Física (circuitos e sensores), Biologia (umidade do solo), Matemática (análise de dados)...",
            rows: 4,
          },
          {
            key: "objetivos_aprendizagem",
            label: "Objetivos de aprendizagem / competências do contexto",
            placeholder:
              "Liste os objetivos definidos para a turma (seja Ensino Médio, Técnico ou Superior)...",
            rows: 4,
          },
          {
            key: "valores_trabalhados",
            label: "Valores a serem trabalhados no projeto",
            placeholder:
              "Ex.: Sustentabilidade, colaboração, ética tecnológica, inclusão, pensamento crítico...",
            rows: 3,
          },
        ],
      },
    ],
  },
  {
    number: 3,
    shortTitle: "Ideação & Kit",
    title: "Etapa 3 — Ideação & Mapeamento do Kit Disponível",
    subtitle:
      "Mapeie os componentes que realmente existem e funcionam na escola antes de fechar a solução.",
    papertPrinciple: "Bricolagem criativa com recursos concretos (Cultura Maker)",
    sections: [
      {
        key: "ideacao_solucao",
        title: "Concepção do Protótipo",
        description:
          "Defina a proposta de protótipo alinhada ao inventário real marcado abaixo.",
        fields: [
          {
            key: "descricao_prototipo",
            label: "Descrição da solução/protótipo pensado",
            placeholder:
              "O que os estudantes vão construir? Como sensores e atuadores funcionais se conectam à ideia?",
            rows: 4,
          },
          {
            key: "materiais_complementares",
            label: "Materiais recicláveis ou de baixo custo complementares",
            placeholder:
              "Ex.: Papelão, garrafa PET, madeira reaproveitada, cola quente...",
            rows: 3,
          },
        ],
      },
    ],
  },
  {
    number: 4,
    shortTitle: "Prototipagem",
    title: "Etapa 4 — Prototipagem & Depuração (Testar–Errar–Refinar)",
    subtitle:
      "Planeje a montagem, a lógica/código e as estratégias para lidar com erros como parte central da aprendizagem.",
    papertPrinciple: "Debugging: o erro como motor cognitivo (Papert)",
    sections: [
      {
        key: "prototipagem_depuracao",
        title: "Montagem, Lógica e Estratégias de Depuração",
        description:
          "Estruture o passo a passo técnico e antecipe possíveis falhas para mediar os alunos sem entregar respostas prontas.",
        fields: [
          {
            key: "arquitetura_montagem",
            label: "Esquema de montagem e fluxo lógico (ou código comentado)",
            placeholder:
              "Descreva ligações principais, pinos ou pseudocódigo/lógica esperada...",
            rows: 5,
          },
          {
            key: "hipoteses_erro_depuracao",
            label: "Possíveis erros esperados e perguntas de depuração",
            placeholder:
              "Ex.: Sensor retornando valor instável → que perguntas fazer aos alunos para investigarem?",
            rows: 4,
          },
        ],
      },
    ],
  },
  {
    number: 5,
    shortTitle: "Mediação & Avaliação",
    title: "Etapa 5 — Plano de Mediação, Socialização & Avaliação",
    subtitle:
      "Organize o cronograma de aulas, a apresentação pública dos artefatos e os critérios formativos.",
    papertPrinciple: "Artefato compartilhável publicamente (Construcionismo)",
    sections: [
      {
        key: "mediacao_avaliacao",
        title: "Cronograma, Socialização e Avaliação Formativa",
        description:
          "Consolide como o projeto acontecerá em sala e como os estudantes compartilharão o que construíram.",
        fields: [
          {
            key: "cronograma_encontros",
            label: "Roteiro de aulas / encontros",
            placeholder:
              "Encontro 1: Apresentação do problema... Encontro 2: Exploração do kit...",
            rows: 5,
          },
          {
            key: "estrategia_socializacao",
            label: "Socialização dos protótipos",
            placeholder:
              "Ex.: Feira maker na escola, demonstração para outra turma, vídeo-documentário...",
            rows: 3,
          },
          {
            key: "criterios_avaliacao",
            label: "Critérios de avaliação formativa e autoavaliação",
            placeholder:
              "Como avaliar o processo, o trabalho em equipe, a depuração e os valores trabalhados?",
            rows: 4,
          },
        ],
      },
    ],
  },
];

export function getStageDefinition(stage: StageNumber): StageDefinition {
  return STAGES.find((s) => s.number === stage) ?? STAGES[0];
}
