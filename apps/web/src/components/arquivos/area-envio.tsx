/**
 * Área de envio — Área C quando nenhum arquivo está aberto (RF04, RF05, RF15, RF20).
 *
 * Tópicos:
 * - O desenho central (folha torta com clipe e "+") é um botão: clicar abre
 *   o seletor de arquivos do aparelho (RF05). No celular, este é o jeito
 *   principal de enviar, porque não há como arrastar.
 * - Arrastar e soltar (RF04) funciona na PÁGINA INTEIRA: quem cuida disso é
 *   o react-dropzone, configurado na página. Aqui só recebemos `abrirSeletor`
 *   e `arrastando` para mudar o visual enquanto o arquivo paira na tela.
 * - Embaixo ficam o seletor "Expira em" (tempo só para os próximos envios,
 *   RF15) e o botão do Texto rápido (RF20).
 */
import { PaperclipIcon, PlusIcon, StickyNoteIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import { cn } from "@workspace/ui/lib/utils"

import { SeletorTempo } from "@/components/seletor-tempo"

type Props = {
  abrirSeletor: () => void
  arrastando: boolean
  tempoEnvio: number
  aoMudarTempo: (minutos: number) => void
  aoAbrirTexto: () => void
}

export function AreaEnvio({ abrirSeletor, arrastando, tempoEnvio, aoMudarTempo, aoAbrirTexto }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 py-6">
      <button
        type="button"
        onClick={abrirSeletor}
        aria-label="Enviar arquivos: arraste para cá ou clique para escolher"
        className="group flex flex-col items-center gap-6 rounded-xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div
          className={cn(
            "relative flex h-[164px] w-[132px] -rotate-3 items-center justify-center rounded border bg-white shadow-[0_3px_0_var(--border),0_14px_24px_rgb(60_48_20/0.12)] transition-transform duration-200 group-hover:rotate-0 dark:bg-secondary",
            arrastando && "scale-110 rotate-0"
          )}
        >
          <PaperclipIcon
            aria-hidden="true"
            strokeWidth={1.6}
            className="absolute -top-5 left-4 size-[54px] -rotate-6 text-clipe"
          />
          <PlusIcon aria-hidden="true" strokeWidth={2.2} className="size-[58px] text-primary" />
        </div>
        <div className="flex flex-col items-center gap-1.5 text-center">
          <span className="font-heading text-2xl">
            {arrastando ? "Pode soltar!" : "Arraste arquivos para cá"}
          </span>
          <span className="text-[15px] text-muted-foreground">ou clique para escolher no aparelho</span>
          <span className="text-[13px] text-muted-foreground">Qualquer tipo de arquivo, até 50 MB</span>
        </div>
      </button>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="tempo-envio" className="text-muted-foreground">
            Expira em
          </Label>
          <SeletorTempo id="tempo-envio" valor={tempoEnvio} aoMudar={aoMudarTempo} className="bg-card" />
        </div>
        <Button variant="outline" onClick={aoAbrirTexto}>
          <StickyNoteIcon /> Texto rápido
        </Button>
      </div>
    </div>
  )
}
