# Arquitetura técnica — proposta 0.2

## Decisão técnica ADR-001 (a aprovar)
Monólito modular com Next.js/TypeScript no frontend, NestJS no backend, PostgreSQL e Prisma, Tailwind CSS e shadcn/ui com Phosphor Icons. API REST JSON, OpenAPI, Docker, GitHub e armazenamento privado compatível com S3. Testes com Vitest e Playwright. Não fixar versões ou fornecedor de nuvem sem validar compatibilidade, custo e suporte. Aplicação web desktop-first, responsiva. Uma instância empresarial inicialmente; sem multiempresa, app nativo ou microsserviços no MVP.

```mermaid
flowchart TD
 U[Usuários] --> W[Web Next.js]
 W -->|HTTPS / REST| A[NestJS]
 A --> I[Identidade e acesso]
 A --> F[Financeiro]
 A --> C[Cadastros]
 A --> P[Compras: fase posterior]
 A --> R[Relatórios]
 A --> T[Auditoria]
 F --> D[(PostgreSQL)]
 C --> D
 R --> D
 T --> D
 I --> D
 F --> S[(Storage privado)]
 O[Operacional: futuro] -. contrato interno .-> F
```

## Organização sugerida
```
apps/web/           # rotas, layouts, componentes, formulários
apps/api/src/modules/
  auth/ users/ catalogs/ finance/ reports/ audit/
  purchases/       # somente após levantamento
packages/contracts/ # DTOs e tipos compartilhados sem dependência de ORM
packages/ui/        # tokens e componentes reutilizáveis, se necessário
infra/              # Docker, deploy, configuração sem segredos
prisma/             # schema e migrações (localização final a definir)
docs/               # decisões, regras e especificações
```
Cada módulo possui serviços de aplicação, regras, DTOs validados e persistência. O financeiro é proprietário das obrigações, parcelas e baixas. Relatórios consultam visões do mesmo banco; não duplicam a base de despesas. Frontend não é fonte de verdade para cálculos, acesso ou estados.

## Contratos preliminares
| Método | Caminho | Responsabilidade |
|---|---|---|
| GET | /api/v1/payables | Listar parcelas com filtros e paginação |
| POST | /api/v1/obligations | Criar obrigação e parcelas em transação |
| GET | /api/v1/obligations/:id | Consultar detalhe, parcelas, pagamentos |
| PATCH | /api/v1/obligations/:id | Alterações permitidas, controle de versão |
| POST | /api/v1/payments | Baixa e alocação, idempotência |
| POST | /api/v1/payments/:id/reversals | Estorno auditado, regra a validar |
| GET | /api/v1/reports/expenses | Consulta com filtros e totais |
| POST | /api/v1/reports/exports | Exportação com os mesmos critérios |
| POST | /api/v1/attachments | Upload autorizado, metadados e validação |

Erro estruturado com código e mensagem; 400/422 validação, 401 sessão ausente, 403 acesso negado, 409 conflito ou duplicidade. Valores em strings decimais ou centavos inteiros (contrato final a escolher); datas de negócio ISO YYYY-MM-DD e timestamps UTC. Data exibida em America/Belem. Paginação e ordenação determinísticas. Exportação consistente com os filtros e a data de geração; se volume justificar, job assíncrono persistido.

## Integração futura
Contrato interno de origem: origin_type, source_system, source_id, event_id, descrição, valor, fornecedor, veículo quando aplicável, parcelas e datas. Validar e registrar tudo em uma transação; restrição de unicidade protege reprocessamento. Alteração de registro de origem já pago exige ajuste explícito. Nenhum módulo operacional será implementado agora; não conectar bancos ou rastreadores nesta etapa.

## Infraestrutura
Desenvolvimento local com Docker Compose; homologação separada e dados fictícios; produção em nuvem com TLS, banco não exposto publicamente, credenciais gerenciadas e storage privado. CI com lint, tipos, testes e build; migrações revisadas, backup antes de mudança e plano de recuperação. Deploy e orçamento ainda não aprovados. Preferir banco gerenciado se viável; avaliar custo versus operação própria.

## Critério de arquitetura
Validar com prova de conceito: criar despesa/parcelas atomicamente, rejeitar duplicidade, baixar e filtrar por origem e meio, exportar mesmos registros, autorizar por perfil e restaurar backup. Não iniciar migração de produção antes da homologação.
