# Amora Bem Querer — guia de compras (Amazon Associados Brasil)

Site estático em **Astro 7 + Tailwind 4 + Preact (ilhas) + Pagefind**, pronto para o Cloudflare Pages.
Todo o conteúdo fica em arquivos Markdown/MDX/JSON. **Para publicar uma matéria nova, basta adicionar arquivos** — não é preciso mexer em código.

> Nome: "Amora Bem Querer". Domínio provisório: `amorabemquerer.com.br`. Visual: fundo de linho rosado `#FFFAF7`, framboesa `#A3245C` como cor da marca, mel `#FFC94D` para selos e destaques, ameixa `#2B1E2A` no texto, fonte Bricolage Grotesque, cantos bem arredondados e o arco (formato de casa) como elemento de assinatura. Notas coloridas por faixa (verde ≥ 8,5; verde claro ≥ 7; amarelo ≥ 5,5; pêssego abaixo).
> Para trocar: `src/lib/site.ts` (nome, slogan, e-mail), `.env` (`SITE_URL`) e os tokens no topo de `src/styles/global.css`.

---

## Como rodar

```bash
npm install
cp .env.example .env        # e preencha AMAZON_TAG e SITE_URL
npm run dev                 # http://localhost:4321 (a busca só funciona depois do build)
npm run build               # astro check + astro build + índice do Pagefind em dist/
npm run preview             # serve o dist/ (com busca)
npm run validate            # checagens de conteúdo e do HTML gerado (veja abaixo)
```

| Variável      | Obrigatória | Para que serve |
|---------------|-------------|----------------|
| `AMAZON_TAG`  | sim (build de produção falha sem ela) | Tag de afiliado, ex.: `seusite-20`. Entra em todos os links da Amazon. |
| `SITE_URL`    | recomendada | URL pública. Usada em canonical, Open Graph, JSON-LD e sitemap. |

### Deploy no Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `dist`
- Variáveis de ambiente: `AMAZON_TAG`, `SITE_URL` e `NODE_VERSION=22` (ou mais recente)
- `public/_headers` já define cache longo para `/_astro/*` e cabeçalhos de segurança.

---

## Estrutura

```
src/
  content/                 ← TUDO o que é publicado
    schemas.ts             ← schemas Zod (fonte da verdade dos formatos abaixo)
    categorias/*.md
    produtos/*.md
    rankings/*.mdx
    comparativos/*.mdx
    guias/*.mdx
    quizzes/*.json
  content.config.ts        ← liga as pastas acima ao Astro
  components/
    affiliate/             ← AffiliateLink, AmazonButton, StickyBuyBar, AffiliateNotice
    review/                ← VerdictBox, ScoreBars, ProsCons, ForWhom, Stamp, ProductCard, Faq…
    interactive/           ← ilhas: ComparisonTable, DuelMode, Quiz (Preact) e BuyerProfiles, CountUp (JS puro)
    layout/                ← Header, Footer, Search, Newsletter, CookieBanner, PageHeader…
    seo/Head.astro         ← meta, Open Graph, JSON-LD
  lib/                     ← affiliate.ts, scoring.ts, jsonld.ts, content.ts, site.ts
  pages/                   ← rotas (URLs curtas)
content/drafts/            ← rascunhos: NÃO são publicados (mesmas subpastas de src/content)
scripts/validate.ts        ← npm run validate
scripts/og.mjs             ← gera public/og-padrao.png
```

### URLs

| Tipo         | Arquivo                                   | URL |
|--------------|-------------------------------------------|-----|
| Ranking      | `src/content/rankings/<slug>.mdx`         | `/melhores/<slug>` |
| Comparativo  | `src/content/comparativos/<slug>.mdx`     | `/comparar/<slug>` |
| Produto      | `src/content/produtos/<slug>.md`          | `/produto/<slug>` |
| Guia         | `src/content/guias/<slug>.mdx`            | `/guias/<slug>` |
| Categoria    | `src/content/categorias/<slug>.md`        | `/categoria/<slug>` |
| Quiz         | `src/content/quizzes/<slug>.json`         | `/quiz/<slug>` |
| Fixas        | —                                         | `/`, `/ofertas`, `/duelo`, `/quiz`, `/guias`, `/como-avaliamos`, `/aviso-de-afiliados`, `/privacidade`, `/cookies` |

