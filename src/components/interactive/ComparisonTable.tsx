/**
 * Tabela comparativa interativa.
 * - Ordena por posição, nota geral, faixa de preço ou qualquer critério.
 * - Fixa até 3 produtos no topo.
 * - No celular vira cartões deslizáveis.
 * - Ouve o evento `perfil-comprador` (disparado pelo BuyerProfiles) para reordenar.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ProdutoResumo } from '../../lib/content.ts';
import BotoesLoja from './BotoesLoja.tsx';

const FAIXA = { baixa: 'Mais em conta', media: 'Intermediária', alta: 'Mais cara' } as const;
const FAIXA_ORDEM = { baixa: 1, media: 2, alta: 3 } as const;
const MAX_FIXOS = 3;

type Item = ProdutoResumo & { destaque: string; posicao: number };
type Ordem = { tipo: 'posicao' } | { tipo: 'nota' } | { tipo: 'preco' } | { tipo: 'criterio'; criterio: string } | { tipo: 'perfil'; ids: string[]; rotulo: string };

interface Props {
  itens: Item[];
  criterios: string[];
}

const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const notaDe = (p: Item, c: string) => p.notas.find((n) => n.criterio === c)?.nota ?? 0;
const faixa = (n: number) => (n >= 8.5 ? 'a' : n >= 7 ? 'b' : n >= 5.5 ? 'c' : 'd');

export default function ComparisonTable({ itens, criterios }: Props) {
  const [ordem, setOrdem] = useState<Ordem>({ tipo: 'posicao' });
  const [fixos, setFixos] = useState<string[]>([]);

  useEffect(() => {
    const ouvir = (e: Event) => {
      const d = (e as CustomEvent<{ ids: string[] | null; rotulo: string }>).detail;
      setOrdem(d.ids ? { tipo: 'perfil', ids: d.ids, rotulo: d.rotulo } : { tipo: 'posicao' });
    };
    document.addEventListener('perfil-comprador', ouvir);
    return () => document.removeEventListener('perfil-comprador', ouvir);
  }, []);

  const ordenados = useMemo(() => {
    const lista = [...itens];
    switch (ordem.tipo) {
      case 'nota':
        lista.sort((a, b) => b.notaGeral - a.notaGeral);
        break;
      case 'preco':
        lista.sort((a, b) => FAIXA_ORDEM[a.faixaPreco] - FAIXA_ORDEM[b.faixaPreco] || b.notaGeral - a.notaGeral);
        break;
      case 'criterio':
        lista.sort((a, b) => notaDe(b, ordem.criterio) - notaDe(a, ordem.criterio));
        break;
      case 'perfil':
        lista.sort((a, b) => ordem.ids.indexOf(a.id) - ordem.ids.indexOf(b.id));
        break;
      default:
        lista.sort((a, b) => a.posicao - b.posicao);
    }
    return [...lista.filter((p) => fixos.includes(p.id)), ...lista.filter((p) => !fixos.includes(p.id))];
  }, [itens, ordem, fixos]);

  const alternarFixo = (id: string) =>
    setFixos((f) => (f.includes(id) ? f.filter((x) => x !== id) : f.length < MAX_FIXOS ? [...f, id] : f));

  const valorSelect =
    ordem.tipo === 'criterio' ? `c:${ordem.criterio}` : ordem.tipo === 'perfil' ? 'perfil' : ordem.tipo;

  const aoOrdenar = (v: string) => {
    if (v.startsWith('c:')) setOrdem({ tipo: 'criterio', criterio: v.slice(2) });
    else if (v === 'nota' || v === 'preco' || v === 'posicao') setOrdem({ tipo: v });
  };

  const destacada = (c: string) => ordem.tipo === 'criterio' && ordem.criterio === c;

  return (
    <div class="comparador">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
        <label class="flex w-full min-w-0 items-center gap-2 text-[0.95rem] sm:w-auto">
          <span class="font-medium">Ordenar por</span>
          <select
            value={valorSelect}
            onChange={(e) => aoOrdenar((e.currentTarget as HTMLSelectElement).value)}
            class="h-10 min-w-0 flex-1 rounded-2xl border border-linha bg-cartao px-3 pr-8 text-[0.95rem] sm:flex-none"
          >
            <option value="posicao">Nossa ordem</option>
            {ordem.tipo === 'perfil' && <option value="perfil">Perfil: {ordem.rotulo}</option>}
            <option value="nota">Nota geral</option>
            <option value="preco">Mais em conta primeiro</option>
            {criterios.map((c) => (
              <option value={`c:${c}`}>{c}</option>
            ))}
          </select>
        </label>
        <p class="meta" aria-live="polite">
          {fixos.length === 0
            ? `Fixe até ${MAX_FIXOS} produtos para mantê-los no topo.`
            : `${fixos.length} de ${MAX_FIXOS} fixados no topo.`}
        </p>
      </div>

      {/* Desktop: tabela */}
      <div class="mt-5 hidden overflow-x-auto rounded-3xl border border-linha bg-cartao xl:block">
        <table class="w-full border-collapse text-left text-[0.95rem]">
          <caption class="sr-only">Comparação dos produtos por nota e critério</caption>
          <thead>
            <tr class="border-b border-linha bg-papel-2 text-[0.85rem] text-tinta-2">
              <th scope="col" class="px-4 py-3 font-medium">Fixar</th>
              <th scope="col" class="px-4 py-3 font-medium">Produto</th>
              <th scope="col" class="px-3 py-3 text-right font-medium">Nota</th>
              {criterios.map((c) => (
                <th scope="col" class={`px-3 py-3 text-right font-medium ${destacada(c) ? 'text-tinta' : ''}`}>
                  {c}
                </th>
              ))}
              <th scope="col" class="px-3 py-3 font-medium">Faixa de preço</th>
              <th scope="col" class="px-4 py-3">
                <span class="sr-only">Comprar</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {ordenados.map((p) => {
              const fixo = fixos.includes(p.id);
              return (
                <tr key={p.id} class={`border-b border-linha last:border-0 ${fixo ? 'bg-marca-suave' : ''}`}>
                  <td class="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={fixo}
                      disabled={!fixo && fixos.length >= MAX_FIXOS}
                      onChange={() => alternarFixo(p.id)}
                      aria-label={`Fixar ${p.nome} no topo`}
                      class="size-5 accent-[var(--marca-fundo)]"
                    />
                  </td>
                  <th scope="row" class="px-4 py-3 font-normal">
                    <a href={p.url} class="block min-w-[11rem] font-semibold hover:underline">
                      {p.nome}
                    </a>
                    <span class="meta block">{p.destaque}</span>
                  </th>
                  <td class="px-3 py-3 text-right">
                    <span class={`nota-chip nota-${faixa(p.notaGeral)} text-[1.05rem]`}>{fmt(p.notaGeral)}</span>
                  </td>
                  {criterios.map((c) => (
                    <td class={`px-3 py-3 text-right tabular-nums ${destacada(c) ? 'font-semibold' : 'text-tinta-2'}`}>
                      {fmt(notaDe(p, c))}
                    </td>
                  ))}
                  <td class="px-3 py-3 text-tinta-2">{FAIXA[p.faixaPreco]}</td>
                  <td class="px-4 py-3 text-right">
                    <BotoesLoja lojas={p.lojas} nome={p.nome} compacto classe="min-h-9 px-4 text-[0.85rem] whitespace-nowrap" classeGrupo="flex-col items-end" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Celular: cartões deslizáveis */}
      <ul
        class="-mx-5 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-4 xl:hidden [scrollbar-width:thin]"
        aria-label="Produtos comparados, deslize para o lado"
      >
        {ordenados.map((p) => {
          const fixo = fixos.includes(p.id);
          return (
            <li
              key={p.id}
              class={`w-[82%] max-w-[22rem] shrink-0 snap-start rounded-3xl border p-5 ${fixo ? 'border-marca bg-marca-suave' : 'border-linha bg-cartao'}`}
            >
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="meta">{p.destaque}</p>
                  <a href={p.url} class="mt-0.5 block text-[1.15rem] leading-tight font-extrabold">
                    {p.nome}
                  </a>
                </div>
                <span class={`nota-chip nota-${faixa(p.notaGeral)} text-[1.3rem]`}>{fmt(p.notaGeral)}</span>
              </div>
              <dl class="mt-4 space-y-1.5 text-[0.9rem]">
                {criterios.map((c) => (
                  <div class="flex justify-between gap-3">
                    <dt class="text-tinta-2">{c}</dt>
                    <dd class="tabular-nums">{fmt(notaDe(p, c))}</dd>
                  </div>
                ))}
                <div class="flex justify-between gap-3">
                  <dt class="text-tinta-2">Faixa de preço</dt>
                  <dd>{FAIXA[p.faixaPreco]}</dd>
                </div>
              </dl>
              <div class="mt-5 flex items-center justify-between gap-3">
                <label class="flex items-center gap-2 text-[0.9rem]">
                  <input
                    type="checkbox"
                    checked={fixo}
                    disabled={!fixo && fixos.length >= MAX_FIXOS}
                    onChange={() => alternarFixo(p.id)}
                    class="size-5 accent-[var(--marca-fundo)]"
                  />
                  Fixar
                </label>
                <BotoesLoja lojas={p.lojas} nome={p.nome} compacto classe="min-h-10 px-4 text-[0.88rem]" />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
