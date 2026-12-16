/**
 * Schemas Zod de todo o conteúdo do site.
 *
 * Este arquivo é usado em dois lugares:
 *  - src/content.config.ts (build do Astro)
 *  - scripts/validate.ts (npm run validate, inclusive para /content/drafts)
 *
 * Referências entre coleções são strings com o id (nome do arquivo sem extensão).
 * A integridade das referências é checada pelo validate e pelo build.
 *
 * Regras do Amazon Associados refletidas aqui:
 *  - Não existe campo de preço fixo. Preço só virá da Creators API (ver lib/affiliate.ts).
 *  - Imagem oficial é opcional e deve ser uma URL fornecida pela API/SiteStripe, nunca um arquivo copiado.
 */
import { z } from 'astro/zod';

/** Domínios aceitos nos links do Mercado Livre (inclui o encurtador de afiliados). */
export const HOSTS_MERCADO_LIVRE = ['mercadolivre.com.br', 'mercadolivre.com', 'meli.la'];

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'use só letras minúsculas, números e hífens');

const data = z.coerce.date();

const textoCurto = z.string().min(3).max(220);

export const SELOS = ['custo-beneficio', 'premium', 'iniciantes'] as const;
export const FAIXAS_PRECO = ['baixa', 'media', 'alta'] as const;

const faq = z
  .array(z.object({ pergunta: z.string().min(5), resposta: z.string().min(10) }))
  .default([]);

const notaCriterio = z.object({
  criterio: z.string().min(2),
  nota: z.number().min(0).max(10),
  peso: z.number().positive().default(1),
  /** De onde a nota veio. Obrigatório: nada de nota sem justificativa. */
  explicacao: z.string().min(20),
});

export const produtoSchema = z.object({
  nome: z.string().min(2),
  /** ASIN de 10 caracteres da Amazon.com.br. Opcional se o produto só existir no Mercado Livre. */
  asin: z.string().regex(/^[A-Z0-9]{10}$/, 'ASIN deve ter 10 caracteres maiúsculos/números').optional(),
  /**
   * Mercado Livre: cole aqui o link de afiliado gerado no painel do Programa de Afiliados do Mercado Livre.
   * Nunca escreva esse link no texto da matéria; o site monta o botão a partir deste campo.
   */
  mercadoLivre: z
    .object({
      url: z.url().refine((u) => HOSTS_MERCADO_LIVRE.some((h) => new URL(u).hostname === h || new URL(u).hostname.endsWith(`.${h}`)), {
        message: `o link precisa ser do Mercado Livre (${'mercadolivre.com.br, mercadolivre.com ou meli.la'})`,
      }),
    })
    .optional(),
  marca: z.string().min(1),
  categoria: slug,
  /** true = produto fictício de demonstração. Recebe selo EXEMPLO e noindex. */
  exemplo: z.boolean().default(false),
  /** Usado só em produtos de exemplo: os links vão para uma busca na loja em vez da página do produto. */
  termoBusca: z.string().optional(),
  resumo: textoCurto,
  imagem: z
    .object({
      /** URL oficial (Creators API / SiteStripe). Nunca baixe nem copie imagens da Amazon. */
      oficial: z.url().optional(),
      alt: z.string().min(5),
    })
    .optional(),
  /** Faixa de preço relativa dentro da categoria. Não é preço: serve para ordenar e para o perfil "orçamento". */
  faixaPreco: z.enum(FAIXAS_PRECO),
  notas: z.array(notaCriterio).min(3),
  pros: z.array(z.string().min(3)).min(2),
  contras: z.array(z.string().min(3)).min(1),
  paraQuem: z.array(z.string().min(3)).min(1),
  naoParaQuem: z.array(z.string().min(3)).min(1),
  selos: z.array(z.enum(SELOS)).default([]),
  /** Especificações declaradas pelo fabricante, exibidas na ficha. */
  especificacoes: z.record(z.string(), z.string()).default({}),
  alternativas: z.array(slug).default([]),
  /** Aparece na página de Ofertas (curadoria, sem preço fixo). */
  oferta: z.object({ motivo: z.string().min(10) }).optional(),
  atualizadoEm: data,
}).refine((p) => p.asin || p.mercadoLivre, {
  message: 'o produto precisa de pelo menos uma loja: preencha asin (Amazon) e/ou mercadoLivre.url',
  path: ['asin'],
});