---

## Fluxo para agentes de IA

1. Crie os arquivos em **`content/drafts/<tipo>/<slug>.<ext>`** (mesmas subpastas: `produtos`, `rankings`, `comparativos`, `guias`, `categorias`, `quizzes`).
2. Rode `npm run validate -- --so-conteudo`. Rascunhos podem referenciar arquivos publicados e outros rascunhos.
3. Corrija até passar. Uma pessoa revisa o rascunho.
4. Para publicar, **mova** o arquivo para `src/content/<tipo>/` e rode `npm run validate` (completo, com build).

### Regras que valem para todo arquivo

- **Nome do arquivo = slug = id**: só minúsculas, números e hífens (`pisca-pisca-led.mdx`). Referências entre arquivos usam esse id.
- **Datas** no formato `AAAA-MM-DD`.
- **Nunca** escreva preço (`R$ 99`, `99 reais`). O botão mostra “Ver preço na Amazon”.
- **Nunca** escreva URL da Amazon. Informe só o `asin`; o site monta o link com a tag, `rel="sponsored nofollow noopener"` e `target="_blank"`.
- **Nunca** escreva link do Mercado Livre no texto. Cole o link de afiliado (gerado no painel do Programa de Afiliados do Mercado Livre) só no campo `mercadoLivre.url` do produto.
- **Nunca** baixe ou copie imagem da Amazon. Use `imagem.oficial` só com URL oficial (Creators API/SiteStripe). Sem ela, o site desenha um placeholder.
- **Nunca** invente avaliações, depoimentos ou “eu testei/testamos”. As notas vêm de especificações e informações públicas, e cada uma precisa de `explicacao`.
- Conteúdo fictício de demonstração: `exemplo: true` e “EXEMPLO” no nome. Esses itens recebem `noindex` e ficam fora do sitemap.

---

## Formato de cada arquivo

Os campos com `?` são opcionais. Os valores entre `[]` são listas YAML. A fonte da verdade é `src/content/schemas.ts`.

### Categoria — `categorias/<slug>.md`

```yaml
---
nome: Decoração de Natal            # 2+ caracteres
descricao: Texto curto da categoria.  # 3–220 caracteres
ordem: 1                            # ? ordem na home (padrão 100)
emAlta: true                        # ? (padrão false)
---
```

### Produto — `produtos/<slug>.md`

```yaml
---
nome: Cordão LED Aurora 100
asin: B0XXXXXXXX                    # ? Amazon: 10 caracteres, maiúsculas/números
mercadoLivre:                       # ? Mercado Livre (precisa de asin e/ou mercadoLivre)
  url: https://meli.la/xxxxxxx      #   link de afiliado do painel; aceita mercadolivre.com.br, mercadolivre.com e meli.la
marca: Marca
categoria: decoracao-de-natal       # id de uma categoria
exemplo: false                      # ? true só para fictícios (exige "EXEMPLO" no nome)
termoBusca: pisca pisca led         # ? só para exemplo: os links vão para uma busca na Amazon e no Mercado Livre
resumo: Uma frase dizendo o que é.  # 3–220 caracteres
imagem:                             # ?
  oficial: https://…                # ? URL oficial da API/SiteStripe. Nunca arquivo copiado.
  alt: Descrição da imagem          # 5+ caracteres
faixaPreco: baixa                   # baixa | media | alta (relativa à comparação; NÃO é preço)
notas:                              # 3+ critérios
  - criterio: Brilho
    nota: 7.5                       # 0 a 10
    peso: 1                         # ? padrão 1 (nota geral = média ponderada)
    explicacao: De onde a nota veio, em 20+ caracteres.
pros: [Texto, Texto]                # 2+
contras: [Texto]                    # 1+
paraQuem: [Texto]                   # 1+
naoParaQuem: [Texto]                # 1+
selos: [custo-beneficio]            # ? custo-beneficio | premium | iniciantes
especificacoes:                     # ? chave: valor, como declarado pelo fabricante
  Comprimento: 10 m
alternativas: [outro-produto]       # ? ids de produtos
oferta:                             # ? aparece em /ofertas
  motivo: Por que vale conferir o preço agora.
atualizadoEm: 2026-12-15
---
```

