export type Decisao = "entrevista" | "banco_talentos" | "nao_seguir";

export const DECISAO_LABEL: Record<Decisao, string> = {
  entrevista: "Chamar para entrevista",
  banco_talentos: "Banco de talentos",
  nao_seguir: "Não seguir",
};

export const MIN_JUSTIFICATIVA_NAO_SEGUIR = 15;

/** Retorna a mensagem de erro, ou null quando a decisão pode ser registrada. */
export function validarDecisao(decisao: Decisao, justificativa: string): string | null {
  if (decisao === "nao_seguir" && justificativa.trim().length < MIN_JUSTIFICATIVA_NAO_SEGUIR) {
    return `Para "Não seguir", escreva uma justificativa com pelo menos ${MIN_JUSTIFICATIVA_NAO_SEGUIR} caracteres.`;
  }
  return null;
}
