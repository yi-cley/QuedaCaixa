/**
 * Lista lateral de arquivos — Área D.
 *
 * Tópicos:
 * - Só é exibida quando o usuário tem arquivos (quem decide é a página).
 * - No computador fica fixa à esquerda; no celular a página coloca este
 *   mesmo componente dentro de uma gaveta (Sheet). Reaproveitar o componente
 *   evita ter duas listas diferentes para manter.
 * - Cabeçalho com contador e "selecionar todos", que facilita baixar ou
 *   apagar tudo de uma vez.
 * - Se a busca (RF18) não encontrar nada, mostra uma mensagem em vez de
 *   uma lista vazia sem explicação.
 */
import { Checkbox } from "@workspace/ui/components/checkbox"

import { ItemArquivo } from "@/components/arquivos/item-arquivo"
import type { Arquivo } from "@/lib/tipos"

type Props = {
  arquivos: Arquivo[]
  agora: number
  ativoId: string | null
  selecionados: Set<string>
  busca: string
  aoAbrir: (arquivo: Arquivo) => void
  aoSelecionar: (id: string, marcado: boolean) => void
  aoSelecionarTodos: (marcado: boolean) => void
}

export function ListaArquivos({
  arquivos,
  agora,
  ativoId,
  selecionados,
  busca,
  aoAbrir,
  aoSelecionar,
  aoSelecionarTodos,
}: Props) {
  const todosMarcados = arquivos.length > 0 && arquivos.every((a) => selecionados.has(a.id))

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg">Meus arquivos</h2>
        <div className="flex items-center gap-3">
          {arquivos.length > 0 && (
            <Checkbox
              checked={todosMarcados}
              onCheckedChange={(v) => aoSelecionarTodos(Boolean(v))}
              aria-label="Selecionar todos"
            />
          )}
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
            {arquivos.length}
          </span>
        </div>
      </div>

      {arquivos.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nenhum arquivo com “{busca}”.
        </p>
      ) : (
        // pt-3 deixa espaço para o clipe que "sai" do topo do primeiro cartão.
        <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 pt-3 pb-1">
          {arquivos.map((arquivo) => (
            <ItemArquivo
              key={arquivo.id}
              arquivo={arquivo}
              agora={agora}
              ativo={arquivo.id === ativoId}
              selecionado={selecionados.has(arquivo.id)}
              aoAbrir={() => aoAbrir(arquivo)}
              aoSelecionar={(marcado) => aoSelecionar(arquivo.id, marcado)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
