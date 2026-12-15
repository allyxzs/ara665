# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 665 Chatbot de Atendimento: atendimento
  automático que sabe passar para humanos, em TypeScript (Node 22+,
  só stdlib, zero dependências), local e privado.
- Motor de intenções por regras: 12 intenções padrão (saudação,
  horário, preços, entrega, pedido, pagamento, troca, garantia,
  agendamento, endereço, humano, despedida) com gatilhos pesados,
  normalização sem acentos e confiança pela disputa entre a melhor
  e a segunda melhor intenção.
- Empate vira pergunta de esclarecimento, mensagem sem gatilho vira
  fallback honesto e dois tropeços seguidos — ou pedido de humano,
  ou assunto sensível (procon, cobrança indevida, fraude…) —
  escalonam com resumo da conversa e transcrição com segredos
  mascarados (e-mail, CPF, telefone, cartão, token).
- Configuração própria de intenções em JSON validada
  (`--config`), CLI com `demo` (transcrição de teste determinística
  offline), `atender`, `intencoes`, `grafico`, `serve`,
  `--version` e `--help`.
- Interface-objeto: robô de brinquedo de lata atrás de balcão de
  madeira — antena, olhos de lâmpada que mudam com o estado, boca
  de grade, medidor de confiança no peito, sineta para chamar
  humano, carimbo de escalonamento e fita de papel da transcrição.
  Servidor só em `127.0.0.1:6650`, com API JSON (`/api/health`,
  `/api/demo`, `POST /api/atender`).
