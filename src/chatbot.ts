// chatbot.ts — núcleo do ARA 665 Chatbot de Atendimento.
//
// Motor de intenções 100% local, por regras e palavras-chave com peso:
// cada intenção tem gatilhos (palavra ou frase) e uma resposta pronta.
// A confiança nasce da disputa entre a melhor e a segunda melhor
// intenção; empate vira pergunta de esclarecimento, mensagem sem
// gatilho vira fallback e dois tropeços seguidos — ou pedido explícito
// de humano, ou assunto sensível — escalonam para uma pessoa, com um
// resumo da conversa pronto para quem assumir. Sem IA, sem rede, sem
// mandar a conversa para lugar nenhum: segredos são mascarados em
// toda saída (transcrição, resumo e logs).

export class ErroChat extends Error {}

export interface Gatilho {
  texto: string;
  peso: number;
}

export interface Intencao {
  id: string;
  nome: string;
  gatilhos: Gatilho[];
  resposta: string;
  /** Intenção que sempre passa para humano (ex.: pedir atendente). */
  escalaSempre?: boolean;
}

export interface Configuracao {
  intencoes: Intencao[];
  /** Confiança mínima para responder direto (0..1). */
  limiarConfianca: number;
  /** Fallbacks/esclarecimentos seguidos que disparam o escalonamento. */
  falhasParaEscalar: number;
}

export type Acao = "responder" | "esclarecer" | "fallback" | "escalar";

export interface Candidata {
  intencao: string;
  nome: string;
  pontos: number;
  gatilhosCasados: string[];
}

export interface Turno {
  cliente: string;
  acao: Acao;
  intencao: string | null;
  confianca: number;
  resposta: string;
  candidatas: Candidata[];
  motivoEscalonamento: string | null;
}

export interface ResumoEscalonamento {
  motivo: string;
  intencoesDetectadas: string[];
  ultimaPergunta: string;
  falhasSeguidas: number;
  turnos: number;
  transcricao: string;
}

export interface Conversa {
  turnos: Turno[];
  escalonada: boolean;
  resumo: ResumoEscalonamento | null;
  estatisticas: {
    total: number;
    respondidas: number;
    esclarecimentos: number;
    fallbacks: number;
    escalonamentos: number;
    taxaResolucao: number;
  };
}

const g = (texto: string, peso: number): Gatilho => ({ texto, peso });