export const categoriaSchema = z.object({
  nome: z.string().min(2),
  descricao: textoCurto,
  ordem: z.number().int().default(100),
  emAlta: z.boolean().default(false),
});

const perfilComprador = z.object({
  id: z.enum(['iniciante', 'melhor', 'orcamento']),
  /** Ordem dos produtos para esse perfil (ids). Precisa conter todos os produtos do ranking. */
  ordem: z.array(slug).min(1),
  motivo: z.string().min(10),
});

export const rankingSchema = z.object({
  titulo: z.string().min(10),
  /** Título curto para cartões e breadcrumbs. */
  tituloCurto: z.string().min(3).max(60),
  descricao: textoCurto,
  categoria: slug,
  exemplo: z.boolean().default(false),
  emAlta: z.boolean().default(false),
  publicadoEm: data,
  atualizadoEm: data,
  revisadoPor: z.string().min(2),
  veredito: z.object({
    produto: slug,
    frase: z.string().min(10).max(160),
  }),
  produtos: z
    .array(
      z.object({
        produto: slug,
        /** Ex.: "Melhor no geral", "Melhor para varanda" */
        destaque: z.string().min(3).max(50),
        comentario: z.string().min(20),
      }),
    )
    .min(2),
  /** Critérios exibidos como colunas na tabela comparativa (devem existir nas notas dos produtos). */
  criterios: z.array(z.string()).min(1),
  perfis: z.array(perfilComprador).default([]),
  quiz: slug.optional(),
  faq,
});

export const comparativoSchema = z.object({
  titulo: z.string().min(10),
  descricao: textoCurto,
  categoria: slug,
  exemplo: z.boolean().default(false),
  publicadoEm: data,
  atualizadoEm: data,
  revisadoPor: z.string().min(2),
  produtoA: slug,
  produtoB: slug,
  criterios: z
    .array(
      z.object({
        criterio: z.string(),
        vencedor: z.enum(['a', 'b', 'empate']),
        motivo: z.string().min(10),
      }),
    )
    .min(2),
  perfis: z
    .array(
      z.object({
        perfil: z.string().min(3),
        escolha: z.enum(['a', 'b']),
        motivo: z.string().min(10),
      }),
    )
    .min(1),
  veredito: z.string().min(20),
  faq,
});

export const guiaSchema = z.object({
  titulo: z.string().min(10),
  descricao: textoCurto,
  categoria: slug,
  exemplo: z.boolean().default(false),
  publicadoEm: data,
  atualizadoEm: data,
  revisadoPor: z.string().min(2),
  produtosRelacionados: z.array(slug).default([]),
  rankingsRelacionados: z.array(slug).default([]),
  faq,
});

export const quizSchema = z.object({
  titulo: z.string().min(5),
  descricao: textoCurto,
  ranking: slug,
  perguntas: z
    .array(
      z.object({
        id: slug,
        texto: z.string().min(5),
        opcoes: z
          .array(
            z.object({
              texto: z.string().min(1),
              /** Pontos que essa resposta dá a cada produto. */
              pontos: z.record(slug, z.number()),
              /** Frase usada no "porquê" se o produto vencedor recebeu pontos aqui. */
              porque: z.string().min(5),
            }),
          )
          .min(2),
      }),
    )
    .min(4)
    .max(6),
});

export type Produto = z.infer<typeof produtoSchema>;
export type Ranking = z.infer<typeof rankingSchema>;
export type Comparativo = z.infer<typeof comparativoSchema>;
export type Guia = z.infer<typeof guiaSchema>;
export type Quiz = z.infer<typeof quizSchema>;
export type Categoria = z.infer<typeof categoriaSchema>;
