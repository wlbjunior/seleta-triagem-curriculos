import { cn } from "@/lib/utils";
import { ROTA_LABEL, STATUS_LABEL } from "@/lib/seleta";

export function ScoreBar({ score, className }: { score: number | null; className?: string }) {
  if (score == null) return <span className="text-xs text-muted-foreground">—</span>;
  const cor = score >= 75 ? "bg-success" : score >= 50 ? "bg-warning" : "bg-destructive";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="h-2 w-20 shrink-0 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", cor)} style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
      </div>
      <span className="w-7 text-right font-mono text-xs tabular-nums">{score}</span>
    </div>
  );
}

const rotaCor: Record<string, string> = {
  entrevista: "bg-success/15 text-success border-success/30",
  revisao_humana: "bg-warning/20 text-warning-foreground border-warning/40",
  banco_talentos: "bg-primary/10 text-primary border-primary/25",
};

export function RotaBadge({ rota }: { rota: string | null }) {
  if (!rota) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", rotaCor[rota] ?? "bg-muted")}>
      {ROTA_LABEL[rota] ?? rota}
    </span>
  );
}

const statusCor: Record<string, string> = {
  recebida: "bg-muted text-muted-foreground",
  em_analise: "bg-secondary text-secondary-foreground",
  incompleta: "bg-warning/20 text-warning-foreground",
  duplicada: "bg-warning/20 text-warning-foreground",
  triada: "bg-primary/10 text-primary",
  erro: "bg-destructive/15 text-destructive",
  entrevista: "bg-success/15 text-success",
  banco_talentos: "bg-accent text-accent-foreground",
  nao_seguir: "bg-muted text-muted-foreground line-through",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", statusCor[status] ?? "bg-muted")}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

const tipoCor: Record<string, string> = {
  info: "bg-muted text-muted-foreground",
  sucesso: "bg-success/15 text-success",
  alerta: "bg-warning/20 text-warning-foreground",
  erro: "bg-destructive/15 text-destructive",
  decisao: "bg-primary/10 text-primary",
};
const tipoLabel: Record<string, string> = { info: "Info", sucesso: "Sucesso", alerta: "Alerta", erro: "Erro", decisao: "Decisão" };

export function TipoBadge({ tipo }: { tipo: string }) {
  return <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-medium", tipoCor[tipo] ?? "bg-muted")}>{tipoLabel[tipo] ?? tipo}</span>;
}

export function PageHeader({ titulo, descricao, acoes }: { titulo: string; descricao?: string; acoes?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        {descricao && <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {acoes}
    </div>
  );
}
