/**
 * Seletor de tempo de expiração (usado no RF13 e no RF15).
 *
 * Tópicos:
 * - Um componente só para as duas telas: Configurações (tempo padrão) e
 *   área de envio (tempo só para o próximo envio). Mesma lista de opções,
 *   mesmo visual.
 * - Usa o Select do shadcn/ui (construído sobre o Base UI), que já trata
 *   teclado, foco e leitores de tela (RNF03).
 * - `items` informa ao Select o texto de cada valor; assim o campo mostra
 *   "1 hora" em vez do número 60.
 */
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { OPCOES_TEMPO } from "@/lib/expiracao"

type Props = {
  valor: number
  aoMudar: (minutos: number) => void
  id?: string
  className?: string
  desabilitado?: boolean
}

const ITENS = OPCOES_TEMPO.map((o) => ({ value: o.minutos, label: o.rotulo }))

export function SeletorTempo({ valor, aoMudar, id, className, desabilitado }: Props) {
  return (
    <Select
      items={ITENS}
      value={valor}
      onValueChange={(v) => v !== null && aoMudar(v)}
      disabled={desabilitado}
    >
      <SelectTrigger id={id} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ITENS.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