export const INTENCOES_PADRAO: Intencao[] = [
  {
    id: "saudacao",
    nome: "Saudação",
    gatilhos: [g("ola", 2), g("oi", 2), g("bom dia", 3), g("boa tarde", 3), g("boa noite", 3)],
    resposta: "Olá{nome}! Sou o robozinho de lata do balcão. Posso ajudar com horários, preços, entrega, pedidos, trocas e garantia — é só perguntar.",
  },
  {
    id: "horario",
    nome: "Horário de funcionamento",
    gatilhos: [g("horario de funcionamento", 4), g("horario", 2), g("que horas abre", 4), g("que horas fecha", 4), g("expediente", 3), g("abre sabado", 3)],
    resposta: "Funcionamos de segunda a sábado, das 8h às 18h. Aos domingos o balcão descansa (e eu recarrego a mola).",
  },
  {
    id: "preco",
    nome: "Preços e orçamento",
    gatilhos: [g("quanto custa", 4), g("preco", 3), g("orcamento", 3), g("tabela de precos", 4), g("valor do", 2), g("custa", 2)],
    resposta: "Os preços ficam na tabela do balcão e variam por item. Me diga qual produto você procura que eu aponto a linha certa da tabela; para orçamento fechado, um humano confirma em minutos.",
  },
  {
    id: "entrega",
    nome: "Entrega e frete",
    gatilhos: [g("prazo de entrega", 4), g("entrega", 3), g("frete", 3), g("envio", 2), g("entregam", 3)],
    resposta: "Entregamos na cidade em 1–2 dias úteis; para outras regiões, 3–7 dias úteis. O frete é calculado pelo CEP na finalização da compra.",
  },
  {
    id: "pedido",
    nome: "Status do pedido",
    gatilhos: [g("meu pedido", 4), g("rastrear", 3), g("rastreio", 3), g("onde esta", 3), g("status do pedido", 4), g("encomenda", 2)],
    resposta: "Para rastrear, use o código enviado no e-mail de confirmação (formato BR + 9 dígitos) na página de rastreio. Se o código não chegou, me chame de novo que eu passo para um humano conferir.",
  },
  {
    id: "pagamento",
    nome: "Pagamento",
    gatilhos: [g("pagamento", 3), g("pix", 3), g("cartao", 3), g("boleto", 3), g("parcelar", 3), g("parcela", 2), g("formas de pagamento", 4)],
    resposta: "Aceitamos Pix (aprovação na hora), cartão em até 6x sem juros e boleto (1–2 dias úteis para compensar). Nunca envie número de cartão por aqui.",
  },
  {
    id: "troca",
    nome: "Troca e devolução",
    gatilhos: [g("troca", 3), g("trocar", 3), g("devolucao", 3), g("devolver", 3), g("reembolso", 3), g("arrependimento", 3)],
    resposta: "Você tem 7 dias corridos após o recebimento para devolver por arrependimento e 30 dias para trocar item com defeito, com a nota e a embalagem. O reembolso volta pelo mesmo meio de pagamento.",
  },
  {
    id: "garantia",
    nome: "Garantia e defeito",
    gatilhos: [g("garantia", 3), g("defeito", 3), g("quebrou", 3), g("conserto", 3), g("assistencia tecnica", 4)],
    resposta: "A garantia legal é de 90 dias para bens duráveis, além da garantia do fabricante indicada na nota. Guarde a nota: é ela que abre a assistência técnica.",
  },
  {
    id: "agendamento",
    nome: "Agendamento",
    gatilhos: [g("agendar", 3), g("marcar horario", 4), g("remarcar", 3), g("reagendar", 3), g("agendamento", 3)],
    resposta: "Agendamos visitas e retiradas de segunda a sábado, das 8h às 17h, em janelas de 1 hora. Me diga o dia preferido que eu anoto na agenda do balcão.",
  },
  {
    id: "endereco",
    nome: "Endereço",
    gatilhos: [g("endereco", 3), g("onde fica", 4), g("localizacao", 3), g("como chegar", 4)],
    resposta: "Estamos na Rua das Latas, 665, Centro — ao lado da praça do relógio. Tem bicicletário na porta e ônibus das linhas 12 e 34 na esquina.",
  },
  {
    id: "humano",
    nome: "Falar com humano",
    gatilhos: [g("falar com humano", 5), g("atendente", 4), g("pessoa de verdade", 5), g("falar com alguem", 4), g("gerente", 3), g("humano", 4)],
    resposta: "Claro — vou chamar uma pessoa de verdade agora mesmo.",
    escalaSempre: true,
  },
  {
    id: "despedida",
    nome: "Despedida",
    gatilhos: [g("tchau", 3), g("obrigado", 3), g("obrigada", 3), g("valeu", 3), g("ate logo", 3)],
    resposta: "Por nada{nome}! A mola fica enrolada esperando a próxima pergunta. Até logo!",
  },
];

/** Assuntos que o robozinho não tenta resolver: vão direto a humano. */
export const PALAVRAS_SENSIVEIS = [
  "advogado", "processo judicial", "procon", "cobranca indevida",
  "fraude", "golpe", "vazamento de dados", "reclamacao formal",
];

export const CONFIG_PADRAO: Configuracao = {
  intencoes: INTENCOES_PADRAO,
  limiarConfianca: 0.55,
  falhasParaEscalar: 2,
};

/** Minúsculas, sem acentos, só letras/números/espaço. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** Mascara e-mails, CPF, telefone, cartão e token=… em qualquer saída. */
export function mascararSegredos(texto: string): string {
  return texto
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "•••@•••")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "•••.•••.•••-••")
    .replace(/\b(?:\d[ -]?){13,19}\b/g, "•••• •••• •••• ••••")
    .replace(/(\(?\d{2}\)?\s?)?9?\d{4}[- ]\d{4}\b/g, "••••-••••")
    .replace(/(token|senha|chave)\s*[:=]\s*\S+/gi, "$1=••••");
}

