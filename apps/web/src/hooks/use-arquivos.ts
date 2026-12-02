/**
 * Hook que mantém a lista de arquivos sempre atualizada (RF07, RF21).
 *
 * Tópicos:
 * - Junta em um só lugar: carregar a lista, recarregar quando algo muda e
 *   avisar a tela se está carregando ou se deu erro.
 * - Sincronização entre aparelhos (RF21) acontece de três formas:
 *   1. Supabase Realtime: o banco avisa na hora quando uma linha da tabela
 *      `arquivos` é criada, alterada ou apagada (por este ou outro aparelho,
 *      ou pela rotina de limpeza). Ao receber o aviso, recarregamos a lista.
 *   2. Ao voltar para a aba/janela (`focus`/`visibilitychange`): cobre o
 *      celular que ficou com a tela bloqueada e perdeu a conexão Realtime.
 *   3. `recarregar()` manual, chamado depois de enviar ou apagar.
 * - Por que recarregar a lista inteira em vez de aplicar só a mudança?
 *   É mais simples de entender e, com poucos arquivos pessoais, é rápido.
 *   E a consulta passa pelas regras RLS, então nunca mostra dados alheios.
 */
import * as React from "react"

import { listarArquivos } from "@/lib/arquivos"
import { supabase } from "@/lib/supabase"
import type { Arquivo } from "@/lib/tipos"

export function useArquivos(usuarioId: string | undefined) {
  const [arquivos, setArquivos] = React.useState<Arquivo[]>([])
  const [carregando, setCarregando] = React.useState(true)
  const [erro, setErro] = React.useState<string | null>(null)

  /**
   * Busca a lista no banco.
   * - `useCallback` mantém a mesma função entre renders, para poder ser
   *   usada como dependência de efeitos sem criar laços infinitos.
   */
  const recarregar = React.useCallback(async () => {
    try {
      setArquivos(await listarArquivos())
      setErro(null)
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setCarregando(false)
    }
  }, [])

  // Carga inicial + assinatura do Realtime.
  React.useEffect(() => {
    if (!usuarioId) return
    // Carga inicial: o estado só muda quando a resposta chega (dentro do
    // `.then`), como o React recomenda para efeitos que buscam dados.
    listarArquivos()
      .then((lista) => {
        setArquivos(lista)
        setErro(null)
      })
      .catch((e: Error) => setErro(e.message))
      .finally(() => setCarregando(false))

    // Um canal com nome único por usuário. A regra RLS garante que eventos
    // de outros usuários não cheguem; ao receber qualquer aviso, recarregamos.
    const canal = supabase
      .channel(`arquivos-${usuarioId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "arquivos" },
        () => recarregar()
      )
      .subscribe()

    // Limpeza: sai do canal quando a página é fechada ou o usuário troca.
    return () => {
      supabase.removeChannel(canal)
    }
  }, [usuarioId, recarregar])

  // Recarrega ao voltar para a aba (plano B do Realtime).
  React.useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === "visible") recarregar()
    }
    window.addEventListener("focus", aoVoltar)
    document.addEventListener("visibilitychange", aoVoltar)
    return () => {
      window.removeEventListener("focus", aoVoltar)
      document.removeEventListener("visibilitychange", aoVoltar)
    }
  }, [recarregar])

  return { arquivos, carregando, erro, recarregar }
}
