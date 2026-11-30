import { describe, expect, it } from "vitest";
import { validarDecisao } from "@/lib/decisao";

describe("validarDecisao", () => {
  it("exige justificativa de no mínimo 15 caracteres para Não seguir", () => {
    expect(validarDecisao("nao_seguir", "curta demais")).not.toBeNull();
    expect(validarDecisao("nao_seguir", "   abc           ")).not.toBeNull();
    expect(validarDecisao("nao_seguir", "123456789012345")).toBeNull();
  });
  it("não exige justificativa para entrevista ou banco de talentos", () => {
    expect(validarDecisao("entrevista", "")).toBeNull();
    expect(validarDecisao("banco_talentos", "")).toBeNull();
  });
});
