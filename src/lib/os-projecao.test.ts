import { describe, expect, it } from "vitest";
import { elegivelProjecao, projetarComOs, totaisOsQualificadas } from "@/lib/os-projecao";
import { lerOsTabela } from "@/lib/os-abertas";
import type { OsItem, Status } from "@/lib/os-controle";

const item = (st: Status, extras: Partial<OsItem> = {}): OsItem => ({ n: "70001", cons: "WESLEY.F", cli: "", mod: "", placa: "", emi: "01/11/2026", pec: 2000, serv: 1000, valor: 3000, dias: 1, obs: "", st, desde: "2026-11-01", tipo: "C7", ...extras });
const mes = "2026-11";

describe("Projeção + O.S. — critérios do gestor", () => {
  it("mantém a fórmula existente, sem mudar a projeção tradicional", () => {
    expect(projetarComOs(10000, 2000, 10, 20)).toBe(24000);
    expect(projetarComOs(10000, 0, 10, 20)).toBe(20000);
    expect(projetarComOs(10000, 2000, 0, 20)).toBe(0);
  });
  it("inclui Prontos/Faturar até no último dia", () => {
    expect(elegivelProjecao(item("pronto"), mes, "2026-11-30")).toBe(true);
  });
  it.each(["C4", "MG", "NG"])("garantia %s entra integralmente na importação e na projeção", (tipo) => {
    const rows = lerOsTabela([["Número", "Tipo", "Recep.", "Serv. Líquido", "Itens Líquido"], ["70001", tipo, "WESLEY.F", 1000, 2000]]);
    expect(rows).toEqual([{ nome: "WESLEY.F", servicos: 1000, pecas: 2000 }]);
    expect(totaisOsQualificadas([item("garantia", { tipo })], [], [{ id: "wesley", nome: "WESLEY.F" }], mes, "2026-11-30", "2026-11-26")).toEqual({ wesley: { s: 1000, p: 2000 } });
  });
  it("Em serviço/Fila entra com seis dias restantes e sai com cinco ou menos", () => {
    expect(elegivelProjecao(item("servico"), mes, "2026-11-24")).toBe(true);
    expect(elegivelProjecao(item("servico"), mes, "2026-11-25")).toBe(false);
    expect(elegivelProjecao(item("servico"), mes, "2026-11-30")).toBe(false);
    expect(elegivelProjecao(item("servico"), "2026-12", "2026-12-25")).toBe(true);
    expect(elegivelProjecao(item("servico"), "2026-12", "2026-12-26")).toBe(false);
  });
  it("peças exigem previsão válida no mês, sem usar prazo ausente, vencido ou no próximo mês", () => {
    expect(elegivelProjecao(item("pecas", { obs: "Previsão 30/11" }), mes, "2026-11-26")).toBe(true);
    expect(elegivelProjecao(item("pecas", { obs: "Previsão 01/12" }), mes, "2026-11-26")).toBe(false);
    expect(elegivelProjecao(item("pecas"), mes, "2026-11-26")).toBe(false);
    expect(elegivelProjecao(item("pecas", { obs: "Previsão 25/11" }), mes, "2026-11-26")).toBe(false);
  });
  it("a previsão manual tem prioridade sobre a observação", () => {
    expect(elegivelProjecao(item("pecas", { obs: "Previsão 30/11" }), mes, "2026-11-26", "2026-12-01")).toBe(false);
    expect(elegivelProjecao(item("pecas", { obs: "Previsão 01/12" }), mes, "2026-11-26", "2026-11-30")).toBe(true);
  });
  it.each(["diag", "autorizacao", "judicial", "encerrado", "outros"] as const)("não inclui %s", (status) => {
    expect(elegivelProjecao(item(status), mes, "2026-11-20")).toBe(false);
  });
  it("respeita baixa e judicial manuais, sem duplicar O.S. ou somar internas", () => {
    const itens = [item("pronto"), item("pronto"), item("garantia", { n: "70002" }), item("pronto", { n: "70003" }), item("garantia", { n: "70004", tipo: "IU" })];
    const ac = [{ os_n: "70002", acoes: { __encerrado: { feito: true } }, prev_manual: null }, { os_n: "70003", acoes: { __judicial: { feito: true } }, prev_manual: null }];
    expect(totaisOsQualificadas(itens, ac, [{ id: "w", nome: "WESLEY.F" }], mes, "2026-11-26", "2026-11-25")).toEqual({ w: { s: 1000, p: 2000 } });
  });
  it("respeita status manual recente; planilha posterior só o troca com observação nova", () => {
    const ac = (at: string) => [{ os_n: "70001", acoes: { __status: { feito: true, st: "pronto", at } }, prev_manual: null }];
    expect(totaisOsQualificadas([item("servico")], ac("2026-11-27"), [{ id: "w", nome: "WESLEY.F" }], mes, "2026-11-30", "2026-11-26")).toEqual({ w: { s: 1000, p: 2000 } });
    expect(totaisOsQualificadas([item("servico")], ac("2026-11-25"), [{ id: "w", nome: "WESLEY.F" }], mes, "2026-11-30", "2026-11-26")).toEqual({ w: { s: 1000, p: 2000 } });
    expect(totaisOsQualificadas([item("diag", { desde: "2026-11-26" })], ac("2026-11-25"), [{ id: "w", nome: "WESLEY.F" }], mes, "2026-11-30", "2026-11-26")).toEqual({});
  });
  it("não transfere referências de outro mês", () => {
    expect(elegivelProjecao(item("pronto"), mes, "2026-12-01")).toBe(false);
  });
  it("usa snapshots antigos sem inventar o tipo da O.S.", () => {
    const { tipo: omitido, ...legado } = item("garantia");
    expect(totaisOsQualificadas([legado], [], [{ id: "w", nome: "WESLEY.F" }], mes, "2026-11-30", "2026-11-26")).toEqual({ w: { s: 1000, p: 2000 } });
  });
});