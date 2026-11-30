import { z } from "zod";

export const novaCandidaturaSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome").max(200),
  email: z.email("E-mail inválido").max(254),
  telefone: z.string().trim().max(40),
  cep: z.string().trim().max(12),
  linkedin: z.string().trim().max(300),
  vaga_codigo: z.string().min(1, "Selecione a vaga").max(60),
  texto_curriculo: z.string().trim().min(50, "Cole o texto do currículo (mínimo 50 caracteres)").max(20000, "Máximo de 20.000 caracteres"),
  consentimento_lgpd: z.literal(true, { error: "O consentimento é obrigatório" }),
});
export type NovaCandidatura = z.infer<typeof novaCandidaturaSchema>;
