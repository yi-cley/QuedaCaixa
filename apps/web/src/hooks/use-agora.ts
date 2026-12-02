/**
 * Hook que devolve a hora atual e se atualiza sozinho (base da contagem
 * regressiva — RF11).
 *
 * Tópicos:
 * - Um único "relógio" por página: a página chama `useAgora()` uma vez e
 *   repassa o valor para os itens. Assim todos os contadores andam juntos,
 *   em vez de cada item ter o próprio `setInterval`.
 * - Também é este valor que faz um arquivo vencido SUMIR da lista na hora
 *   exata, mesmo antes da rotina do servidor apagá-lo.
 * - `clearInterval` no retorno do useEffect para o relógio quando a página
 *   é fechada (sem isso o timer continuaria rodando em segundo plano).
 */
import * as React from "react"

export function useAgora(intervaloMs = 1000): number {
  const [agora, setAgora] = React.useState(() => Date.now())

  React.useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), intervaloMs)
    return () => window.clearInterval(id)
  }, [intervaloMs])

  return agora
}
