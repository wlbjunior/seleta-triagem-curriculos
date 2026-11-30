import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lerRequisitos, MODALIDADE_LABEL, vagasQuery, type Requisito, type Vaga } from "@/lib/seleta";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/seleta/marcas";

export const Route = createFileRoute("/_authenticated/vagas")({
  head: () => ({
    meta: [
      { title: "Vagas — Seleta" },
      { name: "description", content: "Vagas, requisitos e cortes de score usados na triagem." },
      { property: "og:title", content: "Vagas — Seleta" },
      { property: "og:description", content: "Vagas, requisitos e cortes de score usados na triagem." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(vagasQuery()),
  component: Vagas,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "Erro ao carregar"}</p>,
});

type Form = Omit<Vaga, "id" | "created_at" | "requisitos"> & { id?: string; requisitos: Requisito[] };

const nova: Form = {
  codigo: "", titulo: "", area: "", local: "Fortaleza/CE", uf: "CE", modalidade: "presencial", senioridade: "", descricao: "",
  requisitos: [{ criterio: "", peso: 2, obrigatorio: false }], corte_entrevista: 75, corte_banco: 50,
  recrutador_nome: "Equipe de Recrutamento", recrutador_email: "recrutamento@cajueiro-demo.com", status: "aberta",
};

function Vagas() {
  const { data: vagas } = useSuspenseQuery(vagasQuery());
  const [edit, setEdit] = useState<Form | null>(null);
  return (
    <div>
      <PageHeader
        titulo="Vagas"
        descricao="Os requisitos e cortes definidos aqui são enviados à IA pela automação."
        acoes={<Button onClick={() => setEdit({ ...nova, requisitos: [...nova.requisitos] })}><Plus className="size-4" /> Nova vaga</Button>}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {vagas.map((v) => {
          const reqs = lerRequisitos(v.requisitos);
          return (
            <Card key={v.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-muted-foreground">{v.codigo}</p>
                    <h2 className="text-lg font-semibold">{v.titulo}</h2>
                    <p className="text-sm text-muted-foreground">{v.area} · {v.local} · {MODALIDADE_LABEL[v.modalidade] ?? v.modalidade}</p>
                  </div>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${v.status === "aberta" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                    {v.status === "aberta" ? "Aberta" : "Fechada"}
                  </span>
                </div>
                <ul className="mt-4 space-y-1.5 text-sm">
                  {reqs.map((r, i) => (
                    <li key={i} className="flex items-center justify-between gap-2">
                      <span className="min-w-0">{r.criterio}{r.obrigatorio && <span className="ml-2 text-xs font-medium text-primary">obrigatório</span>}</span>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">peso {r.peso}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                  <span>Entrevista ≥ {v.corte_entrevista} · Banco ≥ {v.corte_banco}</span>
                  <Button size="sm" variant="outline" onClick={() => setEdit({ ...v, requisitos: reqs })}>Editar</Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {edit && <Editor inicial={edit} fechar={() => setEdit(null)} />}
    </div>
  );
}

function Editor({ inicial, fechar }: { inicial: Form; fechar: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState<Form>(inicial);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const setReq = (i: number, patch: Partial<Requisito>) => set("requisitos", f.requisitos.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const m = useMutation({
    mutationFn: async () => {
      if (!f.codigo.trim() || !f.titulo.trim()) throw new Error("Código e título são obrigatórios.");
      if (f.corte_banco > f.corte_entrevista) throw new Error("O corte do banco de talentos deve ser menor ou igual ao de entrevista.");
      const requisitos = f.requisitos.filter((r) => r.criterio.trim()).map((r) => ({ criterio: r.criterio.trim(), peso: Math.min(3, Math.max(1, r.peso)), obrigatorio: r.obrigatorio }));
      const { id, ...resto } = f;
      const linha = { ...resto, codigo: f.codigo.trim().toUpperCase(), uf: f.uf ? f.uf.toUpperCase().slice(0, 2) : null, requisitos };
      const { error } = id ? await supabase.from("vagas").update(linha).eq("id", id) : await supabase.from("vagas").insert(linha);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Vaga salva.");
      qc.invalidateQueries({ queryKey: ["vagas"] });
      fechar();
    },
    onError: (e) => toast.error(e.message),
  });

  const txt = (k: "codigo" | "titulo" | "area" | "local" | "uf" | "senioridade" | "recrutador_nome" | "recrutador_email", label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`v-${k}`}>{label}</Label>
      <Input id={`v-${k}`} value={f[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
    </div>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && fechar()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader><DialogTitle>{f.id ? "Editar vaga" : "Nova vaga"}</DialogTitle></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          {txt("codigo", "Código")}
          {txt("titulo", "Título")}
          {txt("area", "Área")}
          {txt("senioridade", "Senioridade")}
          {txt("local", "Local (cidade/UF)")}
          {txt("uf", "UF")}
          <div className="space-y-1.5">
            <Label>Modalidade</Label>
            <Select value={f.modalidade} onValueChange={(v) => set("modalidade", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(MODALIDADE_LABEL).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={f.status} onValueChange={(v) => set("status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="aberta">Aberta</SelectItem><SelectItem value="fechada">Fechada</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="v-ce">Corte para entrevista</Label>
            <Input id="v-ce" type="number" min={0} max={100} value={f.corte_entrevista} onChange={(e) => set("corte_entrevista", Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="v-cb">Corte para banco de talentos</Label>
            <Input id="v-cb" type="number" min={0} max={100} value={f.corte_banco} onChange={(e) => set("corte_banco", Number(e.target.value))} />
          </div>
          {txt("recrutador_nome", "Recrutador responsável")}
          {txt("recrutador_email", "E-mail do recrutador")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="v-desc">Descrição</Label>
          <Textarea id="v-desc" rows={3} value={f.descricao ?? ""} onChange={(e) => set("descricao", e.target.value)} />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <Label>Requisitos</Label>
            <Button type="button" size="sm" variant="outline" onClick={() => set("requisitos", [...f.requisitos, { criterio: "", peso: 2, obrigatorio: false }])}>
              <Plus className="size-4" /> Adicionar
            </Button>
          </div>
          <div className="space-y-2">
            {f.requisitos.map((r, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_80px_auto_auto] items-center gap-2">
                <Input placeholder="Critério" aria-label="Critério" value={r.criterio} onChange={(e) => setReq(i, { criterio: e.target.value })} />
                <Select value={String(r.peso)} onValueChange={(v) => setReq(i, { peso: Number(v) })}>
                  <SelectTrigger aria-label="Peso"><SelectValue /></SelectTrigger>
                  <SelectContent>{[1, 2, 3].map((p) => <SelectItem key={p} value={String(p)}>Peso {p}</SelectItem>)}</SelectContent>
                </Select>
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Switch checked={r.obrigatorio} onCheckedChange={(v) => setReq(i, { obrigatorio: v })} /> Obrigatório
                </label>
                <Button type="button" size="icon" variant="ghost" aria-label="Remover requisito" onClick={() => set("requisitos", f.requisitos.filter((_, j) => j !== i))}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={fechar}>Cancelar</Button>
          <Button onClick={() => m.mutate()} disabled={m.isPending}>{m.isPending ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