### Ranking — `rankings/<slug>.mdx`

O corpo do arquivo (depois do `---`) é o guia **“Como escolher”**, em Markdown/MDX.

```yaml
---
titulo: Os melhores pisca-piscas de LED para o Natal
tituloCurto: Pisca-piscas de LED     # até 60 caracteres (breadcrumbs, quiz)
descricao: Resumo da matéria.        # 3–220
categoria: decoracao-de-natal
exemplo: false                       # ?
emAlta: true                         # ? destaque na home
publicadoEm: 2026-12-10
atualizadoEm: 2026-12-15
revisadoPor: Nome da pessoa revisora
veredito:
  produto: cordao-led-aurora-100     # precisa estar em `produtos`
  frase: Por que comprar este, em até 160 caracteres.
produtos:                            # 2+, na ordem do ranking
  - produto: cordao-led-aurora-100
    destaque: Melhor custo-benefício # até 50 caracteres
    comentario: Por que ele está aqui, em 20+ caracteres.
criterios: [Brilho, Durabilidade]    # colunas da tabela; devem existir nas notas de TODOS os produtos
perfis:                              # ? reordenam lista e tabela
  - id: iniciante                    # iniciante | melhor | orcamento
    ordem: [id-1, id-2, …]           # precisa conter TODOS os produtos do ranking
    motivo: Como essa ordem foi pensada.
quiz: qual-pisca-pisca               # ? id de um quiz
faq:                                 # ? vira FAQPage no JSON-LD
  - pergunta: …?
    resposta: …
---

## Como escolher

Texto em Markdown…
```

### Comparativo — `comparativos/<slug>.mdx`

O corpo é um texto livre que aparece depois do veredito. Sugestão de slug: `<a>-vs-<b>`.

```yaml
---
titulo: Aurora 100 ou Lumi Pro? Qual comprar
descricao: …
categoria: decoracao-de-natal
exemplo: false                       # ?
publicadoEm: 2026-12-12
atualizadoEm: 2026-12-15
revisadoPor: Nome
produtoA: cordao-led-aurora-100
produtoB: cascata-lumi-pro           # diferente de produtoA
criterios:                           # 2+
  - criterio: Brilho                 # de preferência o mesmo nome usado nas notas
    vencedor: b                      # a | b | empate
    motivo: Por quê, 10+ caracteres.
perfis:                              # 1+
  - perfil: Vou decorar só a árvore da sala
    escolha: a                       # a | b
    motivo: …
veredito: Conclusão em 20+ caracteres.
faq: []                              # ?
---
```

### Guia — `guias/<slug>.mdx`

```yaml
---
titulo: Como escolher luzes de Natal sem errar
descricao: …
categoria: decoracao-de-natal
exemplo: false                       # ?
publicadoEm: 2026-12-08
atualizadoEm: 2026-12-15
revisadoPor: Nome
produtosRelacionados: [id]           # ? cartões no fim
rankingsRelacionados: [id]           # ?
faq: []                              # ?
---

Texto do guia em Markdown…
```

### Quiz — `quizzes/<slug>.json`

Toda a lógica fica aqui. O site soma os `pontos` das respostas e recomenda o produto com mais pontos (empate: maior nota geral) mais 2 alternativas. O “porquê” lista as frases `porque` das respostas que deram pontos ao vencedor. **Escreva `porque` começando por verbo e sem gênero** (“aguenta área externa”, “funciona sem tomada”), porque a frase vale para qualquer produto.

