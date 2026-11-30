import { z } from "zod";

type Json = Record<string, unknown>;
const json = (body: Json, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
const falha = (erro: string, status = 400) => json({ ok: false, erro }, status);

async function iguaisTempoConstante(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = a.length === b.length ? 0 : 1;
  for (let i = 0; i < va.length; i++) diff |= (va[i] ?? 0) ^ (vb[i] ?? 0);
  return diff === 0;
}

const txt = (max: number) => z.string().max(max);
const optTxt = (max: number) => z.string().max(max).nullish();
const uuid = z.uuid();
const strArr = z.array(z.string().max(2000)).max(100).nullish();

const STATUS = ["recebida", "em_analise", "incompleta", "duplicada", "triada", "erro", "entrevista", "banco_talentos", "nao_seguir"] as const;

const schemas = {
  criar_candidatura: z.object({
    canal: z.enum(["formulario", "app", "email"]).default("formulario"),
    nome: txt(200).min(1),
    email: optTxt(254),
    email_informado: optTxt(254),
    telefone: optTxt(40),
    cep: optTxt(12),
    linkedin: optTxt(300),
    vaga_codigo: optTxt(60),
    texto_curriculo: optTxt(20000),
    arquivo_nome: optTxt(300),
    consentimento_lgpd: z.boolean().default(false),
    n8n_execution_id: optTxt(120),
  }),
  contexto: z.object({ candidatura_id: uuid.nullish(), email: z.email().max(254), vaga_codigo: optTxt(60) }),
  atualizar_candidatura: z.object({
    candidatura_id: uuid,
    campos: z
      .object({
        status: z.enum(STATUS),
        rota_sugerida: z.enum(["entrevista", "revisao_humana", "banco_talentos"]).nullable(),
        score: z.number().int().min(0).max(100).nullable(),
        criterios: z.unknown(),
        perfil: z.unknown(),
        resumo_ia: optTxt(10000),
        pontos_fortes: strArr,
        lacunas: strArr,
        perguntas_entrevista: strArr,
        alertas: strArr,
        motivos: strArr,
        prioridade: z.enum(["baixa", "media", "alta"]).nullable(),
        confianca: z.number().min(0).max(1).nullable(),
        cidade: optTxt(120),
        uf: optTxt(2),
        duplicada_de: uuid.nullable(),
        n8n_execution_id: optTxt(120),
      })
      .partial()
      .strict(),
  }),
  evento: z.object({
    candidatura_id: uuid.nullish(),
    etapa: txt(120).min(1),
    tipo: z.enum(["info", "sucesso", "alerta", "erro", "decisao"]).default("info"),
    origem: z.enum(["n8n", "humano", "app"]).default("n8n"),
    mensagem: optTxt(5000),
    dados: z.unknown().optional(),
    execution_id: optTxt(120),
  }),
  ia_execucao: z.object({
    candidatura_id: uuid.nullish(),
    modelo: optTxt(120),
    entrada_resumo: optTxt(5000),
    saida: z.unknown().optional(),
    latencia_ms: z.number().int().min(0).max(10_000_000).nullish(),
    sucesso: z.boolean().default(true),
    erro: optTxt(5000),
  }),
  notificar: z.object({
    candidatura_id: uuid.nullish(),
    destinatario: optTxt(254),
    titulo: txt(200).min(1),
    mensagem: optTxt(5000),
    prioridade: z.enum(["baixa", "media", "alta"]).default("media"),
    marcar_sla: z.boolean().optional(),
  }),
  registrar_erro: z.object({
    n8n_execution_id: optTxt(120),
    workflow: optTxt(200),
    no: optTxt(200),
    mensagem: optTxt(5000),
    candidatura_id: uuid.nullish(),
  }),
  pendentes_sla: z.object({}).passthrough(),
  consultar: z.object({ email: z.string().min(1).max(254), vaga_codigo: txt(60).min(1) }),
};

type Acao = keyof typeof schemas;

export async function tratarIntegracao(request: Request): Promise<Response> {
  try {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const recebida = request.headers.get("x-seleta-key") ?? "";
    const { data: seg } = await db.from("integracao_segredos").select("valor").eq("nome", "chave_integracao").maybeSingle();
    const esperada = seg?.valor ?? "";
    const ok = await iguaisTempoConstante(recebida, esperada);
    if (!esperada || !recebida || !ok) return falha("nao_autorizado", 401);

    let corpo: unknown;
    try {
      corpo = await request.json();
    } catch {
      return falha("json_invalido");
    }
    if (!corpo || typeof corpo !== "object") return falha("corpo_invalido");
    const acao = (corpo as Json)["acao"];
    if (typeof acao !== "string" || !(acao in schemas)) return falha("acao_invalida");
    const parsed = schemas[acao as Acao].safeParse(corpo);
    if (!parsed.success) {
      const campos = parsed.error.issues.map((i) => i.path.join(".") || "corpo");
      return json({ ok: false, erro: "dados_invalidos", campos }, 400);
    }
    const d = parsed.data as Json;

    switch (acao as Acao) {
      case "criar_candidatura": {
        const p = d as z.infer<typeof schemas.criar_candidatura>;
        const buscarExistente = async () => {
          if (!p.n8n_execution_id) return null;
          const { data: ex } = await db.from("candidaturas").select("id, codigo").eq("n8n_execution_id", p.n8n_execution_id).maybeSingle();
          return ex;
        };
        const existente = await buscarExistente();
        if (existente) return json({ ok: true, id: existente.id, codigo: existente.codigo, reaproveitada: true });
        let vaga_id: string | null = null;
        if (p.vaga_codigo) {
          const { data: v } = await db.from("vagas").select("id").eq("codigo", p.vaga_codigo).maybeSingle();
          vaga_id = v?.id ?? null;
        }
        const emailBruto = (p.email ?? "").trim();
        const emailValido = emailBruto && z.email().safeParse(emailBruto).success ? emailBruto.toLowerCase() : null;
        const motivos: string[] = [];
        if (!emailValido && p.email_informado) motivos.push(`E-mail informado inválido: ${p.email_informado}`);
        const { data, error } = await db
          .from("candidaturas")
          .insert({
            canal: p.canal, nome: p.nome, email: emailValido, ...(motivos.length ? { motivos } : {}), telefone: p.telefone ?? null, cep: p.cep ?? null,
            linkedin: p.linkedin ?? null, vaga_codigo: p.vaga_codigo ?? null, vaga_id,
            texto_curriculo: p.texto_curriculo ?? null, arquivo_nome: p.arquivo_nome ?? null,
            consentimento_lgpd: p.consentimento_lgpd, n8n_execution_id: p.n8n_execution_id ?? null,
          })
          .select("id, codigo")
          .single();
        if (error) {
          if (error.code === "23505") {
            const ex = await buscarExistente();
            if (ex) return json({ ok: true, id: ex.id, codigo: ex.codigo, reaproveitada: true });
          }
          throw error;
        }
        return json({ ok: true, id: data.id, codigo: data.codigo });
      }
      case "contexto": {
        const p = d as z.infer<typeof schemas.contexto>;
        let vaga = null;
        if (p.vaga_codigo) {
          const { data: v } = await db
            .from("vagas")
            .select("id,codigo,titulo,area,local,uf,modalidade,senioridade,descricao,requisitos,corte_entrevista,corte_banco,recrutador_nome,recrutador_email,status")
            .eq("codigo", p.vaga_codigo)
            .maybeSingle();
          vaga = v;
        }
        let duplicada = null;
        const desde = new Date(Date.now() - 180 * 864e5).toISOString();
        let q = db
          .from("candidaturas")
          .select("id,codigo,status,created_at")
          .ilike("email", p.email.replace(/[\\%_]/g, (c) => "\\" + c))
          .neq("status", "incompleta")
          .gte("created_at", desde)
          .order("created_at", { ascending: true })
          .limit(1);
        q = vaga ? q.eq("vaga_id", vaga.id) : p.vaga_codigo ? q.eq("vaga_codigo", p.vaga_codigo) : q.is("vaga_codigo", null);
        if (p.candidatura_id) q = q.neq("id", p.candidatura_id);
        const { data: dup } = await q;
        duplicada = dup?.[0] ?? null;
        if (vaga) {
          const { id: _id, ...resto } = vaga;
          void _id;
          return json({ ok: true, vaga: resto, duplicada });
        }
        return json({ ok: true, vaga: null, duplicada });
      }
      case "atualizar_candidatura": {
        const p = d as z.infer<typeof schemas.atualizar_candidatura>;
        if (Object.keys(p.campos).length === 0) return falha("sem_campos");
        const { data, error } = await db
          .from("candidaturas")
          .update({ ...(p.campos as Json), updated_at: new Date().toISOString() })
          .eq("id", p.candidatura_id)
          .select("id, codigo, status")
          .maybeSingle();
        if (error) throw error;
        if (!data) return falha("candidatura_nao_encontrada", 404);
        return json({ ok: true, ...data });
      }
      case "evento": {
        const p = d as z.infer<typeof schemas.evento>;
        const { data, error } = await db
          .from("eventos")
          .insert({
            candidatura_id: p.candidatura_id ?? null, etapa: p.etapa, tipo: p.tipo, origem: p.origem,
            mensagem: p.mensagem ?? null, dados: (p.dados ?? null) as never, execution_id: p.execution_id ?? null,
          })
          .select("id")
          .single();
        if (error) throw error;
        return json({ ok: true, id: data.id });
      }
      case "ia_execucao": {
        const p = d as z.infer<typeof schemas.ia_execucao>;
        const { data, error } = await db
          .from("ia_execucoes")
          .insert({
            candidatura_id: p.candidatura_id ?? null, modelo: p.modelo ?? null, entrada_resumo: p.entrada_resumo ?? null,
            saida: (p.saida ?? null) as never, latencia_ms: p.latencia_ms ?? null, sucesso: p.sucesso, erro: p.erro ?? null,
          })
          .select("id")
          .single();
        if (error) throw error;
        return json({ ok: true, id: data.id });
      }
      case "notificar": {
        const p = d as z.infer<typeof schemas.notificar>;
        const { data, error } = await db
          .from("notificacoes")
          .insert({
            candidatura_id: p.candidatura_id ?? null, destinatario: p.destinatario ?? null, titulo: p.titulo,
            mensagem: p.mensagem ?? null, prioridade: p.prioridade,
          })
          .select("id")
          .single();
        if (error) throw error;
        if (p.marcar_sla && p.candidatura_id) {
          await db.from("candidaturas").update({ sla_notificado_em: new Date().toISOString() }).eq("id", p.candidatura_id);
        }
        return json({ ok: true, id: data.id });
      }
      case "registrar_erro": {
        const p = { ...(d as z.infer<typeof schemas.registrar_erro>) };
        if (!p.candidatura_id && p.n8n_execution_id) {
          const { data: c } = await db.from("candidaturas").select("id").eq("n8n_execution_id", p.n8n_execution_id).maybeSingle();
          if (c) p.candidatura_id = c.id;
        }
        const { data, error } = await db
          .from("erros_execucao")
          .insert({
            n8n_execution_id: p.n8n_execution_id ?? null, workflow: p.workflow ?? null, no: p.no ?? null,
            mensagem: p.mensagem ?? null, candidatura_id: p.candidatura_id ?? null,
          })
          .select("id")
          .single();
        if (error) throw error;
        if (p.candidatura_id) {
          await db.from("candidaturas").update({ status: "erro", updated_at: new Date().toISOString() }).eq("id", p.candidatura_id);
          await db.from("eventos").insert({
            candidatura_id: p.candidatura_id, etapa: p.no ?? p.workflow ?? "execucao", tipo: "erro", origem: "n8n",
            mensagem: p.mensagem ?? "Erro na execução da automação",
            dados: { workflow: p.workflow ?? null, no: p.no ?? null },
            execution_id: p.n8n_execution_id ?? null,
          });
        }
        return json({ ok: true, id: data.id });
      }
      case "pendentes_sla": {
        const { data, error } = await db
          .from("candidaturas")
          .select("id,codigo,nome,status,rota_sugerida,updated_at,vagas(titulo,recrutador_email)")
          .in("status", ["triada", "erro"])
          .or(`sla_notificado_em.is.null,sla_notificado_em.lt.${new Date(Date.now() - 864e5).toISOString()}`)
          .order("updated_at", { ascending: true })
          .limit(500);
        if (error) throw error;
        const agora = Date.now();
        const itens = (data ?? []).map((c) => {
          const v = c.vagas as { titulo: string; recrutador_email: string | null } | null;
          return {
            id: c.id, codigo: c.codigo, nome: c.nome, vaga_titulo: v?.titulo ?? null, status: c.status,
            rota_sugerida: c.rota_sugerida,
            horas_em_fila: Math.round(((agora - new Date(c.updated_at).getTime()) / 36e5) * 10) / 10,
            recrutador_email: v?.recrutador_email ?? null,
          };
        });
        return json({ ok: true, itens });
      }
      case "consultar": {
        const p = d as z.infer<typeof schemas.consultar>;
        const { data, error } = await db
          .from("candidaturas")
          .select("codigo,status,rota_sugerida,score,created_at")
          .ilike("email", p.email.trim().replace(/[\\%_]/g, (c) => "\\" + c))
          .eq("vaga_codigo", p.vaga_codigo)
          .order("created_at", { ascending: false })
          .limit(5);
        if (error) throw error;
        return json({ ok: true, itens: data ?? [] });
      }
    }
  } catch (e) {
    console.error("integracao", e instanceof Error ? e.message : e);
    return falha("erro_interno", 500);
  }
}
