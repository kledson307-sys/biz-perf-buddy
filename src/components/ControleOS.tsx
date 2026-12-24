import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Bell, ChevronDown, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { brl, Box, Pizza, Tabela, norm } from "@/components/painel-ui";
import { lerOsDiarias } from "@/lib/os-diario-save";
import { comDiarias } from "@/lib/os-diario";
import { analisar, normalizar, comJudicial, ehJudicial, JUDICIAL_KEY, ENCERRADO_KEY, ehEncerrado, PODE_ENCERRAR, fmt, hoje, diasNaOficina, retornoDevido, lerRelatorio, STATUS, STATUS_KEY, STATUS_MANUAL, comStatusManual, type StatusManual, type Analise, type OsImport, type OsItem, type Status } from "@/lib/os-controle";
import { registrarUpdate } from "@/lib/update-log";
import { filtrarUnificados } from "@/lib/os-agrupar";
import { NOTIFICATIONS_EVENT } from "@/components/Notificacoes";

const cor = { alto: "text-destructive", medio: "text-warning", info: "text-muted-foreground" } as const;
type Retorno = { id: string; os_n: string; consultor: string; data_ref: string; nota: string; feito_por: string; feito_at: string; visto: boolean };
type Acomp = { acoes: Record<string, { feito: boolean; nota: string; at?: string }>; prev_manual: string | null };

