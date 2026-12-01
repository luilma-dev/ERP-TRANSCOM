# Instruções para agentes de desenvolvimento

## Contexto e precedência
Este repositório documenta o ERP real da TRANSCOM, ainda sem nome. Leia `README.md`, `docs/PRD.md`, `docs/BUSINESS_RULES.md`, `docs/FINANCEIRO.md`, `docs/PENDENCIAS.md` e `docs/ROADMAP.md` antes de implementar. Não tratar requisitos propostos como aprovados. Se houver conflito entre documentos, sinalizar e validar com o responsável; não inventar a regra.

## Restrições de trabalho
- Não ampliar o escopo para monitoramento, logística ou RH nesta etapa. Prever pontos de integração sem implementar fluxos não levantados.
- Não escolher stack, infraestrutura ou integrações externas de forma definitiva sem aprovação. Não assumir APIs bancárias disponíveis.
- Um evento financeiro deve ter uma identidade única e origem rastreável. Não duplicar despesas em telas, planilhas ou módulos.
- Separar conta bancária, meio de pagamento, categoria, origem, vencimento e data de pagamento. Não inferir informações ausentes pela descrição sem revisão humana.
- Usar decimal de precisão fixa ou centavos inteiros para valores monetários; nunca float binário para cálculos financeiros. Testar arredondamentos, parcelas, descontos e estornos.
- Não executar pagamentos bancários, emitir documentos fiscais ou modificar dados de produção sem autorização e requisitos específicos.
- Não usar dados reais de clientes, funcionários, bancos ou veículos em exemplos e testes. Não incluir segredos, comprovantes, credenciais ou extratos no Git.
- Propor controle de acesso no servidor, auditoria de alterações, backups e restauração testada antes de uso real.
- Atualizar documentação e testes quando uma regra for validada. Registrar decisões técnicas e pendências; evitar alterações não relacionadas à tarefa.

## Critério para entregar uma funcionalidade
Requisito rastreável, regra de negócio revisada, testes automatizados com dados fictícios, validação de permissões, tratamento de erros e aceite do responsável. Não declarar a migração da Omie concluída sem conferência financeira e contábil.

## Documentação técnica 0.2
Ler também ARCHITECTURE.md, DATABASE.md, DESIGN_SYSTEM.md, PROTOTIPOS.md, SECURITY.md e TESTES_MIGRACAO.md em docs/. São propostas de implementação. O modelo lógico não é schema executável. Não implementar compras/NF-e, logística, RH ou migração antes de validação. Usar DESIGN_SYSTEM.md para a interface e PROTOTIPOS.md para os fluxos a validar.
