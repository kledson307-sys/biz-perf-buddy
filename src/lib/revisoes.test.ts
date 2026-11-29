import { describe, expect, it } from "vitest";
import { linhaRevisao } from "./revisoes";
import { classificarConsultor, lerPassagens, revisoesNoPeriodo, tecnicosDoFatServicos } from "./mecanicos";
import { osDasPassagens, retornosPorChassi } from "./diario-retorno";

describe("revisões auditadas", () => {
  it.each(["0000111", "0000111.", "0000119", "000011B", "0000119B"])("reconhece manutenção Moto %s", cod => {
    expect(linhaRevisao("N7", cod)).toBe(true);
  });
  it("lê BMW SERVICE sem código", () => expect(linhaRevisao("N7", "", "BMW SERVICE")).toBe(true));
  it("código preenchido não é substituído pela descrição", () => expect(linhaRevisao("N7", "9999999", "BMW SERVICE")).toBe(false));
  it("revisão de entrega interna nunca conta", () => expect(linhaRevisao("NN", "000011B", "REVISAO DE ENTREGA")).toBe(false));
  it("consultor conta a mesma O.S. apenas uma vez", () => {
    const mix = classificarConsultor([{ os: "1", tipo: "N7", cod: "000011B" }, { os: "1", tipo: "N7", cod: "", desc: "CONTROLE DE RODAGEM" }], true);
    expect(mix.rev).toEqual(["1"]); expect(mix.rep).toEqual([]);
  });
  it("período parcial usa a data da O.S. e não o total do mês", () => {
    const mix = { bsi: [], rev: ["1", "2"], gar: [], rep: [], dias: { "1": "2026-07-01", "2": "2026-07-20" } };
    expect(revisoesNoPeriodo(mix, true, "2026-07-15", "2026-07-26")).toBe(1);
  });
  it("O.S. legada sem data não é atribuída arbitrariamente ao corte de 26/11", () => {
    const mix = { bsi: [], rev: ["1", "2"], gar: [], rep: [], dias: { "1": "2026-11-20" } };
    expect(revisoesNoPeriodo(mix, true, "2026-07-01", "2026-11-26", "2026-11")).toBe(1);
    expect(revisoesNoPeriodo(mix, true, "2026-07-01", "2026-11-30", "2026-11")).toBe(2);
  });
  it("passagens históricas não são gravadas todas no mês aberto", () => {
    const raw = [["ID O.S.", "Tipo", "Consultor", "Produtivo", "TMO Ref.", "TMO Descrição", "Encerrada"],
      ["1", "N7", "P.BENIGNO", "JAIR", "", "BMW SERVICE", "01/07/2026"],
      ["2", "N7", "P.BENIGNO", "JAIR", "000011B", "", "20/11/2026"]];
    const r = lerPassagens(raw, "2026-11");
    expect(r.osIds).toEqual(["2"]); expect(r.consultores[0]?.mix?.rev).toEqual(["2"]);
  });
  it("revisão sem código não gera falso retorno", () => {
    const raw = [["ID O.S.", "Tipo", "Encerrada", "Chassi", "TMO Ref.", "TMO Descrição"],
      ["1", "N7", "01/11/2026", "CHASSI123", "555", "REPARO"],
      ["2", "N7", "10/11/2026", "CHASSI123", "", "BMW SERVICE"]];
    expect(retornosPorChassi(osDasPassagens(raw))).toEqual([]);
  });
});

describe("faturamento Flávio", () => {
  it("retira os R$ 1.550 da Estética e mantém os R$ 19.798,47 de serviços e as peças", () => {
    const raw = [["Produtivo", "Tipo", "Encerrada", "Serv. Líquido", "Itens Líquido"],
      ["FLAVIO PINHEIRO", "C7", "23/11/2026", 19798.47, 91571],
      ["FLAVIO PINHEIRO", "C1", "23/11/2026", 1550, 7448.2]];
    expect(tecnicosDoFatServicos(raw, "2026-11")?.rows[0]).toEqual({ nome: "FLAVIO PINHEIRO", servicos: 19798.47, pecas: 99019.2 });
  });
  it("não mistura faturamento de outros meses", () => {
    const raw = [["Produtivo", "Tipo", "Encerrada", "Serv. Líquido", "Itens Líquido"],
      ["FLAVIO PINHEIRO", "C7", "01/07/2026", 100, 50], ["FLAVIO PINHEIRO", "C7", "23/11/2026", 19798.47, 91571]];
    expect(tecnicosDoFatServicos(raw, "2026-11")?.rows[0]?.servicos).toBe(19798.47);
  });
});