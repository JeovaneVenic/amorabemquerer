/**
 * npm run validate
 *
 * Checa, nesta ordem:
 *  1. Schema de todos os arquivos de conteúdo (src/content e content/drafts).
 *  2. Referências entre arquivos (categoria, produtos, ranking do quiz, critérios, perfis).
 *  3. Ausência de preços fixos e de links da Amazon escritos à mão no conteúdo.
 *  4. No HTML gerado (dist): todo link da Amazon tem a tag AMAZON_TAG; todo link da Amazon e do Mercado Livre
 *     tem rel="sponsored nofollow noopener"
 *     e target="_blank"; toda página com esses links tem o aviso de afiliado; nenhuma página mostra preço fixo;
 *     toda matéria mostra "Atualizado em".
 *
 * Opções:
 *   --sem-build   pula o build e confere o dist/ que já existe
 *   --so-conteudo pula toda a etapa 4 (útil para agentes validarem rascunhos rápido)
 */
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, parse, relative, sep } from 'node:path';
import matter from 'gray-matter';
import {
  categoriaSchema,
  comparativoSchema,
  guiaSchema,
  produtoSchema,
  quizSchema,
  rankingSchema,
} from '../src/content/schemas.ts';

type Schema = { safeParse: (v: unknown) => { success: true; data: any } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } };

const RAIZ = process.cwd();
const args = new Set(process.argv.slice(2));
const erros: string[] = [];
const avisos: string[] = [];
const erro = (arq: string, msg: string) => erros.push(`✗ ${arq}: ${msg}`);

// ---------------------------------------------------------------- env
function lerEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const nome of ['.env', '.env.production']) {
    const p = join(RAIZ, nome);
    if (!existsSync(p)) continue;
    for (const linha of readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]!] = m[2]!.replace(/^["']|["']$/g, '');
    }
  }
  return { ...env, ...(process.env as Record<string, string>) };
}
const env = lerEnv();
const TAG = env.AMAZON_TAG;

// ---------------------------------------------------------------- 1. schema
const COLECOES: { pasta: string; schema: Schema; ext: string[] }[] = [
  { pasta: 'categorias', schema: categoriaSchema as unknown as Schema, ext: ['.md'] },
  { pasta: 'produtos', schema: produtoSchema as unknown as Schema, ext: ['.md'] },
  { pasta: 'rankings', schema: rankingSchema as unknown as Schema, ext: ['.md', '.mdx'] },
  { pasta: 'comparativos', schema: comparativoSchema as unknown as Schema, ext: ['.md', '.mdx'] },
  { pasta: 'guias', schema: guiaSchema as unknown as Schema, ext: ['.md', '.mdx'] },
  { pasta: 'quizzes', schema: quizSchema as unknown as Schema, ext: ['.json'] },
];

type Doc = { id: string; arq: string; data: any; rascunho: boolean };
const docs: Record<string, Map<string, Doc>> = {};
/** Texto bruto de todo arquivo lido, para as checagens de texto rodarem mesmo se o schema falhar. */
const textos: { arq: string; bruto: string }[] = [];

function lerPasta(base: string, rascunho: boolean) {
  for (const { pasta, schema, ext } of COLECOES) {
    const dir = join(RAIZ, base, pasta);
    if (!existsSync(dir)) continue;
    docs[pasta] ??= new Map();
    for (const nome of readdirSync(dir)) {
      const arq = join(dir, nome);
      const rel = relative(RAIZ, arq).split(sep).join('/');
      const { name, ext: e } = parse(nome);
      if (!statSync(arq).isFile() || nome.startsWith('.')) continue;
      if (!ext.includes(e)) {
        erro(rel, `extensão ${e} não aceita em ${pasta} (use ${ext.join(' ou ')})`);
        continue;
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) erro(rel, 'nome do arquivo deve ser um slug: minúsculas, números e hífens');
      const bruto = readFileSync(arq, 'utf8');
      textos.push({ arq: rel, bruto });
      let dados: unknown;
      try {
        if (e === '.json') dados = JSON.parse(bruto);
        else dados = matter(bruto).data;
      } catch (err) {
        erro(rel, `não foi possível ler: ${(err as Error).message}`);
        continue;
      }
      const r = schema.safeParse(dados);
      if (!r.success) {
        for (const i of r.error.issues) erro(rel, `campo "${i.path.join('.') || '(raiz)'}": ${i.message}`);
        continue;
      }
      if (docs[pasta]!.has(name) && !rascunho) erro(rel, 'id duplicado');
      if (!docs[pasta]!.has(name) || rascunho) docs[pasta]!.set(name, { id: name, arq: rel, data: r.data, rascunho });
    }
  }
}
lerPasta('src/content', false);
lerPasta('content/drafts', true);

