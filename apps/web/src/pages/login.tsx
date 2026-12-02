/**
 * Tela de Login (rota "/login") — RF01.
 *
 * Tópicos:
 * - Card centralizado com e-mail, senha e botão Entrar (componentes Card,
 *   Input, Label e Button do shadcn/ui).
 * - Não há cadastro: a conta é criada pelo dono no painel do Supabase
 *   (escopo do projeto).
 * - Formulário "controlado": o valor de cada campo vive no estado do React
 *   (`useState`), e o input só mostra esse valor.
 * - Depois de entrar, volta para a página que a pessoa tentou abrir
 *   (guardada pela RotaProtegida em `state.de`) ou para "/".
 * - Quem já está logado e abre /login é mandado direto para os arquivos.
 * - Link "Esqueci minha senha" leva para /esqueci-senha.
 */
import * as React from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { Loader2Icon, PaperclipIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { useAuth } from "@/contexts/auth-context"
import { supabaseConfigurado } from "@/lib/supabase"

export function PaginaLogin() {
  const { sessao, entrar } = useAuth()
  const navegar = useNavigate()
  const local = useLocation()
  const destino = (local.state as { de?: string } | null)?.de ?? "/"

  const [email, setEmail] = React.useState("")
  const [senha, setSenha] = React.useState("")
  const [enviando, setEnviando] = React.useState(false)
  const [erro, setErro] = React.useState<string | null>(null)

  if (sessao) return <Navigate to={destino} replace />

  /**
   * Envio do formulário.
   * - `preventDefault()` impede o navegador de recarregar a página (o
   *   comportamento padrão de um <form>).
   * - Mostra o erro embaixo dos campos e também como aviso (RF14).
   */
  async function aoEntrar(evento: React.FormEvent) {
    evento.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await entrar(email.trim(), senha)
      toast.success("Bem-vindo de volta!")
      navegar(destino, { replace: true })
    } catch (e) {
      const mensagem = (e as Error).message
      setErro(mensagem)
      toast.error(mensagem)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center px-4 py-10">
      <Card className="folha relative w-full max-w-sm overflow-visible">
        <PaperclipIcon
          aria-hidden="true"
          strokeWidth={1.6}
          className="absolute -top-6 left-6 size-12 -rotate-6 text-clipe"
        />
        <form onSubmit={aoEntrar} className="contents">
          <CardHeader className="pt-4">
            <CardTitle className="font-heading text-3xl">QuedaCaixa</CardTitle>
            <CardDescription>Entre para enviar e baixar seus arquivos.</CardDescription>
          </CardHeader>

          <CardContent className="grid gap-4">
            {!supabaseConfigurado && (
              <p role="alert" className="rounded-md bg-postit p-3 text-sm text-postit-foreground">
                Supabase não configurado: crie o arquivo <code>apps/web/.env.local</code> com
                as chaves do projeto (veja o README).
              </p>
            )}
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="senha">Senha</Label>
                <Link
                  to="/esqueci-senha"
                  className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Esqueci minha senha
                </Link>
              </div>
              <Input
                id="senha"
                type="password"
                autoComplete="current-password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                aria-invalid={erro ? true : undefined}
                aria-describedby={erro ? "erro-login" : undefined}
                className="h-10"
              />
            </div>
            {erro && (
              <p id="erro-login" role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            )}
          </CardContent>

          <CardFooter>
            <Button type="submit" size="lg" className="h-11 w-full font-semibold" disabled={enviando}>
              {enviando && <Loader2Icon className="animate-spin" />} Entrar
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
