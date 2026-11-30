import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { candidaturasQuery, formatarData, ROTA_LABEL, STATUS_LABEL, vagasQuery } from "@/lib/seleta";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader, RotaBadge, ScoreBar, StatusBadge } from "@/components/seleta/marcas";

type Busca = { vaga?: string; status?: string; rota?: string; q?: string };

export const Route = createFileRoute("/_authenticated/candidaturas/")({
  validateSearch: (s: Record<string, unknown>): Busca => {
    const out: Busca = {};
    for (const k of ["vaga", "status", "rota", "q"] as const) {
      const v = s[k];
      if (typeof v === "string" && v) out[k] = v;
    }
    return out;
  },
  head: () => ({
    meta: [
      { title: "Candidaturas — Seleta" },
      { name: "description", content: "Fila de candidaturas triadas pela IA." },
      { property: "og:title", content: "Candidaturas — Seleta" },
      { property: "og:description", content: "Fila de candidaturas triadas pela IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(candidaturasQuery()), context.queryClient.ensureQueryData(vagasQuery())]),
  component: Lista,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "Erro ao carregar"}</p>,
});

const TODOS = "__todos";

function Lista() {
  const busca = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: cands } = useSuspenseQuery(candidaturasQuery());
  const { data: vagas } = useSuspenseQuery(vagasQuery());

  const set = (k: keyof Busca, v: string) =>
    navigate({ to: ".", search: (prev) => { const n = { ...prev }; if (v && v !== TODOS) n[k] = v; else delete n[k]; return n; }, replace: true });

  const filtradas = useMemo(() => {
    const q = (busca.q ?? "").toLowerCase().trim();
    return cands.filter(
      (c) =>
        (!busca.vaga || c.vaga_id === busca.vaga) &&
        (!busca.status || c.status === busca.status) &&
        (!busca.rota || c.rota_sugerida === busca.rota) &&
        (!q || c.nome.toLowerCase().includes(q) || c.codigo.toLowerCase().includes(q)),
    );
  }, [cands, busca]);

  return (
    <div>
      <PageHeader titulo="Candidaturas" descricao={`${filtradas.length} de ${cands.length} candidaturas · atualização em tempo real`} />
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input placeholder="Buscar por nome ou código" defaultValue={busca.q ?? ""} onChange={(e) => set("q", e.target.value)} />
        <Select value={busca.vaga ?? TODOS} onValueChange={(v) => set("vaga", v)}>
          <SelectTrigger aria-label="Filtrar por vaga"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todas as vagas</SelectItem>
            {vagas.map((v) => <SelectItem key={v.id} value={v.id}>{v.titulo}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={busca.status ?? TODOS} onValueChange={(v) => set("status", v)}>
          <SelectTrigger aria-label="Filtrar por status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos os status</SelectItem>
            {Object.entries(STATUS_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={busca.rota ?? TODOS} onValueChange={(v) => set("rota", v)}>
          <SelectTrigger aria-label="Filtrar por rota sugerida"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todas as rotas</SelectItem>
            {Object.entries(ROTA_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="overflow-hidden rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Vaga</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Rota sugerida</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Alertas</TableHead>
              <TableHead>Recebida em</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtradas.length === 0 && (
              <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">Nenhuma candidatura encontrada.</TableCell></TableRow>
            )}
            {filtradas.map((c) => (
              <TableRow key={c.id} className="cursor-pointer">
                <TableCell className="font-mono text-xs">
                  <Link to="/candidaturas/$id" params={{ id: c.id }} className="text-primary hover:underline">{c.codigo}</Link>
                </TableCell>
                <TableCell className="font-medium">
                  <Link to="/candidaturas/$id" params={{ id: c.id }} className="hover:underline">{c.nome}</Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{c.vagas?.titulo ?? c.vaga_codigo ?? "—"}</TableCell>
                <TableCell><ScoreBar score={c.score} /></TableCell>
                <TableCell><RotaBadge rota={c.rota_sugerida} /></TableCell>
                <TableCell><StatusBadge status={c.status} /></TableCell>
                <TableCell className="text-center">
                  {(c.alertas?.length ?? 0) > 0 ? (
                    <span className="inline-flex min-w-6 justify-center rounded-full bg-warning/20 px-1.5 text-xs font-semibold text-warning-foreground">{c.alertas?.length}</span>
                  ) : <span className="text-xs text-muted-foreground">0</span>}
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatarData(c.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
