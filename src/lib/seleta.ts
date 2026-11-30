import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Vaga = Database["public"]["Tables"]["vagas"]["Row"];
export type Candidatura = Database["public"]["Tables"]["candidaturas"]["Row"];
export type Evento = Database["public"]["Tables"]["eventos"]["Row"];
export type IaExecucao = Database["public"]["Tables"]["ia_execucoes"]["Row"];
export type ErroExecucao = Database["public"]["Tables"]["erros_execucao"]["Row"];
export type Notificacao = Database["public"]["Tables"]["notificacoes"]["Row"];

export type Requisito = { criterio: string; peso: number; obrigatorio: boolean };
export type CriterioAvaliado = {
  criterio?: string;
  nota?: number;
  peso?: number;
  obrigatorio?: boolean;
  evidencia?: string;
};

export const STATUS_LABEL: Record<string, string> = {
  recebida: "Recebida",
  em_analise: "Em análise",
  incompleta: "Incompleta",
  duplicada: "Duplicada",
  triada: "Aguardando decisão",
  erro: "Erro",
  entrevista: "Entrevista",
  banco_talentos: "Banco de talentos",
  nao_seguir: "Não seguir",
};

export const ROTA_LABEL: Record<string, string> = {
  entrevista: "Entrevista",
  revisao_humana: "Revisão humana",
  banco_talentos: "Banco de talentos",
};

export const MODALIDADE_LABEL: Record<string, string> = {
  presencial: "Presencial",
  hibrido: "Híbrido",
  remoto: "Remoto",
};

export function formatarData(iso: string | null | undefined, comHora = true) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", comHora ? { dateStyle: "short", timeStyle: "short" } : { dateStyle: "short" });
}

export function lerRequisitos(v: unknown): Requisito[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => ({
      criterio: String(r["criterio"] ?? ""),
      peso: Number(r["peso"] ?? 1),
      obrigatorio: Boolean(r["obrigatorio"]),
    }));
}

export function lerCriterios(v: unknown): CriterioAvaliado[] {
  const arr = Array.isArray(v) ? v : v && typeof v === "object" && Array.isArray((v as Record<string, unknown>)["itens"]) ? ((v as Record<string, unknown>)["itens"] as unknown[]) : [];
  return arr
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => {
      const out: CriterioAvaliado = {};
      if (r["criterio"] != null) out.criterio = String(r["criterio"]);
      if (r["nota"] != null) out.nota = Number(r["nota"]);
      if (r["peso"] != null) out.peso = Number(r["peso"]);
      if (r["obrigatorio"] != null) out.obrigatorio = Boolean(r["obrigatorio"]);
      const ev = r["evidencia"] ?? r["evidencia_citada"];
      if (ev != null) out.evidencia = String(ev);
      return out;
    });
}

async function unwrap<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}

export const vagasQuery = () =>
  queryOptions({
    queryKey: ["vagas"],
    queryFn: () => unwrap(supabase.from("vagas").select("*").order("created_at")),
  });

export type CandidaturaLista = Pick<
  Candidatura,
  "id" | "codigo" | "nome" | "email" | "vaga_id" | "vaga_codigo" | "score" | "rota_sugerida" | "status" | "alertas" | "created_at" | "updated_at"
> & { vagas: { titulo: string } | null };

export const candidaturasQuery = () =>
  queryOptions({
    queryKey: ["candidaturas"],
    queryFn: () =>
      unwrap(
        supabase
          .from("candidaturas")
          .select("id,codigo,nome,email,vaga_id,vaga_codigo,score,rota_sugerida,status,alertas,created_at,updated_at,vagas(titulo)")
          .order("created_at", { ascending: false })
          .limit(1000),
      ) as Promise<CandidaturaLista[]>,
  });

export const candidaturaQuery = (id: string) =>
  queryOptions({
    queryKey: ["candidatura", id],
    queryFn: async () => {
      const [c, ev, ia] = await Promise.all([
        unwrap(supabase.from("candidaturas").select("*, vagas(*)").eq("id", id).maybeSingle()),
        unwrap(supabase.from("eventos").select("*").eq("candidatura_id", id).order("created_at", { ascending: true })),
        unwrap(supabase.from("ia_execucoes").select("*").eq("candidatura_id", id).order("created_at", { ascending: false })),
      ]);
      return { candidatura: c as (Candidatura & { vagas: Vaga | null }) | null, eventos: ev as Evento[], ia: ia as IaExecucao[] };
    },
  });

export const eventosQuery = () =>
  queryOptions({
    queryKey: ["eventos"],
    queryFn: () =>
      unwrap(
        supabase.from("eventos").select("*, candidaturas(codigo)").order("created_at", { ascending: false }).limit(500),
      ) as Promise<(Evento & { candidaturas: { codigo: string } | null })[]>,
  });

export const iaQuery = () =>
  queryOptions({
    queryKey: ["ia_execucoes"],
    queryFn: () =>
      unwrap(
        supabase.from("ia_execucoes").select("*, candidaturas(codigo)").order("created_at", { ascending: false }).limit(500),
      ) as Promise<(IaExecucao & { candidaturas: { codigo: string } | null })[]>,
  });

export const errosQuery = () =>
  queryOptions({
    queryKey: ["erros"],
    queryFn: () =>
      unwrap(
        supabase.from("erros_execucao").select("*, candidaturas(codigo)").order("created_at", { ascending: false }).limit(500),
      ) as Promise<(ErroExecucao & { candidaturas: { codigo: string } | null })[]>,
  });

export const notificacoesQuery = () =>
  queryOptions({
    queryKey: ["notificacoes"],
    queryFn: () =>
      unwrap(supabase.from("notificacoes").select("*").eq("lida", false).order("created_at", { ascending: false }).limit(50)) as Promise<Notificacao[]>,
  });
