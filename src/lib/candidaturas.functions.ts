import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { novaCandidaturaSchema } from "./nova-candidatura-schema";

export const enviarParaAutomacao = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => novaCandidaturaSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: linhas, error } = await supabaseAdmin
      .from("integracao_segredos")
      .select("nome, valor")
      .in("nome", ["chave_integracao", "n8n_webhook_url"]);
    if (error) return { ok: false as const, erro: "Não foi possível ler a configuração da integração." };
    const url = linhas?.find((l) => l.nome === "n8n_webhook_url")?.valor;
    const chave = linhas?.find((l) => l.nome === "chave_integracao")?.valor;
    if (!url || !chave) return { ok: false as const, erro: "A integração com o n8n ainda não foi configurada (URL do webhook ou chave ausente)." };
    try {
      const resp = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-seleta-key": chave },
        body: JSON.stringify({ canal: "email", ...data }),
      });
      const texto = await resp.text();
      if (!resp.ok) {
        return { ok: false as const, erro: `A automação respondeu com status ${resp.status}${texto ? `: ${texto.slice(0, 300)}` : ""}` };
      }
      return { ok: true as const };
    } catch (e) {
      console.error("n8n webhook", e instanceof Error ? e.message : e);
      return { ok: false as const, erro: "Não foi possível contatar a automação." };
    }
  });
