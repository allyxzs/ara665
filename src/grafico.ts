// grafico.ts — SVG determinístico gerado pelo próprio código a partir
// da demo: desfecho de cada turno e confiança média por ação.

import { executarDemo } from "./demo.ts";
import type { Acao } from "./chatbot.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const CORES: Record<Acao, string> = {
  responder: "#2e7d6b",
  esclarecer: "#c9932b",
  fallback: "#b5533c",
  escalar: "#8e2f4f",
};

export function gerarGrafico(): string {
  const demo = executarDemo();
  const turnos = demo.conversa.turnos;
  const acoes: Acao[] = ["responder", "esclarecer", "fallback", "escalar"];
  const barras = acoes.map((acao) => {
    const doTipo = turnos.filter((t) => t.acao === acao);
    const media = doTipo.length
      ? doTipo.reduce((s, t) => s + t.confianca, 0) / doTipo.length
      : 0;
    return { acao, valor: doTipo.length, media, cor: CORES[acao] };
  });
  const max = Math.max(...barras.map((b) => b.valor), 1);
  const L = 760;
  const topo = 96;
  const alturaBarra = 38;
  const H = topo + barras.length * alturaBarra + 92;
  const x0 = 170;
  const larguraMax = 420;
  const e = demo.conversa.estatisticas;
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" role="img">`,
    `<rect width="${L}" height="${H}" fill="#f3ead8"/>`,
    `<text x="32" y="42" font-family="Georgia, serif" font-size="24" fill="#33261a">ARA 665 · transcrição de teste da demo</text>`,
    `<text x="32" y="66" font-family="monospace" font-size="13" fill="#6a5a44">${e.total} turnos · ${e.respondidas} respondidas · taxa de resolução ${Math.round(e.taxaResolucao * 100)}% · referência ${demo.dataReferencia}</text>`,
  ];
  barras.forEach((b, i) => {
    const y = topo + i * alturaBarra;
    const w = Math.round((b.valor / max) * larguraMax);
    partes.push(
      `<text x="${x0 - 12}" y="${y + 18}" text-anchor="end" font-family="monospace" font-size="13" fill="#33261a">${esc(b.acao)}</text>`,
      `<rect x="${x0}" y="${y}" width="${Math.max(w, 2)}" height="24" rx="4" fill="${b.cor}"/>`,
      `<text x="${x0 + Math.max(w, 2) + 10}" y="${y + 18}" font-family="monospace" font-size="13" fill="#33261a">${b.valor} turno(s) · confiança média ${b.media.toFixed(2)}</text>`,
    );
  });
  const yRodape = topo + barras.length * alturaBarra + 36;
  partes.push(
    `<text x="32" y="${yRodape}" font-family="monospace" font-size="13" fill="#6a5a44">motivo do escalonamento: ${esc(demo.conversa.resumo?.motivo ?? "—")}</text>`,
    `<text x="32" y="${yRodape + 22}" font-family="monospace" font-size="13" fill="#6a5a44">motor de regras local · sem IA · sem rede · segredos mascarados</text>`,
    "</svg>",
  );
  return partes.join("\n") + "\n";
}
