import { describe, it, expect } from "vitest";
import { agregadosDoFatServicos, agregadosDoFatPecas } from "@/lib/agregados-os";
import { lerRanking } from "./agregados";

const H = ["Consultor", "TMO Ref.", "ID O.S.", "Tipo", "Encerrada", "Serv. Líquido", "Consultor"];
const L = (ref: string, os: number, tipo: string, login: string, v: number) => ["X", ref, os, tipo, "05/11/2026", v, login];

describe("agregados nas O.S. Fechadas", () => {
  it("conta cada linha de código de agregado por consultor, sem O.S. internas", () => {
    const r = agregadosDoFatServicos([["O.S. Fechadas"], H,
      L("LIMPSIST", 76914, "C7", "ANDRESSA.O", 190), L("LIMP05", 76914, "C7", "ANDRESSA.O", 190),
      L("0000170", 76914, "C7", "ANDRESSA.O", 700), L("ALINHA01", 76897, "C7", "WESLEY.F", 300),
      L("LIMPSIST", 76845, "NN", "P.BENIGNO", 190), L("0000105.", 76901, "C7", "WESLEY.F", 264)])!;
    const q = (n: string, i: string) => r.registros.filter((x) => x.nome === n && x.item === i).reduce((a, x) => a + x.qtd, 0);
    expect(q("ANDRESSA.O", "limpar")).toBe(2);
    expect(q("ANDRESSA.O", "alinhamento")).toBe(1);
    expect(q("WESLEY.F", "alinhamento")).toBe(1);
    expect(q("P.BENIGNO", "limpar")).toBe(0);
    expect(r.registros.length).toBe(4);
  });
});

describe("agregados sem código", () => {
  const H2 = ["Consultor", "TMO Ref.", "TMO Descrição", "Tipo", "Encerrada", "Serv. Líquido", "Consultor"];
  const D = (ref: string, desc: string, login: string) => ["X", ref, desc, "C7", "05/11/2026", 100, login];
  it("reconhece pela descrição só quando o código vem vazio, mantendo LIMP10 em Limpar", () => {
    const r = agregadosDoFatServicos([H2,
      D("", "OXISANITIZAÇÃO PREMIUM", "P.BENIGNO"), D("", "Alinhamento", "ANDRESSA.O"),
      D("", "SANITIZAÇÃO DE CAPACETES", "GILBERTO.S"), D("9999", "OXISANITIZAÇÃO PREMIUM", "P.BENIGNO"),
      D("", "TROCA DE ÓLEO", "WESLEY.F")])!;
    const q = (i: string) => r.registros.filter((x) => x.item === i).reduce((a, x) => a + x.qtd, 0);
    expect(q("oxi")).toBe(1);
    expect(q("alinhamento")).toBe(1);
    expect(q("limpar")).toBe(1);
    expect(r.registros.length).toBe(3);
  });
});

describe("agregadosDoFatPecas", () => {
  it("importador da própria aba também exclui internas dos agregados gerais", () => {
    const r = lerRanking([["Cód. Item", "Quantidade", "Preço Final", "Venda", "Vendedor", "Tipo Os"], ["F96500200B2", 1, 117, "26/11/2026", "P.BENIGNO", "N7"], ["F96500200B2", 2, 234, "26/11/2026", "P.BENIGNO", "IU"]]);
    expect(r.servicos[0]?.qtd).toBe(1);
  });
  it("IU e NN só entram no complemento da campanha, nunca no agregado geral", () => {
    const raw = [["Cód. Item", "Quantidade", "Preço Final", "Venda", "Vendedor", "Tipo Os"],
      ["F96500200B2", 1, 117, "26/11/2026", "P.BENIGNO", "N7"],
      ["F96500200B2", 2, 234, "26/11/2026", "P.BENIGNO", "IU"],
      ["F96500200B2", 3, 351, "26/11/2026", "P.BENIGNO", "NN"]];
    expect(agregadosDoFatPecas(raw)?.registros[0]?.qtd).toBe(1);
    expect(agregadosDoFatPecas(raw, undefined, { apenasInternas: true })?.registros[0]?.qtd).toBe(5);
  });
  it.each(["MP10400400ABT", "F37200200AT", "MP18300200W"])("inclui o código Tunap auditado %s", codigo => {
    const r = agregadosDoFatPecas([["Cód. Item", "Quantidade", "Preço Final", "Venda", "Vendedor", "Tipo Os"], [codigo, 1, 100, "26/11/2026", "P.BENIGNO", "N7"]]);
    expect(r?.registros[0]).toMatchObject({ item: "tunap", qtd: 1, valor: 100 });
  });
  it("soma Tunap/Brazzo do faturamento de peças por vendedor e dia, sem O.S. internas", () => {
    const raw = [
      ["Cód. Item", "Quantidade", "Preço Final", "Venda", "Vendedor", "Tipo Os"],
      ["TUNAP7000", 2, 300, "16/10/2026 14:32:19", "ANDRESSA.O", "C7"],
      ["1350 117", 1, 100, "16/10/2026 10:00:00", "ANDRESSA.O", "C7"],
      ["TUNAP7000", 5, 500, "16/10/2026 10:00:00", "ANDRESSA.O", "IO"],
      ["AG60HD", 1, 2409, "16/10/2026 10:00:00", "ANDRESSA.O", "C7"],
    ];
    const r = agregadosDoFatPecas(raw)!;
    expect(r.registros.find((x) => x.item === "tunap")).toMatchObject({ qtd: 2, valor: 300, dia: "2026-10-16" });
    expect(r.registros.find((x) => x.item === "brazzo")?.qtd).toBe(1);
    expect(r.registros.length).toBe(2);
  });
});
