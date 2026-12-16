export const SITE = {
  nome: 'Amora Bem Querer',
  slogan: 'Compre com calma, a gente já comparou',
  descricao:
    'Guia de compras com comparações diretas, notas explicadas e um veredito claro. Natal, fim de ano e o que está em alta.',
  locale: 'pt_BR',
  /** E-mail público de contato (TODO: trocar pelo real). */
  contato: 'contato@amorabemquerer.com.br',
} as const;

export const NAV = [
  { href: '/categoria/decoracao-de-natal', rotulo: 'Decoração de Natal' },
  { href: '/categoria/presentes-de-fim-de-ano', rotulo: 'Presentes' },
  { href: '/ofertas', rotulo: 'Ofertas' },
  { href: '/duelo', rotulo: 'Comparar dois' },
  { href: '/quiz', rotulo: 'Qual comprar?' },
  { href: '/guias', rotulo: 'Guias' },
] as const;
