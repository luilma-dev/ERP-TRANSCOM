BEGIN;

WITH updated AS (
  UPDATE "Role"
  SET "permissions" = ARRAY[
    'USERS_READ',
    'USERS_WRITE',
    'ROLES_READ',
    'ROLES_WRITE',
    'AUDIT_READ',
    'CATALOGS_READ',
    'CATALOGS_WRITE',
    'FINANCE_READ',
    'FINANCE_WRITE',
    'FINANCE_PAYMENTS_WRITE',
    'FINANCE_REVERSAL_WRITE',
    'FINANCE_CANCEL_WRITE',
    'FINANCE_REPORTS_READ',
    'FINANCE_REPORTS_EXPORT'
  ]::"Permission"[]
  WHERE "system" = true
  RETURNING "id"
)
INSERT INTO "AuditEvent" ("id", "action", "resource", "resourceId", "reason")
SELECT gen_random_uuid(), 'ROLE_UPDATED', 'role', "id"::text,
       'Concessão completa ao perfil administrativo conforme decisão do responsável'
FROM updated;

COMMIT;
