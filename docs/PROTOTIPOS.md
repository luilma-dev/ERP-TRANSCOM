# Prototipagem de interfaces — wireframes 0.2

Escopo: protótipos de baixa fidelidade para validar o fluxo de despesas, não cópia visual da Omie ou do sistema legado. Dados fictícios. Nenhuma ação realiza pagamento ou grava dados reais.

## P01 — Despesas / contas a pagar
```
TRANSCOM    Financeiro / Despesas                         [Nova despesa]
┌──────────────┬─────────────────────────────────────────────────────┐
│ Financeiro   │ Despesas                                            │
│ > Despesas   │ Período [1ª quinzena (1-15) | 2ª (16-fim) | Mês...] │
│   Recorrênc. │ Data-base [Vencimento ▾] Status [Todos ▾]           │
│   Relatórios │ Categoria [Todas ▾] Origem [Todas ▾] Meio [Todos ▾] │
│ Cadastros    │ [+ Filtros avançados]: Conta, Fornecedor, Veículo,  │
│ Administração│   Comprov. pendente, Recorr., Parcel., Valor, Autor │
│              │ Pesquisa (desc, fornec, placa, doc)... [Exportar]   │
│              │ Venc. | Descrição | Origem | Parc. | Status | Valor  │
│              │ ...                                                 │
│              │ Totais: Original | Pago | Em aberto        Página 1 │
└──────────────┴─────────────────────────────────────────────────────┘
```
RF01, RF02, RF05, RF06, RF09. Data-base explícita (`vencimento`, `pagamento`, `previsão`, `emissão`, `competência`); separa conta/meio previstos dos efetivos. Selecionar linha abre detalhes/baixa em lote; relatório usa os mesmos critérios combináveis.

## P02 — Nova despesa
```
Financeiro / Nova despesa
Principais: [Descrição....................................]
[Fornecedor] [Categoria] [Veículo (opcional)]
[Valor] [Vencimento] [Condição: À vista / Parcelado]
Prévia parcelas: [ ] Paga | Nº | Vencimento editável | Valor editável
(Parcelas selecionadas abrem campos de baixa: Data, Valor, Conta, Meio)
Complementares (recolhível): [Emissão] [Previsão pagto] [Nº NF]
[Nº boleto/referência] [Observações] [Anexos]
                                          [Cancelar] [Salvar]
```
RF01–03, RF07. Fluxo único cobre em aberto, já paga ou entrada paga + parcelas em aberto. Arredondamento na última parcela e intervalos personalizados. Registro e usuário são automáticos; emissão e documentos fiscais opcionais até validação contábil. Origem manual fixa nessa tela; operações futuras fornecem origem via contrato.

## P03 — Detalhe / registrar baixa
```
Despesa #EX-001 — Compra de pneus                   [Registrar baixa]
Fornecedor | Categoria | Veículo | Origem | Histórico
Total contratado | Principal liquidado | Saldo em aberto | Pago acumulado
Parcelas: Nº | Vencimento | Original | Liquidado | Saldo | Status
Baixa (1 ou mais parcelas): [Parcela(s)] [Data] [Conta] [Meio efetivo]
[Principal] [Juros] [Multa] [Desconto] [Líquido calculado]
[Anexar comprovantes (opcional; PDF/JPG/PNG)] [Observação] [Confirmar]
(Baixas realizadas: anexar/baixar comprovante depois | filtro pendentes | [Estornar])
```
RF08, RF15. Botão registra pagamento externo; não inicia transferência. Suporta pagamento parcial, múltiplos pagamentos por parcela, baixa em lote, estorno auditado com motivo e cancelamento autorizado de saldo em aberto; regras finais pendentes de validação com o financeiro.

## P04 — Relatórios
```
Relatório de despesas
Tipo: [Obrigações e parcelas | Pagamentos efetivados]
Data-base: [Vencimento / Pagamento / Previsão / Emissão / Competência]
[Período/Quinzena] [Origem] [Categoria] [Meio prev./efetivo] [Banco]
[Avançados: Fornecedor, Veículo, Comprovante, Recorr., Parcel., Faixa]
[Colunas selecionáveis ▾]                                 [Aplicar]
Prévia: empresa, critérios, contagem e totalizadores distintos
Tabela                                              [.xlsx] [.pdf]
```
RF05, RF06, RF09, RF12. Cabeçalho completo com usuário e geração; totalizadores distintos (`original`, `liquidado`, `efetivamente pago`, `aberto`, `juros`, `multa`, `desconto`, `cancelado`) sem duplicação. O relatório anual definitivo da contabilidade segue pendente até envio do modelo oficial.

## P05 — Compras e notas recebidas (esboço, não aprovado)
Lista com fornecedor, número de documento, emissão, valor, situação e vínculo com obrigação existente. Abrir detalhes para conferir e vincular; criação de conta a partir de nota precisa prevenção de duplicidade. Não implementar até mapear Agente NF-e, Compras a Receber e Faturado pelo Fornecedor.

## Validação com a funcionária
Usando dados fictícios, pedir que cadastre despesa parcelada, registre uma já paga, encontre boletos sem tarifas automáticas e reproduza a visão quinzenal. Observar tempo, dúvidas, filtros necessários e informações faltantes.

## Ideias preservadas da demonstração financeira

- Usar a mesma listagem para despesas e contas a pagar, com busca, filtros combináveis, contagem e total do recorte. Distinguir origem, meio previsto, meio efetivo e data-base conforme P01.
- Exibir a prévia das parcelas antes de salvar, com valores e vencimentos revisáveis. A geração de vencimentos e a distribuição dos valores dependem das regras validadas pelo financeiro.
- Reaproveitar os filtros da consulta na prévia do relatório e na exportação. Mostrar os critérios aplicados, o período, a granularidade e os totais. O formato final de exportação segue o levantamento.

A direção visual para a implementação está no [sistema de design](DESIGN_SYSTEM.md).
