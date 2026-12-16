import type { Produto } from '../content/schemas.ts';

type Notas = Produto['notas'];

/** Nota geral = média ponderada das notas por critério, com 1 casa decimal. */
export function notaGeral(notas: Notas): number {
  const soma = notas.reduce((s, n) => s + n.nota * n.peso, 0);
  const pesos = notas.reduce((s, n) => s + n.peso, 0);
  return Math.round((soma / pesos) * 10) / 10;
}

export function notaDo(notas: Notas, criterio: string): number | undefined {
  return notas.find((n) => n.criterio.toLowerCase() === criterio.toLowerCase())?.nota;
}

export const FAIXA_ROTULO = { baixa: 'Mais em conta', media: 'Intermediária', alta: 'Mais cara' } as const;
export const FAIXA_ORDEM = { baixa: 1, media: 2, alta: 3 } as const;

export const SELO_ROTULO = {
  'custo-beneficio': 'Melhor custo-benefício',
  premium: 'Escolha premium',
  iniciantes: 'Para iniciantes',
} as const;

export const PERFIL_ROTULO = {
  iniciante: 'Sou iniciante',
  melhor: 'Quero o melhor',
  orcamento: 'Orçamento apertado',
} as const;

export function formatarNota(n: number): string {
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Faixa de cor da nota: a (>= 8,5), b (>= 7), c (>= 5,5), d (abaixo). */
export function faixaNota(n: number): 'a' | 'b' | 'c' | 'd' {
  return n >= 8.5 ? 'a' : n >= 7 ? 'b' : n >= 5.5 ? 'c' : 'd';
}

export const FAIXA_NOTA_ROTULO = { a: 'Excelente', b: 'Muito bom', c: 'Bom', d: 'Regular' } as const;
