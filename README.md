# Sistema de Gestão da TRANSCOM

**Estado:** fundação em desenvolvimento, com ambiente local e controle inicial de acesso.

## Objetivo

Construir um ERP próprio para centralizar a gestão da transportadora, preservar as integrações úteis do sistema legado e substituir gradualmente a Omie e os controles redundantes em planilhas. O produto ainda não tem nome. Não confundir com TRUCKFLOW, projeto acadêmico independente.

## Problema prioritário

A gestora realiza pagamentos; os comprovantes e extratos são usados para registrar despesas na Omie, na planilha quinzenal e no sistema legado. A funcionária do financeiro apontou despesas como a principal oportunidade de automação. O legado já centraliza despesas de operações, mas seus relatórios misturam origens e tipos de pagamento.

## Escopo atual

O levantamento do produto tem foco no financeiro, especialmente despesas, contas a pagar, compras e relatórios. Nesta etapa de desenvolvimento, o escopo é a fundação do ERP. A stack de `docs/ARCHITECTURE.md` foi aprovada para a fundação, e as regras financeiras ainda aguardam validação.

## Iniciar o ambiente local

O ambiente requer Node.js 24 (versão registrada em `.node-version`), npm 11 e Docker com Compose.

Execute os comandos no Prompt de Comando (CMD) a partir da raiz.

```bat
copy .env.example .env
npm.cmd ci
docker compose up -d --wait
npm.cmd run db:migrate --workspace @transcom/api
npm.cmd run dev
```

No PowerShell, substitua a primeira linha por `Copy-Item .env.example .env`. No Linux ou macOS, use `cp .env.example .env` e `npm`. Copie o arquivo apenas se o `.env` ainda não existir. O exemplo contém credenciais fictícias para uso local.

- Web em `http://127.0.0.1:3000`.
- API em `http://127.0.0.1:3001/api/v1`.
- Verificação do banco em `http://127.0.0.1:3000/api/v1/health/ready`. O retorno esperado é `{"status":"ok","database":"up"}`.
- Contrato OpenAPI em desenvolvimento em `http://127.0.0.1:3001/api/v1/openapi.json`.

Para alterar a porta do PostgreSQL, ajuste `POSTGRES_PORT` e `DATABASE_URL` no `.env`. Para alterar a porta da API, ajuste `API_PORT` no `.env` e defina `API_ORIGIN` com o endereço correspondente em `apps/web/.env.local`.

Encerre a aplicação com `Ctrl+C` e pare o banco com `docker compose down`. O volume local é preservado.

## Criar o primeiro administrador

Informe `BOOTSTRAP_ADMIN_LOGIN`, `BOOTSTRAP_ADMIN_NAME` e `BOOTSTRAP_ADMIN_PASSWORD` no ambiente do terminal. Use uma senha de pelo menos 9 caracteres. Execute `npm.cmd run build --workspace @transcom/api` e depois `npm.cmd run auth:bootstrap --workspace @transcom/api` sobre a base migrada. Remova as variáveis de inicialização da sessão do terminal em seguida.

Abra [Entrar](http://127.0.0.1:3000/entrar) e acesse com o login e a senha cadastrados. O perfil inicial libera a administração de usuários, perfis e auditoria. Depois do login, use **Contas** para criar contas nominais e atribuir permissões.

## Verificar o projeto

Inicie o banco e libere as portas 3000 e 3001 para rodar as verificações.

```powershell
npm.cmd run format:check
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run db:validate
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

O Playwright inicia as duas aplicações a partir do build. Execute com as portas e o endereço da API padrão.

Para incluir o teste de identidade, use uma base de teste vazia, aplique a migração e inicialize a conta fictícia `admin-fixture`. Defina `IDENTITY_TEST_PASSWORD` com a senha dessa conta e configure `AUTH_MFA_KEY` exclusiva da base de teste. O cenário cria e altera registros nessa base.

## Documentação

- [PRD](docs/PRD.md): objetivos, escopo e requisitos priorizados.
- [Regras de negócio](docs/BUSINESS_RULES.md): invariantes e decisões propostas.
- [Financeiro](docs/FINANCEIRO.md): diagnóstico, telas e dados.
- [Roadmap](docs/ROADMAP.md): sequência sugerida e critérios de aceite.
- [Decisões e registro do primeiro incremento da fundação](docs/FOUNDATION.md)
- [Pendências](docs/PENDENCIAS.md): questões e materiais a validar.
- [AGENTS](AGENTS.md): orientações para agentes de desenvolvimento.

## Legenda de evidências

**Confirmado:** relato do usuário/funcionária ou decisão explícita na conversa. **Observado:** campo ou função visível nos prints, sem presumir sua utilização. **Proposto:** recomendação de produto ainda sujeita à aprovação. **Pendente:** informação não obtida ou não validada.

Fontes internas: entrevista financeira de 27/11/2026, explicações do usuário, print da planilha quinzenal de 25/11/2026, prints da Omie e do legado de 27/11/2026. Os prints originais não integram este pacote por conterem dados empresariais. A documentação não reproduz números de contas ou dados pessoais.

## Complementos da versão 0.2

- [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [DATABASE.md](docs/DATABASE.md)
- [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- [PROTOTIPOS.md](docs/PROTOTIPOS.md)
- [SECURITY.md](docs/SECURITY.md)
- [TESTES_MIGRACAO.md](docs/TESTES_MIGRACAO.md)

Os documentos de levantamento 0.1 foram preservados como histórico. As novas decisões são propostas, não aprovação de produção.
