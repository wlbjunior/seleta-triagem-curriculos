import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar — Seleta" },
      { name: "description", content: "Acesso restrito à equipe de recrutamento da Cajueiro Logística." },
      { property: "og:title", content: "Entrar — Seleta" },
      { property: "og:description", content: "Acesso restrito à equipe de recrutamento da Cajueiro Logística." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/painel" });
  },
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setCarregando(false);
    if (error) {
      setErro("E-mail ou senha inválidos.");
      return;
    }
    navigate({ to: "/painel" });
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-md bg-sidebar-primary font-semibold text-sidebar-primary-foreground">S</div>
          <span className="text-lg font-semibold tracking-tight">Seleta</span>
        </div>
        <div className="max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">Triagem de currículos com IA, decisão sempre humana.</h2>
          <p className="mt-4 text-sidebar-foreground/75">
            A automação lê cada currículo, pontua por critério da vaga e registra tudo aqui. Você revisa o parecer, a trilha de auditoria e decide.
          </p>
        </div>
        <p className="text-sm text-sidebar-foreground/60">Cajueiro Logística Ltda · Fortaleza/CE</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={entrar} className="w-full max-w-sm space-y-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Entrar no Seleta</h1>
            <p className="mt-1 text-sm text-muted-foreground">Acesso restrito à equipe de recrutamento.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="senha">Senha</Label>
            <Input id="senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          {erro && <p className="text-sm text-destructive">{erro}</p>}
          <Button type="submit" className="w-full" disabled={carregando}>
            {carregando ? "Entrando…" : "Entrar"}
          </Button>
          <p className="text-xs text-muted-foreground">Não há cadastro público. Peça acesso à coordenação de RH.</p>
        </form>
      </div>
    </div>
  );
}
