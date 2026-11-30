<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- The n8n integration endpoint lives in `src/lib/integracao.server.ts`, exposed at both `/api/integracao` (requested path) and `/api/public/integracao` (reachable when the published site requires sign-in); it authenticates with `x-seleta-key` against `integracao_segredos.chave_integracao`, compared in constant time.
- `integracao_segredos` has RLS with no policies on purpose: only server code using the service-role client reads it.
- `eventos` is append-only, enforced by a trigger that blocks UPDATE/DELETE for every role; never add a way around it (this also means candidaturas with events cannot be deleted).
- Recruiters (any signed-in user) may only update decision columns on `candidaturas`, `resolvido` on `erros_execucao` and `lida` on `notificacoes`, enforced by column-level GRANTs; automation writes go through the integration endpoint.
- Public sign-up is disabled; accounts are created by an admin. Signed-in pages live under `src/routes/_authenticated/` with `ssr: false` because the session is browser-stored.
- The "Não seguir" justification rule lives in `src/lib/decisao.ts` with tests in `src/test/decisao.test.ts`.
- `criar_candidatura` is idempotent on `n8n_execution_id` (partial unique index; on 23505 re-read and return `reaproveitada: true`) because n8n retries on timeout.
- `pendentes_sla` skips candidaturas whose `sla_notificado_em` is within 24 h; `notificar` with `marcar_sla: true` sets it, so SLA alerts are not repeated.
