# Regras de negócio

Versão 0.1 | Confirmadas e propostas identificadas separadamente.

| ID | Regra | Estado |
|---|---|---|
| RN001 | Registros de manutenção, abastecimento, financiamento, tarifas, seguro, licenciamento e compras alimentam o financeiro com origem rastreável. | Confirmado preservar integração; módulos operacionais fora desta etapa |
| RN002 | A despesa deve manter origem e vínculo com o lançamento que a gerou, sem duplicação. | Proposto para preservar integração |
| RN003 | Relatórios permitem combinar filtros independentes por origem (`Lançamento manual`, `Compras`, `Tarifas`, `Abastecimento`, `Manutenção`, `Financiamento`, `Seguro`, `Licenciamento`), categoria, conta e meio de pagamento. | Confirmado como necessidade |
| RN004 | Relatórios exportados (`.xlsx` e `.pdf`) devem respeitar exatamente os filtros aplicados, exibir cabeçalho completo e permitir seleção de colunas. | Decisão técnica estabelecida |
| RN005 | Conta financeira (banco/caixa, permitindo múltiplas contas do mesmo banco) e meio de pagamento (`Boleto`, `Pix`, `Transferência bancária`, `Débito automático`, `Cartão de crédito`, `Cartão de débito`, `Dinheiro em espécie`) devem ser independentes. | Confirmado |
| RN006 | Fluxo único permite cadastrar obrigação em aberto, despesa já paga ou compra parcelada baixando parcelas específicas no cadastro (toda baixa com data, valor, conta financeira e meio de pagamento). | Confirmada necessidade; detalhamento em validação com financeiro |
| RN007 | Parcelamento preserva vínculo entre parcelas; gera mensalmente (ou com intervalos personalizados) em prévia editável, somando o total contratado e alocando diferença de arredondamento na última parcela. Parcelas em aberto podem ser ajustadas com auditoria; pagas não sofrem edição direta. | Proposta preliminar detalhada; validar com funcionária do financeiro |
| RN008 | Diferenciar data de emissão, competência, vencimento, previsão de pagamento, registro automático e pagamento efetivo; emissão e documentos fiscais são opcionais até validação contábil. | Proposta preliminar; validar exigências com contabilidade |
| RN009 | Despesas recorrentes (fixas ou variáveis) são regras independentes que geram obrigações próprias por ocorrência (automático e manual), podendo pausar/encerrar e impedindo duplicidade; não se confundem com compras parceladas. | Proposta preliminar; validar com funcionária do financeiro |
| RN010 | Visão quinzenal (1ª: dias 1–15; 2ª: dia 16–último dia do mês, além de mês, ano e período personalizado) consulta a base única sem redigitação. | Confirmado para substituir planilha |
| RN011 | Pagamento e conciliação representam eventos distintos; baixa no sistema pode quitar uma ou mais parcelas (inclusive parcialmente) sem duplicar o valor bancário pago. | Proposta de implementação; validar com financeiro |
| RN012 | Estornos de baixa e cancelamentos exigem motivo obrigatório, permissão específica no servidor, auditoria completa e preservação do registro original (sem exclusão definitiva); parcela parcialmente paga preserva o já pago ao cancelar saldo restante. | Proposta de implementação; validar com financeiro e contabilidade |
| RN013 | Relatório anual de pagamentos deve atender ao modelo exigido pela contabilidade antes do desligamento da Omie. | Confirmada necessidade; leiaute pendente |
| RN014 | Faturamento é conferido entre a planilha da TRANSCOM e a do cliente; divergências são tratadas por e-mail. | Confirmado no processo atual |
| RN015 | Uma nota fiscal recebida não deve gerar obrigação duplicada se a conta correspondente já estiver registrada. | Proposto; fluxo fiscal pendente |
| RN016 | Categorias e subcategorias financeiras devem ser gerenciadas em cadastro dinâmico (criar, editar e inativar), sem categorias definitivas codificadas no sistema. | Diretriz aprovada; lista oficial pendente |
| RN017 | No lançamento manual, fornecedor/favorecido e categoria financeira são obrigatórios e veículo é opcional. | Proposta preliminar; confirmar com a empresa |
| RN018 | A modelagem deve comportar rateio futuro de uma despesa entre múltiplos veículos, sem implementar esse fluxo na etapa inicial. | Proposta preliminar; confirmar necessidade com a empresa |
| RN019 | Comprovante na baixa é opcional inicialmente (aceitando múltiplos arquivos PDF, JPG, JPEG e PNG em storage privado), podendo ser anexado depois, com filtro de documentação pendente, histórico de remoção/substituição e futura regra por categoria/tipo. | Proposta de implementação; validar com financeiro |
| RN020 | Devoluções de valores já pagos exigem fluxo próprio futuro e não devem ser lançadas como simples desconto; abatimentos comerciais usam desconto com motivo inicialmente. | Proposta de implementação; validar com financeiro e contabilidade |
| RN021 | Consultas e relatórios exigem escolha explícita de data-base (`vencimento`, `pagamento`, `previsão`, `emissão` ou `competência`) e separam conta/meio previstos dos efetivos, com filtros principais e avançados combináveis. | Confirmado no núcleo; filtros detalhados estabelecidos |
| RN022 | Relatórios distinguem visão de obrigações/parcelas vs. pagamentos efetivados e separam totalizadores (original, principal liquidado, efetivamente pago, saldo, juros, multa, desconto e cancelado), sem duplicar valores em múltiplas baixas ou baixas em lote. | Decisão técnica estabelecida; relatório anual definitivo depende da contabilidade |
| RN023 | Permissões são granulares e verificadas no backend por perfil configurável (Financeiro operacional sem estorno/cancelamento padrão; Gestora/Gerência; Administração sem acesso financeiro automático; Monitoramento e Contabilidade futuros). | Regra preliminar; validar perfis reais com a empresa |

## Regras de cálculo propostas (não validadas)
Valor pago = principal liquidado + juros + multa − desconto (armazenados separadamente por alocação em precisão decimal fixa / centavos inteiros, nunca float binário). O sistema deve impedir valor líquido negativo, liquidação acima do saldo da parcela, duplicidade e divergência entre total pago e soma das alocações. Em parcelamentos, a soma das parcelas deve ser igual ao total contratado; diferenças de arredondamento em centavos são atribuídas à última parcela (regra preliminar a validar com o financeiro). O sistema deve permitir intervalos e vencimentos personalizados, sem limitar parcelas a valores iguais ou periodicidade mensal. Despesas recorrentes variáveis geram previsão que deve ser conferida antes da baixa.

## Estados sugeridos
Obrigação e parcela: em aberto, parcialmente paga, paga, cancelada (calculado automaticamente pelos pagamentos válidos não estornados e saldos restantes). Estorno marca o pagamento original como estornado e restaura o saldo em aberto sem significar devolução bancária. Atraso é condição calculada a partir do vencimento e saldo; não substitui o status. Conciliação: não conferida, conciliada ou divergente. Baixas, estornos e cancelamentos devem rodar em transação atômica com proteção contra concorrência. Validar pagamentos parciais, estornos e cancelamentos com o financeiro e contabilidade antes da implementação definitiva. O verde da planilha atual indica que o registro foi lançado no legado, e não necessariamente o estado de pagamento.

## Integridade de integração
Propor identificador único do evento de origem e da parcela; reprocessamento não pode criar despesa adicional. Caso o evento seja alterado ou cancelado após a baixa, encaminhar para fluxo de ajuste auditável a definir. Não realizar exclusão em cascata de registros financeiros liquidados.
