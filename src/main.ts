// main.ts — CLI do ARA 665 Chatbot de Atendimento.
//
//   bin/ara665 demo [--json]
//   bin/ara665 atender <conversa.json> [--config intencoes.json] [--json]
//   bin/ara665 intencoes [--config intencoes.json]
//   bin/ara665 grafico [arquivo]
//   bin/ara665 serve [--porta 6650]
//
// conversa.json: {"mensagens": ["...", "..."], "nome": "Marina"} ou
// uma lista pura de mensagens. Tudo local: nenhuma conversa sai da
// máquina e segredos são mascarados na transcrição e no resumo.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";
import {
  processarConversa,
  validarConfiguracao,
  mascararSegredos,
  CONFIG_PADRAO,
  ErroChat,
} from "./chatbot.ts";
import type { Configuracao, Conversa } from "./chatbot.ts";

export { VERSAO };

const AJUDA = `ARA 665 · Chatbot de Atendimento ${VERSAO}
O robô de lata atrás do balcão responde o que sabe — e sabe passar para humanos.

Motor de intenções local por regras e palavras com peso: confiança
pela disputa entre intenções, pergunta de esclarecimento no empate,
fallback honesto quando não entende e escalonamento para humano com
resumo da conversa (pedido explícito, assunto sensível ou dois
tropeços seguidos). Sem IA, sem rede, segredos mascarados.

Uso:
  ./bin/ara665 demo                    transcrição de teste offline
  ./bin/ara665 demo --json             a mesma demo em JSON
  ./bin/ara665 atender conversa.json   processa uma conversa local
  ./bin/ara665 atender conversa.json --config minhas-intencoes.json
  ./bin/ara665 intencoes               lista intenções e gatilhos
  ./bin/ara665 grafico                 imprime assets/grafico.svg
  ./bin/ara665 grafico arq.svg         grava o gráfico em arq.svg
  ./bin/ara665 serve                   robô web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara665 --version               versão
  ./bin/ara665 help                    esta ajuda

conversa.json: {"mensagens": ["Olá", "Qual o horário?"], "nome": "Marina"}
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function posicionais(args: string[]): string[] {
  const comValor = new Set(["--config", "--porta"]);
  const r: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (comValor.has(args[i])) i++;
    else if (!args[i].startsWith("--")) r.push(args[i]);
  }
  return r;
}

function lerJsonArquivo(caminho: string): unknown {
  try {
    return JSON.parse(readFileSync(caminho, "utf8"));
  } catch (erro) {
    throw new ErroChat(`não li ${mascararSegredos(caminho)}: ${(erro as Error).message}`);
  }
}

function carregarConfig(args: string[]): Configuracao {
  const caminho = opcao(args, "--config");
  return caminho ? validarConfiguracao(lerJsonArquivo(caminho)) : CONFIG_PADRAO;
}

function imprimirConversa(conversa: Conversa): void {
  conversa.turnos.forEach((t, i) => {
    console.log(`[${i + 1}] Cliente: ${mascararSegredos(t.cliente)}`);
    console.log(
      `    Robô (${t.acao}${t.intencao ? ` · ${t.intencao}` : ""} · confiança ${t.confianca.toFixed(2)}): ${t.resposta}`,
    );
  });
  const e = conversa.estatisticas;
  console.log(
    `\nTurnos: ${e.total} · respondidas: ${e.respondidas} · esclarecimentos: ${e.esclarecimentos} · ` +
      `fallbacks: ${e.fallbacks} · escalonamentos: ${e.escalonamentos} · ` +
      `taxa de resolução: ${Math.round(e.taxaResolucao * 100)}%`,
  );
  if (conversa.resumo) {
    console.log("\nResumo para o humano:");
    console.log(`  motivo: ${conversa.resumo.motivo}`);
    console.log(`  intenções detectadas: ${conversa.resumo.intencoesDetectadas.join(", ") || "nenhuma"}`);
    console.log(`  última pergunta: ${conversa.resumo.ultimaPergunta}`);
    console.log("\nTranscrição (segredos mascarados):");
    console.log(conversa.resumo.transcricao);
  }
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "-v":
      case "version":
        console.log(`ara665 ${VERSAO}`);
        return 0;
      case "demo": {
        const demo = executarDemo();
        if (args.includes("--json")) console.log(JSON.stringify({ ok: true, ...demo }, null, 2));
        else process.stdout.write(relatorioDemo(demo));
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = posicionais(args)[0];
        if (destino) writeFileSync(destino, svg);
        else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        const portaBruta = opcao(args, "--porta");
        const porta = portaBruta === undefined ? PORTA_PADRAO : Number(portaBruta);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroChat(`porta inválida: ${portaBruta}`);
        }
        servir(porta);
        return 0;
      }
      case "intencoes": {
        const config = carregarConfig(args);
        console.log(`Limiar de confiança: ${config.limiarConfianca} · falhas para escalar: ${config.falhasParaEscalar}\n`);
        for (const i of config.intencoes) {
          console.log(`${i.id} — ${i.nome}${i.escalaSempre ? " (escala sempre)" : ""}`);
          console.log(`  gatilhos: ${i.gatilhos.map((gt) => `${gt.texto} (${gt.peso})`).join(", ")}`);
        }
        return 0;
      }
      case "atender": {
        const [arquivo] = posicionais(args);
        if (!arquivo) throw new ErroChat("uso: atender <conversa.json> [--config intencoes.json] [--json]");
        const bruto = lerJsonArquivo(arquivo);
        const mensagens = Array.isArray(bruto)
          ? bruto
          : (bruto as Record<string, unknown>).mensagens;
        const nome = Array.isArray(bruto)
          ? undefined
          : ((bruto as Record<string, unknown>).nome as string | undefined);
        if (!Array.isArray(mensagens)) {
          throw new ErroChat('conversa precisa ser lista ou {"mensagens": [...]}');
        }
        const conversa = processarConversa(mensagens as string[], carregarConfig(args), nome);
        if (args.includes("--json")) console.log(JSON.stringify({ ok: true, conversa }, null, 2));
        else imprimirConversa(conversa);
        return conversa.escalonada ? 2 : 0;
      }
      default:
        console.error(`comando desconhecido: ${mascararSegredos(comando)}\n`);
        console.log(AJUDA);
        return 1;
    }
  } catch (erro) {
    if (erro instanceof ErroChat) {
      console.error(`erro: ${mascararSegredos(erro.message)}`);
      return 1;
    }
    throw erro;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
