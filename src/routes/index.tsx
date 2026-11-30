import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Seleta — Triagem de Currículos com IA" },
      { name: "description", content: "Painel de recrutamento da Cajueiro Logística com triagem assistida por IA." },
      { property: "og:title", content: "Seleta — Triagem de Currículos com IA" },
      { property: "og:description", content: "Painel de recrutamento da Cajueiro Logística com triagem assistida por IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    throw redirect({ to: data.session ? "/painel" : "/login" });
  },
});