// ---------------------------------------------------------------- 2. referências
const tem = (col: string, id: string) => docs[col]?.has(id) ?? false;
const ref = (d: Doc, col: string, id: string | undefined, campo: string) => {
  if (id && !tem(col, id)) erro(d.arq, `${campo}: "${id}" não existe em ${col}`);
};

for (const d of docs.produtos?.values() ?? []) {
  ref(d, 'categorias', d.data.categoria, 'categoria');
  d.data.alternativas.forEach((a: string) => ref(d, 'produtos', a, 'alternativas'));
  if (d.data.exemplo && !/EXEMPLO/.test(d.data.nome)) erro(d.arq, 'produto de exemplo precisa ter "EXEMPLO" no nome');
  if (!d.data.exemplo && d.data.termoBusca) avisos.push(`! ${d.arq}: termoBusca só é usado em produtos de exemplo`);
}
for (const d of docs.rankings?.values() ?? []) {
  const r = d.data;
  ref(d, 'categorias', r.categoria, 'categoria');
  ref(d, 'quizzes', r.quiz, 'quiz');
  const ids: string[] = r.produtos.map((p: { produto: string }) => p.produto);
  ids.forEach((id) => ref(d, 'produtos', id, 'produtos'));
  if (!ids.includes(r.veredito.produto)) erro(d.arq, 'veredito.produto precisa estar na lista de produtos do ranking');
  for (const perfil of r.perfis) {
    const faltam = ids.filter((id) => !perfil.ordem.includes(id));
    if (faltam.length) erro(d.arq, `perfil "${perfil.id}": faltam na ordem ${faltam.join(', ')}`);
  }
  for (const id of ids) {
    const p = docs.produtos?.get(id);
    if (!p) continue;
    for (const c of r.criterios) {
      if (!p.data.notas.some((n: { criterio: string }) => n.criterio === c)) erro(d.arq, `critério "${c}" não existe nas notas de ${id}`);
    }
  }
}
for (const d of docs.comparativos?.values() ?? []) {
  ref(d, 'categorias', d.data.categoria, 'categoria');
  ref(d, 'produtos', d.data.produtoA, 'produtoA');
  ref(d, 'produtos', d.data.produtoB, 'produtoB');
  if (d.data.produtoA === d.data.produtoB) erro(d.arq, 'produtoA e produtoB são o mesmo produto');
}
for (const d of docs.guias?.values() ?? []) {
  ref(d, 'categorias', d.data.categoria, 'categoria');
  d.data.produtosRelacionados.forEach((id: string) => ref(d, 'produtos', id, 'produtosRelacionados'));
  d.data.rankingsRelacionados.forEach((id: string) => ref(d, 'rankings', id, 'rankingsRelacionados'));
}
for (const d of docs.quizzes?.values() ?? []) {
  ref(d, 'rankings', d.data.ranking, 'ranking');
  const doRanking = new Set<string>(docs.rankings?.get(d.data.ranking)?.data.produtos.map((p: { produto: string }) => p.produto) ?? []);
  for (const pg of d.data.perguntas) {
    for (const op of pg.opcoes) {
      for (const id of Object.keys(op.pontos)) {
        if (!doRanking.has(id)) erro(d.arq, `pergunta "${pg.id}": produto "${id}" não está no ranking ${d.data.ranking}`);
      }
    }
  }
}

// ---------------------------------------------------------------- 3. texto do conteúdo
const PRECO = /R\$\s?\d|\d+(?:[.,]\d{2})?\s?reais\b/i;
const LINK_AMAZON = /(?:amazon\.com\.br|amzn\.to|amazon\.com)\//i;
const LINK_ML = /(?:mercadolivre\.com(?:\.br)?|meli\.la)\//i;
{
  for (const d of textos) {
    const linhas = d.bruto.split(/\r?\n/);
    linhas.forEach((l, i) => {
      if (PRECO.test(l)) erro(`${d.arq}:${i + 1}`, 'preço fixo no conteúdo. Não escreva preços: use o botão "Ver preço na Amazon".');
      if (LINK_AMAZON.test(l) && !/imagem|oficial:/.test(l))
        erro(`${d.arq}:${i + 1}`, 'link da Amazon escrito à mão. Use o ASIN do produto; o site monta o link com a tag.');
      if (LINK_ML.test(l) && !/^\s*url:/.test(l))
        erro(`${d.arq}:${i + 1}`, 'link do Mercado Livre escrito à mão no texto. Coloque o link de afiliado em mercadoLivre.url do produto.');
      if (/\b(eu testei|testei|nós testamos|testamos)\b/i.test(l))
        erro(`${d.arq}:${i + 1}`, 'afirmação de teste próprio. Só use se houve teste real documentado (veja Como avaliamos).');
    });
  }
}

