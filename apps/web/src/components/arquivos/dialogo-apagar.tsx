/**
 * Confirmação antes de apagar (RF09).
 *
 * Tópicos:
 * - Apagar não tem volta (o arquivo some do Storage), então pedimos
 *   confirmação com um Dialog do shadcn/ui.
 * - O diálogo é "burro": só mostra a pergunta e avisa a página com
 *   `aoConfirmar`. Quem realmente apaga é a página, que conhece a lista.
 * - Enquanto apaga, os botões ficam desabilitados.
 */
import { Loader2Icon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import type { Arquivo } from "@/lib/tipos"

type Props = {
  arquivos: Arquivo[] | null
  apagando: boolean
  aoCancelar: () => void
  aoConfirmar: () => void
}

export function DialogoApagar({ arquivos, apagando, aoCancelar, aoConfirmar }: Props) {
  const qtd = arquivos?.length ?? 0
  return (
    <Dialog open={qtd > 0} onOpenChange={(v) => !v && !apagando && aoCancelar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">
            Apagar {qtd === 1 ? "arquivo" : `${qtd} arquivos`}?
          </DialogTitle>
          <DialogDescription>
            {qtd === 1 ? `"${arquivos?.[0].nome}" será apagado` : "Os arquivos serão apagados"} de
            todos os aparelhos. Esta ação não pode ser desfeita.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={apagando} />}>Cancelar</DialogClose>
          <Button variant="destructive" onClick={aoConfirmar} disabled={apagando}>
            {apagando && <Loader2Icon className="animate-spin" />} Apagar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
