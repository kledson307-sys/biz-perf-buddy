import { norm } from "@/components/painel-ui";

/** "faturar" is legacy: merged into "pronto" (Prontos / Faturar). */
export type Status = "pronto" | "pecas" | "judicial" | "diag" | "faturar" | "garantia" | "autorizacao" | "outros" | "encerrado" | "servico";
export type OsItem = {
  n: string; cons: string; cli: string; mod: string; placa: string; emi: string;
  pec: number; serv: number; valor: number; dias: number; obs: string; st: Status; desde: string;
  /** Tipo da O.S. (C7, N7…), quando o relatório traz a coluna. */
  tipo?: string;
};
export type OsImport = { id: string; at: string; nome: string; arquivo: string; itens: OsItem[] };

export const STATUS: { k: Status; nome: string }[] = [
  { k: "pronto", nome: "Prontos / Faturar" },
  { k: "servico", nome: "Em serviço / Fila" },
  { k: "pecas", nome: "Aguardando peças" },
  { k: "judicial", nome: "Processos judiciais" },
  { k: "diag", nome: "Em diagnóstico" },
  { k: "garantia", nome: "Garantia" },
  { k: "autorizacao", nome: "Autorização" },
  { k: "outros", nome: "Outros" },
  { k: "encerrado", nome: "Encerrados" },
];

export function classificar(obs: string): Status {
  const o = norm(obs);
  if (/judic|justica/.test(o)) return "judicial";
  if (/garantia/.test(o)) return "garantia";
  if (/autoriza/.test(o)) return "autorizacao";
  if (/faturar|pronto|aguard\w* retirada|liberado, aguardando pagamento/.test(o)) return "pronto";
  if (/aguardando pe[cç]a/.test(o)) return "pecas";
  if (/diagnost/.test(o)) return "diag";
  return "outros";
}

/** Re-applies current grouping to saved snapshots (old ones had "faturar" and a combined garantia/autorização). */
export const normalizar = (itens: OsItem[]): OsItem[] => itens.map(i => {
  const st = i.st === "faturar" ? "pronto" : i.st === "garantia" ? classificar(i.obs) : i.st;
  return st === i.st ? i : { ...i, st };
});

const toNum = (v: unknown) => typeof v === "number" ? v : Number(String(v ?? "").replace(/\./g, "").replace(",", ".")) || 0;
const iso = (d: Date) => d.toISOString().slice(0, 10);
export const hoje = () => iso(new Date(Date.now() - 3 * 3600e3));
export const diasEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400e3);
const addDias = (d: string, n: number) => iso(new Date(Date.parse(d) + n * 86400e3));
/** Dia (horário de Salvador) de um instante ISO. */
const diaLocal = (at: string) => iso(new Date(Date.parse(at) - 3 * 3600e3));

/** Data de emissão da O.S. em ISO ("18/12/2026", ISO ou número de série do Excel), ou null quando ilegível. */
export function emissaoISO(emi: string): string | null {
  const e = String(emi ?? "").trim();
  const br = e.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (br) { const y = br[3]!.length === 2 ? 2000 + +br[3]! : +br[3]!; const d = new Date(Date.UTC(y, +br[2]! - 1, +br[1]!)); return isNaN(+d) ? null : iso(d); }
  if (/^\d{4}-\d{2}-\d{2}/.test(e)) return e.slice(0, 10);
  if (/^\d{5}(\.\d+)?$/.test(e)) return iso(new Date(Math.round((Math.floor(+e) - 25569) * 86400e3)));
  return null;
}

/**
 * Dias na oficina: sempre da emissão real da O.S. até a data de referência.
 * Só sem emissão legível usa os dias informados no arquivo + o tempo desde aquele arquivo.
 */
export function diasNaOficina(i: Pick<OsItem, "emi" | "dias">, importAt: string, ref: string): number {
  const e = emissaoISO(i.emi);
  if (e && e <= ref) return diasEntre(e, ref);
  const extra = importAt ? diasEntre(diaLocal(importAt), ref) : 0;
  return i.dias + (extra > 0 ? extra : 0);
}