export function ControleOS() {
  const file = useRef<HTMLInputElement>(null);
  const [imps, setImps] = useState<OsImport[]>([]);
  const [sel, setSel] = useState(0);
  const [aba, setAba] = useState<Status>("pronto");
  const [filtroDias, setFiltroDias] = useState<0 | 20 | 30>(0);
  const [filtroCons, setFiltroCons] = useState("");
  const [busca, setBusca] = useState("");
  const [quem, setQuem] = useState("");
  useEffect(() => { void supabase.auth.getUser().then(r => setQuem(r.data.user?.email?.split("@")[0] ?? "")); }, []);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);

  const [acomp, setAcomp] = useState<Record<string, Acomp>>({});
  const [podeEncerrar, setPodeEncerrar] = useState(false);
  useEffect(() => { void supabase.auth.getUser().then(({ data }) => setPodeEncerrar(PODE_ENCERRAR.includes((data.user?.email ?? "").toLowerCase()))); }, []);
  const [rets, setRets] = useState<Retorno[]>([]);
  const load = async () => {
    const { data, error } = await supabase.from("os_imports").select("id,at,nome,arquivo,itens").order("at", { ascending: false }).limit(60);
    if (error) { setMsg(error.message); return; }
    const diarias = await lerOsDiarias();
    setImps((data ?? []).map((d, i) => ({ ...d, itens: i === 0 ? comDiarias(normalizar(d.itens as unknown as OsItem[]), diarias) : normalizar(d.itens as unknown as OsItem[]) })));
    const r = await supabase.from("os_acompanhamento").select("os_n,acoes,prev_manual");
    if (!r.error) setAcomp(Object.fromEntries((r.data ?? []).map(x => [x.os_n, { acoes: (x.acoes ?? {}) as Acomp["acoes"], prev_manual: x.prev_manual }])));
    const rr = await supabase.from("os_retornos").select("*").order("feito_at", { ascending: false });
    if (!rr.error) setRets((rr.data ?? []) as Retorno[]);
  };
  useEffect(() => { void load(); }, []);
  const ciente = async (ids: string[]) => {
    const { error } = await supabase.from("os_retornos").update({ visto: true }).in("id", ids);
    if (error) setMsg(error.message); else { setRets(p => p.map(r => ids.includes(r.id) ? { ...r, visto: true } : r)); window.dispatchEvent(new Event(NOTIFICATIONS_EVENT)); }
  };
  const salvarAcomp = async (n: string, v: Acomp) => {
    setAcomp(p => ({ ...p, [n]: v }));
    const { error } = await supabase.from("os_acompanhamento").upsert({ os_n: n, acoes: v.acoes as never, prev_manual: v.prev_manual || null, updated_at: new Date().toISOString() }, { onConflict: "user_id,os_n" });
    if (error) setMsg("Erro ao salvar: " + error.message);
  };

  const atual = imps[sel];
  const anterior = imps[sel + 1];
  const ref = atual ? (sel === 0 ? hoje() : atual.at.slice(0, 10)) : hoje();
  const lista = useMemo<Analise[]>(() => (atual?.itens ?? []).map(i0 => ({ ...i0, dias: diasNaOficina(i0, atual!.at, ref) })).map(i => analisar(ehEncerrado(acomp[i.n]?.acoes) ? { ...i, st: "encerrado" } : comJudicial(comStatusManual(i, acomp[i.n]?.acoes, atual!.at), ehJudicial(acomp[i.n]?.acoes)), anterior, ref, acomp[i.n]?.prev_manual)), [atual, anterior, ref, acomp]);
  const lembretes = lista.filter(a => (a.item.st === "diag" && a.diasStatus >= 7) || a.contatoHoje || (a.semMudanca && a.item.st === "pronto") || (a.item.st === "pecas" && a.diasStatus > 30));
  const novos = rets.filter(r => !r.visto);
  const atrasados = sel === 0 ? lista.map(a => ({ a, due: retornoDevido(a.item, ref) })).filter(x => x.due && !rets.some(r => r.os_n === x.a.item.n && r.data_ref >= x.due!)) : [];
  const saidas = anterior ? anterior.itens.filter(i => !atual?.itens.some(x => x.n === i.n)) : [];

  const importar = async (f?: File) => {
    if (!f) return;
    setBusy(true); setMsg("");
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await f.arrayBuffer(), { type: "array" });
      const sh = wb.Sheets[wb.SheetNames[0] ?? ""];
      if (!sh) throw new Error("Planilha vazia.");
      const itens = lerRelatorio(XLSX.utils.sheet_to_json<unknown[]>(sh, { header: 1, raw: true, defval: "" }), imps[0], hoje());
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("os_imports").insert({ arquivo: f.name, nome: u.user?.email ?? "", itens: itens as never });
      if (error) throw error;
      await registrarUpdate("Controle de O.S.");
      window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
      setMsg(`${itens.length} O.S. importadas.`); setSel(0); await load();
    } catch (e) { setMsg("Erro: " + (e as Error).message); }
    finally { setBusy(false); }
  };
  const apagar = async (id: string) => {
    if (!confirm("Apagar esta atualização do histórico?")) return;
    const { error } = await supabase.from("os_imports").delete().eq("id", id);
    if (error) setMsg(error.message); else { setSel(0); await load(); }
  };

  const consultoresOS = [...new Set(lista.map(a => a.item.cons))].filter(Boolean).sort();
  const q = norm(busca);
  const grupos = useMemo(() => { const m = new Map<string, string[]>(); for (const a of lista) { if (a.item.st !== "pecas") continue; const k = a.item.placa.replace(/[^A-Z0-9]/gi, "").toUpperCase(); if (k.length < 5) continue; m.set(k, [...(m.get(k) ?? []), a.item.n]); } const r = new Map<string, string[]>(); for (const ns of m.values()) if (ns.length > 1) for (const n of ns) r.set(n, ns); return r; }, [lista]);
  const doStatus = filtrarUnificados(lista, grupos, a => (q ? [a.item.n, a.item.placa, a.item.cli, a.item.mod].some(v => norm(v).includes(q)) : a.item.st === aba) && a.item.dias > filtroDias && (!filtroCons || a.item.cons === filtroCons));
  const valorDe = (ns: string[]) => lista.filter(a => ns.includes(a.item.n)).reduce((n, a) => n + a.item.valor, 0);
  const porCons = [...new Set(doStatus.map(a => a.item.cons))].sort().map(c => ({ c, l: doStatus.filter(a => a.item.cons === c).sort((x, y) => y.diasStatus - x.diasStatus) }));
  const ranking = useMemo(() => STATUS.map(s => {
    const l = lista.filter(a => a.item.st === s.k);
    const cons = [...new Set(l.map(a => a.item.cons))].map(c => {
      const g = l.filter(a => a.item.cons === c);
      return { c, qtd: g.length, valor: g.reduce((n, a) => n + a.item.valor, 0) };
    }).sort((x, y) => y.qtd - x.qtd || y.valor - x.valor);
    return { s, total: l.length, cons };
  }), [lista]);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Controle de Ordens de Serviço</h2>
          <p className="text-xs text-muted-foreground">{atual ? `Atualização de ${new Date(atual.at).toLocaleString("pt-BR")} · ${atual.itens.length} O.S.${anterior ? ` · comparada com ${new Date(anterior.at).toLocaleDateString("pt-BR")}` : " · primeira atualização"}` : "Importe o relatório geral de O.S. uma vez por semana."}</p>
        </div>
        <Button onClick={() => file.current?.click()} disabled={busy} className="print:hidden"><Upload />{busy ? "Importando…" : "Importar planilha da semana"}</Button>
        <input ref={file} type="file" accept=".xlsx,.xls" className="hidden" aria-label="Planilha de O.S." onChange={e => { void importar(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}

      {atual && <>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-5 lg:grid-cols-9">
          {STATUS.map(s => {
            const l = lista.filter(a => a.item.st === s.k);
            const al = l.filter(a => a.alertas.some(x => x.nivel === "alto")).length;
            return <button key={s.k} onClick={() => setAba(s.k)} className={`rounded-lg border px-3 py-1.5 text-left shadow-sm transition ${aba === s.k ? "border-primary bg-accent" : "border-border bg-card hover:bg-muted"}`}>
              <div className="truncate text-[10px] uppercase text-muted-foreground" title={s.nome}>{s.nome}</div>
              <div className="text-xl font-bold leading-tight">{l.length}</div>
              <div className="text-xs text-muted-foreground">{brl(l.reduce((n, a) => n + a.item.valor, 0))}</div>
              {al > 0 && <div className="mt-1 text-xs font-semibold text-destructive">⚠ {al} alerta{al > 1 ? "s" : ""}</div>}
            </button>;
          })}
        </div>

        {(() => {
          const ativas = lista.filter(a => a.item.st !== "encerrado" && !ehJudicial(acomp[a.item.n]?.acoes) && a.item.st !== ("judicial" as Status));
          const media = ativas.length ? ativas.reduce((n, a) => n + a.item.dias, 0) / ativas.length : 0;
          const semaf = (d: number) => d > 30 ? "text-destructive" : d > 20 ? "text-warning" : "text-success";
          const antigas = [...ativas].sort((x, y) => y.item.dias - x.item.dias).slice(0, 8);
          const dist = STATUS.map(s => ({ s, n: lista.filter(a => a.item.st === s.k).length })).filter(x => x.n > 0);
          const totD = dist.reduce((n, x) => n + x.n, 0) || 1;
          const CORES = ["var(--primary)", "var(--neon)", "var(--coral)", "var(--warning)", "var(--success)", "var(--destructive)", "var(--muted-foreground)", "var(--accent-foreground)"];
          return <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)] xl:[&>*]:max-h-[calc(100vh-485px)]">
            <div className="space-y-3 xl:overflow-y-auto">
              <div className="lux-card grid grid-cols-[auto_1fr] items-center gap-3 px-4 py-2">
                <svg viewBox="0 0 42 42" className="size-20" role="img" aria-label="Distribuição por status">{(() => { let off = 25; return dist.map((x, i) => { const p = x.n / totD * 100; const el = <circle key={x.s.k} cx="21" cy="21" r="15.9" fill="transparent" stroke={CORES[i % CORES.length]} strokeWidth="6" strokeDasharray={`${p} ${100 - p}`} strokeDashoffset={off} />; off -= p; return el; }); })()}</svg>
                <div>
                  <p className="text-[10px] uppercase text-muted-foreground">Tempo médio de permanência</p>
                  <p className={`text-2xl font-bold leading-tight ${semaf(media)}`}>{Math.round(media)} dias</p>
                  <p className="text-[11px] text-muted-foreground">Meta ≤ 20 dias · {ativas.filter(a => a.item.dias <= 20).length} verde · {ativas.filter(a => a.item.dias > 20 && a.item.dias <= 30).length} amarelo · {ativas.filter(a => a.item.dias > 30).length} vermelho</p>
                </div>
                <ul className="col-span-2 grid grid-cols-2 gap-x-3 text-[11px]">{dist.map((x, i) => <li key={x.s.k} className="flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: CORES[i % CORES.length] }} />{x.s.nome} <b className="ml-auto">{x.n}</b></li>)}</ul>
              </div>
              <div className="lux-card px-4 py-2">
                <p className="mb-1 text-[10px] uppercase text-muted-foreground">O.S. mais antigas na oficina</p>
                <table className="w-full text-xs"><tbody>{antigas.map(a => (
                  <tr key={a.item.n} className="cursor-pointer border-t border-border hover:bg-muted" onClick={() => { setAba(a.item.st); setAberto(a.item.n); }}>
                    <td className="py-0.5 font-medium">{a.item.n}</td><td>{a.item.cons}</td>
                    <td className="max-w-[110px] truncate">{STATUS.find(s => s.k === a.item.st)?.nome}{ehJudicial(acomp[a.item.n]?.acoes) ? " · Judicial" : ""}</td>
                    <td className={`text-right font-semibold ${semaf(a.item.dias)}`}>{a.item.dias} d</td>
                  </tr>))}</tbody></table>
              </div>
        {novos.length > 0 && <Box title={`Retornos feitos pelos vendedores (${novos.length})`} right={<Button size="sm" variant="outline" onClick={() => void ciente(novos.map(r => r.id))}>Ciente de todos</Button>}>
          <ul className="max-h-40 divide-y divide-border overflow-y-auto text-xs">
            {novos.map(r => <li key={r.id} className="flex flex-wrap items-center gap-x-3 px-3 py-1">
              <span className="font-semibold">O.S. {r.os_n}</span><span>{r.consultor}</span>
              <span className="text-muted-foreground">{new Date(r.feito_at).toLocaleString("pt-BR")}</span>
              <span className="flex-1">{r.nota}</span>
              <Button size="sm" variant="ghost" onClick={() => void ciente([r.id])}>Ciente</Button>
            </li>)}
          </ul>
        </Box>}
        {atrasados.length > 0 && <Box title={`Retornos ao cliente pendentes dos vendedores (${atrasados.length})`} right={<Bell className="size-4 text-destructive" />}>
          <ul className="max-h-40 divide-y divide-border overflow-y-auto text-xs">
            {atrasados.map(({ a, due }) => <li key={a.item.n} className="flex flex-wrap gap-x-3 px-3 py-1">
              <span className="font-semibold">O.S. {a.item.n}</span><span>{a.item.cons}</span>
              <span className="text-destructive">retorno devido desde {fmt(due!)} — aguardando o vendedor marcar como feito</span>
            </li>)}
          </ul>
        </Box>}

        {lembretes.length > 0 && <Box title={`Lembretes de hoje (${lembretes.length})`} right={<Bell className="size-4" />}>
          <ul className="max-h-40 divide-y divide-border overflow-y-auto text-xs">
            {lembretes.map(a => <li key={a.item.n} className="flex flex-wrap gap-x-3 px-3 py-1">
              <span className="font-semibold">O.S. {a.item.n}</span><span>{a.item.cons}</span><span className="text-muted-foreground">{STATUS.find(s => s.k === a.item.st)?.nome}</span>
              <span className={cor[a.alertas[a.alertas.length - 1]?.nivel ?? "info"]}>{a.alertas.filter(x => x.nivel !== "info").map(x => x.texto).join(" ")}</span>
            </li>)}
          </ul>
        </Box>}

            </div>
            <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2 print:hidden" role="group" aria-label="Filtro de dias na oficina">
          <span className="text-xs text-muted-foreground">Dias na oficina:</span>
          {([[0, "Todas", "border-primary bg-primary text-primary-foreground"], [20, "> 20 dias", "border-warning bg-warning/20 text-warning"], [30, "> 30 dias", "border-destructive bg-destructive/20 text-destructive"]] as const).map(([d, n, on]) => (
            <button key={d} type="button" aria-pressed={filtroDias === d} onClick={() => setFiltroDias(d)}
              className={`rounded-full border px-2 py-0.5 text-xs font-medium ${filtroDias === d ? on : "border-border bg-card text-muted-foreground"}`}>
              {n} ({lista.filter(a => a.item.st !== "encerrado" && a.item.dias > d).length})
            </button>
          ))}
          <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar O.S., placa, cliente…" aria-label="Busca rápida de O.S." className="h-6 w-48 rounded border border-border bg-background px-2 text-xs text-foreground" />
          {(() => { const p = lista.filter(a => a.item.st !== "encerrado" && a.item.st !== "judicial" && a.item.dias > 30); return <span className="rounded-full border border-destructive/50 bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive" title="Valor das O.S. há mais de 30 dias na oficina">Capital parado &gt;30d: {brl(p.reduce((n, a) => n + a.item.valor, 0))} ({p.length})</span>; })()}
          <label className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">Consultor:
            <select aria-label="Filtrar por consultor" value={filtroCons} onChange={e => setFiltroCons(e.target.value)} className="h-6 rounded border border-border bg-background px-1 text-xs text-foreground">
              <option value="">Todos</option>
              {consultoresOS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>

        <Box title={q ? `Resultado da busca "${busca}"` : `${STATUS.find(s => s.k === aba)?.nome} — por consultor`} right={<span className="text-xs">clique na O.S. para tratativas</span>} fit="xl:max-h-[calc(100vh-545px)] xl:min-h-[240px]">
          {porCons.length === 0 && <p className="p-5 text-sm text-muted-foreground">Nenhuma O.S. neste status.</p>}
          {porCons.map(({ c, l }) => <div key={c} className="border-t border-border first:border-t-0">
            <div className="flex flex-wrap justify-between gap-2 bg-muted px-5 py-2 text-sm font-semibold">
              <span>{c} · {l.reduce((n, a) => n + (grupos.get(a.item.n)?.length ?? 1), 0)} O.S.</span>
              <span>{aba === "pronto" ? "A faturar: " : "Valor: "}{brl(l.reduce((n, a) => n + (grupos.has(a.item.n) ? valorDe(grupos.get(a.item.n)!) : a.item.valor), 0))}</span>
            </div>
            <Tabela head={["O.S.", "Cliente / Modelo", "Valor", "Na oficina", "No status", aba === "pecas" ? "Previsão / contato" : "Situação", "Alertas", ""]}>
              {l.map(a => <FragmentRow key={a.item.n} ns={grupos.get(a.item.n)} valorGrupo={grupos.has(a.item.n) ? valorDe(grupos.get(a.item.n)!) : undefined} podeEncerrar={podeEncerrar} a={a} aba={aba} aberto={aberto === a.item.n} toggle={() => setAberto(aberto === a.item.n ? null : a.item.n)}
                ac={acomp[a.item.n] ?? { acoes: {}, prev_manual: null }} hist={rets.filter(r => r.os_n === a.item.n)} salvar={v => { for (const n of grupos.get(a.item.n) ?? [a.item.n]) void salvarAcomp(n, v); }} quem={quem} />)}
            </Tabela>
          </div>)}
        </Box>

            </div>
          </div>;
        })()}
        <details className="lux-card"><summary className="cursor-pointer px-4 py-2 text-sm font-semibold">Ranking por status — gráficos de pizza <span className="text-xs text-primary">abrir/fechar</span></summary>
          <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-4">
            <CartaoPizza titulo="O.S. por status" sub="distribuição geral" fmt={n => `${n} O.S.`}
              dados={STATUS.map(s => ({ label: s.nome, valor: lista.filter(a => a.item.st === s.k).length }))} />
            {ranking.filter(r => r.total > 0).map(({ s, total, cons }) => (
              <CartaoPizza key={s.k} titulo={s.nome} sub={`${total} O.S. · ${brl(cons.reduce((n, c) => n + c.valor, 0))}`}
                fmt={n => `${n} O.S.`} onClick={() => setAba(s.k)}
                dados={cons.map(c => ({ label: c.c, valor: c.qtd, extra: brl(c.valor) }))} />
            ))}
          </div>
        </details>

        {saidas.length > 0 && <details className="lux-card"><summary className="cursor-pointer px-4 py-2 text-sm font-semibold">Saíram desde a atualização anterior ({saidas.length}) <span className="text-xs text-primary">abrir/fechar</span></summary>
          <p className="px-5 py-3 text-sm text-muted-foreground">{saidas.map(i => `${i.n} (${i.cons})`).join(" · ")}</p>
        </details>}
      </>}

      <details className="lux-card"><summary className="cursor-pointer px-4 py-2 text-sm font-semibold">Histórico de atualizações <span className="text-xs text-primary">abrir/fechar</span></summary>
        <Tabela head={["Data", "Por", "Arquivo", "O.S.", "Valor total", ""]}>
          {imps.map((i, k) => <tr key={i.id} className={`border-t border-border ${k === sel ? "bg-accent" : ""}`}>
            <td className="px-3 py-2"><button className="font-medium underline-offset-2 hover:underline" onClick={() => setSel(k)}>{new Date(i.at).toLocaleString("pt-BR")}</button></td>
            <td className="px-3 py-2">{i.nome}</td><td className="px-3 py-2 text-muted-foreground">{i.arquivo}</td>
            <td className="px-3 py-2">{i.itens.length}</td><td className="px-3 py-2">{brl(i.itens.reduce((n, x) => n + x.valor, 0))}</td>
            <td className="px-3 py-2 print:hidden"><Button size="icon" variant="ghost" aria-label="Apagar atualização" onClick={() => void apagar(i.id)}><Trash2 /></Button></td>
          </tr>)}
          {!imps.length && <tr><td colSpan={6} className="px-3 py-4 text-muted-foreground">Nenhuma atualização ainda.</td></tr>}
        </Tabela>
      </details>
    </section>
  );
}

function CartaoPizza({ titulo, sub, dados, fmt, onClick }: {
  titulo: string; sub: string; dados: { label: string; valor: number; extra?: string }[];
  fmt: (n: number) => string; onClick?: () => void;
}) {
  const total = dados.reduce((n, d) => n + d.valor, 0);
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <button className="mb-3 w-full text-left disabled:cursor-default" onClick={() => onClick?.()} disabled={!onClick}>
        <span className={`block text-sm font-semibold ${onClick ? "hover:text-primary" : ""}`}>{titulo}</span>
        <span className="block text-xs text-muted-foreground">{sub}</span>
      </button>
      {total === 0
        ? <p className="py-10 text-center text-sm text-muted-foreground">Nenhuma O.S.</p>
        : <Pizza dados={dados} fmt={fmt} centro={<><span className="text-2xl font-bold">{total}</span><span className="text-[10px] uppercase text-muted-foreground">O.S.</span></>} />}
    </div>
  );
}

