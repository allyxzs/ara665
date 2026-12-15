// pagina.ts — UI-objeto do ARA 665: um robô de brinquedo de lata
// atendente atrás de um balcão de madeira, com antena, olhos de
// lâmpada, boca de grade, medidor de confiança no peito, sineta de
// balcão e a fita de papel da transcrição ao lado. HTML/CSS/JS
// inline, sem CDN; o JS conversa com POST /api/atender.

import type { Demo } from "./demo.ts";

export function paginaHtml(demo: Demo): string {
  const dados = JSON.stringify({ demo: demo.conversa }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 665 · Chatbot de Atendimento</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Georgia, "Times New Roman", serif; color:#33261a;
    background: repeating-linear-gradient(0deg,#4a3826 0 46px,#463423 46px 92px);
    padding:24px 14px 44px; }
  .loja { max-width:1040px; margin:0 auto; }
  .placa { text-align:center; color:#f0e2c4; margin-bottom:4px; }
  .placa h1 { margin:0; font-size:30px; letter-spacing:.03em; font-weight:normal; }
  .placa p { margin:4px 0 0; font-style:italic; color:#d8c49a; font-size:15px; }
  .cena { display:grid; grid-template-columns:1fr 330px; gap:18px; margin-top:18px; align-items:start; }
  .balcao-area { position:relative; }
  /* ---- robô de lata ---- */
  .robo { width:250px; margin:0 auto; text-align:center; position:relative; z-index:1; }
  .antena { width:4px; height:34px; background:#8a8f94; margin:0 auto; position:relative; }
  .antena::after { content:""; position:absolute; top:-14px; left:-7px; width:18px; height:18px;
    border-radius:50%; background:radial-gradient(circle at 35% 35%,#ffd9d9,#b03a3a 70%);
    border:2px solid #6e2222; }
  .orelha { position:absolute; top:78px; width:20px; height:44px; background:linear-gradient(90deg,#9aa0a6,#c8ccd0);
    border:2px solid #5c6066; border-radius:4px; }
  .orelha.esq { left:6px; } .orelha.dir { right:6px; }
  .cabeca { width:190px; margin:0 auto; padding:18px 14px 14px; border-radius:16px;
    background:linear-gradient(160deg,#d7dde2,#aeb8bf 55%,#98a4ac);
    border:3px solid #5c6066; box-shadow:inset 0 0 0 3px rgba(255,255,255,.35), 0 8px 16px rgba(0,0,0,.35);
    position:relative; }
  .rebite { position:absolute; width:9px; height:9px; border-radius:50%;
    background:radial-gradient(circle at 35% 35%,#f2f4f5,#7c838a); border:1px solid #5c6066; }
  .olhos { display:flex; justify-content:center; gap:34px; margin:4px 0 12px; }
  .olho { width:34px; height:34px; border-radius:50%; border:3px solid #5c6066;
    background:radial-gradient(circle at 40% 40%,#fff6c8,#f2c94c 65%,#c9932b);
    box-shadow:0 0 14px rgba(242,201,76,.75); transition:all .25s; }
  .robo.duvida .olho { background:radial-gradient(circle at 40% 40%,#ffe9c8,#e8a33d 65%,#b06f1e);
    box-shadow:0 0 14px rgba(232,163,61,.8); }
  .robo.escalado .olho { background:radial-gradient(circle at 40% 40%,#ffd9d9,#d95f5f 65%,#a31621);
    box-shadow:0 0 16px rgba(217,95,95,.85); }
  .boca { width:104px; height:30px; margin:0 auto; border:3px solid #5c6066; border-radius:8px;
    background:repeating-linear-gradient(90deg,#3c4046 0 6px,#6b7178 6px 9px); }
  .pescoco { width:56px; height:16px; margin:0 auto; background:repeating-linear-gradient(0deg,#8a8f94 0 4px,#6b7178 4px 8px);
    border-left:3px solid #5c6066; border-right:3px solid #5c6066; }
  .tronco { width:220px; margin:0 auto; padding:14px 16px 16px; border-radius:12px; position:relative;
    background:linear-gradient(160deg,#b8452f,#9c3823 60%,#84301e);
    border:3px solid #5e2013; box-shadow:inset 0 0 0 3px rgba(255,255,255,.18), 0 8px 16px rgba(0,0,0,.35); }
  .medidor { width:118px; height:64px; margin:0 auto; border-radius:60px 60px 8px 8px;
    background:#f6ecd4; border:3px solid #5e2013; position:relative; overflow:hidden; }
  .medidor .faixa { position:absolute; inset:6px 8px auto; height:26px; border-radius:40px 40px 0 0;
    background:linear-gradient(90deg,#b5533c 0 40%,#c9932b 40% 65%,#2e7d6b 65% 100%); opacity:.85; }
  .agulha { position:absolute; left:50%; bottom:8px; width:4px; height:44px; margin-left:-2px;
    background:#33261a; border-radius:2px; transform-origin:50% 100%; transform:rotate(-70deg);
    transition:transform .5s ease; }
  .medidor small { position:absolute; bottom:2px; width:100%; text-align:center;
    font-family:ui-monospace,Menlo,monospace; font-size:10px; letter-spacing:.12em; color:#6a5a44; }
  .botoes-peito { display:flex; justify-content:center; gap:12px; margin-top:12px; }
  .botao-lata { width:20px; height:20px; border-radius:50%; border:2px solid rgba(0,0,0,.45);
    box-shadow:inset 0 2px 3px rgba(255,255,255,.6); }
  .braco { position:absolute; top:6px; width:26px; height:110px; border-radius:13px;
    background:repeating-linear-gradient(0deg,#aeb8bf 0 12px,#98a4ac 12px 24px);
    border:3px solid #5c6066; }
  .braco.esq { left:-34px; transform:rotate(14deg); }
  .braco.dir { right:-34px; transform:rotate(-14deg); }
  .mao { position:absolute; bottom:-16px; left:50%; margin-left:-13px; width:26px; height:20px;
    border:3px solid #5c6066; border-top:none; border-radius:0 0 13px 13px; background:transparent; }
  /* ---- balcão ---- */
  .balcao { margin-top:-6px; border-radius:6px 6px 10px 10px; position:relative; z-index:2;
    background:linear-gradient(180deg,#8a5a33 0 22px,#6f4525 22px 100%);
    border:3px solid #4a2d15; box-shadow:0 16px 30px rgba(0,0,0,.45); padding:34px 22px 20px; }
  .balcao::before { content:""; position:absolute; top:22px; left:0; right:0; height:4px; background:rgba(0,0,0,.3); }
  .sineta { position:absolute; top:-16px; right:44px; width:52px; height:30px;
    background:radial-gradient(circle at 40% 25%,#ffe9a8,#c9932b 70%); border:2px solid #8a6d2c;
    border-radius:26px 26px 4px 4px; cursor:pointer; }
  .sineta::before { content:""; position:absolute; top:-9px; left:50%; margin-left:-4px;
    width:8px; height:8px; border-radius:50%; background:#8a6d2c; }
  .sineta::after { content:""; position:absolute; bottom:-5px; left:-6px; right:-6px; height:6px;
    background:#6a5a44; border-radius:3px; }
  .balao { background:#fbf4e2; border:2px solid #8a6d2c; border-radius:14px; padding:14px 16px;
    font-size:16px; line-height:1.45; min-height:74px; position:relative; }
  .balao::before { content:""; position:absolute; top:-12px; left:56px; width:20px; height:20px;
    background:#fbf4e2; border-left:2px solid #8a6d2c; border-top:2px solid #8a6d2c; transform:rotate(45deg); }
  .balao .meta { display:block; margin-top:8px; font-family:ui-monospace,Menlo,monospace;
    font-size:11.5px; color:#8a7a5a; letter-spacing:.04em; }
  .carimbo { display:none; margin-top:10px; width:max-content; padding:3px 12px; transform:rotate(-3deg);
    border:3px double #a31621; color:#a31621; font-family:ui-monospace,Menlo,monospace;
    font-size:13px; letter-spacing:.18em; border-radius:4px; }
  .carimbo.on { display:block; }
  .perguntar { display:flex; gap:10px; margin-top:16px; }
  .perguntar input { flex:1; font-family:inherit; font-size:15px; padding:10px 12px;
    border-radius:4px; border:2px solid #4a2d15; background:#fbf4e2; color:#33261a; }
  .perguntar button, .sugestoes button { font-family:inherit; font-size:14px; cursor:pointer;
    border-radius:4px; border:2px solid #4a2d15; padding:9px 16px;
    background:#c9932b; color:#2b1d0e; }
  .sugestoes { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
  .sugestoes button { background:#f0e2c4; font-size:13px; padding:6px 11px; }
  /* ---- fita de papel ---- */
  .fita { background:repeating-linear-gradient(0deg,#fbf7ea 0 27px,#f3ecd9 27px 28px);
    border:1px solid #cbbf9c; border-top:8px dashed #cbbf9c; padding:14px 16px;
    box-shadow:0 10px 22px rgba(0,0,0,.35); font-size:13.5px; line-height:1.5;
    max-height:640px; overflow:auto; }
  .fita h2 { margin:0 0 10px; font-size:15px; letter-spacing:.1em; font-weight:normal;
    font-family:ui-monospace,Menlo,monospace; color:#6a5a44; }
  .fita .cli { color:#33261a; } .fita .rob { color:#5a4a33; }
  .fita .rotulo { font-family:ui-monospace,Menlo,monospace; font-size:10.5px;
    letter-spacing:.08em; color:#8a7a5a; text-transform:uppercase; }
  .rodape { text-align:center; color:#c9b18a; font-size:13px; margin-top:18px; font-style:italic; }
  @media (max-width:820px){ .cena{grid-template-columns:1fr;} }
</style>
</head>
<body>
<div class="loja">
  <div class="placa">
    <h1>ARA 665 · Chatbot de Atendimento</h1>
    <p>o robô de lata atrás do balcão responde o que sabe — e sabe passar para humanos</p>
  </div>
  <div class="cena">
    <div class="balcao-area">
      <div class="robo" id="robo" aria-hidden="true">
        <div class="antena"></div>
        <div class="cabeca">
          <span class="rebite" style="top:8px;left:8px"></span>
          <span class="rebite" style="top:8px;right:8px"></span>
          <span class="rebite" style="bottom:8px;left:8px"></span>
          <span class="rebite" style="bottom:8px;right:8px"></span>
          <div class="orelha esq"></div><div class="orelha dir"></div>
          <div class="olhos"><div class="olho"></div><div class="olho"></div></div>
          <div class="boca"></div>
        </div>
        <div class="pescoco"></div>
        <div class="tronco">
          <div class="braco esq"><div class="mao"></div></div>
          <div class="braco dir"><div class="mao"></div></div>
          <div class="medidor"><div class="faixa"></div><div class="agulha" id="agulha"></div>
            <small>CONFIANÇA</small></div>
          <div class="botoes-peito">
            <span class="botao-lata" style="background:#2e7d6b"></span>
            <span class="botao-lata" style="background:#f2c94c"></span>
            <span class="botao-lata" style="background:#3a6ea5"></span>
          </div>
        </div>
      </div>
      <div class="balcao">
        <div class="sineta" id="sineta" title="tocar a sineta: falar com humano" role="button" aria-label="falar com humano"></div>
        <div class="balao" id="balao">Olá! Pergunte qualquer coisa — ou toque a sineta para chamar um humano.
          <span class="meta" id="meta">motor de regras local · sem IA · nada sai desta máquina</span>
          <span class="carimbo" id="carimbo">PASSADO PARA HUMANO</span>
        </div>
        <div class="perguntar">
          <input id="entrada" type="text" placeholder="Ex.: qual o prazo de entrega?" aria-label="sua pergunta">
          <button id="enviar" type="button">perguntar</button>
        </div>
        <div class="sugestoes" id="sugestoes"></div>
      </div>
    </div>
    <aside class="fita" aria-label="transcrição da conversa">
      <h2>— FITA DA CONVERSA —</h2>
      <div id="transcricao"></div>
    </aside>
  </div>
  <p class="rodape">127.0.0.1:6650 · a transcrição vira resumo para o humano quando o robô escala · segredos mascarados</p>
</div>
<script>
const DADOS = ${dados};
const historico = [];
const sugestoes = ["Qual o horário de funcionamento?", "Quanto custa?", "E o preço da entrega?",
  "Onde está meu pedido?", "Vocês aceitam pix?", "Quero falar com humano"];
const $ = (id) => document.getElementById(id);
function esc(s){ const d=document.createElement("div"); d.textContent=s; return d.innerHTML; }
function desenharFita(turnos){
  $("transcricao").innerHTML = turnos.map(t =>
    '<p><span class="rotulo">cliente</span><br><span class="cli">' + esc(t.cliente) + '</span><br>' +
    '<span class="rotulo">robô · ' + esc(t.acao) + (t.intencao ? " · " + esc(t.intencao) : "") +
    " · confiança " + t.confianca.toFixed(2) + '</span><br><span class="rob">' + esc(t.resposta) + "</span></p>"
  ).join("");
}
async function perguntar(texto){
  if(!texto.trim()) return;
  historico.push(texto.trim());
  const r = await fetch("/api/atender", { method:"POST",
    headers:{ "content-type":"application/json" },
    body: JSON.stringify({ mensagens: historico }) });
  const dados = await r.json();
  const turnos = dados.conversa.turnos;
  const ultimo = turnos[turnos.length - 1];
  $("balao").firstChild.textContent = ultimo.resposta;
  $("meta").textContent = ultimo.acao + (ultimo.intencao ? " · " + ultimo.intencao : "") +
    " · confiança " + ultimo.confianca.toFixed(2) +
    (ultimo.candidatas.length ? " · candidatas: " + ultimo.candidatas.map(c => c.intencao + " (" + c.pontos + ")").join(", ") : "");
  $("agulha").style.transform = "rotate(" + (-70 + ultimo.confianca * 140) + "deg)";
  $("robo").className = "robo" + (dados.conversa.escalonada ? " escalado"
    : (ultimo.acao === "responder" ? "" : " duvida"));
  $("carimbo").className = "carimbo" + (dados.conversa.escalonada ? " on" : "");
  desenharFita(turnos);
  $("entrada").value = "";
}
$("enviar").addEventListener("click", () => perguntar($("entrada").value));
$("entrada").addEventListener("keydown", (e) => { if(e.key === "Enter") perguntar($("entrada").value); });
$("sineta").addEventListener("click", () => perguntar("Quero falar com humano"));
$("sugestoes").innerHTML = sugestoes.map(s => '<button type="button">' + esc(s) + "</button>").join("");
[...$("sugestoes").children].forEach((b, i) => b.addEventListener("click", () => perguntar(sugestoes[i])));
desenharFita(DADOS.demo.turnos);
</script>
</body>
</html>
`;
}
