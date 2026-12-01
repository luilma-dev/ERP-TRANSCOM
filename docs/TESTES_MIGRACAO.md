# Estratégia de testes e migração — proposta 0.2

| ID | Cenário | Resultado esperado |
|---|---|---|
| T01 | Criar despesa à vista | Uma obrigação e uma parcela, atomicamente |
| T02 | Parcelar R$ 100,00 em três | Soma exata; vencimentos validados; centavo residual distribuído |
| T03 | Cadastrar despesa paga | Baixa ligada à parcela, histórico e comprovante |
| T04 | Baixa parcial e juros/desconto | Saldo pelo principal e caixa pelo líquido; regra final aprovada antes de implementar |
| T05 | Repetir evento de origem | Sem nova despesa; mesma referência |
| T06 | Filtrar boleto e origem manual | Só registros compatíveis; total correto |
| T07 | Exportar com filtros | Mesmas linhas/totais da consulta na mesma referência temporal |
| T08 | Alteração concorrente | Sem duplicação de baixa; conflito controlado |
| T09 | Perfil sem permissão | 403, sem acesso ou alteração indireta |
| T10 | Falha durante cadastro | Rollback integral, sem parcelas órfãs |
| T11 | Relatório anual | Conferido contra modelo contábil quando recebido |
| T12 | Restaurar backup | Dados, anexos e consistência conferidos |
| T13 | Importar mesmos arquivos duas vezes | Sem duplicação; relatório de importação |
| T14 | Datas nos dias 15/16 e fim do mês | Quinzenas corretas, regra de período validada |

Testes unitários para cálculo, integração em PostgreSQL isolado, E2E no navegador para jornadas, segurança de autorização e upload. Dados exclusivamente fictícios. Não há implementação nem testes executados nesta versão de documentação.

## Migração
1. Obter exportações autorizadas da Omie, legado e planilhas; preservar originais somente leitura, registrar hashes e origem.
2. Inventariar chaves, datas, categorias, fornecedores, contas, veículos, parcelas, baixas, documentos e campos ausentes. Definir fonte de verdade por atributo com financeiro. Não presumir que a Omie ou legado é sempre mais correto.
3. Importar em staging, mapear IDs e formatos; identificar duplicidade por chaves e candidatos por valor/data/fornecedor. Correspondência ambígua vai para revisão, sem mesclagem automática.
4. Reconciliar contagens, valores por período, saldo em aberto, pagamentos, cancelados, parcelas e documentos; registrar diferenças e aprovação. Preservar proveniência.
5. Executar piloto em paralelo por pelo menos um fechamento como proposta; ajustar duração conforme diferenças e contabilidade. Definir data de corte, cópia final, congelamento controlado, reconciliação e responsáveis.
6. Manter acesso ao histórico e documentação fiscal. Se falhar, interromper corte, voltar ao processo anterior e reconciliar transações feitas no intervalo. A migração real depende dos arquivos, autorização e critérios acordados.
