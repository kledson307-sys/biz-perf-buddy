import { describe, it, expect } from "vitest";
import { blocoMec, classificar, lerPassagens, ocultoDaLista } from "@/lib/mecanicos";

describe("técnico desligado", () => {
  it("retira Matheus da Paz das listas sem ocultar Matheus Felix", () => {
    expect(ocultoDaLista("  Matheus   da Paz  ")).toBe(true);
    expect(ocultoDaLista("MATHEUS FELIX DA SILVA")).toBe(false);
  });
  it("preserva a produção histórica de Matheus nos totais da oficina", () => {
    const bloco = blocoMec([{ nome: "MATHEUS DA PAZ", grupo: "carro", servicos: 1047.2, pecas: 1395.6, passagens: 9, meta_servicos: 10000, meta_pecas: 20000 }], 10, 22);
    expect(bloco.S.real).toBe(1047.2);
    expect(bloco.P.real).toBe(1395.6);
    expect(bloco.pass).toBe(9);
  });
});

describe("passagens por categoria", () => {
  it("separa as 5 categorias e conta cada O.S. uma vez", () => {
    const c = classificar([
      { os: "1", tipo: "BS", cod: "" }, { os: "1", tipo: "BS", cod: "x" },
      { os: "2", tipo: "C7", cod: "0000105." }, { os: "2", tipo: "C7", cod: "y" },
      { os: "3", tipo: "C7", cod: "z" }, { os: "4", tipo: "MG", cod: "" },
      { os: "5", tipo: "C4", cod: "" }, { os: "6", tipo: "CF", cod: "" }, { os: "7", tipo: "MS", cod: "" },
    ]);
    expect(c.bs).toEqual(["1"]); expect(c.rev).toEqual(["2"]); expect(c.pagos).toEqual(["3"]);
    expect(c.c4.sort()).toEqual(["4", "5"]); expect(c.funilaria.sort()).toEqual(["6", "7"]);
  });
  it("ignora O.S. internas IO/IP/IU/IN/NN para técnico e consultor", () => {
    const r = lerPassagens([
      ["ID O.S.", "Consultor", "Produtivo", "TMO Ref.", "Tipo"],
      ["10", "ANDRESSA.O", "ORLANDO", "a", "C7"],
      ["11", "ANDRESSA.O", "ORLANDO", "a", "IO"],
      ["12", "ANDRESSA.O", "ORLANDO", "a", "NN"],
    ]);
    expect(r.mecanicos[0]!.passagens).toBe(1);
    expect(r.consultores[0]!.passagens).toBe(1);
  });
});

import { TIPOS_INTERNOS as TI } from "@/lib/mecanicos";
describe("O.S. internas", () => {
  it("ID também é O.S. interna", () => { expect(TI.has("ID")).toBe(true); });
});
