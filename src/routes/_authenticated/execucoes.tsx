import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { errosQuery, eventosQuery, formatarData, iaQuery } from "@/lib/seleta";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { PageHeader, TipoBadge } from "@/components/seleta/marcas";

export const Route = createFileRoute("/_authenticated/execucoes")({
  head: () => ({
    meta: [
      { title: "Execuções e erros — Seleta" },
      { name: "description", content: "Trilha de auditoria, chamadas à IA e erros da automação." },
      { property: "og:title", content: "Execuções e erros — Seleta" },
      { property: "og:description", content: "Trilha de auditoria, chamadas à IA e erros da automação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(eventosQuery()),
      context.queryClient.ensureQueryData(iaQuery()),
      context.queryClient.ensureQueryData(errosQuery()),
    ]),
  component: Execucoes,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "Erro ao carregar"}</p>,
});

const TODOS = "__todos";

function CodLink({ id, codigo }: { id: string | null; codigo: string | undefined }) {
  if (!id) return <span className="text-muted-foreground">—</span>;
  return <Link to="/candidaturas/$id" params={{ id }} className="font-mono text-xs text-primary hover:underline">{codigo ?? "abrir"}</Link>;
}

function Execucoes() {
  const { data: eventos } = useSuspenseQuery(eventosQuery());
  const { data: ia } = useSuspenseQuery(iaQuery());
  const { data: erros } = useSuspenseQuery(errosQuery());
  const qc = useQueryClient();
  const [tipo, setTipo] = useState(TODOS);
  const [etapa, setEtapa] = useState(TODOS);
  const etapas = useMemo(() => [...new Set(eventos.map((e) => e.etapa))].sort(), [eventos]);
  const evs = eventos.filter((e) => (tipo === TODOS || e.tipo === tipo) && (etapa === TODOS || e.etapa === etapa));
  const abertos = erros.filter((e) => !e.resolvido).length;

  const resolver = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("erros_execucao").update({ resolvido: true }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Erro marcado como resolvido.");
      qc.invalidateQueries({ queryKey: ["erros"] });
      qc.invalidateQueries({ queryKey: ["painel"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader titulo="Execuções e erros" descricao="Tudo o que a automação registrou, em ordem cronológica reversa." />
      <Tabs defaultValue="eventos">
        <TabsList>
          <TabsTrigger value="eventos">Eventos</TabsTrigger>
          <TabsTrigger value="ia">Chamadas à IA</TabsTrigger>
          <TabsTrigger value="erros">Erros{abertos > 0 ? ` (${abertos})` : ""}</TabsTrigger>
        </TabsList>

        <TabsContent value="eventos" className="mt-4">
          <div className="mb-3 flex flex-wrap gap-2">
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger className="w-44" aria-label="Filtrar por tipo"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos os tipos</SelectItem>
                {["info", "sucesso", "alerta", "erro", "decisao"].map((t) => <SelectItem key={t} value={t}><TipoBadge tipo={t} /></SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={etapa} onValueChange={setEtapa}>
              <SelectTrigger className="w-56" aria-label="Filtrar por etapa"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todas as etapas</SelectItem>
                {etapas.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>Quando</TableHead><TableHead>Tipo</TableHead><TableHead>Etapa</TableHead><TableHead>Origem</TableHead><TableHead>Candidatura</TableHead><TableHead>Mensagem</TableHead><TableHead>Execução</TableHead></TableRow></TableHeader>
              <TableBody>
                {evs.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Nenhum evento.</TableCell></TableRow>}
                {evs.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-xs">{formatarData(e.created_at)}</TableCell>
                    <TableCell><TipoBadge tipo={e.tipo} /></TableCell>
                    <TableCell className="text-sm">{e.etapa}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{e.origem}</TableCell>
                    <TableCell><CodLink id={e.candidatura_id} codigo={e.candidaturas?.codigo} /></TableCell>
                    <TableCell className="max-w-md text-sm text-muted-foreground">{e.mensagem}</TableCell>
                    <TableCell className="font-mono text-xs">{e.execution_id ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="ia" className="mt-4">
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>Quando</TableHead><TableHead>Candidatura</TableHead><TableHead>Modelo</TableHead><TableHead>Latência</TableHead><TableHead>Resultado</TableHead><TableHead>Entrada</TableHead></TableRow></TableHeader>
              <TableBody>
                {ia.length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Nenhuma chamada registrada.</TableCell></TableRow>}
                {ia.map((x) => (
                  <TableRow key={x.id}>
                    <TableCell className="whitespace-nowrap text-xs">{formatarData(x.created_at)}</TableCell>
                    <TableCell><CodLink id={x.candidatura_id} codigo={x.candidaturas?.codigo} /></TableCell>
                    <TableCell className="font-mono text-xs">{x.modelo ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{x.latencia_ms != null ? `${x.latencia_ms} ms` : "—"}</TableCell>
                    <TableCell>{x.sucesso ? <span className="text-sm text-success">Sucesso</span> : <span className="text-sm text-destructive">Falha{x.erro ? `: ${x.erro}` : ""}</span>}</TableCell>
                    <TableCell className="max-w-sm truncate text-xs text-muted-foreground">{x.entrada_resumo}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="erros" className="mt-4">
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>Quando</TableHead><TableHead>Workflow</TableHead><TableHead>Nó</TableHead><TableHead>Mensagem</TableHead><TableHead>Candidatura</TableHead><TableHead>Execução</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {erros.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Nenhum erro registrado.</TableCell></TableRow>}
                {erros.map((e) => (
                  <TableRow key={e.id} className={e.resolvido ? "opacity-60" : ""}>
                    <TableCell className="whitespace-nowrap text-xs">{formatarData(e.created_at)}</TableCell>
                    <TableCell className="text-sm">{e.workflow ?? "—"}</TableCell>
                    <TableCell className="text-sm">{e.no ?? "—"}</TableCell>
                    <TableCell className="max-w-md text-sm text-destructive">{e.mensagem}</TableCell>
                    <TableCell><CodLink id={e.candidatura_id} codigo={e.candidaturas?.codigo} /></TableCell>
                    <TableCell className="font-mono text-xs">{e.n8n_execution_id ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      {e.resolvido ? <span className="text-xs text-muted-foreground">Resolvido</span> : (
                        <Button size="sm" variant="outline" disabled={resolver.isPending} onClick={() => resolver.mutate(e.id)}>Marcar como resolvido</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
