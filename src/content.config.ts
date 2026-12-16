import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  categoriaSchema,
  comparativoSchema,
  guiaSchema,
  produtoSchema,
  quizSchema,
  rankingSchema,
} from './content/schemas.ts';

// Só src/content é publicado. /content/drafts fica fora daqui de propósito.
const base = './src/content';

export const collections = {
  produtos: defineCollection({ loader: glob({ pattern: '*.md', base: `${base}/produtos` }), schema: produtoSchema }),
  categorias: defineCollection({ loader: glob({ pattern: '*.md', base: `${base}/categorias` }), schema: categoriaSchema }),
  rankings: defineCollection({ loader: glob({ pattern: '*.{md,mdx}', base: `${base}/rankings` }), schema: rankingSchema }),
  comparativos: defineCollection({
    loader: glob({ pattern: '*.{md,mdx}', base: `${base}/comparativos` }),
    schema: comparativoSchema,
  }),
  guias: defineCollection({ loader: glob({ pattern: '*.{md,mdx}', base: `${base}/guias` }), schema: guiaSchema }),
  quizzes: defineCollection({ loader: glob({ pattern: '*.json', base: `${base}/quizzes` }), schema: quizSchema }),
};
