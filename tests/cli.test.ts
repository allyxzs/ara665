import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const BIN = join(RAIZ, "bin", "ara665");

function rodar(args: string[]): { saida: string; codigo: number } {
  try {
    return { saida: execFileSync(BIN, args, { encoding: "utf8" }), codigo: 0 };
  } catch (erro) {
    const e = erro as { stdout?: string; status?: number };
    return { saida: e.stdout ?? "", codigo: e.status ?? 1 };
  }
}

test("--version e help", () => {
  assert.match(rodar(["--version"]).saida, /^ara665 1\.0\.0/);
  assert.match(rodar(["help"]).saida, /Chatbot de Atendimento/);
});

test("demo roda offline e escalona no fim", () => {
  const { saida, codigo } = rodar(["demo"]);
  assert.equal(codigo, 0);
  assert.match(saida, /Resumo entregue ao humano/);
});

test("atender no exemplo sai com código 2 (escalonou)", () => {
  const { saida, codigo } = rodar(["atender", join(RAIZ, "exemplo", "conversa.json")]);
  assert.equal(codigo, 2);
  assert.match(saida, /Resumo para o humano/);
});

test("intencoes lista o catálogo padrão", () => {
  assert.match(rodar(["intencoes"]).saida, /horario — Horário de funcionamento/);
});

test("comando desconhecido falha", () => {
  assert.equal(rodar(["voar"]).codigo, 1);
});