/** Lê o relatório "Geral" do sistema (Número, Recep., Observação…). */
export function lerRelatorio(rows: unknown[][], anterior: OsImport | undefined, dataImport: string): OsItem[] {
  const h = rows.findIndex(r => r.some(c => norm(String(c)).trim() === "numero") && r.some(c => norm(String(c)).includes("observ")));
  if (h < 0) throw new Error("Não encontrei as colunas Número e Observação na planilha.");
  const head = (rows[h] ?? []).map(c => norm(String(c)).trim());
  const col = (re: RegExp) => head.findIndex(c => re.test(c));
  const c = { tipo: col(/^tipo$/), n: col(/^numero$/), cli: col(/cliente/), mod: col(/modelo/), cons: col(/recep|consultor|vendedor/), placa: col(/placa/), emi: col(/emissao/), pec: col(/itens/), serv: col(/serv/), valor: col(/valor/), dias: col(/dias/), obs: col(/observ/) };
  if (c.cons < 0) throw new Error("Não encontrei a coluna do consultor (Recep.).");
  const prev = new Map((anterior?.itens ?? []).map(i => [i.n, i]));
  const out: OsItem[] = [];
  for (const r of rows.slice(h + 1)) {
    const n = String(r[c.n] ?? "").trim();
    if (!n || !/\d/.test(n)) continue;
    const obs = String(r[c.obs] ?? "").trim();
    const st = classificar(obs);
    const dias = Math.max(0, Math.round(toNum(r[c.dias])));
    const p = prev.get(n);
    const desde = p && p.st === st ? p.desde : anterior ? dataImport : addDias(dataImport, -dias);
    out.push({
      n, st, obs, dias, desde, ...(c.tipo >= 0 && String(r[c.tipo] ?? "").trim() ? { tipo: String(r[c.tipo]).trim().toUpperCase() } : {}),
      cons: String(r[c.cons] ?? "").trim().toUpperCase() || "SEM CONSULTOR",
      cli: String(r[c.cli] ?? "").trim(), mod: String(r[c.mod] ?? "").trim(), placa: String(r[c.placa] ?? "").trim(),
      emi: String(r[c.emi] ?? "").trim(),
      pec: toNum(r[c.pec]), serv: toNum(r[c.serv]), valor: toNum(r[c.valor]),
    });
  }
  if (!out.length) throw new Error("Nenhuma O.S. encontrada na planilha.");
  return out;
}

/** Data de previsão escrita na observação (ex.: "previsão dia 13/10"). */
export function previsao(obs: string, ref: string): string | null {
  const m = obs.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (!m) return null;
  const y3 = m[3]; const y = y3 ? (y3.length === 2 ? 2000 + +y3 : +y3) : +ref.slice(0, 4);
  const d = new Date(Date.UTC(y, Number(m[2]) - 1, Number(m[1])));
  return isNaN(+d) ? null : iso(d);
}

export type Alerta = { nivel: "alto" | "medio" | "info"; texto: string };
export type Analise = { item: OsItem; diasStatus: number; semMudanca: boolean; alertas: Alerta[]; acoes: string[]; prev: string | null; proxContato: string | undefined; contatoHoje: boolean };

