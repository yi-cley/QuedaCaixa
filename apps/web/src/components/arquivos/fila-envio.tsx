/**
 * Fila de envios com barra de progresso (RF16).
 *
 * Tópicos:
 * - Aparece no canto da Área C enquanto há arquivos subindo.
 * - Cada linha usa o Progress do shadcn/ui, alimentado pela porcentagem que
 *   o XMLHttpRequest informa (ver `enviarAoStorage` em lib/arquivos.ts).
 * - `role="status"` faz leitores de tela anunciarem o andamento.
 */
import { CheckIcon, XIcon } from "lucide-react"

import { Progress } from "@workspace/ui/components/progress"
import { formatarTamanho } from "@/lib/formatar"
import type { EnvioEmAndamento } from "@/lib/tipos"

export function FilaEnvio({ envios }: { envios: EnvioEmAndamento[] }) {
  if (envios.length === 0) return null

  return (
    <div role="status" className="folha w-full max-w-md space-y-3 p-4">
      <p className="font-heading text-sm">Enviando {envios.length} arquivo(s)…</p>
      {envios.map((envio) => (
        <div key={envio.id} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate">{envio.nome}</span>
            <span className="flex flex-none items-center gap-1 text-muted-foreground tabular-nums">
              {envio.status === "concluido" && <CheckIcon className="size-3.5 text-primary" />}
              {envio.status === "erro" && <XIcon className="size-3.5 text-destructive" />}
              {envio.status === "enviando" ? `${envio.progresso}%` : formatarTamanho(envio.tamanho)}
            </span>
          </div>
          <Progress value={envio.progresso} aria-label={`Progresso de ${envio.nome}`} />
        </div>
      ))}
    </div>
  )
}
