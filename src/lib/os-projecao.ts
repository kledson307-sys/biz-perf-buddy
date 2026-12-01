import { norm } from "@/components/painel-ui";
import { nomeVendedor } from "@/lib/sales-report";
import { OS_PERMITIDOS, TIPOS_OK, consolidarOs, type OsLinha } from "@/lib/os-abertas";
import { comStatusManual, comJudicial, ehEncerrado, ehJudicial, previsao, type OsItem } from "@/lib/os-controle";

export type AcompProjecao = { os_n: string; acoes: unknown; prev_manual: string | null };

export function fimMes(mes: string): string {
  const [ano, mesNum] = mes.split("-").map(Number);
  if (!ano || !mesNum || mesNum < 1 || mesNum > 12) throw new Error("Mês inválido");
  return `${mes}-${new Date(Date.UTC(ano, mesNum, 0)).getUTCDate()}`;
}

/** Mantém o ritmo existente: (faturado + O.S. elegíveis) / decorridos × total. */
export function projetarComOs(faturado: number, os: number, decorridos: number, total: number) {
  return decorridos > 0 ? ((faturado + os) / decorridos) * total : 0;
}

/** A chegada de peça não prova conclusão; previsão vencida não sustenta faturamento futuro. */
export function elegivelProjecao(item: OsItem, mes: string, ref: string, prevManual?: string | null): boolean {
  const fim = fimMes(mes);
  if (ref.slice(0, 7) !== mes) return false;
  switch (item.st) {
    case "pronto": case "faturar": case "garantia": return true;
    case "servico": return (Date.parse(fim) - Date.parse(ref)) / 86400000 > 5;
    case "pecas": {
      const prev = prevManual || previsao(item.obs, ref);
      return Boolean(prev && prev.slice(0, 7) === mes && prev >= ref && prev <= fim);
    }
    default: return false;
  }
}

export function qualificarOs(itens: OsItem[], acomp: AcompProjecao[], mes: string, ref: string, importAt: string) {
  const ac = new Map(acomp.map((a) => [a.os_n, a]));
  const vistos = new Set<string>();
  const rows: OsLinha[] = [];
  for (const original of itens) {
    const chave = original.n.replace(/\D/g, "").replace(/^0+/, "");
    if (!chave || vistos.has(chave)) continue;
    vistos.add(chave);
    const a = ac.get(original.n);
    if (ehEncerrado(a?.acoes)) continue;
    const item = comJudicial(comStatusManual(original, a?.acoes, importAt), ehJudicial(a?.acoes));
    const nome = nomeVendedor(item.cons);
    const login = norm(nome);
    // Snapshots antigos do Controle não tinham tipo; o status é a evidência disponível,
    // sem inventar um tipo. Quando presente, continua sujeito aos tipos permitidos.
    if (!OS_PERMITIDOS.has(login) || (item.tipo && !TIPOS_OK.has(norm(item.tipo)))) continue;
    if (login === "geovana.m") {
      const m = item.emi.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
      const emissao = m ? `${m[3]}-${m[2]}-${m[1]}` : item.emi.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(emissao) || emissao < "2026-09-20") continue;
    }
    if (!elegivelProjecao(item, mes, ref, a?.prev_manual)) continue;
    rows.push({ nome, servicos: item.serv, pecas: item.pec });
  }
  return rows;
}

export function totaisOsQualificadas(itens: OsItem[], acomp: AcompProjecao[], consultores: { id: string; nome: string }[], mes: string, ref: string, importAt: string) {
  return consolidarOs(qualificarOs(itens, acomp, mes, ref, importAt), consultores.map((c) => ({ c }))).valores;
}