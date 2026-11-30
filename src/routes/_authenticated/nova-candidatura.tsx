import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { enviarParaAutomacao } from "@/lib/candidaturas.functions";
import { novaCandidaturaSchema, type NovaCandidatura } from "@/lib/nova-candidatura-schema";
import { vagasQuery } from "@/lib/seleta";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/seleta/marcas";

export const Route = createFileRoute("/_authenticated/nova-candidatura")({
  head: () => ({
    meta: [
      { title: "Nova candidatura — Seleta" },
      { name: "description", content: "Registrar candidatura recebida por e-mail e enviar para a automação." },
      { property: "og:title", content: "Nova candidatura — Seleta" },
      { property: "og:description", content: "Registrar candidatura recebida por e-mail e enviar para a automação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(vagasQuery()),
  component: Nova,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "Erro ao carregar"}</p>,
});

const vazio = { nome: "", email: "", telefone: "", cep: "", linkedin: "", vaga_codigo: "", texto_curriculo: "", consentimento_lgpd: false };

function Nova() {
  const { data: vagas } = useSuspenseQuery(vagasQuery());
  const abertas = vagas.filter((v) => v.status === "aberta");
  const enviar = useServerFn(enviarParaAutomacao);
  const [f, setF] = useState(vazio);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [resultado, setResultado] = useState<{ ok: boolean; msg: string } | null>(null);

  const m = useMutation({
    mutationFn: (d: NovaCandidatura) => enviar({ data: d }),
    onSuccess: (r) => {
      if (r.ok) {
        setResultado({ ok: true, msg: "Enviado para a automação — acompanhe em Candidaturas" });
        setF(vazio);
      } else setResultado({ ok: false, msg: r.erro });
    },
    onError: (e) => setResultado({ ok: false, msg: e.message }),
  });

  const set = (k: keyof typeof vazio, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setResultado(null);
    const r = novaCandidaturaSchema.safeParse(f);
    if (!r.success) {
      const out: Record<string, string> = {};
      for (const i of r.error.issues) out[String(i.path[0])] ??= i.message;
      setErros(out);
      return;
    }
    setErros({});
    m.mutate(r.data);
  }

  const campo = (k: "nome" | "email" | "telefone" | "cep" | "linkedin", label: string, type = "text") => (
    <div className="space-y-1.5">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} type={type} value={f[k]} onChange={(e) => set(k, e.target.value)} />
      {erros[k] && <p className="text-xs text-destructive">{erros[k]}</p>}
    </div>
  );

  return (
    <div className="max-w-3xl">
      <PageHeader titulo="Nova candidatura" descricao="Para currículos recebidos por e-mail. O envio passa pela mesma automação de triagem." />
      <Card>
        <CardContent className="p-6">
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {campo("nome", "Nome completo")}
              {campo("email", "E-mail", "email")}
              {campo("telefone", "Telefone")}
              {campo("cep", "CEP")}
              <div className="space-y-1.5">
                <Label htmlFor="vaga">Vaga</Label>
                <Select value={f.vaga_codigo} onValueChange={(v) => set("vaga_codigo", v)}>
                  <SelectTrigger id="vaga"><SelectValue placeholder="Selecione a vaga" /></SelectTrigger>
                  <SelectContent>
                    {abertas.map((v) => <SelectItem key={v.id} value={v.codigo}>{v.titulo} ({v.codigo})</SelectItem>)}
                  </SelectContent>
                </Select>
                {erros["vaga_codigo"] && <p className="text-xs text-destructive">{erros["vaga_codigo"]}</p>}
              </div>
              {campo("linkedin", "LinkedIn")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cv">Texto do currículo</Label>
              <Textarea id="cv" rows={12} value={f.texto_curriculo} onChange={(e) => set("texto_curriculo", e.target.value)} />
              <div className="flex justify-between text-xs">
                <span className="text-destructive">{erros["texto_curriculo"]}</span>
                <span className="text-muted-foreground">{f.texto_curriculo.length.toLocaleString("pt-BR")} / 20.000</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Checkbox id="lgpd" checked={f.consentimento_lgpd} onCheckedChange={(v) => set("consentimento_lgpd", v === true)} />
              <div>
                <Label htmlFor="lgpd" className="font-normal leading-snug">
                  O candidato consentiu com o tratamento dos seus dados pessoais para fins de recrutamento, conforme a LGPD.
                </Label>
                {erros["consentimento_lgpd"] && <p className="text-xs text-destructive">{erros["consentimento_lgpd"]}</p>}
              </div>
            </div>
            {resultado && (
              <div className={`rounded-md border p-3 text-sm ${resultado.ok ? "border-success/40 bg-success/10 text-success" : "border-destructive/40 bg-destructive/10 text-destructive"}`}>
                {resultado.msg}
                {resultado.ok && <> · <Link to="/candidaturas" className="underline">Abrir Candidaturas</Link></>}
              </div>
            )}
            <Button type="submit" disabled={m.isPending}>{m.isPending ? "Enviando…" : "Enviar para a automação"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
