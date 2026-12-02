/**
 * Rota protegida: porteiro das telas internas (RF02).
 *
 * Tópicos:
 * - Envolve as rotas `/` e `/configuracoes` no `App.tsx`. Se não houver
 *   sessão, redireciona para `/login`.
 * - Guarda em `state.de` a página que a pessoa tentou abrir, para o Login
 *   devolvê-la ao lugar certo depois de entrar.
 * - Enquanto o Supabase ainda verifica se existe sessão salva
 *   (`carregando`), mostra um aviso em vez de redirecionar. Sem isso, quem
 *   já está logado veria o Login piscar ao recarregar a página.
 * - `<Outlet />` (react-router-dom) é o "buraco" onde a rota filha aparece.
 * - Importante: isto é só a proteção VISUAL. A proteção de verdade dos
 *   dados é a RLS no banco (RNF08); mesmo burlando esta tela, o servidor
 *   não entrega nada sem login.
 */
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { Loader2Icon } from "lucide-react"

import { useAuth } from "@/contexts/auth-context"

export function RotaProtegida() {
  const { sessao, carregando } = useAuth()
  const local = useLocation()

  if (carregando) {
    return (
      <div className="flex min-h-svh items-center justify-center gap-2 text-muted-foreground">
        <Loader2Icon className="size-5 animate-spin" aria-hidden="true" />
        Carregando…
      </div>
    )
  }

  if (!sessao) {
    return <Navigate to="/login" replace state={{ de: local.pathname }} />
  }

  return <Outlet />
}
