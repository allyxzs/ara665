import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address() as { port: number };
  base = `http://127.0.0.1:${endereco.port}`;
});

after(() => servidor.close());

test("health identifica agente e porta", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  const dados = await r.json() as Record<string, unknown>;
  assert.equal(dados.ok, true);
  assert.equal(dados.agente, "ara665");
  assert.equal(dados.porta, 6650);
});

test("demo via API é a transcrição de teste", async () => {
  const dados = await (await fetch(`${base}/api/demo`)).json() as any;
  assert.equal(dados.ok, true);
  assert.equal(dados.conversa.escalonada, true);
});

test("POST /api/atender processa conversa", async () => {
  const r = await fetch(`${base}/api/atender`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mensagens: ["Olá!", "Qual o horário de funcionamento?"] }),
  });
  assert.equal(r.status, 200);
  const dados = await r.json() as any;
  assert.equal(dados.conversa.turnos[1].intencao, "horario");
});

test("POST inválido e rota desconhecida", async () => {
  const r = await fetch(`${base}/api/atender`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ nada: true }),
  });
  assert.equal(r.status, 400);
  assert.equal((await fetch(`${base}/api/inexistente`)).status, 404);
});

test("página é o robô de lata atrás do balcão", async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /ARA 665 · Chatbot de Atendimento/);
  assert.match(html, /class="robo"/);
  assert.match(html, /sineta/);
  assert.match(html, /CONFIANÇA/);
});
