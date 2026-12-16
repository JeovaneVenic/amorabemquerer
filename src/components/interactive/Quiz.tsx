/**
 * Quiz "Qual é o ideal para mim?".
 * Toda a lógica vem do arquivo JSON do quiz (perguntas, pontos por produto e frases do porquê).
 * Este componente só soma os pontos e mostra 1 recomendação + 2 alternativas.
 */
import { useMemo, useRef, useState, useEffect } from 'preact/hooks';
import type { ProdutoResumo } from '../../lib/content.ts';
import BotoesLoja from './BotoesLoja.tsx';
import type { Quiz as QuizData } from '../../content/schemas.ts';


interface Props {
  quiz: Pick<QuizData, 'perguntas'>;
  produtos: ProdutoResumo[];
}

export default function Quiz({ quiz, produtos }: Props) {
  const total = quiz.perguntas.length;
  const [respostas, setRespostas] = useState<number[]>([]);
  const passo = respostas.length;
  const titulo = useRef<HTMLHeadingElement>(null);

  const montado = useRef(false);
  useEffect(() => {
    // Leva o foco para a nova pergunta (leitores de tela), mas não no carregamento da página.
    if (montado.current) titulo.current?.focus();
    montado.current = true;
  }, [passo]);

  const resultado = useMemo(() => {
    if (passo < total) return null;
    const pontos = new Map<string, number>();
    const motivos = new Map<string, string[]>();
    respostas.forEach((iOpcao, iPergunta) => {
      const op = quiz.perguntas[iPergunta]!.opcoes[iOpcao]!;
      for (const [id, pts] of Object.entries(op.pontos)) {
        pontos.set(id, (pontos.get(id) ?? 0) + pts);
        if (pts > 0) motivos.set(id, [...(motivos.get(id) ?? []), op.porque]);
      }
    });
    const ranking = produtos
      .map((p) => ({ p, pts: pontos.get(p.id) ?? 0, motivos: motivos.get(p.id) ?? [] }))
      .sort((x, y) => y.pts - x.pts || y.p.notaGeral - x.p.notaGeral);
    return ranking.slice(0, 3);
  }, [passo, total, respostas, quiz, produtos]);

  if (resultado) {
    const [vencedor, ...alternativas] = resultado;
    if (!vencedor) return null;
    return (
      <div>
        <h2 ref={titulo} tabIndex={-1} class="display-2 outline-none">
          O ideal para você: {vencedor.p.nome}
        </h2>
        <div class="mt-6 rounded-2xl border-2 border-marca-fundo bg-marca-suave p-6 sm:p-8">
          <p class="text-[0.95rem] font-bold text-marca-escura">Por quê:</p>
          <ul class="mt-2 space-y-1.5 text-[1.05rem]">
            {vencedor.motivos.map((m) => (
              <li>{m.charAt(0).toUpperCase() + m.slice(1)}.</li>
            ))}
          </ul>
          <div class="mt-6 flex flex-wrap gap-3">
            <BotoesLoja lojas={vencedor.p.lojas} nome={vencedor.p.nome} />
            <a href={vencedor.p.url} class="btn btn-linha">
              Ler a ficha completa
            </a>
          </div>
        </div>

        <h3 class="mt-10 text-[1.5rem]">Duas alternativas</h3>
        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {alternativas.map((alt) => (
            <div class="cartao p-5">
              <a href={alt.p.url} class="text-[1.2rem] font-extrabold hover:underline">
                {alt.p.nome}
              </a>
              <p class="mt-2 text-[0.95rem] text-tinta-2">
                {alt.motivos[0] ? `Também combina com você: ${alt.motivos[0]}.` : 'Boa nota geral, mas encaixa menos nas suas respostas.'}
              </p>
            </div>
          ))}
        </div>
        <button type="button" class="btn btn-linha mt-8" onClick={() => setRespostas([])}>
          Refazer o quiz
        </button>
      </div>
    );
  }

  const pergunta = quiz.perguntas[passo]!;
  return (
    <div>
      <div class="flex items-center gap-4">
        <p class="meta shrink-0">
          Pergunta {passo + 1} de {total}
        </p>
        <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-papel-2" aria-hidden="true">
          <div class="h-full rounded-full bg-marca-fundo transition-[width] duration-300" style={{ width: `${(passo / total) * 100}%` }} />
        </div>
      </div>
      <fieldset class="mt-6">
        <legend>
          <h2 ref={titulo} tabIndex={-1} class="display-2 outline-none">
            {pergunta.texto}
          </h2>
        </legend>
        <div class="mt-8 grid grid-cols-1 gap-3">
          {pergunta.opcoes.map((op, i) => (
            <button
              type="button"
              onClick={() => setRespostas((r) => [...r, i])}
              class="flex min-h-16 items-center justify-between gap-4 rounded-3xl border-2 border-linha bg-cartao px-5 py-4 text-left text-[1.08rem] font-semibold hover:border-marca hover:bg-marca-suave"
            >
              {op.texto}
              <span aria-hidden="true" class="grid size-8 shrink-0 place-items-center rounded-md bg-papel-2 font-bold">
                {String.fromCharCode(65 + i)}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      {passo > 0 && (
        <button type="button" class="link-sublinhado meta mt-6" onClick={() => setRespostas((r) => r.slice(0, -1))}>
          Voltar para a pergunta anterior
        </button>
      )}
    </div>
  );
}
