/**
 * Modo duelo: o leitor escolhe dois produtos quaisquer e a comparação é montada na hora,
 * critério a critério, com base nas notas que já estão nos arquivos de conteúdo.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ProdutoResumo } from '../../lib/content.ts';
import BotoesLoja from './BotoesLoja.tsx';

const faixa = (n: number) => (n >= 8.5 ? 'a' : n >= 7 ? 'b' : n >= 5.5 ? 'c' : 'd');
const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

interface Props {
  produtos: ProdutoResumo[];
  inicialA?: string;
  inicialB?: string;
}

function Seletor(props: { id: string; rotulo: string; valor: string; outro: string; produtos: ProdutoResumo[]; aoMudar: (v: string) => void }) {
  return (
    <div class="flex-1">
      <label for={props.id} class="meta block">
        {props.rotulo}
      </label>
      <select
        id={props.id}
        value={props.valor}
        onChange={(e) => props.aoMudar((e.currentTarget as HTMLSelectElement).value)}
        class="mt-1 h-12 w-full rounded-2xl border border-linha bg-cartao px-3 text-[1rem] font-medium"
      >
        {props.produtos.map((p) => (
          <option value={p.id} disabled={p.id === props.outro}>
            {p.nome}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function DuelMode({ produtos, inicialA, inicialB }: Props) {
  const [a, setA] = useState(inicialA ?? produtos[0]?.id ?? '');
  const [b, setB] = useState(inicialB ?? produtos[1]?.id ?? '');
  // Pré-seleção via ?a=...&b=... (links das fichas e dos comparativos).
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const valido = (v: string | null) => (v && produtos.some((p) => p.id === v) ? v : null);
    const qa = valido(q.get('a'));
    const qb = valido(q.get('b'));
    if (qa) setA(qa);
    if (qb && qb !== qa) setB(qb);
    else if (qa && qa === b) setB(produtos.find((p) => p.id !== qa)?.id ?? '');
  }, []);

  const pa = produtos.find((p) => p.id === a);
  const pb = produtos.find((p) => p.id === b);

  const linhas = useMemo(() => {
    if (!pa || !pb) return [];
    return pa.notas
      .filter((n) => pb.notas.some((m) => m.criterio === n.criterio))
      .map((n) => {
        const nb = pb.notas.find((m) => m.criterio === n.criterio)!.nota;
        return { criterio: n.criterio, a: n.nota, b: nb, vencedor: n.nota === nb ? 'empate' : n.nota > nb ? 'a' : 'b' };
      });
  }, [pa, pb]);

  if (!pa || !pb) return <p>Escolha dois produtos para começar.</p>;

  const vitA = linhas.filter((l) => l.vencedor === 'a').length;
  const vitB = linhas.filter((l) => l.vencedor === 'b').length;
  const placar = vitA === vitB ? 'Empate em critérios' : `${vitA > vitB ? pa.nome : pb.nome} vence em ${Math.max(vitA, vitB)} de ${linhas.length} critérios`;
  const trocar = () => {
    setA(b);
    setB(a);
  };

  return (
    <div>
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Seletor id="duelo-a" rotulo="Produto A" valor={a} outro={b} produtos={produtos} aoMudar={setA} />
        <button type="button" onClick={trocar} class="btn btn-linha min-h-12 self-center sm:self-end" aria-label="Trocar A e B de lado">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
          </svg>
        </button>
        <Seletor id="duelo-b" rotulo="Produto B" valor={b} outro={a} produtos={produtos} aoMudar={setB} />
      </div>

      <div class="mt-8 grid grid-cols-2 gap-3 sm:gap-6" aria-live="polite">
        {[pa, pb].map((p, i) => (
          <div class={`rounded-3xl border-2 p-4 sm:p-6 ${i === 0 ? 'border-tinta' : 'border-linha'} bg-cartao`}>
            <p class="meta">{i === 0 ? 'A' : 'B'}</p>
            <a href={p.url} class="mt-1 block text-[1.15rem] leading-tight font-extrabold hover:underline sm:text-[1.5rem]">
              {p.nome}
            </a>
            <p class="mt-3">
              <span class={`nota-chip nota-${faixa(p.notaGeral)} text-[1.8rem] sm:text-[2.4rem]`}>{fmt(p.notaGeral)}</span>
              <span class="sr-only"> de 10</span>
            </p>
            <BotoesLoja lojas={p.lojas} nome={p.nome} classe="min-h-10 w-full px-3 text-[0.88rem]" classeGrupo="mt-4" />
          </div>
        ))}
      </div>

      {linhas.length === 0 ? (
        <p class="mt-8 rounded-3xl bg-papel-2 p-5">
          Esses dois produtos são de categorias diferentes e não têm critérios em comum. Escolha produtos da mesma categoria para
          comparar nota a nota.
        </p>
      ) : (
        <>
          <h2 class="mt-10 text-[1.6rem] leading-tight">{placar}</h2>
          <table class="mt-4 w-full border-collapse text-[0.95rem]">
            <caption class="sr-only">
              Notas por critério: {pa.nome} contra {pb.nome}
            </caption>
            <thead>
              <tr class="border-b border-linha text-[0.85rem] text-tinta-2">
                <th scope="col" class="py-2 text-left font-medium">Critério</th>
                <th scope="col" class="py-2 text-right font-medium">A</th>
                <th scope="col" class="w-[40%] py-2 font-medium">
                  <span class="sr-only">Comparação visual</span>
                </th>
                <th scope="col" class="py-2 text-left font-medium">B</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr class="border-b border-linha">
                  <th scope="row" class="py-3 pr-2 text-left font-medium">
                    {l.criterio}
                    <span class="sr-only">
                      {l.vencedor === 'empate' ? ', empate' : `, vence ${l.vencedor === 'a' ? pa.nome : pb.nome}`}
                    </span>
                  </th>
                  <td class={`numero py-3 pr-3 text-right text-[1.15rem] ${l.vencedor === 'a' ? 'text-marca' : ''}`}>{fmt(l.a)}</td>
                  <td class="py-3" aria-hidden="true">
                    <div class="flex h-2.5 gap-1">
                      <div class="flex flex-1 justify-end rounded-full bg-papel-2">
                        <div class={`rounded-full ${l.vencedor === 'a' ? 'bg-marca-fundo' : 'bg-tinta-2'}`} style={{ width: `${l.a * 10}%` }} />
                      </div>
                      <div class="flex-1 rounded-full bg-papel-2">
                        <div class={`h-full rounded-full ${l.vencedor === 'b' ? 'bg-marca-fundo' : 'bg-tinta-2'}`} style={{ width: `${l.b * 10}%` }} />
                      </div>
                    </div>
                  </td>
                  <td class={`numero py-3 pl-3 text-[1.15rem] ${l.vencedor === 'b' ? 'text-marca' : ''}`}>{fmt(l.b)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div class="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {[pa, pb].map((p, i) => (
              <div>
                <h3 class="text-[1.3rem]">
                  {i === 0 ? 'A' : 'B'} é melhor para quem…
                </h3>
                <ul class="mt-2 space-y-1.5 text-[0.95rem]">
                  {p.paraQuem.map((t) => (
                    <li>{t}</li>
                  ))}
                </ul>
                <p class="mt-3 text-[0.9rem] text-tinta-2">
                  <strong class="font-semibold text-tinta">Ponto fraco:</strong> {p.contras[0]}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
