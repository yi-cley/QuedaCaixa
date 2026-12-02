/**
 * Contagem regressiva com barrinha de tempo (RF11).
 *
 * Tópicos:
 * - Recebe `agora` (do relógio único da página) em vez de ter um timer
 *   próprio: todos os itens atualizam juntos, uma vez por segundo.
 * - A barra mostra quanto do tempo total ainda resta:
 *   (vencimento − agora) ÷ (vencimento − envio).
 * - Nos últimos 5 minutos o número e a barra ficam na cor de alerta, como
 *   no mockup, para chamar atenção.
 * - `aria-live="off"`: o texto muda todo segundo e não deve ser lido em voz
 *   alta sem parar pelos leitores de tela.
 */
import { cn } from "@workspace/ui/lib/utils"
import { formatarTempoRestante } from "@/lib/formatar"

type Props = { enviadoEm: string; expiraEm: string; agora: number }

const CINCO_MINUTOS = 5 * 60 * 1000

export function TempoRestante({ enviadoEm, expiraEm, agora }: Props) {
  const fim = new Date(expiraEm).getTime()
  const inicio = new Date(enviadoEm).getTime()
  const restante = fim - agora
  const total = Math.max(fim - inicio, 1)
  const fracao = Math.min(Math.max(restante / total, 0), 1)
  const urgente = restante < CINCO_MINUTOS

  return (
    <div>
      <div className="flex items-baseline justify-between text-xs text-muted-foreground">
        <span>vence em</span>
        <span
          aria-live="off"
          className={cn(
            "font-heading text-sm tabular-nums",
            urgente ? "text-alerta" : "text-foreground"
          )}
        >
          {formatarTempoRestante(restante)}
        </span>
      </div>
      <div className="mt-1.5 h-[5px] overflow-hidden rounded-[3px] bg-muted" aria-hidden="true">
        <div
          className={cn("h-full transition-[width] duration-1000 ease-linear", urgente ? "bg-alerta" : "bg-primary")}
          style={{ width: `${fracao * 100}%` }}
        />
      </div>
    </div>
  )
}
