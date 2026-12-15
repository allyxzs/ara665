import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizar,
  mascararSegredos,
  pontuar,
  processarConversa,
  validarConfiguracao,
  ErroChat,
} from "../src/chatbot.ts";

test("normalizar tira acentos, caixa e pontuação", () => {
  assert.equal(normalizar("Olá, Horário! ÇÃÕ"), "ola horario cao");
});

test("intenção clara responde com confiança alta", () => {
  const c = processarConversa(["Qual o horário de funcionamento?"]);
  assert.equal(c.turnos[0].acao, "responder");
  assert.equal(c.turnos[0].intencao, "horario");
  assert.ok(c.turnos[0].confianca >= 0.55);
  assert.equal(c.escalonada, false);
});

test("empate entre intenções vira esclarecimento, não chute", () => {
  const c = processarConversa(["E o preço da entrega?"]);
  assert.equal(c.turnos[0].acao, "esclarecer");
  assert.equal(c.turnos[0].candidatas.length, 2);
  assert.match(c.turnos[0].resposta, /preços e orçamento|entrega e frete/i);
});

test("dois fallbacks seguidos escalonam com resumo", () => {
  const c = processarConversa(["blorp zzz", "asdf qwer"]);
  assert.equal(c.turnos[0].acao, "fallback");
  assert.equal(c.turnos[1].acao, "escalar");
  assert.equal(c.escalonada, true);
  assert.match(c.resumo!.motivo, /sem intenção reconhecida/);
  assert.equal(c.resumo!.ultimaPergunta, "asdf qwer");
});

test("resposta boa zera a contagem de falhas", () => {
  const c = processarConversa(["blorp zzz", "Vocês aceitam pix?", "asdf qwer"]);
  assert.equal(c.escalonada, false);
  assert.equal(c.turnos[2].acao, "fallback");
});

test("pedido de humano escala na hora", () => {
  const c = processarConversa(["Quero falar com humano"]);
  assert.equal(c.turnos[0].acao, "escalar");
  assert.match(c.resumo!.motivo, /pediu para falar com humano/);
});

test("assunto sensível escala mesmo com intenção reconhecida", () => {
  const c = processarConversa(["Isso é cobrança indevida, vou ao procon"]);
  assert.equal(c.turnos[0].acao, "escalar");
  assert.match(c.resumo!.motivo, /sensível/);
});

test("depois de escalar, robô avisa que humano assumiu", () => {
  const c = processarConversa(["Quero falar com humano", "qual o horário?"]);
  assert.equal(c.turnos[1].acao, "escalar");
  assert.match(c.turnos[1].resposta, /já está com uma pessoa/);
  assert.equal(c.estatisticas.escalonamentos, 1);
});

test("segredos são mascarados na transcrição do resumo", () => {
  const c = processarConversa([
    "meu e-mail é marina@exemplo.com e cpf 123.456.789-09, quero falar com humano",
  ]);
  assert.ok(!c.resumo!.transcricao.includes("marina@exemplo.com"));
  assert.ok(!c.resumo!.transcricao.includes("123.456.789-09"));
  assert.equal(mascararSegredos("token=abc123"), "token=••••");
});

test("pontuar ordena candidatas e registra gatilhos", () => {
  const candidatas = pontuar("quanto custa o frete?");
  assert.equal(candidatas[0].intencao, "preco");
  assert.ok(candidatas[0].gatilhosCasados.includes("quanto custa"));
});

test("configuração personalizada é validada e usada", () => {
  const config = validarConfiguracao({
    intencoes: [
      { id: "wifi", nome: "Wi-Fi", gatilhos: ["senha do wifi"], resposta: "A senha fica no quadro." },
    ],
  });
  const c = processarConversa(["qual a senha do wifi?"], config);
  assert.equal(c.turnos[0].intencao, "wifi");
  assert.throws(() => validarConfiguracao({ intencoes: [] }), ErroChat);
  assert.throws(
    () => validarConfiguracao({ intencoes: [{ id: "x", resposta: "y", gatilhos: [] }] }),
    ErroChat,
  );
});

test("estatísticas e taxa de resolução", () => {
  const c = processarConversa(["Olá!", "blorp zzz"]);
  assert.equal(c.estatisticas.total, 2);
  assert.equal(c.estatisticas.respondidas, 1);
  assert.equal(c.estatisticas.taxaResolucao, 0.5);
});
