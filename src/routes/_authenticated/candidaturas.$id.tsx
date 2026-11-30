import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { candidaturaQuery, formatarData, lerCriterios, ROTA_LABEL } from "@/lib/seleta";
import { DECISAO_LABEL, validarDecisao, type Decisao } from "@/lib/decisao";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RotaBadge, ScoreBar, StatusBadge, TipoBadge } from "@/components/seleta/marcas";

export const Route = createFileRoute("/_authenticated/candidaturas/$id")({
  head: () => ({
    meta: [
      { title: "Candidatura — Seleta" },
      { name: "description", content: "Parecer da IA, critérios, trilha de auditoria e decisão do recrutador." },
      { property: "og:title", content: "Candidatura — Seleta" },
      { property: "og:description", content: "Parecer da IA, critérios, trilha de auditoria e decisão do recrutador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const d = await context.queryClient.ensureQueryData(candidaturaQuery(params.id));
    if (!d.candidatura) throw notFound();
  },
  component: Detalhe,
  notFoundComponent: () => (
    <div className="py-16 text-center">
      <p className="text-lg font-medium">Candidatura não encontrada.</p>
      <Link to="/candidaturas" className="mt-3 inline-block text-primary hover:underline">Voltar para a lista</Link>
    </div>
  ),
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "Erro ao carregar"}</p>,
});

function Lista({ itens, vazio }: { itens: string[] | null; vazio: string }) {
  if (!itens?.length) return <p className="text-sm text-muted-foreground">{vazio}</p>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {itens.map((i, k) => <li key={k}>{i}</li>)}
    </ul>
  );
}

function Detalhe() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(candidaturaQuery(id));
  const c = data.candidatura!;
  const criterios = lerCriterios(c.criterios);

  return (
    <div className="space-y-6">
      <div>
        <Link to="/candidaturas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Candidaturas
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{c.nome}</h1>
          <span className="font-mono text-sm text-muted-foreground">{c.codigo}</span>
          <StatusBadge status={c.status} />
          <RotaBadge rota={c.rota_sugerida} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {c.vagas?.titulo ?? c.vaga_codigo ?? "Sem vaga vinculada"} · recebida em {formatarData(c.created_at)} via {c.canal}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Parecer da IA</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm leading-relaxed">{c.resumo_ia ?? "A IA ainda não emitiu parecer para esta candidatura."}</p>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><h3 className="mb-2 text-sm font-semibold">Pontos fortes</h3><Lista itens={c.pontos_fortes} vazio="—" /></div>
                <div><h3 className="mb-2 text-sm font-semibold">Lacunas</h3><Lista itens={c.lacunas} vazio="—" /></div>
              </div>
              <div><h3 className="mb-2 text-sm font-semibold">Perguntas sugeridas para entrevista</h3><Lista itens={c.perguntas_entrevista} vazio="—" /></div>
              {(c.alertas?.length ?? 0) > 0 && (
                <div className="rounded-md border border-warning/40 bg-warning/10 p-3">
                  <h3 className="mb-1 text-sm font-semibold text-warning-foreground">Alertas</h3>
                  <Lista itens={c.alertas} vazio="" />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Critérios da vaga</CardTitle></CardHeader>
            <CardContent>
              {criterios.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sem avaliação por critério.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Critério</TableHead>
                      <TableHead className="text-center">Nota (0–5)</TableHead>
                      <TableHead className="text-center">Peso</TableHead>
                      <TableHead className="text-center">Obrigatório</TableHead>
                      <TableHead>Evidência citada</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {criterios.map((k, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{k.criterio ?? "—"}</TableCell>
                        <TableCell className="text-center font-mono">{k.nota ?? "—"}</TableCell>
                        <TableCell className="text-center font-mono">{k.peso ?? "—"}</TableCell>
                        <TableCell className="text-center">{k.obrigatorio ? "Sim" : "Não"}</TableCell>
                        <TableCell className="max-w-sm text-sm italic text-muted-foreground">{k.evidencia ? `“${k.evidencia}”` : "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              <div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-[auto_minmax(0,1fr)]">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Score final</p>
                  <p className="text-3xl font-semibold tabular-nums">{c.score ?? "—"}</p>
                  <ScoreBar score={c.score} className="mt-1" />
                  {c.confianca != null && <p className="mt-2 text-xs text-muted-foreground">Confiança: {Math.round(Number(c.confianca) * 100)}%</p>}
                  {c.prioridade && <p className="text-xs text-muted-foreground">Prioridade: {c.prioridade}</p>}
                </div>
                <div>
                  <p className="mb-1 text-sm font-semibold">Motivos da rota {c.rota_sugerida ? `“${ROTA_LABEL[c.rota_sugerida]}”` : ""}</p>
                  <Lista itens={c.motivos} vazio="Sem motivos registrados." />
                </div>
              </div>
            </CardContent>
          </Card>

          <Accordion type="single" collapsible className="rounded-lg border bg-card px-4">
            <AccordionItem value="cv" className="border-0">
              <AccordionTrigger>Currículo original {c.arquivo_nome ? `(${c.arquivo_nome})` : ""}</AccordionTrigger>
              <AccordionContent>
                <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-md bg-muted p-4 font-sans text-sm">{c.texto_curriculo ?? "Sem texto."}</pre>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Linha do tempo</CardTitle></CardHeader>
            <CardContent>
              {data.eventos.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum evento.</p> : (
                <ol className="relative space-y-4 border-l pl-5">
                  {data.eventos.map((e) => (
                    <li key={e.id} className="relative">
                      <span className="absolute -left-[25px] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary" />
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <TipoBadge tipo={e.tipo} />
                        <span className="font-medium">{e.etapa}</span>
                        <span className="text-xs text-muted-foreground">origem: {e.origem}</span>
                      </div>
                      {e.mensagem && <p className="mt-1 text-sm text-muted-foreground">{e.mensagem}</p>}
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatarData(e.created_at)}{e.execution_id && <> · <span className="font-mono">{e.execution_id}</span></>}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Chamadas à IA</CardTitle></CardHeader>
            <CardContent>
              {data.ia.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma chamada registrada.</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead>Quando</TableHead><TableHead>Modelo</TableHead><TableHead>Latência</TableHead><TableHead>Resultado</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {data.ia.map((x) => (
                      <TableRow key={x.id}>
                        <TableCell className="text-xs">{formatarData(x.created_at)}</TableCell>
                        <TableCell className="font-mono text-xs">{x.modelo ?? "—"}</TableCell>
                        <TableCell className="font-mono text-xs">{x.latencia_ms != null ? `${x.latencia_ms} ms` : "—"}</TableCell>
                        <TableCell>{x.sucesso ? <span className="text-sm text-success">Sucesso</span> : <span className="text-sm text-destructive">Falha{x.erro ? `: ${x.erro}` : ""}</span>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Decisao c={c} />
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Contato</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Campo k="E-mail" v={c.email} />
              <Campo k="Telefone" v={c.telefone} />
              <Campo k="CEP" v={c.cep} />
              <Campo k="Cidade/UF" v={c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ""}` : null} />
              <Campo k="LinkedIn" v={c.linkedin} />
              <Campo k="Consentimento LGPD" v={c.consentimento_lgpd ? "Sim" : "Não"} />
              {c.n8n_execution_id && <Campo k="Execução n8n" v={c.n8n_execution_id} mono />}
              {c.duplicada_de && (
                <p className="pt-1"><Link to="/candidaturas/$id" params={{ id: c.duplicada_de }} className="text-primary hover:underline">Ver candidatura original (duplicada)</Link></p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Campo({ k, v, mono }: { k: string; v: string | null; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
      <span className="text-muted-foreground">{k}</span>
      <span className={`break-words ${mono ? "font-mono text-xs" : ""}`}>{v || "—"}</span>
    </div>
  );
}

function Decisao({ c }: { c: { id: string; status: string; decisao_humana: string | null; justificativa: string | null; decidido_por: string | null; decidido_em: string | null } }) {
  const qc = useQueryClient();
  const [justificativa, setJustificativa] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const m = useMutation({
    mutationFn: async (decisao: Decisao) => {
      const { data: u } = await supabase.auth.getUser();
      const email = u.user?.email ?? "desconhecido";
      const agora = new Date().toISOString();
      const just = justificativa.trim() || null;
      const { error } = await supabase
        .from("candidaturas")
        .update({ status: decisao, decisao_humana: decisao, justificativa: just, decidido_por: email, decidido_em: agora, updated_at: agora })
        .eq("id", c.id);
      if (error) throw new Error(error.message);
      const { error: e2 } = await supabase.from("eventos").insert({
        candidatura_id: c.id,
        etapa: "decisao_recrutador",
        tipo: "decisao",
        origem: "humano",
        mensagem: `${DECISAO_LABEL[decisao]} — decidido por ${email}`,
        dados: { decisao, justificativa: just, status_anterior: c.status },
      });
      if (e2) throw new Error(e2.message);
    },
    onSuccess: () => {
      toast.success("Decisão registrada.");
      setJustificativa("");
      qc.invalidateQueries({ queryKey: ["candidatura", c.id] });
      qc.invalidateQueries({ queryKey: ["candidaturas"] });
      qc.invalidateQueries({ queryKey: ["painel"] });
    },
    onError: (e) => toast.error(`Não foi possível registrar: ${e.message}`),
  });

  function decidir(d: Decisao) {
    const msg = validarDecisao(d, justificativa);
    setErro(msg);
    if (!msg) m.mutate(d);
  }

  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-2"><CardTitle className="text-base">Decisão do recrutador</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2 rounded-md bg-secondary p-3 text-xs text-secondary-foreground">
          <ShieldCheck className="size-4 shrink-0" />
          <span>A IA sugere; a decisão final é sempre de uma pessoa (LGPD, art. 20).</span>
        </div>
        {c.decisao_humana && (
          <div className="rounded-md border p-3 text-sm">
            <p><span className="text-muted-foreground">Última decisão:</span> <strong>{DECISAO_LABEL[c.decisao_humana as Decisao] ?? c.decisao_humana}</strong></p>
            <p className="text-xs text-muted-foreground">por {c.decidido_por} em {formatarData(c.decidido_em)}</p>
            {c.justificativa && <p className="mt-1 text-xs italic">“{c.justificativa}”</p>}
          </div>
        )}
        <Textarea
          placeholder="Justificativa (obrigatória para “Não seguir”, mínimo 15 caracteres)"
          aria-label="Justificativa"
          value={justificativa}
          onChange={(e) => setJustificativa(e.target.value)}
          rows={3}
        />
        {erro && <p className="text-xs text-destructive">{erro}</p>}
        <div className="grid gap-2">
          <Button disabled={m.isPending} onClick={() => decidir("entrevista")}>Chamar para entrevista</Button>
          <Button disabled={m.isPending} variant="secondary" onClick={() => decidir("banco_talentos")}>Banco de talentos</Button>
          <Button disabled={m.isPending} variant="outline" className="text-destructive" onClick={() => decidir("nao_seguir")}>Não seguir</Button>
        </div>
      </CardContent>
    </Card>
  );
}
