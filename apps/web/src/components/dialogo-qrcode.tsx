/**
 * Diálogo com QR code para abrir o site no celular (RF19).
 *
 * Tópicos:
 * - Mostra um QR code com o endereço atual do site (`window.location.origin`).
 *   Apontando a câmera do celular, o site abre direto, sem digitar a URL.
 * - Usa a biblioteca `qrcode.react`, que desenha o código em SVG (fica
 *   nítido em qualquer tamanho e não depende de serviço externo).
 * - Rodando local (`localhost`), o celular não alcança o computador; por
 *   isso há um aviso. Na Vercel, funciona normalmente.
 * - É "controlado" (`aberto`/`aoMudar`): quem abre é o menu da conta.
 */
import { QRCodeSVG } from "qrcode.react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

type Props = { aberto: boolean; aoMudar: (aberto: boolean) => void }

export function DialogoQrCode({ aberto, aoMudar }: Props) {
  const endereco = window.location.origin
  const ehLocal = /localhost|127\.0\.0\.1/.test(endereco)

  return (
    <Dialog open={aberto} onOpenChange={(v) => aoMudar(v)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">Abrir no celular</DialogTitle>
          <DialogDescription>
            Aponte a câmera do celular para o código e entre com a mesma conta.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3 py-2">
          {/* Fundo branco fixo: leitores de QR precisam de bom contraste, mesmo no tema escuro. */}
          <div className="rounded-lg bg-white p-4 shadow-sm">
            <QRCodeSVG value={endereco} size={192} fgColor="#2f4a7a" />
          </div>
          <code className="text-xs break-all text-muted-foreground">{endereco}</code>
          {ehLocal && (
            <p className="text-center text-xs text-alerta">
              Você está em localhost: o celular só consegue abrir o endereço
              publicado na Vercel.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
