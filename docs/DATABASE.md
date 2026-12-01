# Modelagem relacional — versão 0.2 (proposta)

## Princípio
Uma obrigação representa o compromisso financeiro; suas parcelas são as unidades a pagar. Pagamento é evento distinto e pode ser alocado a parcelas. Compras e NF-e não são automaticamente novas dívidas. O desenho é lógico, não uma migration pronta, e não cobre RH, monitoramento, faturamento ou escrituração contábil nesta etapa.

```mermaid
erDiagram
 SUPPLIER ||--o{ OBLIGATION : favorecido
 CATEGORY ||--o{ OBLIGATION : classifica
 VEHICLE o|--o{ OBLIGATION : vincula
 SOURCE_EVENT o|--o| OBLIGATION : origina
 OBLIGATION ||--|{ INSTALLMENT : divide
 INSTALLMENT ||--o{ PAYMENT_ALLOCATION : recebe
 PAYMENT ||--|{ PAYMENT_ALLOCATION : distribui
 ACCOUNT o|--o{ PAYMENT : liquida
 PAYMENT ||--o{ PAYMENT_ATTACHMENT : comprova
 ATTACHMENT ||--o{ PAYMENT_ATTACHMENT : referencia
 USER ||--o{ AUDIT_EVENT : registra
 USER ||--o{ USER_ROLE : possui
 ROLE ||--o{ USER_ROLE : atribui
```

## Dicionário lógico
PK = chave primária; FK = chave estrangeira; UQ = unicidade. IDs UUID, datas DATE, timestamps TIMESTAMPTZ, valores NUMERIC(16,2). Nulabilidade e obrigatoriedade devem ser validadas no cadastro real. BRL inicialmente.

| Tabela | Campos principais | Restrições / observações |
|---|---|---|
| users | id, login, password_hash ou subject de provedor, active, created_at | login UQ; nunca armazenar senha em claro |
| roles | id, name | name UQ |
| user_roles | user_id, role_id | PK composta; permissões por ação no servidor |
| suppliers | id, display_name, legal_name?, tax_id?, active | identificação fiscal opcional conforme fluxo; não presumir único por nome |
| categories | id, name, parent_id?, active | cadastro dinâmico de categorias e subcategorias (criar/editar/inativar); lista oficial pendente; não excluir histórico |
| vehicles | id, plate, active | placa normalizada; histórico de alteração a validar |
| accounts | id, label, kind, bank_name?, active | kind banco/caixa; permite múltiplas contas do mesmo banco; dados bancários mínimos; sem segredos |
| source_events | id, source_system, origin_type, source_id, event_id, received_at | UQ(source_system,event_id); UQ(source_system,origin_type,source_id) para identidade de origem, conforme contrato |
| obligations | id, supplier_id?, category_id?, vehicle_id?, source_event_id?, recurrence_rule_id?, recurrence_period?, origin_type, description, total_amount, competence_date?, issue_date?, registered_at, invoice_reference?, document_reference?, notes?, needs_review, cancellation_at?, version, created_by | origin_type preliminar: `MANUAL`, `COMPRAS`, `TARIFAS`, `ABASTECIMENTO`, `MANUTENCAO`, `FINANCIAMENTO`, `SEGURO`, `LICENCIAMENTO`; UQ(recurrence_rule_id, recurrence_period) evita ocorrência duplicada; proposta preliminar: fornecedor e categoria obrigatórios no manual, veículo opcional, emissão e NF opcionais até validação contábil |
| recurrence_rules | id, description, supplier_id, category_id, vehicle_id?, expected_account_id?, expected_amount, value_kind, frequency, due_day, start_date, end_date?, status, created_by | value_kind: fixo ou variável (variável gera previsão a conferir); status: ativa, pausada, encerrada; geração automática programada e disparo manual |
| installments | id, obligation_id, number, amount, due_date, expected_payment_date?, expected_method?, expected_account_id?, cancelled_at? | UQ(obligation_id,number); número positivo; soma = total contratado (arredondamento na última); ajustes em aberto auditados; pagas imutáveis diretamente |
| payments | id, account_id?, method, payment_date, paid_amount, reference?, created_by, created_at, reversed_at?, idempotency_key | método real independente da conta (`Boleto`, `Pix`, `Transferência bancária`, `Débito automático`, `Cartão de crédito`, `Cartão de débito`, `Dinheiro em espécie`); UQ(idempotency_key); permite 1 pagamento para N parcelas (baixa em lote) e múltiplos pagamentos para 1 parcela; pagamentos em dinheiro podem usar conta caixa |
| payment_allocations | id, payment_id, installment_id, principal, interest, fine, discount, net_amount | UQ(payment_id,installment_id); não negativos; net = principal + juros + multa − desconto; soma net = paid_amount; distingue pagamento bancário da alocação por parcela |
| payment_reversals | id, payment_id, reversed_amount, reason, created_by, created_at | proposta preliminar de estorno auditado (não exclui o pagamento original; restaura saldo da parcela sem significar devolução bancária) |
| attachments | id, object_key, file_name, content_type, size_bytes, sha256, uploaded_by, created_at, deleted_at?, deleted_by?, delete_reason? | object_key UQ; formatos iniciais PDF/JPG/JPEG/PNG; storage privado; dados binários fora do banco; preserva histórico em remoção/substituição |
| payment_attachments | payment_id, attachment_id, removed_at?, removed_by?, remove_reason? | PK composta; múltiplos comprovantes por pagamento; histórico preservado; futura obrigatoriedade por categoria/tipo |
| audit_events | id, actor_id?, action, entity_type, entity_id, timestamp, reason?, change_summary | append-only para aplicação; não registrar segredos ou conteúdo integral de documentos |
| import_batches | id, source_system, file_hash, state, created_by, created_at | histórico de migração/importação |
| legacy_links | id, source_system, source_table, source_key, entity_type, entity_id, batch_id | UQ(source_system,source_table,source_key); mapeamento e revisão |

