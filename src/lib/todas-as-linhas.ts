// Sem imports: o teste carrega este ficheiro directamente.

type Pagina<T> = { data: T[] | null; error: { message: string } | null };

/** A base devolve no máximo 1000 linhas por pedido: lê página a página até acabarem. A consulta precisa de ordem estável. */
export async function todasAsLinhas<T>(ler: (de: number, ate: number) => PromiseLike<Pagina<T>>): Promise<Pagina<T>> {
  const linhas: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await ler(de, de + 999);
    if (error) return { data: null, error };
    linhas.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) return { data: linhas, error: null };
  }
}
