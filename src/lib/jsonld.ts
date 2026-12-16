import { SITE } from './site.ts';

type Json = Record<string, unknown>;

export const organizacao = (site: URL): Json => ({
  '@type': 'Organization',
  name: SITE.nome,
  url: site.toString(),
});

export function breadcrumbs(site: URL, itens: { nome: string; href: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: itens.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.nome,
      item: new URL(it.href, site).toString(),
    })),
  };
}

export function faqPage(faq: { pergunta: string; resposta: string }[]): Json | null {
  if (!faq.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.pergunta,
      acceptedAnswer: { '@type': 'Answer', text: f.resposta },
    })),
  };
}

/** Product + Review editorial (nossa avaliação, sem notas de usuários inventadas). */
export function produtoComReview(
  site: URL,
  p: { nome: string; marca: string; resumo: string; asin?: string | undefined; url: string; nota: number; imagem?: string | undefined },
  datas: { atualizadoEm: Date },
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nome,
    description: p.resumo,
    ...(p.asin ? { sku: p.asin } : {}),
    brand: { '@type': 'Brand', name: p.marca },
    ...(p.imagem ? { image: p.imagem } : {}),
    review: {
      '@type': 'Review',
      url: new URL(p.url, site).toString(),
      datePublished: datas.atualizadoEm.toISOString().slice(0, 10),
      reviewRating: { '@type': 'Rating', ratingValue: p.nota, bestRating: 10, worstRating: 0 },
      author: organizacao(site),
      publisher: organizacao(site),
    },
  };
}
