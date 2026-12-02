/**
 * Um item da lista lateral (Área D): o "cartão preso com clipe" do mockup.
 *
 * Tópicos:
 * - Mostra ícone (folhinha com extensão), nome, tamanho e o próprio tempo
 *   restante dentro do item (RF07, RF11).
 * - Duas ações separadas:
 *   1. clicar no cartão → abre os detalhes na Área C;
 *   2. marcar a caixinha → seleciona para baixar/apagar em grupo (Área A).
 * - O cartão inteiro é um <button> de verdade, para funcionar com teclado
 *   (Tab + Enter). A caixinha fica fora do botão porque um controle
 *   interativo não pode ficar dentro de outro (regra de HTML/acessibilidade).
 */
import { PaperclipIcon } from "lucide-react"

import { Checkbox } from "@workspace/ui/components/checkbox"
import { cn } from "@workspace/ui/lib/utils"

import { EtiquetaArquivo } from "@/components/arquivos/etiqueta-arquivo"
import { TempoRestante } from "@/components/arquivos/tempo-restante"
import { formatarTamanho } from "@/lib/formatar"
import type { Arquivo } from "@/lib/tipos"

type Props = {
  arquivo: Arquivo
  agora: number
  ativo: boolean
  selecionado: boolean
  aoAbrir: () => void
  aoSelecionar: (marcado: boolean) => void
}

export function ItemArquivo({ arquivo, agora, ativo, selecionado, aoAbrir, aoSelecionar }: Props) {
  return (
    <li
      className={cn(
        "relative rounded-lg border bg-white shadow-[0_2px_0_var(--border)] transition-colors dark:bg-secondary",
        ativo && "border-primary ring-2 ring-primary/25",
        selecionado && "bg-accent dark:bg-accent"
      )}
    >
      {/* Clipe decorativo, levemente torto, como no mockup. */}
      <PaperclipIcon
        aria-hidden="true"
        className="absolute -top-2.5 left-3 size-[22px] -rotate-[8deg] text-clipe"
      />

      <div className="absolute top-3 right-3 z-10">
        <Checkbox
          checked={selecionado}
          onCheckedChange={(v) => aoSelecionar(Boolean(v))}
          aria-label={`Selecionar ${arquivo.nome}`}
        />
      </div>

      <button
        type="button"
        onClick={aoAbrir}
        aria-current={ativo ? "true" : undefined}
        className="flex w-full flex-col gap-2.5 rounded-lg px-4 pt-4 pb-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="flex items-center gap-3 pr-6">
          <EtiquetaArquivo nome={arquivo.nome} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium" title={arquivo.nome}>
              {arquivo.nome}
            </div>
            <div className="text-xs text-muted-foreground">{formatarTamanho(arquivo.tamanho)}</div>
          </div>
        </div>
        <TempoRestante enviadoEm={arquivo.enviado_em} expiraEm={arquivo.expira_em} agora={agora} />
      </button>
    </li>
  )
}
