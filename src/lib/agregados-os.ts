import { norm } from "@/components/painel-ui";
import { ITENS, normCod, naoVendeAgregado, type Registro } from "@/lib/agregados";
import { nomeVendedor } from "@/lib/sales-report";
import { TIPOS_INTERNOS } from "@/lib/mecanicos";

const txt = (v: unknown) => String(v ?? "").trim();
const low = (v: unknown) => norm(txt(v)).toLowerCase();
const num = (v: unknown) => (typeof v === "number" ? v : Number(txt(v).replace(/\./g, "").replace(",", ".")) || 0);
const iso = (v: unknown): string => {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const m = txt(v).match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
};

const chaveDesc = (v: string) => norm(v).toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
/** Descrições oficiais dos serviços agregados (DMS) → item e código, usadas só quando o TMO Ref. vem vazio. */
export const DESC_PADRAO: [string, string, string][] = [
  ["OXISANITIZAÇÃO PREMIUM", "oxi", "OXICAP"], ["OXI-SANITIZAÇÃO", "oxi", "OXICAP"],
  ["ALINHAMENTO", "alinhamento", "ALINHA01"], ["ALINHAMENTO E BALANCEAMENTO", "alinhamento", "0000170"],
  ["LIMPEZA DE SISTEMA", "limpar", "LIMPSIST"], ["LIMPEZA DOS DUTOS DO A/C", "limpar", "LIMP001"],
  ["LIMPAR- SANITIZANTE", "limpar", "LIMP05"], ["LIMPAR- VERNIZ DE MOTOR", "limpar", "LIMP04"],
  ["LIMPEZA DE FREIOS", "limpar", "LIMPFREIO"], ["LIMPEZA E LUBRIFICAÇÃO DE CORRENTE", "limpar", "LIMPCORRENTE"],
  ["SANITIZAÇÃO DE CAPACETES", "limpar", "LIMP10"],
];

/**
 * Agregados de SERVIÇO dentro do relatório "O.S. Fechadas": cada linha com TMO Ref. de um código de agregado
 * vira 1 unidade para o consultor (login) no dia do encerramento, valor = Serv. Líquido. O.S. internas ficam fora.
 * `codigos` = item → códigos (códigos do usuário substituem os padrão).
 */
export function agregadosDoFatServicos(raw: unknown[][], codigos?: Record<string, string[]>) {
  const hi = raw.findIndex((r) => { const h = r.map(low); return h.some((x) => /^tmo ref/.test(x)) && h.includes("encerrada") && h.some((x) => /^serv\.? liq/.test(x)); });
  if (hi < 0) return null;
  const h = raw[hi]!.map(low);
  const cRef = h.findIndex((x) => /^tmo ref/.test(x)), cEnc = h.indexOf("encerrada"), cServ = h.findIndex((x) => /^serv\.? liq/.test(x));
  const cTipo = h.findIndex((x) => x === "tipo"), cCons = h.lastIndexOf("consultor");
  const cDesc = h.findIndex((x) => /^tmo descri/.test(x));
  const porCod = new Map<string, string>();
  for (const it of ITENS.filter((i) => i.g === "servicos")) for (const c of codigos?.[it.k] ?? it.cod) porCod.set(normCod(c), it.k);
  // Descrição → item/código: aprendida das linhas com código cadastrado neste mesmo arquivo; o catálogo padrão completa.
  const porDesc = new Map<string, { item: string; codigo: string }>(DESC_PADRAO.filter(([, k]) => ITENS.some((i) => i.k === k)).map(([d, k, c]) => [chaveDesc(d), { item: k, codigo: c }]));
  if (cDesc >= 0) for (const r of raw.slice(hi + 1)) {
    const codigo = normCod(txt(r[cRef])); const item = porCod.get(codigo); const d = chaveDesc(txt(r[cDesc]));
    if (item && d) porDesc.set(d, { item, codigo });
  }
  const acc = new Map<string, Registro>();
  for (const r of raw.slice(hi + 1)) {
    let codigo = normCod(txt(r[cRef])); let item = porCod.get(codigo);
    // Só usa a descrição quando o código vem em branco (código preenchido de outro serviço nunca vira agregado).
    if (!codigo && cDesc >= 0) { const m = porDesc.get(chaveDesc(txt(r[cDesc]))); if (m) { item = m.item; codigo = m.codigo; } }
    if (!item) continue;
    if (cTipo >= 0 && TIPOS_INTERNOS.has(txt(r[cTipo]).toUpperCase())) continue;
    const dia = iso(r[cEnc]); const nome = nomeVendedor(txt(r[cCons]));
    if (!dia || !nome || naoVendeAgregado(nome)) continue;
    const k = `${nome}|${item}|${codigo}|${dia}`;
    const l = acc.get(k) ?? { nome, item, codigo, dia, qtd: 0, valor: 0 };
    l.qtd += 1; l.valor = Math.round((l.valor + num(r[cServ])) * 100) / 100;
    acc.set(k, l);
  }
  const registros = [...acc.values()];
  if (!registros.length) return null;
  const dias = registros.map((r) => r.dia!).sort();
  return { registros, ini: dias[0]!, fim: dias[dias.length - 1]!, itens: [...new Set(registros.map((r) => r.item))] };
}

/**
 * Agregados de PEÇAS (Brazzo, Tunap…) dentro do "Faturamento de Peças": cada linha com Cód. Item do catálogo
 * soma a Quantidade e o Preço Final para o vendedor (login) no dia da Venda. O.S. internas ficam fora.
 */
export function agregadosDoFatPecas(raw: unknown[][], codigos?: Record<string, string[]>, opcoes: { apenasInternas?: boolean } = {}) {
  const hi = raw.findIndex((r) => { const h = r.map(low); return h.includes("cod. item") && h.includes("preco final") && h.includes("venda"); });
  if (hi < 0) return null;
  const h = raw[hi]!.map(low);
  const cCod = h.indexOf("cod. item"), cQtd = h.indexOf("quantidade"), cVal = h.indexOf("preco final"), cDia = h.indexOf("venda");
  const cVend = h.indexOf("vendedor"), cTipo = h.indexOf("tipo os");
  const porCod = new Map<string, string>();
  for (const it of ITENS.filter((i) => i.g === "pecas")) for (const c of codigos?.[it.k] ?? it.cod) porCod.set(normCod(c), it.k);
  const acc = new Map<string, Registro>();
  for (const r of raw.slice(hi + 1)) {
    const codigo = normCod(txt(r[cCod])); const item = porCod.get(codigo);
    if (!item) continue;
    const tipo = cTipo >= 0 ? txt(r[cTipo]).toUpperCase() : "";
    if (opcoes.apenasInternas ? !["IU", "NN"].includes(tipo) : TIPOS_INTERNOS.has(tipo)) continue;
    const dia = iso(r[cDia]); const nome = nomeVendedor(txt(r[cVend]));
    if (!dia || !nome || naoVendeAgregado(nome)) continue;
    const k = `${nome}|${item}|${codigo}|${dia}`;
    const l = acc.get(k) ?? { nome, item, codigo, dia, qtd: 0, valor: 0 };
    l.qtd += cQtd >= 0 ? num(r[cQtd]) : 1; l.valor = Math.round((l.valor + num(r[cVal])) * 100) / 100;
    acc.set(k, l);
  }
  const registros = [...acc.values()];
  if (!registros.length) return null;
  const dias = registros.map((r) => r.dia!).sort();
  return { registros, ini: dias[0]!, fim: dias[dias.length - 1]!, itens: [...new Set(registros.map((r) => r.item))] };
}
