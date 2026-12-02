/**
 * Diálogo "Texto rápido" (RF20): manda um trecho ou link para os outros
 * aparelhos sem criar arquivo.
 *
 * Tópicos:
 * - O usuário só cola o texto e clica em Enviar; o serviço transforma em
 *   `.txt` por baixo (ver `enviarTexto` em lib/arquivos.ts).
 * - Usa o tempo de expiração escolhido na área de envio (RF15).
 * - O formulário usa `onSubmit`, então Ctrl+Enter/Enter no botão funcionam
 *   e o botão fica desabilitado enquanto envia (evita envio duplicado).
 */
import * as React from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Textarea } from "@workspace/ui/components/textarea"

import { enviarTexto } from "@/lib/arquivos"
import { rotuloDoTempo } from "@/lib/expiracao"

type Props = {
  aberto: boolean
  aoMudar: (aberto: boolean) => void
  minutos: number
  aoEnviado: () => void
}

export function DialogoTextoRapido({ aberto, aoMudar, minutos, aoEnviado }: Props) {
  const [texto, setTexto] = React.useState("")
  const [enviando, setEnviando] = React.useState(false)

  async function aoEnviar(evento: React.FormEvent) {
    evento.preventDefault()
    if (!texto.trim()) return
    setEnviando(true)
    try {
      await enviarTexto(texto, minutos)
      toast.success("Texto enviado.")
      setTexto("")
      aoMudar(false)
      aoEnviado()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => aoMudar(v)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={aoEnviar} className="grid gap-4">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">Texto rápido</DialogTitle>
            <DialogDescription>
              Cole um trecho ou link. Ele aparece nos seus outros aparelhos e
              expira em {rotuloDoTempo(minutos).toLowerCase()}.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit()
            }}
            placeholder="https://… ou qualquer texto"
            rows={6}
            autoFocus
            aria-label="Texto para enviar"
          />
          <DialogFooter>
            <Button type="submit" disabled={enviando || !texto.trim()}>
              {enviando && <Loader2Icon className="animate-spin" />} Enviar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
