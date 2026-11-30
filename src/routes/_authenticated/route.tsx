import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Bell, BriefcaseBusiness, FilePlus2, LayoutDashboard, ListChecks, LogOut, Activity } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notificacoesQuery, formatarData } from "@/lib/seleta";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
    return { userEmail: data.session.user.email ?? "" };
  },
  component: Layout,
});

const nav = [
  { to: "/painel", label: "Painel", icon: LayoutDashboard },
  { to: "/candidaturas", label: "Candidaturas", icon: ListChecks },
  { to: "/nova-candidatura", label: "Nova candidatura", icon: FilePlus2 },
  { to: "/vagas", label: "Vagas", icon: BriefcaseBusiness },
  { to: "/execucoes", label: "Execuções e erros", icon: Activity },
] as const;

function Layout() {
  const { userEmail } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evt) => {
      if (evt === "SIGNED_OUT") navigate({ to: "/login" });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const ch = supabase
      .channel(`seleta-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "candidaturas" }, () => {
        clearTimeout(t);
        t = setTimeout(() => {
          qc.invalidateQueries({ queryKey: ["candidaturas"] });
          qc.invalidateQueries({ queryKey: ["candidatura"] });
          qc.invalidateQueries({ queryKey: ["painel"] });
        }, 400);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notificacoes" }, () => {
        qc.invalidateQueries({ queryKey: ["notificacoes"] });
      })
      .subscribe();
    return () => {
      clearTimeout(t);
      supabase.removeChannel(ch);
    };
  }, [qc]);

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">S</div>
          <div className="leading-tight">
            <div className="font-semibold tracking-tight">Seleta</div>
            <div className="text-xs text-sidebar-foreground/60">Cajueiro Logística</div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-medium" }}
            >
              <n.icon className="size-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4 text-xs text-sidebar-foreground/60">
          A IA sugere; a decisão final é sempre de uma pessoa.
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b bg-background/90 px-4 backdrop-blur md:px-8">
          <nav className="flex gap-1 overflow-x-auto md:hidden">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className="rounded-md p-2 text-muted-foreground" activeProps={{ className: "bg-muted text-foreground" }} aria-label={n.label}>
                <n.icon className="size-4" />
              </Link>
            ))}
          </nav>
          <div className="hidden text-sm text-muted-foreground md:block">Painel de recrutamento</div>
          <div className="flex items-center gap-2">
            <Sininho />
            <span className="hidden text-sm text-muted-foreground sm:inline">{userEmail}</span>
            <Button variant="ghost" size="sm" onClick={() => supabase.auth.signOut()}>
              <LogOut className="size-4" />
              Sair
            </Button>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Sininho() {
  const qc = useQueryClient();
  const { data = [] } = useQuery(notificacoesQuery());
  async function marcar(id?: string) {
    const q = supabase.from("notificacoes").update({ lida: true });
    await (id ? q.eq("id", id) : q.eq("lida", false));
    qc.invalidateQueries({ queryKey: ["notificacoes"] });
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notificações">
          <Bell className="size-4" />
          {data.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {data.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="text-sm font-semibold">Notificações</span>
          {data.length > 0 && (
            <button className="text-xs text-primary hover:underline" onClick={() => marcar()}>
              Marcar todas como lidas
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {data.length === 0 && <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nenhuma notificação não lida.</p>}
          {data.map((n) => (
            <div key={n.id} className="border-b px-4 py-3 last:border-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium">{n.titulo}</p>
                <button className="shrink-0 text-xs text-muted-foreground hover:text-foreground" onClick={() => marcar(n.id)}>
                  Lida
                </button>
              </div>
              {n.mensagem && <p className="mt-1 text-xs text-muted-foreground">{n.mensagem}</p>}
              <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                <span>{formatarData(n.created_at)}</span>
                {n.prioridade && <span>· prioridade {n.prioridade}</span>}
                {n.candidatura_id && (
                  <Link to="/candidaturas/$id" params={{ id: n.candidatura_id }} className="text-primary hover:underline">
                    Abrir
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
