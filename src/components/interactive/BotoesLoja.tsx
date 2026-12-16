/**
 * Botões de compra dentro das ilhas interativas (tabela, duelo, quiz).
 * Mesmas regras do <BotoesCompra>: rel sponsored/nofollow/noopener, nova aba e data-afiliado.
 */
import type { LinkLoja } from '../../lib/affiliate.ts';

const REL_AFILIADO = 'sponsored nofollow noopener';

export interface Props {
  lojas: LinkLoja[];
  nome: string;
  /** compacto = só o nome da loja, para a tabela */
  compacto?: boolean;
  /** classes do botão */
  classe?: string;
  classeGrupo?: string;
}

export default function BotoesLoja({ lojas, nome, compacto = false, classe = '', classeGrupo = '' }: Props) {
  return (
    <div class={`flex flex-wrap gap-2 ${classeGrupo}`}>
      {lojas.map((l, i) => {
        const texto = compacto ? l.nome : l.rotulo;
        return (
          <a
            key={l.loja}
            href={l.url}
            rel={REL_AFILIADO}
            target="_blank"
            data-afiliado
            data-loja={l.loja}
            class={`btn ${i === 0 ? 'btn-marca' : 'btn-linha'} ${classe}`}
            aria-label={`${texto}: ${compacto ? 'ver preço de ' : ''}${nome} (abre em nova aba)`}
          >
            {texto}
          </a>
        );
      })}
    </div>
  );
}
