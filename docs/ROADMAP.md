# Roadmap inicial

Versão 0.1 | Sequência proposta, sem prazos ou orçamento aprovados.

| Fase | Entrega | Condição de avanço |
|---|---|---|
| 0 | Consolidar requisitos e evidências | Validar escopo inicial com financeiro/gestão |
| 1 | Arquitetura e modelo de dados | Aprovar stack, permissões, segurança e entidades |
| 2 | Protótipo de despesas e contas a pagar | Funcionária consegue reproduzir rotina com dados fictícios |
| 3 | Implementação financeira básica | Cadastro, baixa, filtros e parcelas testados |
| 4 | Relatórios e controles | Relatório quinzenal conferido; relatório anual definido com contabilidade |
| 5 | Compras, NF-e e faturamento | Processos e integrações documentados e aprovados |
| 6 | Integração operacional e migração | Levantamento posterior; importação testada e reconciliada |
| 7 | Piloto e transição | Uso paralelo, aceite da gestão/financeiro/contabilidade, backup e plano de reversão |

## Cenários de aceite iniciais (propostos)
- Cadastrar obrigação em aberto e efetuar baixa sem recadastrar a despesa.
- Registrar despesa já paga com dados da baixa.
- Cadastrar compra parcelada; conferir soma das parcelas, vencimentos e ajustes.
- Receber duas vezes o mesmo evento de origem e manter apenas uma obrigação correspondente.
- Filtrar boleto, depois combinar origem manual e período; conferir registros e total exportado.
- Separar data de vencimento da data de pagamento e testar despesas canceladas e parcialmente pagas conforme regras validadas.
- Conferir relatório quinzenal contra registros de referência e preservar identificação de origem.
- Conferir relatório anual de pagamentos com o modelo usado pela contabilidade.
- Verificar que usuário sem permissão não altera registros financeiros e que alterações autorizadas são auditadas.

## Transição segura
Inventariar exportações e históricos; manter cópia íntegra de origem; mapear categorias, fornecedores e contas; importar em ambiente de teste; reconciliar quantidades, totais, saldos, parcelas e documentos. Utilizar em paralelo por pelo menos um fechamento como proposta inicial, estendendo se houver divergências. Não desligar a Omie ou o legado antes de validar dependências fiscais, contábeis e operacionais e assegurar acesso aos documentos históricos. O relatório de pagamentos não substitui a escrituração ou o balanço patrimonial.

## Atualização 0.3 — Consolidação e plano incremental do Financeiro
Base fundacional de autenticação, sessões, usuários, perfis e auditoria implementada e validada localmente. Levantamento preliminar concluído nos Blocos 1 a 4, separando requisitos confirmados, decisões técnicas, regras preliminares pendentes de validação com financeiro/contabilidade e escopo fora desta entrega.

### Etapas incrementais do MVP Financeiro
1. **Etapa F1 — Cadastros base e permissões financeiras granulares:** fornecedores/favorecidos, cadastro dinâmico de categorias e subcategorias (criar/editar/inativar), contas financeiras múltiplas por banco + caixa, meios de pagamento independentes, cadastro básico de veículos e catálogo de permissões no backend *(mantendo acesso completo na conta `Administrador do sistema` nesta etapa por decisão prática do responsável, com controle granular disponível para uso multiusuário futuro)*.
2. **Etapa F2 — Despesas, parcelas e fluxo único:** formulário principal + complementares, criação atômica em aberto/já paga/entrada+parcelas, prévia editável de parcelas (mensal e intervalos personalizados, arredondamento na última parcela), edição auditada de parcelas em aberto e consulta consolidada.
3. **Etapa F3 — Despesas fixas e recorrentes:** cadastro de regras fixas e variáveis (pausar/encerrar), geração automática programada e disparo manual idempotente por ocorrência sem duplicação, conferência de previsão antes da baixa.
4. **Etapa F4 — Baixas, parciais, lote, estorno, cancelamento e comprovantes:** baixa individual e em lote com `payments` + `payment_allocations` (decimal fixo, `principal + juros + multa - desconto`), controle de concorrência, estorno auditado preservando histórico, cancelamento autorizado de saldo em aberto e anexos privados (`PDF/JPG/JPEG/PNG`, opcionais na baixa, anexáveis depois e filtro de pendentes).
5. **Etapa F5 — Visão quinzenal, filtros avançados e relatórios (`.xlsx`/`.pdf`):** visão da 1ª (1–15) e 2ª (16–fim) quinzena, escolha de data-base, filtros principais + avançados combináveis, pesquisa, distinção previsto vs. efetivo, relatórios de obrigações/parcelas e pagamentos efetivados com seleção de colunas e totalizadores sem duplicidade *(relatório anual contábil preliminar até validação do modelo da Omie)*.

Cada etapa só avança com critérios de aceitação verificados via testes automatizados (unitários/domínio em decimal fixo, testes de integração/concorrência na API e E2E com dados fictícios) e revisão das regras preliminares com o responsável e o financeiro da TRANSCOM.
