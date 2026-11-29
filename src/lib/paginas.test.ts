import { expect, it } from "vitest";
import { todasPaginas } from "./paginas";
it("acumulado não perde registros depois do limite de 1.000", async () => {
  const dados = Array.from({ length: 1001 }, (_, i) => ({ qtd: i === 1000 ? 5 : 1 }));
  const rows = await todasPaginas(async (a, b) => ({ data: dados.slice(a, b + 1), error: null }));
  expect(rows.length).toBe(1001);
  expect(rows.reduce((s, r) => s + r.qtd, 0)).toBe(1005);
});