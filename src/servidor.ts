// servidor.ts — HTTP local do ARA 665, só em 127.0.0.1:6650.
// Serve o robô de lata e a API JSON do motor de intenções. Nenhuma
// rota toca a rede externa: atender aqui é só regra local.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";
import { processarConversa, validarConfiguracao, ErroChat } from "./chatbot.ts";

export const PORTA_PADRAO = 6650;
export const VERSAO = "1.0.0";
const LIMITE_CORPO = 1024 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
  });
  res.end(corpo);
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroChat("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(Buffer.concat(pedacos).toString("utf8"));
  } catch {
    throw new ErroChat("corpo não é JSON válido");
  }
  if (typeof dados !== "object" || dados === null) {
    throw new ErroChat("corpo precisa ser um objeto JSON");
  }
  return dados as Record<string, unknown>;
}

export function criarServidor(): Server {
  const demo = executarDemo();
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const caminho = url.pathname;
    try {
      if (caminho === "/") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        const html = paginaHtml(demo);
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
        });
        return res.end(html);
      }
      if (caminho === "/api/health") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        return responderJson(res, 200, {
          ok: true, agente: "ara665", nome: "Chatbot de Atendimento",
          versao: VERSAO, porta: PORTA_PADRAO,
        });
      }
      if (caminho === "/api/demo") {
        if (req.method !== "GET") return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        return responderJson(res, 200, { ok: true, ...demo });
      }
      if (caminho === "/api/atender") {
        if (req.method !== "POST") return responderJson(res, 405, { ok: false, erro: "use POST /api/atender" });
        const corpo = await lerJson(req);
        const mensagens = Array.isArray(corpo.mensagens)
          ? corpo.mensagens
          : typeof corpo.mensagem === "string"
            ? [corpo.mensagem]
            : null;
        if (!mensagens) throw new ErroChat("envie {\"mensagens\": [...]} ou {\"mensagem\": \"...\"}");
        const config = corpo.configuracao ? validarConfiguracao(corpo.configuracao) : undefined;
        const nome = typeof corpo.nome === "string" ? corpo.nome : undefined;
        return responderJson(res, 200, {
          ok: true,
          conversa: processarConversa(mensagens as string[], config, nome),
        });
      }
      return responderJson(res, 404, { ok: false, erro: `rota não encontrada: ${caminho}` });
    } catch (erro) {
      if (erro instanceof ErroChat) return responderJson(res, 400, { ok: false, erro: erro.message });
      return responderJson(res, 500, { ok: false, erro: "erro interno" });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 665 · Chatbot de Atendimento em http://127.0.0.1:${porta}/`);
    console.log("O robô de lata está atrás do balcão. Ctrl+C para fechar a loja.");
  });
  return servidor;
}
