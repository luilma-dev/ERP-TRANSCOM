# Consolidação e pendências de levantamento

Versão 0.3 | Levantamento dos Blocos 1 a 4 consolidado em 28/11/2026.

## Requisitos confirmados pela TRANSCOM
- Base única para despesas/contas a pagar com controle antes e depois do pagamento.
- Separação entre **conta financeira** (múltiplas contas por banco: Banco do Brasil, Bradesco, Itaú, Itaú Unibanco e Caixa — dinheiro em espécie) e **meio de pagamento** (`Boleto`, `Pix`, `Transferência bancária`, `Débito automático`, `Cartão de crédito`, `Cartão de débito`, `Dinheiro em espécie`).
- Identificação independente da origem (`Lançamento manual`, `Compras`, `Tarifas`, `Abastecimento`, `Manutenção`, `Financiamento`, `Seguro`, `Licenciamento`), preservando integração automática futura sem misturar origens nos relatórios.
- Visão quinzenal (1ª: dias 1–15; 2ª: dia 16–último dia do mês), filtros combináveis (separando boletos/manuais de tarifas/abastecimento/manutenção) e substituição da transcrição manual em planilha.
- Manutenção da Omie em paralelo até validação e aceite do relatório anual de pagamentos exigido pela contabilidade.

## Decisões técnicas estabelecidas
- Cadastro dinâmico de categorias e subcategorias (sem categorias fixas em código).
- Precisão decimal fixa / centavos inteiros para valores monetários; nunca ponto flutuante binário.
- Operações financeiras críticas (cadastro com parcelas, baixas, estornos, cancelamentos) em transação atômica no PostgreSQL com proteção contra concorrência e idempotência.
- Permissões granulares verificadas estritamente no backend; auditoria de operações críticas.
- Comprovantes digitais armazenados em storage privado com controle de acesso e formatos iniciais `PDF`, `JPG`, `JPEG` e `PNG`.
- Exportação `.xlsx` e `.pdf` com seleção de colunas, filtros aplicados explícitos, separação de obrigações vs. pagamentos efetivados e ausência de duplicidade.

## Regras preliminares (validar com empresa, financeiro e contabilidade)
- [ ] **Lista oficial de categorias:** receber classificação atualizada pela empresa (houve alteração recente).
- [ ] **Obrigatoriedade e rateio (Bloco 1):** validar com a empresa obrigatoriedade de fornecedor e categoria no lançamento manual, veículo opcional e eventual necessidade futura de rateio entre vários veículos.
- [ ] **Parcelamento e recorrências (Bloco 2):** validar com a funcionária do financeiro arredondamento na última parcela, intervalos personalizados, alteração auditada em aberto e distinção entre recorrência fixa e variável.
- [ ] **Datas e exigências fiscais (Bloco 2):** validar com a contabilidade obrigatoriedade futura de data de emissão, competência e documentos fiscais.
- [ ] **Baixas, parciais, estornos e comprovantes (Bloco 3):** validar na prática com a Omie/financeiro e contabilidade o comportamento de pagamentos parciais, baixa em lote, juros/multa/desconto, cancelamento de saldo restante, estorno auditado, devoluções futuras e comprovante opcional anexável depois.
- [ ] **Perfis e permissões financeiras (Bloco 4):** na etapa atual de implantação, tudo permanece acessível na conta `ADM` por decisão prática do responsável; antes da entrada em produção definitiva, validar matriz por setor (`Financeiro operacional`, `Gestora/Gerência`, `Administração`, `Monitoramento`, `Contabilidade`) e uso de contas nominais.

## Materiais e levantamentos pendentes
- [ ] Relatório anual de pagamentos utilizado pela contabilidade (modelo da Omie) — bloqueia desligamento da Omie.
- [ ] Mapeamento de Compras a Receber, Faturado pelo Fornecedor e Agente da NF-e.
- [ ] Planilha/regras de faturamento de Aurora, Seara ou BRF.
- [ ] Exemplos anonimizados de extrato, comprovante, nota fiscal e modelo completo da planilha quinzenal, se necessários.
- [ ] Validar política de backup, retenção documental, plano de migração/reconciliação histórica e revisão contábil antes de substituir a Omie.

## Fora do escopo inicial
Gestão de compras, recebimento/integração de NF-e, conferência de faturamento (Aurora, Seara, BRF), conciliação bancária e extratos, integrações com plataformas externas/bancos, logística/monitoramento, gestão de frota/manutenção, RH, migração definitiva dos registros históricos e substituição definitiva do relatório anual contábil antes da validação oficial.

## Evidências utilizadas
| Referência | Material | Contribuição |
|---|---|---|
| E01 | Entrevista financeira, 27/11 | Uso real da Omie, faturamento, contabilidade e prioridades |
| E02 | Print da planilha quinzenal, 25/11 | Campos, períodos, parcelas, controle visual |
| E03 | Prints Omie, 27/11 | Menu financeiro, compras, faturado fornecedor, listagem e formulário de conta a pagar |
| E04 | Prints do menu/dashboard legado, 27/11 | Inventário das funções existentes |
| E05 | Prints de despesas do legado, 27/11 | Campos, listagem e formas/contas de pagamento |
| E06 | Confirmações do usuário (Blocos 1–4), 27–28/11 | Separação conta/meio, origens, fluxos preliminares de despesas/baixas/relatórios e corte de escopo |

Documentos e imagens confidenciais não estão anexados. As evidências foram extraídas apenas do material e relatos disponíveis; não houve acesso direto aos sistemas, banco de dados ou relatórios completos.
