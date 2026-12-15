import { test } from "node:test";
import assert from "node:assert/strict";
import { executarDemo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo é determinística e cobre todos os desfechos", () => {
  const a = executarDemo();
  const b = executarDemo();
  assert.deepEqual(a, b);
  const acoes = new Set(a.conversa.turnos.map((t) => t.acao));
  assert.deepEqual([...acoes].sort(), ["escalar", "esclarecer", "fallback", "responder"]);
  assert.equal(a.conversa.escalonada, true);
  assert.ok(a.conversa.resumo!.intencoesDetectadas.includes("horario"));
});

test("relatório da demo traz placar e resumo", () => {
  const texto = relatorioDemo(executarDemo());
  assert.match(texto, /ARA 665/);
  assert.match(texto, /taxa de resolução do robô/);
  assert.match(texto, /Resumo entregue ao humano/);
});

test("gráfico é SVG determinístico com os desfechos", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  assert.match(svg, /^<svg /);
  for (const rotulo of ["responder", "esclarecer", "fallback", "escalar"]) {
    assert.ok(svg.includes(rotulo), rotulo);
  }
});
