/**
 * Marca do app: clipe de papel + nome "QuedaCaixa" na fonte de máquina de
 * escrever (identidade do mockup).
 * - Componente pequeno e reaproveitado no Login, na barra superior e nas
 *   Configurações, para o nome aparecer sempre igual.
 */
import { PaperclipIcon } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

export function Marca({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <PaperclipIcon className="size-6 text-primary" aria-hidden="true" />
      <span className="font-heading text-xl">QuedaCaixa</span>
    </span>
  )
}
