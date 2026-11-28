# Payload Security & Access Control Rules

Apply these rules whenever editing `src/collections/**`, `src/modules/**/collection/**`, `src/modules/**/Collections/**`, `src/core/endpoints/**`, `src/core/hooks/**`, or `src/app/**/api/**`:

1. **Local API Access Control:** Whenever you pass `user` into `payload.find`, `payload.create`, `payload.update`, or `payload.delete`, you MUST pass `overrideAccess: false` unless explicitly bypassing permissions intentionally.
2. **Transaction Threading in Hooks:** Always pass `req` to nested Local API calls inside collection/global hooks (`beforeChange`, `afterChange`, `afterDelete`, `afterRead`) so operations stay inside the active transaction.
3. **Prevent Hook Loops:** Always guard re-entrant updates inside `afterChange` hooks with explicit `req.context` flags (e.g., `disableRevalidate`, `skipPostPathNormalize`).
4. **No Hardcoded Fallback Secrets:** Never hardcode literal fallback strings for `PAYLOAD_SECRET`, `CRON_SECRET`, or `PREVIEW_SECRET`. Always read validated helpers from `@/config/env`.
5. **Fail-Closed RBAC:** Access helpers in `src/core/access/` MUST deny access when `user` or `user.role` is missing or unrecognized — never default missing roles to `'admin'`.
