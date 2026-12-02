/**
 * Contexto de autenticação: guarda "quem está logado" para o app inteiro.
 *
 * Tópicos:
 * - Problema que resolve: várias partes do app precisam saber se há alguém
 *   logado (rotas protegidas, menu da conta, tela de login). Em vez de
 *   passar isso de componente em componente ("prop drilling"), usamos a
 *   Context API do React: qualquer componente chama `useAuth()`.
 * - Fonte da verdade: o Supabase Auth. Este contexto só "escuta" o
 *   Supabase e repassa a informação para o React.
 * - Requisitos atendidos: RF01 (entrar), RF02 (saber se há sessão para
 *   proteger rotas) e RF03 (sair).
 */
import * as React from "react"
import type { Session, User } from "@supabase/supabase-js"

import { supabase } from "@/lib/supabase"
import { traduzirErro } from "@/lib/arquivos"

type AuthContextValue = {
  /** Sessão atual (token de acesso etc.) ou null se ninguém logado. */
  sessao: Session | null
  /** Atalho para `sessao.user`. */
  usuario: User | null
  /** true enquanto o app ainda está descobrindo se há sessão salva. */
  carregando: boolean
  entrar: (email: string, senha: string) => Promise<void>
  sair: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined)

/**
 * Provedor que envolve o app (ver `main.tsx`).
 *
 * Como funciona:
 * 1. Ao abrir o site, `getSession()` lê a sessão salva no navegador. Até
 *    isso terminar, `carregando = true` — assim a rota protegida não manda
 *    o usuário para o Login por engano durante um piscar de olhos.
 * 2. `onAuthStateChange` avisa sempre que a sessão muda: login, logout,
 *    renovação do token ou logout feito em outra aba.
 * 3. O `return` do useEffect cancela a escuta quando o componente sai da
 *    tela, evitando vazamento de memória.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = React.useState<Session | null>(null)
  const [carregando, setCarregando] = React.useState(true)

  React.useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session)
      setCarregando(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSessao(novaSessao)
      setCarregando(false)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  /**
   * Faz login com e-mail e senha (RF01).
   * - Quem valida a senha é o servidor do Supabase; o front só envia.
   * - Em caso de erro, lança uma mensagem em português para a tela mostrar.
   * - Não precisamos chamar `setSessao` aqui: o `onAuthStateChange` acima
   *   recebe a nova sessão automaticamente.
   */
  const entrar = React.useCallback(async (email: string, senha: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    })
    if (error) throw new Error(traduzirErro(error.message))
  }, [])

  /**
   * Encerra a sessão (RF03).
   * - Apaga o token salvo no navegador; o `onAuthStateChange` zera a sessão
   *   e a rota protegida leva o usuário de volta ao Login.
   */
  const sair = React.useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  // useMemo evita recriar o objeto a cada render, o que faria todos os
  // componentes que usam o contexto renderizarem de novo sem necessidade.
  const valor = React.useMemo(
    () => ({
      sessao,
      usuario: sessao?.user ?? null,
      carregando,
      entrar,
      sair,
    }),
    [sessao, carregando, entrar, sair]
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

/**
 * Hook para ler o contexto de autenticação em qualquer componente.
 * - Lança erro se usado fora do `AuthProvider`, o que ajuda a achar bugs
 *   de montagem cedo, durante o desenvolvimento.
 */
export function useAuth() {
  const contexto = React.useContext(AuthContext)
  if (!contexto) throw new Error("useAuth precisa estar dentro de <AuthProvider>")
  return contexto
}
