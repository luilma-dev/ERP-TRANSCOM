# Segurança, operação e continuidade — proposta 0.2

## Acesso
Perfis candidatos (configuráveis, preliminares até validação com a empresa):
- **Financeiro operacional:** consultar/cadastrar despesas, editar obrigações em aberto, cadastrar recorrências, registrar baixas, anexar comprovantes e consultar/exportar relatórios autorizados. **Estornos e cancelamentos** exigem permissões específicas separadas, não concedidas por padrão.
- **Gestora e gerência:** consultar todas as informações/indicadores/histórico financeiro, cadastrar despesas, registrar pagamentos, autorizar ou executar estornos e cancelamentos, gerar e exportar relatórios.
- **Administração do sistema:** gerenciar usuários, perfis, permissões, configurações e consultar auditoria autorizada. *(Por decisão prática do responsável na etapa atual de implantação/validação, o perfil `Administrador do sistema` recebeu acesso completo aos módulos para operação unificada nesta fase; antes do uso definitivo multiusuário em produção, recomenda-se revisar contas nominais e segregação por setor.)*
- **Monitoramento (futuro):** cadastrar despesas das atividades operacionais, consultar tarifas/reembolsos do setor, acompanhar situações de pagamento e anexar recibos operacionais; sem acesso financeiro geral.
- **Contabilidade (futuro):** consultar informações/documentos autorizados e exportar relatórios; sem alteração de lançamentos.

Permissões granulares verificadas por ação no backend (negar por padrão; ocultar botão na UI não garante segurança). Atribuição nominal, sem contas compartilhadas. Autenticação via senha com Argon2id, MFA prevista para perfis privilegiados antes do uso real, limitação de tentativas, sessão segura com cookies HttpOnly/Secure/SameSite e proteção de origem. Não armazenar credenciais bancárias.

## Dados e anexos
TLS; armazenamento privado e links temporários autorizados; validação de MIME/tamanho, inspeção antimalware antes de disponibilizar; logs sem dados bancários completos, tokens ou conteúdo de documentos. Minimizar dados pessoais, definir finalidade, responsáveis e retenção com gestão/contabilidade; processo de atendimento a solicitações de titulares. Evitar dados reais em desenvolvimento e homologação.

## Auditoria
Registrar ator, timestamp, recurso, ação, motivo para mudanças críticas e alterações relevantes. Auditoria append-only no acesso da aplicação, acesso restrito; avaliar cópia independente. Não prometer imutabilidade absoluta. Erros de gravação de auditoria em operação crítica devem reverter transação.

## Controle de acesso implementado

Senhas novas devem ter entre 9 e 128 caracteres, conforme decisão do responsável pelo projeto. A mesma validação vale para cadastro, alteração de senha e inicialização do administrador.

O motivo é opcional na criação de usuários. Quando preenchido, fica no evento de cadastro da auditoria. Alterações de acesso continuam exigindo justificativa.

- Contas nominais com Argon2id. O catálogo inicial cobre consulta e administração de usuários e perfis e consulta da auditoria. A administração inicial é provisionada por comando único. A API verifica sessão e permissão em cada operação.
- A verificação em duas etapas (MFA) foi removida do fluxo ativo de entrada por decisão do responsável nesta etapa; a reativação de MFA para perfis privilegiados permanece prevista antes do uso em produção.
- A aplicação usa sessões opacas com cookie HttpOnly e SameSite Strict (sessão de navegador limitada a 8 horas no servidor por padrão, ou persistente de 7 dias quando a opção "Manter conectado" é marcada). Em produção, exige HTTPS na origem configurada e cookies Secure com prefixo `__Host-`. O banco guarda apenas o hash do identificador. Saída revoga a sessão. Mudanças de senha, de perfil ou de situação da conta revogam as sessões afetadas.
- Pedidos de alteração exigem a origem da interface. Em desenvolvimento, a API aceita `http://127.0.0.1:3000` e `http://localhost:3000` por padrão. Configure `AUTH_ORIGIN` para restringir a origem. Os contadores no PostgreSQL limitam tentativas de login por conta e por instalação, além da confirmação MFA e da alteração de senha por usuário.
- Alterações críticas gravam auditoria na mesma transação. Um trigger bloqueia atualizações, exclusões e truncamento da tabela de eventos no uso normal. A consulta de eventos exige permissão própria.

A recuperação de autenticador e a política de retenção dos eventos e sessões expiradas precisam de definição operacional antes da homologação com usuários reais.

## Backups
Proposta inicial a aprovar: backup diário automatizado com recuperação pontual se disponível, cópia segregada e cifrada, retenção definida com responsáveis. Meta preliminar RPO até 24h e RTO até 8h, dependente de infraestrutura e orçamento. Teste periódico de restauração incluindo banco e anexos; documentar evidência. Monitorar falhas, latência, disco e backups; responsável e procedimento de incidente a definir.

## Critérios de entrada em produção
Controle de acesso testado por perfil; restore comprovado; migrações revisadas; auditoria, validações e relatórios reconciliados; plano de reversão, treinamento, responsáveis, privacidade e dependências contábeis aprovados. Não desligar Omie antes disso.
