# Primeiro incremento da fundação

## Decisões técnicas

- **Monorepo.** npm workspaces com `apps/web` e `apps/api`, uma versão de Node registrada na raiz e um lockfile. Os contratos HTTP são publicados em OpenAPI. Um pacote compartilhado poderá ser criado quando houver consumidores que precisem dos mesmos tipos.
- **Aplicação web e API.** Next.js App Router e NestJS modular. A web encaminha `/api/v1` para o NestJS e usa a mesma origem no navegador. A API expõe liveness (`/health/live`), readiness (`/health/ready`) e o contrato OpenAPI em desenvolvimento. O liveness indica que o processo está respondendo. O readiness consulta o PostgreSQL e responde com um erro estruturado `503` se o banco estiver indisponível. A configuração do Next.js mantém o `AGENTS.md` original na raiz como fonte das instruções do projeto.
- **Banco e Prisma.** PostgreSQL 17 em Docker Compose, publicado apenas na interface local, com volume persistente e healthcheck. A API usa Prisma ORM 7 com o adaptador PostgreSQL. O schema inicial define o provedor e a geração do cliente. As primeiras tabelas e migrações de identidade e auditoria pertencem ao segundo incremento.
- **Interface.** A base usa Tailwind CSS, shadcn/ui e Phosphor Icons com o [sistema de design](DESIGN_SYSTEM.md).
- **Verificação.** Vitest cobre a interpretação da configuração da API. Playwright percorre o fluxo da página ao banco e verifica liveness e OpenAPI. A CI executa formatação, lint, tipos, validação do schema, testes, build e Playwright com PostgreSQL isolado.
- **Dependência transitiva do Prisma.** O npm detectou a CVE-2026-121707 em `effect`. O override no manifesto raiz limita o ajuste à dependência de `@prisma/config` e fixa a versão corrigida `3.22.1`. O `npm ls effect` sinaliza a diferença em relação à versão declarada pelo Prisma. O `npm ci` instala a versão corrigida e o `npm audit` aponta zero vulnerabilidades. Remover o override quando o Prisma incorporar a correção. [Aviso de segurança do Effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw)

## Estrutura

```text
.github/workflows/ci.yml       CI em Linux
apps/api/
  prisma/schema.prisma        Configuração do schema
  src/config/                 Ambiente e testes unitários
  src/modules/health/         Liveness e readiness
  src/prisma/                 Integração com PostgreSQL
apps/web/
  src/app/                    Página inicial e estilos
  src/components/             Painel de status e componentes de interface
  tests/                      Testes Playwright
docs/                         Documentação do projeto
compose.yaml                  PostgreSQL local
.env.example                  Configuração fictícia de desenvolvimento
package.json                  Workspaces e comandos compartilhados
package-lock.json             Dependências resolvidas
```

## Resultado da verificação local

- `npm ci`, formatação, lint, checagem de tipos, validação do schema Prisma e build aprovados.
- Vitest com 10 testes aprovados e Playwright com 2 testes aprovados. O fluxo passou pelo navegador, pela API e pelo PostgreSQL 17.12 temporário com credenciais fictícias.
- `npm run dev` iniciou a web e a API. Com o banco disponível, a página e o readiness retornaram HTTP `200`. Com o banco desligado, o liveness retornou `200` e o readiness retornou `503` com código `DATABASE_UNAVAILABLE`.
- O Docker Compose passou na validação de configuração. A execução do contêiner ficou pendente de um ambiente com motor Docker. A execução em GitHub Actions depende do envio para um repositório remoto.

## Arquivos adicionados

| Área                              | Arquivos                                                                                                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Raiz                              | `.env.example`, `.gitattributes`, `.gitignore`, `.node-version`, `.npmrc`, `.prettierignore`, `.prettierrc.json`, `compose.yaml`, `package.json`, `package-lock.json`                                              |
| CI                                | `.github/workflows/ci.yml`                                                                                                                                                                                         |
| Configuração da API (`apps/api/`) | `package.json`, `eslint.config.mjs`, `nest-cli.json`, `prisma.config.ts`, `prisma/schema.prisma`, `tsconfig.json`, `tsconfig.build.json`                                                                           |
| Código da API (`apps/api/src/`)   | `app.module.ts`, `main.ts`, `config/environment.ts`, `config/environment.test.ts`, `modules/health/health.controller.ts`, `modules/health/health.module.ts`, `prisma/prisma.module.ts`, `prisma/prisma.service.ts` |
| Web e testes (`apps/web/`)        | `package.json`, `eslint.config.mjs`, `next.config.ts`, `playwright.config.ts`, `tsconfig.json`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `tests/foundation.spec.ts`                        |
| Documentação                      | `docs/FOUNDATION.md` foi adicionado e `README.md` foi atualizado. O levantamento financeiro segue nos [wireframes](PROTOTIPOS.md). O HTML demonstrativo foi removido na revisão visual.                            |