const nRascunhos = Object.values(docs).reduce((s, c) => s + [...c.values()].filter((d) => d.rascunho).length, 0);
const nPublicados = Object.values(docs).reduce((s, c) => s + [...c.values()].filter((d) => !d.rascunho).length, 0);

// ---------------------------------------------------------------- 4. HTML gerado
let nPaginas = 0;
let nLinks = 0;
if (!args.has('--so-conteudo')) {
  if (!TAG) erro('.env', 'AMAZON_TAG não definida');
  else {
    if (!args.has('--sem-build')) {
      console.log('Gerando o build para conferir o HTML…');
      execSync('npx astro build && npx pagefind --site dist', { stdio: 'ignore', env: { ...process.env, ...env } });
    }
    const dist = join(RAIZ, 'dist');
    if (!existsSync(dist)) erro('dist', 'pasta dist não existe. Rode sem --sem-build.');
    else {
      const htmls: string[] = [];
      const andar = (dir: string) => {
        for (const n of readdirSync(dir)) {
          const p = join(dir, n);
          if (statSync(p).isDirectory()) {
            if (n !== 'pagefind' && n !== '_astro') andar(p);
          } else if (n.endsWith('.html')) htmls.push(p);
        }
      };
      andar(dist);
      for (const arq of htmls) {
        nPaginas++;
        const rel = relative(RAIZ, arq).split(sep).join('/');
        const html = readFileSync(arq, 'utf8');
        const links = [...html.matchAll(/<a\b[^>]*>/gi)].map((m) => m[0]).filter((a) => /href="https?:\/\/(?:www\.)?(?:amazon\.com\.br|amzn\.to)/i.test(a));
        for (const a of links) {
          nLinks++;
          const href = a.match(/href="([^"]+)"/i)?.[1]?.replace(/&amp;/g, '&') ?? '';
          const tag = new URL(href).searchParams.get('tag');
          if (tag !== TAG) erro(rel, `link sem a tag correta (${tag ?? 'sem tag'}): ${href}`);
          const rel_ = (a.match(/rel="([^"]+)"/i)?.[1] ?? '').split(/\s+/);
          for (const r of ['sponsored', 'nofollow', 'noopener']) if (!rel_.includes(r)) erro(rel, `link da Amazon sem rel="${r}": ${href}`);
          if (!/target="_blank"/i.test(a)) erro(rel, `link da Amazon sem target="_blank": ${href}`);
        }
        const linksML = [...html.matchAll(/<a\b[^>]*>/gi)]
          .map((m) => m[0])
          .filter((a) => /href="https?:\/\/(?:[a-z0-9-]+\.)*(?:mercadolivre\.com(?:\.br)?|meli\.la)[/"]/i.test(a));
        for (const a of linksML) {
          nLinks++;
          const href = a.match(/href="([^"]+)"/i)?.[1]?.replace(/&amp;/g, '&') ?? '';
          const rel_ = (a.match(/rel="([^"]+)"/i)?.[1] ?? '').split(/\s+/);
          for (const r of ['sponsored', 'nofollow', 'noopener']) if (!rel_.includes(r)) erro(rel, `link do Mercado Livre sem rel="${r}": ${href}`);
          if (!/target="_blank"/i.test(a)) erro(rel, `link do Mercado Livre sem target="_blank": ${href}`);
          if (!/data-afiliado/i.test(a)) erro(rel, `link do Mercado Livre fora do componente de compra: ${href}`);
        }
        if ((links.length || linksML.length) && !html.includes('data-aviso-afiliado')) erro(rel, 'página com links de afiliado sem o aviso no topo');
        const texto = html
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ');
        if (/R\$\s?\d/.test(texto)) erro(rel, 'preço fixo no HTML');
        if (/"(price|lowPrice|highPrice)"\s*:/.test(html)) erro(rel, 'preço nos dados estruturados (JSON-LD)');
        if (/\/(melhores|comparar|guias|produto)\/[^/]+\.html$/.test(rel.replace(/\\/g, '/')) && !/Atualizado em/.test(texto))
          erro(rel, 'matéria sem "Atualizado em"');
      }
    }
  }
}

// ---------------------------------------------------------------- relatório
console.log(`\nConteúdo: ${nPublicados} publicados, ${nRascunhos} rascunhos (content/drafts).`);
if (!args.has('--so-conteudo')) console.log(`HTML: ${nPaginas} páginas, ${nLinks} links de afiliado conferidos (tag: ${TAG ?? '—'}).`);
avisos.forEach((a) => console.log(a));
if (erros.length) {
  console.error(`\n${erros.length} problema(s):\n${erros.join('\n')}\n`);
  process.exit(1);
}
console.log('\n✓ Tudo certo.\n');
