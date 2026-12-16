// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import { readdirSync, readFileSync } from 'node:fs';
import { join, parse } from 'node:path';

const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const SITE_URL = (env.SITE_URL || 'https://amorabemquerer.com.br').replace(/\/$/, '');

/** Rotas de conteúdo marcado com `exemplo: true` ficam fora do sitemap (e recebem noindex). */
const PREFIXOS = { produtos: '/produto/', rankings: '/melhores/', comparativos: '/comparar/', guias: '/guias/' };
const rotasExemplo = new Set();
for (const [pasta, prefixo] of Object.entries(PREFIXOS)) {
  const dir = join('src', 'content', pasta);
  for (const arq of readdirSync(dir)) {
    if (/^exemplo:\s*true/m.test(readFileSync(join(dir, arq), 'utf8'))) rotasExemplo.add(prefixo + parse(arq).name);
  }
}

// Quiz cujo ranking é de exemplo também fica fora.
for (const arq of readdirSync(join('src', 'content', 'quizzes'))) {
  const { ranking } = JSON.parse(readFileSync(join('src', 'content', 'quizzes', arq), 'utf8'));
  if (rotasExemplo.has(`/melhores/${ranking}`)) rotasExemplo.add(`/quiz/${parse(arq).name}`);
}

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'never',
  build: { format: 'file' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  integrations: [
    preact(),
    mdx(),
    sitemap({
      filter: (page) => !rotasExemplo.has(new URL(page).pathname.replace(/\/$/, '')),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
