import { describe, expect, it } from "vitest";
import { faltamPromotores } from "./nps";
import { comStatusManual, diasNaOficina, STATUS_KEY, type OsItem } from "./os-controle";

const os: OsItem = { n: "1", cons: "A", cli: "", mod: "", placa: "", emi: "", pec: 0, serv: 0, valor: 0, dias: 10, obs: "", st: "autorizacao", desde: "2026-11-01" };

describe("trava NPS", () => {
  it("Carro 82/100 com meta 85% precisa de 20 notas 9/10", () => expect(faltamPromotores(82, 100, 0.85)).toBe(20));
  it("já na meta não falta nada", () => expect(faltamPromotores(85, 100, 0.85)).toBe(0));
  it("Moto 44/50 com meta 88% já bateu", () => expect(faltamPromotores(44, 50, 0.88)).toBe(0));
});

describe("status manual da O.S.", () => {
  it("mudança feita depois da planilha prevalece", () => {
    const r = comStatusManual(os, { [STATUS_KEY]: { feito: true, nota: "ok", st: "servico", at: "2026-11-05T10:00:00Z" } }, "2026-11-03T08:00:00Z");
    expect(r.st).toBe("servico");
  });
  const manual = (st: OsItem["st"], at = "2026-11-05T10:00:00Z") => ({ [STATUS_KEY]: { feito: true, nota: "ok", st, at } });
  it("planilha posterior sem observação nova não desfaz o status da oficina", () => {
    expect(comStatusManual(os, manual("pecas"), "2026-11-10T08:00:00Z").st).toBe("pecas");
    expect(comStatusManual({ ...os, st: "outros", desde: "2026-11-10" }, manual("pecas"), "2026-11-10T08:00:00Z").st).toBe("pecas");
    expect(comStatusManual({ ...os, st: "servico", desde: "2026-11-10" }, manual("pecas"), "2026-11-10T08:00:00Z").st).toBe("pecas");
  });
  it("planilha posterior com observação nova prevalece sobre mudança antiga", () => {
    expect(comStatusManual({ ...os, st: "diag", desde: "2026-11-10" }, manual("servico"), "2026-11-10T08:00:00Z").st).toBe("diag");
  });
  it("garantia e pronto para faturar da planilha posterior prevalecem sobre a oficina", () => {
    expect(comStatusManual({ ...os, st: "garantia" }, manual("servico"), "2026-11-10T08:00:00Z").st).toBe("garantia");
    expect(comStatusManual({ ...os, st: "pronto" }, manual("pecas"), "2026-11-10T08:00:00Z").st).toBe("pronto");
  });
  it("processo judicial da planilha nunca é alterado pela oficina", () => {
    expect(comStatusManual({ ...os, st: "judicial" }, manual("servico", "2026-11-20T10:00:00Z"), "2026-11-10T08:00:00Z").st).toBe("judicial");
  });
});

describe("dias na oficina", () => {
  it("O.S. emitida em 18/12 tem 6 dias em 24/12, mesmo com planilha semanal antiga", () => {
    expect(diasNaOficina({ emi: "18/12/2026", dias: 5 }, "2026-12-10T21:11:18Z", "2026-12-24")).toBe(6);
  });
  it("sem emissão legível usa os dias do arquivo mais o tempo desde ele", () => {
    expect(diasNaOficina({ emi: "", dias: 5 }, "2026-12-20T15:00:00Z", "2026-12-24")).toBe(9);
  });
});

import { bonusLimpar } from "./agregados";
describe("bonificação Limpar", () => {
  it("R$10 por serviço Limpar, ignorando outros itens", () => {
    expect(bonusLimpar([{ item: "limpar", qtd: 3 }, { item: "oxi", qtd: 5 }, { item: "limpar", qtd: 2 }])).toEqual({ qtd: 5, bonus: 50 });
  });
});