function FragmentRow({ ns, valorGrupo, a, aba, aberto, toggle, ac, salvar, hist, podeEncerrar, quem }: { ns?: string[] | undefined; valorGrupo?: number | undefined; quem: string; podeEncerrar: boolean; hist: Retorno[]; a: Analise; aba: Status; aberto: boolean; toggle: () => void; ac: Acomp; salvar: (v: Acomp) => void }) {
  const feitas = a.acoes.filter(x => ac.acoes[x]?.feito).length;
  const alto = a.alertas.some(x => x.nivel === "alto");
  return <>
    <tr className="border-t border-border align-top">
      <td className="px-3 py-2 font-semibold">{ns ? ns.join(" / ") : a.item.n}{ns && <div className="text-xs font-normal text-primary">🔗 {ns.length} O.S. do mesmo veículo</div>}{a.semMudanca && <div className="text-xs font-normal text-warning">sem mudança</div>}</td>
      <td className="px-3 py-2">{a.item.cli}<div className="text-xs text-muted-foreground">{a.item.mod} {a.item.placa}</div></td>
      <td className="whitespace-nowrap px-3 py-2">{brl(valorGrupo ?? a.item.valor)}</td>
      <td className={`px-3 py-2 font-semibold ${a.item.dias > 30 ? "text-destructive" : a.item.dias > 20 ? "text-warning" : "text-success"}`}>{a.item.dias} d</td>
      <td className="px-3 py-2">{a.diasStatus} d</td>
      <td className="max-w-xs px-3 py-2 text-xs">{aba === "pecas" ? <>
        <label className="block text-muted-foreground">Previsão de chegada
          <input type="date" aria-label={`Previsão de chegada O.S. ${a.item.n}`} value={ac.prev_manual ?? a.prev ?? ""} onChange={e => salvar({ ...ac, prev_manual: e.target.value || null })}
            className="mt-1 block w-full rounded border border-input bg-background px-2 py-1 text-xs text-foreground" />
        </label>
        {ac.prev_manual && <div className="text-muted-foreground">alterada manualmente</div>}
        {a.proxContato && <div className={a.contatoHoje ? "font-semibold text-destructive" : "text-muted-foreground"}>Contato: {a.contatoHoje ? "HOJE" : fmt(a.proxContato)}</div>}</> : a.item.obs}</td>
      <td className="max-w-sm px-3 py-2 text-xs">{a.alertas.map((x, i) => <div key={i} className={cor[x.nivel]}>{x.nivel === "alto" && <AlertTriangle className="mr-1 inline size-3" />}{x.texto}</div>)}</td>
      <td className="px-3 py-2"><Button size="sm" variant={alto ? "default" : "ghost"} onClick={toggle}>Ações{feitas > 0 && ` (${feitas}/${a.acoes.length})`}<ChevronDown className={aberto ? "rotate-180" : ""} /></Button></td>
    </tr>
    {aberto && <tr className="bg-muted/40"><td colSpan={8} className="px-5 py-3 text-sm">
      <MudarStatus a={a} ac={ac} salvar={salvar} quem={quem} />
      {podeEncerrar && <label className="mb-3 flex items-start gap-2 rounded border border-success/40 bg-success/5 p-2 text-xs"><input type="checkbox" className="mt-0.5" checked={ehEncerrado(ac.acoes)} onChange={e => { if (e.target.checked && !confirm(`Encerrar a O.S. ${a.item.n}?`)) return; salvar({ ...ac, acoes: { ...ac.acoes, [ENCERRADO_KEY]: { feito: e.target.checked, nota: "", at: new Date().toISOString() } } }); }} />
        <span><b>Encerrar lead — veículo tratado e liberado.</b> A O.S. vai para "Encerrados", sai dos alertas e do sino, e o vendedor deixa de receber cobrança. Desmarque para reabrir.</span></label>}
      <label className="mb-3 flex items-start gap-2 rounded border border-destructive/40 bg-destructive/5 p-2 text-xs"><input type="checkbox" className="mt-0.5" checked={ehJudicial(ac.acoes)} onChange={e => salvar({ ...ac, acoes: { ...ac.acoes, [JUDICIAL_KEY]: { feito: e.target.checked, nota: "", at: new Date().toISOString() } } })} />
        <span><b>Processo judicial — pausar alertas.</b> A O.S. vai para "Processos judiciais", sai do aviso do Painel e do sino, e o vendedor deixa de receber cobrança de retorno. Cuidados: veículo coberto e protegido, bateria no mantenedor, fotos mensais do estado do carro, nada de desmontar sem autorização e alinhar cada passo com o jurídico.</span></label>
      {aba === "pecas" && <p className="mb-2 text-xs text-muted-foreground">Cronograma de contato semanal: {Array.from({ length: 4 }, (_, k) => fmt(new Date(Date.parse(a.proxContato ?? a.item.desde) + k * 7 * 86400e3).toISOString().slice(0, 10))).join(" · ")}</p>}
      <ul className="space-y-3">{a.acoes.filter(x => x !== JUDICIAL_KEY && x !== ENCERRADO_KEY && x !== STATUS_KEY).map(x => {
        const r = ac.acoes[x] ?? { feito: false, nota: "" };
        const set = (v: Partial<typeof r>) => salvar({ ...ac, acoes: { ...ac.acoes, [x]: { ...r, ...v, at: new Date().toISOString() } } });
        return <li key={x} className="space-y-1">
          <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={r.feito} onChange={e => set({ feito: e.target.checked })} />
            <span className={r.feito ? "text-muted-foreground line-through" : ""}>{x}</span></label>
          <textarea key={r.nota} defaultValue={r.nota} rows={1} placeholder="Ação tomada (o que foi feito, quando, com quem)…" aria-label={`Ação tomada: ${x}`}
            onBlur={e => { if (e.target.value !== r.nota) set({ nota: e.target.value, feito: r.feito || !!e.target.value.trim() }); }}
            className="ml-6 block w-[calc(100%-1.5rem)] rounded border border-input bg-background px-2 py-1 text-xs" />
          {r.at && (r.feito || r.nota) && <div className="ml-6 text-[11px] text-muted-foreground">Atualizado em {new Date(r.at).toLocaleString("pt-BR")}</div>}
        </li>;
      })}</ul>
      {hist.length > 0 && <div className="mt-3"><div className="text-xs font-semibold">Histórico de retornos ao cliente</div>
        <ul className="mt-1 space-y-1 text-xs">{hist.map(r => <li key={r.id}>{new Date(r.feito_at).toLocaleString("pt-BR")} · {r.feito_por}: {r.nota}</li>)}</ul></div>}
      <p className="mt-2 text-xs text-muted-foreground">Observação: {a.item.obs || "—"}</p>
    </td></tr>}
  </>;
}

