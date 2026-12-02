/**
 * Barra superior — Área A (menu de contexto).
 *
 * Tópicos:
 * - Tem DOIS modos, trocados automaticamente:
 *   1. Sem seleção: nome do app, busca por nome (RF18), botão "Enviar
 *      arquivos" (RF05) e a etiqueta-post-it com o tempo padrão, que leva
 *      às Configurações (RF13).
 *   2. Com arquivos selecionados: quantidade, cancelar seleção, Baixar e Apagar.
 * - Por que mudar a barra em vez de criar outra? É o padrão de apps como o
 *   Google Drive/Gmail: as ações aparecem onde o olho já está.
 * - No celular, aparece também o botão que abre a gaveta com a lista (Área D).
 */
import { Link } from "react-router-dom"
import { DownloadIcon, ListIcon, PlusIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import { Marca } from "@/components/marca"
import { rotuloDoTempo } from "@/lib/expiracao"

type Props = {
  busca: string
  aoBuscar: (texto: string) => void
  aoEnviar: () => void
  tempoPadrao: number
  quantidadeSelecionada: number
  aoCancelarSelecao: () => void
  aoBaixarSelecionados: () => void
  aoApagarSelecionados: () => void
  /** Quantos arquivos existem; 0 esconde busca e botão da gaveta. */
  totalArquivos: number
  aoAbrirGaveta: () => void
}

export function BarraSuperior(props: Props) {
  const { quantidadeSelecionada: qtd } = props

  if (qtd > 0) {
    return (
      <div className="folha flex min-h-[66px] min-w-0 flex-1 flex-wrap items-center gap-3 px-4 py-2.5">
        <Button variant="ghost" size="icon" onClick={props.aoCancelarSelecao} aria-label="Cancelar seleção">
          <XIcon />
        </Button>
        <span className="font-heading text-lg">
          {qtd} selecionado{qtd > 1 ? "s" : ""}
        </span>
        <div className="ml-auto flex gap-2">
          <Button size="lg" onClick={props.aoBaixarSelecionados}>
            <DownloadIcon /> Baixar
          </Button>
          <Button size="lg" variant="destructive" onClick={props.aoApagarSelecionados}>
            <Trash2Icon /> Apagar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="folha flex min-w-0 flex-1 flex-wrap items-center gap-3 px-4 py-2.5 sm:gap-4">
      <Marca />

      {props.totalArquivos > 0 && (
        <label className="order-last flex min-w-0 basis-full items-center gap-2 rounded-full border bg-secondary px-3.5 sm:order-none sm:flex-1 sm:basis-48">
          <SearchIcon className="size-[18px] flex-none text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={props.busca}
            onChange={(e) => props.aoBuscar(e.target.value)}
            placeholder="Buscar por nome"
            aria-label="Buscar arquivo por nome"
            className="h-10 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
        </label>
      )}

      <div className="ml-auto flex items-center gap-2 sm:ml-0">
        {props.totalArquivos > 0 && (
          <Button
            variant="outline"
            className="h-11 md:hidden"
            onClick={props.aoAbrirGaveta}
            aria-label="Abrir lista de arquivos"
          >
            <ListIcon /> {props.totalArquivos}
          </Button>
        )}
        <Button className="h-11 px-4 font-semibold" onClick={props.aoEnviar}>
          <PlusIcon className="size-[18px]" strokeWidth={2.4} />
          <span className="hidden sm:inline">Enviar arquivos</span>
        </Button>
        {/* Post-it com o tempo padrão: é um link para as Configurações. */}
        <Link
          to="/configuracoes"
          aria-label={`Tempo padrão: expira em ${rotuloDoTempo(props.tempoPadrao)}. Abrir configurações`}
          className="flex h-11 -rotate-[1.5deg] items-center rounded-[4px] bg-postit px-3.5 text-[13px] font-semibold whitespace-nowrap text-postit-foreground shadow-[0_2px_0_var(--postit-sombra)] transition-transform outline-none hover:rotate-0 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Expira em {rotuloDoTempo(props.tempoPadrao, true)}
        </Link>
      </div>
    </div>
  )
}
