import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { hoje, normalizar, type OsItem } from "@/lib/os-controle";
import { comDiarias } from "@/lib/os-diario";
import { fimMes, totaisOsQualificadas } from "@/lib/os-projecao";

type Valores = Record<string, { s: number; p: number }>;

/** Leituras de equipe sujeitas ao acesso existente; nenhum total legado sem status é usado como fallback. */
export async function lerOsQualificadas(mes: string): Promise<Valores> {
  const atual = hoje();
  const fim = fimMes(mes);
  if (mes > atual.slice(0, 7)) return {};
  const corrente = mes === atual.slice(0, 7);
  const ref = corrente ? atual : fim;
  const limite = `${fim}T23:59:59.999-03:00`;
  const [snap, diarias, acomp, consultores] = await Promise.all([
    supabase.from("os_imports").select("at,itens").lte("at", limite).order("at", { ascending: false }).limit(1),
    corrente ? supabase.from("oficina_mes").select("diario").eq("mes", "osdiario").maybeSingle() : Promise.resolve({ data: null, error: null }),
    supabase.from("os_acompanhamento").select("os_n,acoes,prev_manual").lte("updated_at", limite),
    supabase.from("consultants").select("id,nome"),
  ]);
  if (snap.error || diarias.error || acomp.error || consultores.error) throw new Error("Não foi possível conferir as O.S. elegíveis. Atualize a página para tentar novamente.");
  const ultimo = snap.data?.[0];
  const diarios = (diarias.data?.diario as { itens?: OsItem[] } | null)?.itens ?? [];
  const itens = comDiarias(normalizar((ultimo?.itens as unknown as OsItem[]) ?? []), diarios);
  return totaisOsQualificadas(itens, acomp.data ?? [], consultores.data ?? [], mes, ref, ultimo?.at ?? "");
}

export function useOsQualificadas(mes: string) {
  const [state, setState] = useState<{ mes: string; valores: Valores; erro: string; carregando: boolean }>({ mes, valores: {}, erro: "", carregando: true });
  useEffect(() => {
    let off = false;
    let busy = false;
    setState({ mes, valores: {}, erro: "", carregando: true });
    const refresh = async () => {
      if (busy) return;
      busy = true;
      try {
        const valores = await lerOsQualificadas(mes);
        if (!off) setState({ mes, valores, erro: "", carregando: false });
      } catch (e) {
        if (!off) setState({ mes, valores: {}, erro: e instanceof Error ? e.message : "Falha ao conferir as O.S.", carregando: false });
      } finally { busy = false; }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60000);
    const focus = () => void refresh();
    window.addEventListener("focus", focus);
    return () => { off = true; window.clearInterval(timer); window.removeEventListener("focus", focus); };
  }, [mes]);
  return state.mes === mes ? state : { mes, valores: {}, erro: "", carregando: true };
}