function arredondar(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Pontua todas as intenções contra a mensagem (frase inteira casa). */
export function pontuar(mensagem: string, config: Configuracao = CONFIG_PADRAO): Candidata[] {
  const texto = ` ${normalizar(mensagem)} `;
  const candidatas: Candidata[] = [];
  for (const intencao of config.intencoes) {
    let pontos = 0;
    const casados: string[] = [];
    for (const gatilho of intencao.gatilhos) {
      if (texto.includes(` ${normalizar(gatilho.texto)} `)) {
        pontos += gatilho.peso;
        casados.push(gatilho.texto);
      }
    }
    if (pontos > 0) {
      candidatas.push({ intencao: intencao.id, nome: intencao.nome, pontos, gatilhosCasados: casados });
    }
  }
  return candidatas.sort((a, b) => b.pontos - a.pontos || a.intencao.localeCompare(b.intencao));
}

export function validarConfiguracao(bruta: unknown): Configuracao {
  if (typeof bruta !== "object" || bruta === null) {
    throw new ErroChat("configuração precisa ser um objeto JSON");
  }
  const obj = bruta as Record<string, unknown>;
  const lista = obj.intencoes;
  if (!Array.isArray(lista) || lista.length === 0) {
    throw new ErroChat("configuração precisa de 'intencoes' (lista não vazia)");
  }
  const ids = new Set<string>();
  const intencoes: Intencao[] = lista.map((item, i) => {
    if (typeof item !== "object" || item === null) throw new ErroChat(`intencao ${i} inválida`);
    const o = item as Record<string, unknown>;
    const id = String(o.id ?? "").trim();
    const nome = String(o.nome ?? id).trim();
    const resposta = String(o.resposta ?? "").trim();
    if (!id || !resposta) throw new ErroChat(`intencao ${i} sem id/resposta`);
    if (ids.has(id)) throw new ErroChat(`intenção duplicada: ${id}`);
    ids.add(id);
    if (!Array.isArray(o.gatilhos) || o.gatilhos.length === 0) {
      throw new ErroChat(`intenção ${id} sem gatilhos`);
    }
    const gatilhos: Gatilho[] = o.gatilhos.map((gt) => {
      if (typeof gt === "string") return { texto: gt, peso: 2 };
      const go = gt as Record<string, unknown>;
      const texto = String(go.texto ?? "").trim();
      const peso = Number(go.peso ?? 2);
      if (!texto || !(peso > 0)) throw new ErroChat(`gatilho inválido em ${id}`);
      return { texto, peso };
    });
    return { id, nome, gatilhos, resposta, escalaSempre: o.escalaSempre === true };
  });
  const limiar = obj.limiarConfianca === undefined ? 0.55 : Number(obj.limiarConfianca);
  if (!(limiar > 0 && limiar < 1)) throw new ErroChat("limiarConfianca precisa estar entre 0 e 1");
  const falhas = obj.falhasParaEscalar === undefined ? 2 : Number(obj.falhasParaEscalar);
  if (!Number.isInteger(falhas) || falhas < 1) throw new ErroChat("falhasParaEscalar precisa ser inteiro ≥ 1");
  return { intencoes, limiarConfianca: limiar, falhasParaEscalar: falhas };
}

function montarResumo(
  turnos: Turno[],
  motivo: string,
  falhasSeguidas: number,
): ResumoEscalonamento {
  const detectadas: string[] = [];
  for (const t of turnos) {
    if (t.intencao && !detectadas.includes(t.intencao)) detectadas.push(t.intencao);
  }
  const transcricao = turnos
    .map((t) => `Cliente: ${mascararSegredos(t.cliente)}\nRobô (${t.acao}${t.intencao ? ` · ${t.intencao}` : ""} · confiança ${t.confianca.toFixed(2)}): ${t.resposta}`)
    .join("\n");
  return {
    motivo,
    intencoesDetectadas: detectadas,
    ultimaPergunta: mascararSegredos(turnos[turnos.length - 1]?.cliente ?? ""),
    falhasSeguidas,
    turnos: turnos.length,
    transcricao,
  };
}

/**
 * Processa uma conversa inteira (lista de mensagens do cliente) de
 * forma determinística. Depois do escalonamento, novas mensagens só
 * recebem o aviso de que um humano já assumiu.
 */
export function processarConversa(
  mensagens: string[],
  config: Configuracao = CONFIG_PADRAO,
  nomeCliente?: string,
): Conversa {
  if (!Array.isArray(mensagens) || mensagens.some((m) => typeof m !== "string")) {
    throw new ErroChat("mensagens precisa ser uma lista de textos");
  }
  const porId = new Map(config.intencoes.map((i) => [i.id, i]));
  const turnos: Turno[] = [];
  let falhasSeguidas = 0;
  let resumo: ResumoEscalonamento | null = null;

  for (const mensagem of mensagens) {
    const cliente = mensagem.trim();
    if (resumo) {
      turnos.push({
        cliente, acao: "escalar", intencao: null, confianca: 1,
        resposta: "Sua conversa já está com uma pessoa da equipe — ela continua daqui com o resumo que eu preparei.",
        candidatas: [], motivoEscalonamento: resumo.motivo,
      });
      continue;
    }
    const candidatas = pontuar(cliente, config);
    const melhor = candidatas[0];
    const segunda = candidatas[1];
    const confianca = melhor
      ? arredondar(melhor.pontos / (melhor.pontos + (segunda?.pontos ?? 0) + 1))
      : 0;
    const textoNorm = ` ${normalizar(cliente)} `;
    const sensivel = PALAVRAS_SENSIVEIS.find((p) => textoNorm.includes(` ${normalizar(p)} `));

    let turno: Turno;
    if (sensivel) {
      turno = {
        cliente, acao: "escalar", intencao: melhor?.intencao ?? null, confianca,
        resposta: "Esse assunto merece uma pessoa de verdade. Já estou chamando um atendente e passando o resumo da nossa conversa.",
        candidatas, motivoEscalonamento: `assunto sensível detectado (“${sensivel}”)`,
      };
    } else if (melhor && porId.get(melhor.intencao)?.escalaSempre) {
      const intencao = porId.get(melhor.intencao)!;
      turno = {
        cliente, acao: "escalar", intencao: melhor.intencao, confianca,
        resposta: intencao.resposta.replace("{nome}", nomeCliente ? `, ${nomeCliente}` : ""),
        candidatas, motivoEscalonamento: "cliente pediu para falar com humano",
      };
    } else if (!melhor) {
      falhasSeguidas++;
      const escalar = falhasSeguidas >= config.falhasParaEscalar;
      turno = {
        cliente, acao: escalar ? "escalar" : "fallback", intencao: null, confianca: 0,
        resposta: escalar
          ? "Não consegui entender duas vezes seguidas — minha mola tem limite. Chamando um humano com o resumo da conversa."
          : "Hmm, essa eu não entendi. Posso ajudar com horários, preços, entrega, pedidos, pagamento, trocas e garantia. Pode reformular?",
        candidatas,
        motivoEscalonamento: escalar ? `${falhasSeguidas} mensagens seguidas sem intenção reconhecida` : null,
      };
    } else if (segunda && melhor.pontos - segunda.pontos <= 1 && confianca < config.limiarConfianca) {
      falhasSeguidas++;
      const escalar = falhasSeguidas >= config.falhasParaEscalar;
      turno = {
        cliente, acao: escalar ? "escalar" : "esclarecer", intencao: melhor.intencao, confianca,
        resposta: escalar
          ? "Fiquei em dúvida duas vezes seguidas. Melhor uma pessoa assumir — já passo o resumo para ela."
          : `Você quer saber de ${melhor.nome.toLowerCase()} ou de ${segunda.nome.toLowerCase()}? Me confirme que eu respondo certinho.`,
        candidatas,
        motivoEscalonamento: escalar ? `${falhasSeguidas} dúvidas seguidas entre intenções` : null,
      };
    } else if (confianca < config.limiarConfianca) {
      falhasSeguidas++;
      const escalar = falhasSeguidas >= config.falhasParaEscalar;
      turno = {
        cliente, acao: escalar ? "escalar" : "fallback", intencao: melhor.intencao, confianca,
        resposta: escalar
          ? "Minha confiança ficou baixa duas vezes seguidas. Chamando um humano com o resumo da conversa."
          : `Acho que é sobre ${melhor.nome.toLowerCase()}, mas não tenho certeza. Pode detalhar um pouco mais?`,
        candidatas,
        motivoEscalonamento: escalar ? `${falhasSeguidas} respostas seguidas com confiança baixa` : null,
      };
    } else {
      falhasSeguidas = 0;
      const intencao = porId.get(melhor.intencao)!;
      turno = {
        cliente, acao: "responder", intencao: melhor.intencao, confianca,
        resposta: intencao.resposta.replace("{nome}", nomeCliente ? `, ${nomeCliente}` : ""),
        candidatas, motivoEscalonamento: null,
      };
    }
    turnos.push(turno);
    if (turno.acao === "escalar" && turno.motivoEscalonamento) {
      resumo = montarResumo(turnos, turno.motivoEscalonamento, falhasSeguidas);
    }
  }

  const contar = (acao: Acao) => turnos.filter((t) => t.acao === acao).length;
  const respondidas = contar("responder");
  return {
    turnos,
    escalonada: resumo !== null,
    resumo,
    estatisticas: {
      total: turnos.length,
      respondidas,
      esclarecimentos: contar("esclarecer"),
      fallbacks: contar("fallback"),
      escalonamentos: resumo ? 1 : 0,
      taxaResolucao: turnos.length ? arredondar(respondidas / turnos.length) : 0,
    },
  };
}