## Regras de integridade e estados
- Criar obrigação e parcelas em transação. Soma dos valores das parcelas igual ao principal contratado; validação transacional e teste de concorrência. Número de parcelas derivado da quantidade de registros. Valores e vencimentos editáveis dentro das regras aprovadas.
- Bloquear alocação superior ao saldo da parcela por bloqueio transacional/controle de concorrência. Validar soma das alocações igual ao pagamento. Não usar ponto flutuante binário. Desconto não pode produzir valor líquido negativo. Multas, juros e descontos afetam caixa, não duplicam principal.
- Estado derivado da parcela: aberta (principal restante integral), parcialmente paga, paga (saldo zero) ou cancelada (fluxo restrito). Atraso calculado quando saldo positivo e vencimento anterior à data de referência. Cancelamento de parcela paga e estornos exigem fluxo de ajuste ainda não aprovado; não implementar até validar.
- Baixa efetiva e conciliação são diferentes; conciliação bancária está fora da primeira entrega. Eventual tabela de extratos e conciliações exige novo desenho.
- Anexos à obrigação, retenção, rateios por veículo/departamento, recorrências e vínculo compra/NF-e: extensões pendentes. Recorrência deve ser uma regra independente que cria novas obrigações, não uma parcela infinita.
- Sem exclusão em cascata de pagamentos ou registros financeiros liquidados. Controle de versão para alterações concorrentes. Chaves de idempotência e referências legadas evitam repetição; identidade não se baseia em texto livre.

## Consultas e índices
Índices candidatos: installments(due_date, obligation_id), payments(payment_date, method, account_id), obligations(origin_type, category_id), obligations(vehicle_id), obligations(supplier_id), obligations(created_by), obligations(competence_date), obligations(recurrence_rule_id), payment_allocations(installment_id), audit_events(entity_type,entity_id,timestamp). Validar planos com volume de teste.
- Data-base explícita (`due_date`, `payment_date`, `expected_payment_date`, `issue_date`, `competence_date`).
- Filtro previsto usa `installment.expected_method` e `installment.expected_account_id`; efetivo usa `payment.method` e `payment.account_id`.
- Filtros combináveis adicionais: `recurrence_rule_id` (recorrentes), quantidade de parcelas > 1 (parceladas), faixa de valores, `created_by` e comprovante pendente (`payment` não estornado sem anexo ativo).
- Relatórios separam visão de **obrigações/parcelas** vs. **pagamentos efetivados** sem somar a obrigação inteira repetidamente por alocação. Rateio futuro por múltiplos veículos poderá adicionar tabela associativa `obligation_vehicle_allocations` sem alterar o núcleo atual.

## Exemplo fictício
Compra de pneus: obrigação R$ 1.440,00 em 3 parcelas de R$ 480,00. Primeira parcela baixada via boleto, principal R$ 480,00, desconto R$ 10,00, valor efetivo R$ 470,00. Saldo de principal da obrigação R$ 960,00. Relatório por vencimento soma parcelas; por pagamento soma alocações líquidas. Exemplo é de regra proposta e não representa dado da TRANSCOM.

## Próxima validação
Categoria real, geração atual de parcelas, abatimentos/estornos, compras e NF-e, relatório anual, tratamento de tarifas e rateios. Após validação, gerar schema Prisma, migration PostgreSQL e testes de integridade. Este documento não é DDL executável.