```json
{
  "titulo": "Qual pisca-pisca é ideal para você?",
  "descricao": "Texto curto.",
  "ranking": "pisca-pisca-led",
  "perguntas": [
    {
      "id": "local",
      "texto": "Onde a luz vai ficar?",
      "opcoes": [
        { "texto": "Na árvore", "pontos": { "cordao-led-aurora-100": 3 }, "porque": "funciona dentro de casa" }
      ]
    }
  ]
}
```

Regras: de 4 a 6 perguntas, 2+ opções cada, e os ids em `pontos` precisam estar no ranking indicado.

---

## `npm run validate`

| Checagem | Onde |
|----------|------|
| Schema de todos os arquivos (publicados e rascunhos) | `src/content`, `content/drafts` |
| Referências: categoria, produtos, veredito no ranking, perfis completos, critérios existentes, produtos do quiz | idem |
| Sem preço fixo (`R$ 9`, `99 reais`), sem URL da Amazon escrita à mão, sem “eu testei/testamos” | idem |
| Todo link da Amazon tem `tag=AMAZON_TAG`, `rel="sponsored nofollow noopener"` e `target="_blank"` | HTML em `dist/` |
| Todo link do Mercado Livre tem `rel="sponsored nofollow noopener"`, `target="_blank"` e sai do componente de compra | HTML em `dist/` |
| Produto tem pelo menos uma loja; `mercadoLivre.url` é do Mercado Livre; nenhum link do Mercado Livre escrito no texto | conteúdo |
| Toda página com link da Amazon tem o aviso de afiliado no topo | `dist/` |
| Nenhum preço no HTML nem no JSON-LD | `dist/` |
| Toda matéria (ranking, comparativo, guia, produto) mostra “Atualizado em” | `dist/` |

Opções: `--so-conteudo` (pula o build e as checagens de HTML) e `--sem-build` (confere o `dist/` existente).

---

## Decisões que valem saber

- **Preço**: `AmazonButton` aceita a prop `preco` (`{ valor, moeda: 'BRL', consultadoEm }`) e já mostra o valor com o horário da consulta. Hoje nada passa essa prop.
- **Imagens**: `ProductImage` usa `imagem.oficial` quando existir; sem ela, desenha um placeholder vetorial a partir do nome.
- **Produtos de exemplo** usam link de *busca* na Amazon (com a tag), porque o ASIN é fictício.
- **Cookies**: o banner grava `localStorage.consentimento` e dispara o evento `consentimento` (`detail.analytics`). Scripts não essenciais devem esperar por ele.
- **E-mails**: não coloque links de afiliado na newsletter. Os e-mails devem apontar para páginas do site.
- **Transições** entre páginas usam View Transitions nativas do navegador (sem JS). Toda animação respeita `prefers-reduced-motion`.

## TODO

- **Mercado Livre:** entrar no Programa de Afiliados do Mercado Livre, gerar o link de afiliado de cada produto no painel e colar em `mercadoLivre.url`. Conferir as regras atuais do programa (preço, imagem, onde postar) antes de publicar.

- [ ] Creators API da Amazon: preço, horário da consulta e imagem oficial (`src/lib/affiliate.ts`, `PrecoAmazon`).
- [ ] Newsletter: integrar o formulário a um provedor (`src/components/layout/Newsletter.astro`).
- [ ] Analytics com consentimento (ouvir o evento `consentimento` no `CookieBanner`).
- [ ] Preencher controlador, CNPJ e contato na política de privacidade e revisar com um profissional de direito.
- [ ] Definir nome, domínio e e-mail definitivos (`src/lib/site.ts`, `.env`) e regenerar `public/og-padrao.png` (`node scripts/og.mjs`).
- [ ] Trocar o conteúdo de EXEMPLO por matérias reais (e apagar os arquivos de exemplo).
