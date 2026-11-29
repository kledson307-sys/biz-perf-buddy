/** Busca todas as páginas em ordem estável; nunca trata a primeira página como o acumulado completo. */
export async function todasPaginas<T>(buscar: (inicio: number, fim: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let inicio = 0; ; inicio += 1000) {
    const r = await buscar(inicio, inicio + 999);
    if (r.error) throw new Error(r.error.message);
    const pagina = r.data ?? []; rows.push(...pagina);
    if (pagina.length < 1000) return rows;
  }
}