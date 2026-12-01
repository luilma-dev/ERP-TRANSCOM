BEGIN;

WITH renamed AS (
  UPDATE "Role"
  SET "name" = 'Administrador do sistema'
  WHERE "system" = true AND "name" = 'Administração inicial'
  RETURNING "id"
)
INSERT INTO "AuditEvent" ("id", "action", "resource", "resourceId", "reason")
SELECT gen_random_uuid(), 'ROLE_RENAMED', 'role', "id"::text,
       'Atualização do nome do perfil administrativo'
FROM renamed;

COMMIT;