export function analisar(item: OsItem, anterior: OsImport | undefined, ref: string, prevManual?: string | null): Analise {
  const a = anterior?.itens.find(i => i.n === item.n);
  const semMudanca = Boolean(a && a.st === item.st);
  const diasStatus = Math.max(0, diasEntre(item.desde, ref));
  const prev = prevManual || previsao(item.obs, ref);
  const alertas: Alerta[] = []; let acoes: string[] = []; let proxContato: string | undefined; let contatoHoje = false;
  switch (item.st) {
    case "pronto":
      if (semMudanca) alertas.push({ nivel: "alto", texto: `Continua pronto desde a última atualização (${diasStatus} dias) — veículo parado sem faturar.` });
      acoes = semMudanca
        ? ["Enviar telegrama com AR convocando a retirada", "Enviar e-mail formal com prazo de retirada e valor em aberto", "Ligação registrada + WhatsApp com resumo do serviço", "Informar início da cobrança de diária de pátio (conforme política da loja)", "Após 30 dias pronto: notificação extrajudicial via jurídico", "Oferecer formas de pagamento / parcelamento para destravar a retirada"]
        : ["Confirmar data e horário de retirada com o cliente", "Deixar a O.S. pronta para faturar no momento da entrega", "Agendar a entrega técnica e lavagem"];
      break;
    case "pecas": {
      const noMes = prev && prev.slice(0, 7) === ref.slice(0, 7);
      if (prev) alertas.push({ nivel: "info", texto: noMes ? `Peça prevista para ${fmt(prev)} — chega dentro do mês.` : `Peça prevista para ${fmt(prev)}.` });
      else alertas.push({ nivel: "medio", texto: "Sem previsão de chegada na observação — confirmar com o setor de peças." });
      const k = Math.ceil(diasStatus / 7) * 7;
      proxContato = addDias(item.desde, Math.max(7, k));
      contatoHoje = diasStatus > 0 && diasStatus % 7 === 0;
      if (contatoHoje) alertas.push({ nivel: "alto", texto: "Hoje é dia de retorno semanal ao cliente sobre a peça." });
      if (diasStatus > 30) alertas.push({ nivel: "alto", texto: `${diasStatus} dias aguardando peça — risco de reclamação no Procon e ação judicial (CDC art. 18 / 32: prazo de 30 dias para sanar o vício).` });
      acoes = ["Contato semanal com o cliente informando a situação da peça", "Registrar cada contato (data, canal, o que foi dito)"];
      if (diasStatus > 30) acoes.push("Abrir caso crítico com a montadora (BMW) pedindo prioridade/back order", "Oferecer carro reserva ou solução de mobilidade", "Formalizar por e-mail a previsão e as tentativas de solução", "Alinhar com o jurídico antes de qualquer promessa de prazo", "Proteger o veículo parado: bateria no mantenedor, capa, vistoria de pátio");
      else acoes.push("Se a previsão passar de 30 dias, abrir caso crítico com a montadora já agora");
      break;
    }
    case "judicial":
      alertas.push({ nivel: "alto", texto: `Caso judicial — veículo há ${item.dias} dias na oficina.` });
      acoes = ["Não mexer no veículo sem autorização do jurídico", "Manter bateria no mantenedor e veículo coberto, em local seguro", "Fotos e checklist mensais do estado do veículo (prova de conservação)", "Registrar quilometragem e combustível; guardar chaves controladas", "Reunião mensal de acompanhamento com o jurídico e registro do andamento", "Separar documentos: O.S., orçamentos, e-mails e comunicações com o cliente"];
      break;
    case "diag":
      if (diasStatus >= 7) alertas.push({ nivel: "alto", texto: `Lembrete diário: ${diasStatus} dias em diagnóstico sem conclusão.` });
      acoes = diasStatus >= 7
        ? ["Cobrar o técnico responsável por um parecer hoje", "Escalar para a garantia/suporte técnico da montadora (TSARA/PUMA)", "Atualizar o cliente sobre o andamento e prazo do diagnóstico", "Avaliar veículo reserva se o cliente estiver sem mobilidade"]
        : ["Definir prazo de conclusão com o técnico", "Informar o cliente da previsão do diagnóstico"];
      break;
    case "faturar":
      if (semMudanca) alertas.push({ nivel: "alto", texto: "Continua para faturar desde a última atualização — demora no encerramento do processo." });
      acoes = ["Faturar a O.S. hoje ou registrar o motivo do bloqueio", "Conferir pendências com o financeiro (crédito, pagamento, nota)", "Encerrar no sistema para não inflar as O.S. abertas"];
      break;
    case "garantia":
    case "autorizacao":
      if (semMudanca && diasStatus >= 15) alertas.push({ nivel: "medio", texto: `Aguardando autorização há ${diasStatus} dias.` });
      acoes = ["Cobrar a autorização com a montadora/garantia", "Conferir se toda a documentação do processo foi enviada", "Faturar assim que autorizado"];
      break;
    case "encerrado":
      acoes = [];
      break;
    default:
      if (semMudanca && diasStatus >= 14) alertas.push({ nivel: "medio", texto: `Sem mudança há ${diasStatus} dias.` });
      acoes = ["Definir próximo passo e responsável", "Atualizar a observação da O.S. no sistema"];
  }
  return { item, diasStatus, semMudanca, alertas, acoes, prev, proxContato, contatoHoje };
}

