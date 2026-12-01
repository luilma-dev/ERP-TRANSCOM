# Levantamento — Financeiro

Versão 0.1 | 27/11/2026

## 1. Processo atual (AS-IS)
1. Gestora realiza pagamentos e obtém extratos, recibos e comprovantes; documentos são impressos.
2. Equipe registra informações na Omie. Contas podem ser cadastradas antes do pagamento.
3. Informações da Omie são transcritas para planilha de contas a pagar por quinzena.
4. Registros são lançados no sistema próprio, normalmente após pagamento, segundo relato. Na planilha, verde indica registro transferido para o legado.
5. Fechamentos apoiam o balanço patrimonial anual; a contabilidade depende do relatório anual de pagamentos da Omie.

O legado já gera despesas automaticamente a partir de manutenção, abastecimento, financiamento e tarifas. O problema confirmado é que os relatórios misturam essas despesas com outras e dificultam a separação de boletos e origens. O caminho exato de tarifas (descarga, chapa, pernoite) na Omie ainda não foi esclarecido; o usuário corrigiu o relato inicial e confirmou que também são registradas nela.

## 2. Omie — uso confirmado e telas observadas
**Finanças:** Contas a Pagar; nova conta pela opção Inserção Manual. Outras funções aparecem no menu, mas o usuário afirma utilizar apenas Contas a Pagar nessa área.
**Compras:** Compras a Receber / Faturado pelo Fornecedor. A tela de faturados exibe situação, operação (NF-e), emitente, valor total, categoria, projeto, identificador fiscal do emitente e inclusão. O Agente da NF-e aparece ativo com indicação de nota recebida recentemente. Não foi confirmado se notas são importadas por e-mail, vinculadas automaticamente ou conferidas manualmente.

Campos visíveis no formulário de contas a pagar: favorecido/fornecedor, vencimento, valor da conta, parcela, categoria, previsão de pagamento, conta corrente, nota fiscal, data de emissão, data de registro, projeto e observações. Abas visíveis: detalhes, impostos retidos, departamentos, repetição, pagamentos, integração bancária e CNAB, diversos. Uso de cada aba pendente.

Na listagem aparecem situação (inclusive pago e cancelado), parcela, fornecedor, vencimento, projeto, valor da conta, último pagamento, conta, previsão de pagamento, valor pago e data de emissão (coluna parcialmente visível). O campo projeto contém identificações aparentemente correspondentes a veículos; confirmar outras utilizações.

## 3. Sistema interno — funções existentes
| Menu | Funções observadas |
|---|---|
| Dashboard | Resumo de despesas; faturamento por veículo; faturamento x despesa |
| Cadastros | Veículos, funcionários, parceiros, clientes |
| Logística | Rotas/viagens, tarifas, abastecimento, manutenção, tacógrafo, teste de fumaça |
| Financeiro | Crédito posto combustível, financiamento, licenciamento, seguro, despesas, faturamento |
| Relatórios | Disponibilidade, faturamento, abastecimento, despesas |
| Segurança | Perfis – usuários, auditoria |

Formulário de despesas: vencimento, valor, parcela, descrição, status pago, forma de pagamento, desconto, juros, multa, data de pagamento e valor pago. O seletor de forma mistura dinheiro em espécie e contas bancárias. Não há campo visível de categoria, fornecedor, veículo ou comprovante nesse formulário. Não inferir que tais informações inexistem no restante do sistema.

Listagem: vencimento, valor, parcela, descrição, status, dias para vencer, valor pago, data de pagamento, forma de pagamento e ações. Há filtro rápido e ação de impressão visíveis. Descrições de abastecimento/manutenção incluem veículo, parceiro e detalhes; algumas são geradas pelos módulos de origem. O dashboard mostra despesas vencidas/a vencer e pagas, apesar do relato de cadastro geralmente posterior ao pagamento; investigar origem dessas obrigações abertas, sem assumir inconsistência dos dados.

## 4. Planilha de despesas e faturamento
A planilha quinzenal exibida contém VENC, VALOR, PARC, DESC, BANCO e OBSERVAÇÃO. Há abas para primeira e segunda quinzena e registros de parcelas e despesas fixas. Observações podem indicar a data de pagamento. O relatório novo deverá permitir reproduzir o controle por período sem transcrição.

Faturamento de Aurora, Seara e BRF: a empresa possui planilhas próprias e os clientes possuem suas planilhas. Quando há divergências, a equipe solicita correção por e-mail. Campos, periodicidade e regras de cobrança ainda não fornecidos.

## 5. Processo futuro sugerido (TO-BE)
Compra ou obrigação → registro único → parcelas (quando houver) → pagamento realizado fora do ERP → baixa e comprovante → conferência → relatórios. Permitir registro direto de despesa já paga. Despesas vindas de outros módulos utilizam a mesma base financeira, com origem e referência ao registro gerador. Não confundir compra, nota, obrigação e pagamento: são informações relacionadas, não necessariamente o mesmo evento.

## 6. Modelo conceitual preliminar (não é esquema definitivo)
| Entidade | Informações candidatas |
|---|---|
| Fornecedor/favorecido | Identificador, nome, identificador fiscal quando necessário |
| Categoria | Nome, classificação, estado ativo; lista real pendente |
| Conta financeira | Banco/caixa, identificação interna, situação |
| Veículo | Identificador, placa; cadastro detalhado posterior |
| Compra/documento | Fornecedor, emissão, referência fiscal, itens se necessários |
| Obrigação/despesa | Origem, referência de origem, fornecedor, categoria, descrição, valor, datas, vínculo opcional com compra/veículo |
| Parcela | Obrigação, número, total de parcelas, valor, vencimento, previsão |
| Pagamento | Data, valor, conta, meio, juros, multa, desconto, comprovante; alocação por parcela a definir |
| Auditoria | Usuário, ação, data, registro e alterações |

Relações sugeridas: uma obrigação possui uma ou mais parcelas; uma parcela pode ter baixas (cardinalidade final pendente). Uma compra/documento pode se relacionar com obrigações; não assumir relação 1:1. Dados de origem devem ser preservados na migração. Rateios, centros de custo e vínculos múltiplos com veículos dependem de validação.

## 7. Filtros e relatórios
Confirmado: origem e meio de pagamento. Propostos: vencimento ou pagamento (escolha explícita), mês/quinzena, conta bancária, fornecedor, categoria, veículo, status, parcelas e recorrência. Relatórios devem mostrar período, critérios, totais e data de geração; valores cancelados e pagamentos parciais precisam de tratamento validado. Não confundir total de obrigações com total efetivamente pago. O relatório anual é requisito de transição, mas o modelo contábil ainda não foi recebido.
