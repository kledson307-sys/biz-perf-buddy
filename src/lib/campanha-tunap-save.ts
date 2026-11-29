import { supabase } from "@/integrations/supabase/client";
import { mesTravado, msgTravado } from "./month-lock";
import { agregadosDoFatPecas } from "./agregados-os";

/** Complemento exclusivo da campanha: IU/NN nunca são gravadas em agg_sales. */
export async function salvarInternasTunap(raw: unknown[][], mes: string): Promise<void> {
  if (await mesTravado(mes)) throw new Error(msgTravado(mes));
  const r = agregadosDoFatPecas(raw, undefined, { apenasInternas: true });
  const registros = (r?.registros ?? []).filter(x => x.item === "tunap" && x.dia?.startsWith(mes)).map(x => ({ nome: x.nome, dia: x.dia, qtd: x.qtd, valor: x.valor }));
  const { error } = await supabase.from("oficina_mes").upsert({ mes: `tunap-interno-${mes}`, diario: { registros } as never, retornos: [] as never, updated_at: new Date().toISOString() }, { onConflict: "user_id,mes" });
  if (error) throw new Error("Erro ao salvar as vendas internas da Copa TUNAP: " + error.message);
}