function MudarStatus({ a, ac, salvar, quem }: { a: Analise; ac: Acomp; salvar: (v: Acomp) => void; quem: string }) {
  const m = (ac.acoes as Record<string, StatusManual>)[STATUS_KEY];
  const [novo, setNovo] = useState<Status>(a.item.st === "encerrado" || a.item.st === "judicial" ? "servico" : a.item.st);
  const [nota, setNota] = useState("");
  const aplicar = () => {
    if (!nota.trim()) { alert("Descreva o motivo da mudança (ex.: cliente autorizou, peça chegou)."); return; }
    const at = new Date().toISOString();
    const hist = [{ st: novo, nota: nota.trim(), at, por: quem }, ...(m?.hist ?? [])].slice(0, 30);
    salvar({ ...ac, acoes: { ...ac.acoes, [STATUS_KEY]: { feito: true, nota: nota.trim(), at, st: novo, hist } as never } });
    setNota("");
  };
  const nome = (k: Status) => STATUS.find(s => s.k === k)?.nome ?? k;
  return <div className="mb-3 rounded border border-primary/40 bg-primary/5 p-2 text-xs">
    <div className="flex flex-wrap items-center gap-2">
      <b>Mudar status:</b>
      <select aria-label={`Novo status da O.S. ${a.item.n}`} value={novo} onChange={e => setNovo(e.target.value as Status)} className="h-7 rounded border border-border bg-background px-1 text-foreground">
        {STATUS_MANUAL.map(k => <option key={k} value={k}>{nome(k)}</option>)}
      </select>
      <input value={nota} onChange={e => setNota(e.target.value)} placeholder="Motivo (ex.: cliente autorizou pelo WhatsApp)" aria-label="Motivo da mudança" className="h-7 min-w-56 flex-1 rounded border border-border bg-background px-2 text-foreground" />
      <Button size="sm" onClick={aplicar}>Aplicar</Button>
    </div>
    <p className="mt-1 text-muted-foreground">A oficina define em serviço, diagnóstico, peças, autorização e pronto. Uma planilha nova só troca este status se trouxer observação nova, garantia, pronto para faturar ou processo judicial; O.S. faturada é encerrada automaticamente.</p>
    {!!m?.hist?.length && <ul className="mt-2 space-y-0.5">{m.hist.map((h, i) => <li key={i}>{new Date(h.at).toLocaleString("pt-BR")} · <b>{h.por || "—"}</b> → {nome(h.st)}: {h.nota}</li>)}</ul>}
  </div>;
}
