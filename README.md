# ARA 665 · Chatbot de Atendimento

![Demonstração do ARA 665: o robô de lata responde, duvida, não entende e carimba PASSADO PARA HUMANO](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo do ARA 665: robô de lata com medidor de confiança atrás do balcão">

> **O robô de lata atrás do balcão responde o que sabe — e sabe passar para humanos.**

Atendimento automático **local e privado**, sem IA e sem nuvem: um
motor de intenções por regras e palavras-chave com peso, rodando só
nesta máquina. Ele responde direto quando tem confiança, pergunta
para esclarecer quando duas intenções empatam, admite quando não
entende (fallback honesto) e **escalona para uma pessoa** — com
resumo da conversa e transcrição pronta — quando o cliente pede
humano, quando o assunto é sensível ou quando tropeça duas vezes
seguidas. É TypeScript no Node 22+, só com a biblioteca padrão e
**zero dependências**.

## O que ele faz

- **12 intenções padrão** prontas para uma lojinha: saudação,
  horário de funcionamento, preços/orçamento, entrega/frete, status
  do pedido, pagamento, troca/devolução, garantia/defeito,
  agendamento, endereço, falar com humano e despedida.
- **Gatilhos com peso**: frases fortes (“quanto custa”, “onde está
  meu pedido”) valem mais que palavras soltas. A normalização tira
  acentos e caixa, então “HORARIO” e “horário” casam igual.
- **Confiança pela disputa**: `confiança = melhor ÷ (melhor + segunda + 1)`.
  Acima do limiar (0,55) responde; empate apertado vira pergunta de
  esclarecimento (“você quer saber de entrega ou de preços?”) em vez
  de chute.
- **Fallback sem fingir**: mensagem sem gatilho recebe a lista do
  que ele sabe fazer e um pedido de reformulação. Resposta boa zera
  a contagem de tropeços.
- **Escalonamento com resumo**: pedido explícito de humano, assunto
  sensível (procon, cobrança indevida, fraude, golpe, vazamento de
  dados, advogado…) ou dois tropeços seguidos passam a conversa
  para uma pessoa, com motivo, intenções detectadas, última
  pergunta e transcrição completa. Depois disso, o robô só avisa
  que um humano já assumiu.
- **Segredos mascarados** em toda saída: e-mail, CPF, telefone,
  número de cartão e `token=…` viram `••••` na transcrição e no
  resumo. Nunca peça número de cartão ao cliente — a resposta de
  pagamento já avisa isso.
- **Suas próprias intenções**: um JSON com `intencoes` (id, nome,
  gatilhos com peso, resposta, `escalaSempre`), `limiarConfianca` e
  `falhasParaEscalar`, validado antes de usar — veja
  [`exemplo/intencoes.json`](exemplo/intencoes.json).
- **Estatísticas da conversa**: turnos, respondidas,
  esclarecimentos, fallbacks, escalonamentos e taxa de resolução
  do robô.

## A demonstração (offline, valores reais)

A demo roda uma **transcrição de teste** fixa (referência
2026-12-15, cliente fictícia Marina) que exercita todos os
desfechos. Nenhuma rede, nenhum dado real:

```console
$ ./bin/ara665 demo
ARA 665 · Chatbot de Atendimento — demonstração (offline, transcrição de teste)
Robô de lata atrás do balcão: responde o que sabe, passa o resto para humanos.
Data de referência: 2026-12-15 · cliente fictícia: Marina

[1] Cliente: Olá, bom dia!
    Robô (responder · saudacao · confiança 0.83): Olá, Marina! Sou o robozinho de lata do balcão. …
[2] Cliente: Qual o horário de funcionamento no sábado?
    Robô (responder · horario · confiança 0.86): Funcionamos de segunda a sábado, das 8h às 18h. …
[6] Cliente: E o preço da entrega?
    Robô (esclarecer · entrega · confiança 0.43): Você quer saber de entrega e frete ou de preços e orçamento? …
[8] Cliente: blorp zzz quixote
    Robô (fallback · confiança 0.00): Hmm, essa eu não entendi. …
[9] Cliente: asdf qwer zxcv
    Robô (escalar · confiança 0.00): Não consegui entender duas vezes seguidas — minha mola tem limite. …

Turnos: 10 · respondidas: 6 · esclarecimentos: 1 · fallbacks: 1 · escalonamentos: 1 · taxa de resolução do robô: 60%

Resumo entregue ao humano:
  motivo: 2 mensagens seguidas sem intenção reconhecida
  intenções detectadas: saudacao, horario, preco, pedido, garantia, entrega, pagamento
  última pergunta: asdf qwer zxcv
```

![Print da interface: robô de lata atrás do balcão, balão de fala e medidor de confiança](assets/print.png)

![Gráfico da demo: turnos por desfecho e confiança média](assets/grafico.svg)

O gráfico acima é gerado pelo próprio código (`./bin/ara665 grafico`)
a partir da demo, byte a byte determinístico — o `make check` e o CI
conferem com `diff`.

## Como rodar

Requer Node 22.18+ (type stripping nativo). Sem `npm install`:

```console
./bin/ara665 demo                                   # transcrição de teste offline
./bin/ara665 atender exemplo/conversa.json          # processa uma conversa (código 2 = escalonou)
./bin/ara665 atender conversa.json --config exemplo/intencoes.json --json
./bin/ara665 intencoes                              # catálogo de intenções e gatilhos
./bin/ara665 grafico                                # imprime o SVG do gráfico
./bin/ara665 serve                                  # robô web em http://127.0.0.1:6650/
make test                                           # testes
make check                                          # testes + gráfico com diff + demo + exemplo
```

Uma conversa é um JSON local: `{"mensagens": ["Olá", "Qual o
horário?"], "nome": "Marina"}` (ou uma lista pura de mensagens).

## A interface: robô de lata atrás do balcão

Em `http://127.0.0.1:6650/` mora o atendente: um **robô de
brinquedo de lata** — antena com bolinha vermelha, cabeça rebitada,
olhos de lâmpada que ficam âmbar na dúvida e vermelhos no
escalonamento, boca de grade, **medidor de confiança** no peito com
agulha que se move a cada resposta — atrás de um **balcão de
madeira** com sineta (toque para chamar humano), balão de fala,
carimbo **PASSADO PARA HUMANO** e a **fita de papel** da transcrição
ao lado. Pergunte no campo ou use as sugestões; cada resposta mostra
ação, intenção, confiança e as candidatas que disputaram.

## API JSON (só 127.0.0.1:6650)

| Rota | O que faz |
| --- | --- |
| `GET /api/health` | `{"ok":true,"agente":"ara665","porta":6650,…}` |
| `GET /api/demo` | a transcrição de teste completa em JSON |
| `POST /api/atender` | `{"mensagens":[…]}` (ou `{"mensagem":"…"}`), com `nome` e `configuracao` opcionais → conversa processada |

## Testes

25 testes (`node --test tests/*.test.ts`), 100% offline: núcleo
(normalização, confiança, empate→esclarecimento, fallback→
escalonamento, assunto sensível, máscara de segredos, configuração
própria validada), demo/gráfico determinísticos, servidor
(health/demo/POST/página) e CLI (demo, atender no exemplo,
intencoes, versão).

## Privacidade

Tudo roda **nesta máquina**: servidor só em `127.0.0.1:6650`, sem
CDN, sem telemetria, sem conta e sem mandar a conversa para nenhum
serviço. As respostas padrão são exemplos editáveis — troque horários,
endereço e políticas pelas suas via `--config`. Segredos que
aparecerem na conversa são mascarados em qualquer saída.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