export const fmt = (d: string) => d.split("-").reverse().join("/");

/** Data do retorno semanal ao cliente que está vencido (aguardando peças ou diagnóstico há 7+ dias), ou null. */
export function retornoDevido(item: OsItem, ref: string): string | null {
  if (item.st !== "pecas" && item.st !== "diag") return null;
  const d = Math.max(0, diasEntre(item.desde, ref));
  if (d < 7) return null;
  return addDias(item.desde, Math.floor(d / 7) * 7);
}

/** O.S. marked by the manager as a judicial case: moved to "Processos judiciais" and silenced from alerts/bell. */
export const JUDICIAL_KEY = "__judicial";
export const ehJudicial = (acoes: unknown) => Boolean((acoes as Record<string, { feito?: boolean }> | null)?.[JUDICIAL_KEY]?.feito);
export const comJudicial = (i: OsItem, judicial: boolean): OsItem => (judicial ? { ...i, st: "judicial" } : i);

/** O.S. closed by the manager (vehicle handled and released): moved to "Encerrados" and silenced from alerts/bell. */
export const ENCERRADO_KEY = "__encerrado";
export const ehEncerrado = (acoes: unknown) => Boolean((acoes as Record<string, { feito?: boolean }> | null)?.[ENCERRADO_KEY]?.feito);
export const foraDosAlertas = (acoes: unknown) => ehJudicial(acoes) || ehEncerrado(acoes);
export const PODE_ENCERRAR = ["kledson307@gmail.com", "vhdorosario@gmail.com"];

/** Números de O.S. ativas no Controle (ainda não encerradas) que aparecem no faturamento → devem ser baixadas automaticamente. */
export function osFaturadasAtivas(itens: Pick<OsItem, "n">[], acoes: Record<string, unknown>, faturadas: string[]): string[] {
  const k = (v: string) => v.replace(/\D/g, "").replace(/^0+/, "");
  const fat = new Set(faturadas.map(k).filter(Boolean));
  return [...new Set(itens.map(i => i.n))].filter(n => fat.has(k(n)) && !ehEncerrado(acoes[n]));
}

/** Mudança manual de status entre importações semanais (gravada em os_acompanhamento.acoes.__status). */
export const STATUS_KEY = "__status";
export type MudancaStatus = { st: Status; nota: string; at: string; por: string };
export type StatusManual = { feito: boolean; nota: string; at?: string; st?: Status; hist?: MudancaStatus[] };
/** Status que só a planilha/DMS informa (faturamento, garantia de fábrica, processo judicial). */
export const STATUS_PLANILHA: Status[] = ["judicial", "garantia", "pronto", "faturar"];
/** Status sem informação própria da planilha (observação vazia ou não reconhecida). */
const STATUS_GENERICO: Status[] = ["outros", "servico"];
/**
 * Quem manda no status entre a planilha e a mudança manual da oficina:
 * - judicial vindo da planilha nunca é alterado por mudança manual;
 * - mudança manual feita depois da planilha prevalece;
 * - planilha posterior prevalece quando traz status administrativo (pronto/faturar, garantia)
 *   ou quando o status dela mudou depois da mudança manual;
 * - planilha sem observação nova (status genérico ou igual ao que já vinha antes) não desfaz a mudança manual.
 */
export function comStatusManual(i: OsItem, acoes: unknown, importAt: string): OsItem {
  const m = (acoes as Record<string, StatusManual> | null)?.[STATUS_KEY];
  if (!m?.feito || !m.st || !m.at || i.st === "judicial" || i.st === "encerrado") return i;
  const dia = diaLocal(m.at);
  if (Date.parse(m.at) < Date.parse(importAt)) {
    if (STATUS_PLANILHA.includes(i.st)) return i;
    if (!STATUS_GENERICO.includes(i.st) && dia <= i.desde) return i;
  }
  return m.st === i.st ? i : { ...i, st: m.st, desde: dia };
}
export const STATUS_MANUAL: Status[] = ["servico", "pecas", "autorizacao", "diag", "pronto", "garantia", "outros"];
