// demo.ts — demonstração determinística e offline do ARA 665.
// Uma transcrição de teste fixa (2026-12-15) que exercita o caminho
// feliz, a dúvida entre intenções, o fallback e o escalonamento.

import { processarConversa } from "./chatbot.ts";
import type { Conversa } from "./chatbot.ts";

export const DATA_REFERENCIA = "2026-12-15";

export const MENSAGENS_DEMO: string[] = [
  "Olá, bom dia!",
  "Qual o horário de funcionamento no sábado?",
  "Quanto custa o modelo de lata grande?",
  "Onde está meu pedido? Quero rastrear a encomenda",
  "Preciso trocar um item com defeito, como funciona a garantia?",
  "E o preço da entrega?",
  "Vocês aceitam pix e cartão?",
  "blorp zzz quixote",
  "asdf qwer zxcv",
  "alguém aí?",
];

export interface Demo {
  dataReferencia: string;
  conversa: Conversa;
}

export function executarDemo(): Demo {
  return {
    dataReferencia: DATA_REFERENCIA,
    conversa: processarConversa(MENSAGENS_DEMO, undefined, "Marina"),
  };
}

export function relatorioDemo(demo: Demo): string {
  const { conversa } = demo;
  const linhas: string[] = [
    "ARA 665 · Chatbot de Atendimento — demonstração (offline, transcrição de teste)",
    "Robô de lata atrás do balcão: responde o que sabe, passa o resto para humanos.",
    `Data de referência: ${demo.dataReferencia} · cliente fictícia: Marina`,
    "",
  ];
  conversa.turnos.forEach((t, i) => {
    linhas.push(`[${i + 1}] Cliente: ${t.cliente}`);
    linhas.push(
      `    Robô (${t.acao}${t.intencao ? ` · ${t.intencao}` : ""} · confiança ${t.confianca.toFixed(2)}): ${t.resposta}`,
    );
  });
  const e = conversa.estatisticas;
  linhas.push(
    "",
    `Turnos: ${e.total} · respondidas: ${e.respondidas} · esclarecimentos: ${e.esclarecimentos} · ` +
      `fallbacks: ${e.fallbacks} · escalonamentos: ${e.escalonamentos} · ` +
      `taxa de resolução do robô: ${Math.round(e.taxaResolucao * 100)}%`,
  );
  if (conversa.resumo) {
    linhas.push(
      "",
      "Resumo entregue ao humano:",
      `  motivo: ${conversa.resumo.motivo}`,
      `  intenções detectadas: ${conversa.resumo.intencoesDetectadas.join(", ") || "nenhuma"}`,
      `  última pergunta: ${conversa.resumo.ultimaPergunta}`,
    );
  }
  linhas.push("", "Nada saiu desta máquina: motor de regras local, sem IA e sem rede.");
  return linhas.join("\n") + "\n";
}
