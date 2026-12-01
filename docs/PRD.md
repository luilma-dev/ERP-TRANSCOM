# PRD — Requisitos do produto

Versão 0.3 | Consolidado após levantamento dos Blocos 1 a 4

## Visão e usuários
O ERP deverá oferecer uma base única para despesas financeiras e operacionais. Perfis candidatos identificados: **Financeiro operacional**, **Gestora / Gerência**, **Administração do sistema** e, futuramente, **Monitoramento** e **Contabilidade**. As permissões são granulares, configuráveis e verificadas no servidor.

## Classificação das definições
- **Confirmados pela TRANSCOM:** necessidade de unificar despesas sem duplicar digitação, separação entre conta financeira e meio de pagamento, filtros independentes por origem (`Lançamento manual`, `Compras`, `Tarifas`, `Abastecimento`, `Manutenção`, `Financiamento`, `Seguro`, `Licenciamento`) e meio, preservação da integração com módulos operacionais, visão quinzenal substituindo a planilha manual e manutenção temporária da Omie até validação do relatório anual contábil.
- **Decisões técnicas estabelecidas:** cadastro dinâmico de categorias e subcategorias (sem lista fixa em código), múltiplas contas por banco, precisão decimal fixa/centavos inteiros, transações atômicas com bloqueio contra concorrência na baixa, storage privado para comprovantes, exportações em `.xlsx` e `.pdf` com seleção de colunas e permissões verificadas no backend.
- **Regras preliminares (aguardando validação com a empresa/financeiro/contabilidade):** obrigatoriedade de campos no lançamento manual, eventual rateio futuro entre veículos, arredondamento de parcelamento na última parcela, regras detalhadas de recorrências fixas/variáveis, pagamentos parciais/em lote, estorno auditado, cancelamento de saldo restante, devoluções e desenho final de permissões.

## Escopo funcional priorizado
| ID | Requisito | Estado |
|---|---|---|
| RF01 | Cadastrar e consultar despesas em fluxo único (em aberto, pagas ou com entrada paga) | Confirmado: necessidade; fluxo detalhado preliminar |
| RF02 | Controlar contas a pagar antes e depois do pagamento | Confirmado pela TRANSCOM |
| RF03 | Registrar descrição, fornecedor, categoria, datas, valor, parcela, veículo opcional e complementos | Confirmado no núcleo; obrigatoriedade preliminar a validar |
| RF04 | Receber despesas automaticamente de manutenção, abastecimento, financiamento, tarifas, seguro, licenciamento e compras | Confirmado preservar integração futura (módulos fora desta etapa) |
| RF05 | Filtrar por período/quinzena, data-base, origem, meio de pagamento (previsto vs. efetivo), conta, categoria, veículo e avançados | Confirmado no núcleo; filtros avançados estabelecidos |
| RF06 | Gerar relatórios de obrigações/parcelas e pagamentos efetivados com filtros combinados e exportar `.xlsx` e `.pdf` | Decisão estabelecida para primeira entrega |
| RF07 | Controlar parcelamentos (inclusive personalizados) e regras separadas de despesas fixas/recorrentes variáveis | Necessidade confirmada; regras detalhadas preliminares |
| RF08 | Registrar baixas individuais, parciais e em lote, juros, multa, desconto, estornos auditados, cancelamentos e comprovantes | Necessidade confirmada; regras operacionais preliminares |
| RF09 | Gerar visão quinzenal (1ª: dias 1–15; 2ª: dia 16–fim do mês) sem redigitar registros | Confirmado para substituir planilha manual |
| RF10 | Gerenciar fornecedores, categorias/subcategorias dinâmicas, contas financeiras múltiplas por banco, meios e veículos básicos | Confirmado/estabelecido; lista oficial de categorias pendente |
| RF11 | Compras a receber e notas faturadas pelo fornecedor | Fora da entrega inicial; levantamento detalhado pendente |
| RF12 | Relatório anual de pagamentos para a contabilidade | Confirmado necessário antes de desligar Omie; leiaute oficial pendente |
| RF13 | Conferir faturamento de Aurora, Seara e BRF | Fora da entrega inicial; solução futura a definir |
| RF14 | Consultar e importar extratos para conciliação bancária | Fora da entrega inicial |
| RF15 | Administrar usuários, perfis, permissões granulares e auditoria | Base implementada; permissões financeiras preliminares |

## Escopo da primeira entrega funcional (MVP Financeiro)
- **Incluído:** cadastros base (fornecedores/favorecidos, categorias e subcategorias dinâmicas, contas financeiras múltiplas por banco, meios de pagamento e veículos básicos), despesas e contas a pagar em fluxo único, parcelamentos, despesas fixas/recorrentes (regras preliminares), baixas integrais/parciais/em lote, juros/multas/descontos, estornos e cancelamentos auditados, comprovantes digitais (`PDF`, `JPG`, `JPEG`, `PNG`), visão quinzenal, filtros combináveis e avançados, relatórios (obrigações/parcelas e pagamentos efetivados) com exportação `.xlsx`/`.pdf` e seleção de colunas, além de permissões granulares e auditoria.
- **Preparado para extensão sem reconstrução:** contrato futuro para origens operacionais (`Compras`, `Tarifas`, `Abastecimento`, `Manutenção`, `Financiamento`, `Seguro`, `Licenciamento`), eventual rateio entre múltiplos veículos e obrigatoriedade futura de comprovante por categoria/tipo.

## Fora do escopo inicial
Gestão de compras, recebimento e integração de NF-e, faturamento e conferência de receitas (Aurora, Seara, BRF), conciliação bancária e extratos, integrações com plataformas externas/bancos, logística e monitoramento, gestão de frota e manutenção, recursos humanos, migração definitiva dos registros históricos e relatórios contábeis específicos ainda não validados (incluindo substituição definitiva do relatório anual da Omie).

## Requisitos não funcionais propostos
- Interface simples, pesquisa, ordenação e filtros combináveis; acessível por navegador.
- Segurança: permissões por função, autenticação, proteção de dados e trilha de alterações financeiras.
- Integridade: transações, restrições de unicidade, valores exatos e integridade referencial.
- Continuidade: backup automatizado e restauração testada; metas de disponibilidade e recuperação pendentes.
- Exportação, portabilidade e migração com reconciliação de totais; retenção documental a validar.

## Indicadores de sucesso propostos
Tempo médio para lançar uma despesa; número de digitações por despesa (meta proposta: uma); tempo de preparação dos relatórios; divergências entre extratos, sistema e relatórios; quantidade de duplicidades. Medir linha de base antes de estabelecer metas numéricas definitivas.
