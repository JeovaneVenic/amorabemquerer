/**
 * Links de afiliado: Amazon.com.br e Mercado Livre.
 *
 * Amazon: a tag vem da variável de ambiente AMAZON_TAG e o link é montado a partir do ASIN.
 * Mercado Livre: o link de afiliado é gerado no painel do programa e colado no campo
 * `mercadoLivre.url` do produto.
 * Nunca escreva links de loja direto no texto: use sempre <BotoesCompra>.
 */
const AMAZON_HOST = 'https://www.amazon.com.br';

/** rel obrigatório em todo link de afiliado, de qualquer loja. */
export const AMAZON_REL = 'sponsored nofollow noopener';
export const REL_AFILIADO = AMAZON_REL;

export function amazonTag(): string {
  const tag = import.meta.env.AMAZON_TAG as string | undefined;
  if (!tag) {
    if (import.meta.env.PROD) {
      throw new Error('AMAZON_TAG não definida. Configure a variável de ambiente antes do build.');
    }
    return 'tag-nao-configurada-20';
  }
  return tag;
}

export interface AlvoAmazon {
  asin?: string | undefined;
  /** Produtos de exemplo usam busca, porque o ASIN é fictício. */
  exemplo?: boolean | undefined;
  termoBusca?: string | undefined;
}

export function amazonUrl(alvo: AlvoAmazon): string {
  if (!alvo.asin && !(alvo.exemplo && alvo.termoBusca)) throw new Error('amazonUrl sem ASIN');
  const url =
    alvo.exemplo && alvo.termoBusca
      ? new URL(`/s?k=${encodeURIComponent(alvo.termoBusca)}`, AMAZON_HOST)
      : new URL(`/dp/${alvo.asin}`, AMAZON_HOST);
  url.searchParams.set('tag', amazonTag());
  return url.toString();
}

export type Loja = 'amazon' | 'mercadolivre';

/** Um botão de compra: a loja, o nome dela e o link já com a identificação de afiliado. */
export interface LinkLoja {
  loja: Loja;
  /** "Amazon" ou "Mercado Livre" */
  nome: string;
  /** Texto do botão, ex.: "Ver preço na Amazon" */
  rotulo: string;
  url: string;
}

export interface ProdutoComLojas {
  asin?: string | undefined;
  exemplo?: boolean | undefined;
  termoBusca?: string | undefined;
  mercadoLivre?: { url: string } | undefined;
}

/** Lojas onde o produto está, na ordem dos botões (Amazon primeiro quando houver). */
export function lojasDoProduto(p: ProdutoComLojas): LinkLoja[] {
  const lojas: LinkLoja[] = [];
  if (p.asin) {
    lojas.push({ loja: 'amazon', nome: 'Amazon', rotulo: 'Ver preço na Amazon', url: amazonUrl(p) });
  }
  if (p.mercadoLivre) {
    // Produtos de exemplo vão para uma busca no Mercado Livre; os reais usam o link de afiliado do painel.
    const url =
      p.exemplo && p.termoBusca
        ? `https://lista.mercadolivre.com.br/${encodeURIComponent(p.termoBusca.trim().toLowerCase().replace(/\s+/g, '-'))}`
        : p.mercadoLivre.url;
    lojas.push({ loja: 'mercadolivre', nome: 'Mercado Livre', rotulo: 'Ver preço no Mercado Livre', url });
  }
  return lojas;
}

/**
 * Formato que o preço terá quando vier da Creators API da Amazon (ainda não implementada).
 * Regras: só exibir com o horário da consulta e o aviso de que o preço pode mudar.
 * TODO(creators-api): buscar no build ou em uma Function do Cloudflare e preencher este objeto.
 */
export interface PrecoAmazon {
  valor: number;
  moeda: 'BRL';
  consultadoEm: Date;
}

export function formatarPreco(p: PrecoAmazon): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: p.moeda }).format(p.valor);
}
