import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { notaGeral } from './scoring.ts';
import { lojasDoProduto, type LinkLoja } from './affiliate.ts';

export type ProdutoEntry = CollectionEntry<'produtos'>;

export async function produto(id: string): Promise<ProdutoEntry> {
  const p = await getEntry('produtos', id);
  if (!p) throw new Error(`Produto "${id}" não encontrado em src/content/produtos.`);
  return p;
}

export async function produtos(ids: readonly string[]): Promise<ProdutoEntry[]> {
  return Promise.all(ids.map(produto));
}

export async function categoria(id: string) {
  const c = await getEntry('categorias', id);
  if (!c) throw new Error(`Categoria "${id}" não encontrada em src/content/categorias.`);
  return c;
}

export const porAtualizacao = <T extends { data: { atualizadoEm: Date } }>(a: T, b: T) =>
  b.data.atualizadoEm.getTime() - a.data.atualizadoEm.getTime();

/** Resumo serializável de um produto, usado pelas ilhas interativas. */
export interface ProdutoResumo {
  id: string;
  nome: string;
  marca: string;
  categoria: string;
  url: string;
  /** Botões de compra, na ordem (Amazon primeiro quando houver). */
  lojas: LinkLoja[];
  exemplo: boolean;
  notaGeral: number;
  faixaPreco: 'baixa' | 'media' | 'alta';
  selos: string[];
  notas: { criterio: string; nota: number; explicacao: string }[];
  pros: string[];
  contras: string[];
  paraQuem: string[];
}

export function resumo(p: ProdutoEntry): ProdutoResumo {
  return {
    id: p.id,
    nome: p.data.nome,
    marca: p.data.marca,
    categoria: p.data.categoria,
    url: `/produto/${p.id}`,
    lojas: lojasDoProduto(p.data),
    exemplo: p.data.exemplo,
    notaGeral: notaGeral(p.data.notas),
    faixaPreco: p.data.faixaPreco,
    selos: [...p.data.selos],
    notas: p.data.notas.map(({ criterio, nota, explicacao }) => ({ criterio, nota, explicacao })),
    pros: p.data.pros,
    contras: p.data.contras,
    paraQuem: p.data.paraQuem,
  };
}

export async function todosProdutos() {
  return getCollection('produtos');
}
