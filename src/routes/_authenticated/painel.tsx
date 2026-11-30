import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Cell } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { candidaturasQuery, formatarData, ROTA_LABEL } from "@/lib/seleta";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { PageHeader, TipoBadge } from "@/components/seleta/marcas";

const painelExtrasQuery = () =>
  queryOptions({
    queryKey: ["painel", "extras"],
    queryFn: async () => {
      const [erros, execs] = await Promise.all([
        supabase.from("erros_execucao").select("id", { count: "exact", head: true }).eq("resolvido", false),
        supabase
          .from("eventos")
          .select("id,etapa,tipo,origem,mensagem,execution_id,created_at,candidatura_id,candidaturas(codigo)")
          .not("execution_id", "is", null)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);
      if (execs.error) throw new Error(execs.error.message);
      return { errosAbertos: erros.count ?? 0, execucoes: execs.data ?? [] };
    },
  });

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({
    meta: [
      { title: "Painel — Seleta" },
      { name: "description", content: "Visão geral da triagem de candidaturas." },
      { property: "og:title", content: "Painel — Seleta" },
      { property: "og:description", content: "Visão geral da triagem de candidaturas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(candidaturasQuery()), context.queryClient.ensureQueryData(painelExtrasQuery())]),
  component: Painel,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "Erro ao carregar"}</p>,
});

const rotaConfig = { total: { label: "Candidaturas", color: "var(--chart-1)" } } satisfies ChartConfig;
const rotaCores: Record<string, string> = {
  entrevista: "var(--success)",
  revisao_humana: "var(--warning)",
  banco_talentos: "var(--chart-1)",
  sem_rota: "var(--muted-foreground)",
};

function Painel() {
  const { data: cands } = useSuspenseQuery(candidaturasQuery());
  const { data: extras } = useSuspenseQuery(painelExtrasQuery());

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const recebidasHoje = cands.filter((c) => new Date(c.created_at) >= hoje).length;
  const aguardando = cands.filter((c) => c.status === "triada").length;
  const entrevista = cands.filter((c) => c.status === "entrevista").length;
  const scores = cands.map((c) => c.score).filter((s): s is number => s != null);
  const media = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  const porRota = ["entrevista", "revisao_humana", "banco_talentos", "sem_rota"].map((r) => ({
    rota: r,
    nome: r === "sem_rota" ? "Sem rota" : (ROTA_LABEL[r] ?? r),
    total: cands.filter((c) => (c.rota_sugerida ?? "sem_rota") === r).length,
  }));
  const vagaMap = new Map<string, number>();
  for (const c of cands) {
    const k = c.vagas?.titulo ?? c.vaga_codigo ?? "Sem vaga";
    vagaMap.set(k, (vagaMap.get(k) ?? 0) + 1);
  }
  const porVaga = [...vagaMap.entries()].map(([nome, total]) => ({ nome, total })).sort((a, b) => b.total - a.total);

  const cartoes = [
    { titulo: "Recebidas hoje", valor: recebidasHoje },
    { titulo: "Aguardando decisão", valor: aguardando },
    { titulo: "Encaminhadas p/ entrevista", valor: entrevista },
    { titulo: "Erros abertos", valor: extras.errosAbertos, alerta: extras.errosAbertos > 0 },
    { titulo: "Score médio", valor: media ?? "—" },
  ];

  return (
    <div>
      <PageHeader titulo="Painel" descricao="Visão geral das candidaturas processadas pela automação." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cartoes.map((c) => (
          <Card key={c.titulo}>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.titulo}</p>
              <p className={`mt-2 text-3xl font-semibold tabular-nums ${c.alerta ? "text-destructive" : ""}`}>{c.valor}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Por rota sugerida</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={rotaConfig} className="h-64 w-full">
              <BarChart data={porRota}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="nome" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} fontSize={12} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="total" radius={4}>
                  {porRota.map((r) => <Cell key={r.rota} fill={rotaCores[r.rota]} />)}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Por vaga</CardTitle></CardHeader>
          <CardContent>
            {porVaga.length === 0 ? (
              <p className="flex h-64 items-center justify-center text-sm text-muted-foreground">Nenhuma candidatura ainda.</p>
            ) : (
              <ChartContainer config={rotaConfig} className="h-64 w-full">
                <BarChart data={porVaga} layout="vertical" margin={{ left: 8 }}>
                  <CartesianGrid horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis type="category" dataKey="nome" width={150} tickLine={false} axisLine={false} fontSize={12} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="total" fill="var(--chart-2)" radius={4} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="pb-2"><CardTitle className="text-base">Últimas execuções</CardTitle></CardHeader>
        <CardContent>
          {extras.execucoes.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma execução registrada pela automação ainda.</p>
          ) : (
            <ul className="divide-y">
              {extras.execucoes.map((e) => (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <TipoBadge tipo={e.tipo} />
                      <span className="font-medium">{e.etapa}</span>
                      {e.candidatura_id && (
                        <Link to="/candidaturas/$id" params={{ id: e.candidatura_id }} className="font-mono text-xs text-primary hover:underline">
                          {(e.candidaturas as { codigo: string } | null)?.codigo}
                        </Link>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-muted-foreground">{e.mensagem}</p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <div className="font-mono">{e.execution_id}</div>
                    <div>{formatarData(e.created_at)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
