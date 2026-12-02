/**
 * Tela "Criar senha nova" (rota "/redefinir-senha") — passo 2 de 2.
 *
 * Tópicos:
 * - É aberta pelo link do e-mail de recuperação. O link traz um token no
 *   endereço (#access_token=...&type=recovery); o supabase-js lê esse token
 *   sozinho e cria uma sessão temporária. Por isso aqui basta checar se há
 *   `sessao` e chamar `redefinirSenha`.
 * - Três situações possíveis:
 *     carregando  → o Supabase ainda está lendo o token;
 *     sem sessão  → link vencido, já usado ou aberto sem token;
 *     com sessão  → mostra o formulário de senha nova.
 * - Pede a senha duas vezes para evitar erro de digitação.
 * - Depois de salvar, a pessoa já está logada e vai para os arquivos.
 */
import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { Loader2Icon, PaperclipIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { useAuth } from "@/contexts/auth-context"

/** Mesmo mínimo padrão do Supabase Auth (Authentication → Providers → Email). */
const SENHA_MINIMA = 6

export function PaginaRedefinirSenha() {
  const { sessao, carregando, redefinirSenha } = useAuth()
  const navegar = useNavigate()

  const [senha, setSenha] = React.useState("")
  const [confirmacao, setConfirmacao] = React.useState("")
  const [salvando, setSalvando] = React.useState(false)
  const [erro, setErro] = React.useState<string | null>(null)

  async function aoSalvar(evento: React.FormEvent) {
    evento.preventDefault()
    setErro(null)
    if (senha.length < SENHA_MINIMA) {
      setErro(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`)
      return
    }
    if (senha !== confirmacao) {
      setErro("As duas senhas não são iguais.")
      return
    }
    setSalvando(true)
    try {
      await redefinirSenha(senha)
      toast.success("Senha nova salva!")
      navegar("/", { replace: true })
    } catch (e) {
      const mensagem = (e as Error).message
      setErro(mensagem)
      toast.error(mensagem)
    } finally {
      setSalvando(false)
    }
  }

  let conteudo: React.ReactNode
  if (carregando) {
    conteudo = (
      <CardContent className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
        <Loader2Icon className="size-5 animate-spin" aria-hidden="true" />
        Verificando o link…
      </CardContent>
    )
  } else if (!sessao) {
    conteudo = (
      <>
        <CardHeader className="pt-4">
          <CardTitle className="font-heading text-2xl">Link inválido ou vencido</CardTitle>
          <CardDescription>
            Este link de recuperação já foi usado ou passou do prazo. Peça um novo.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex-col gap-2">
          <Button render={<Link to="/esqueci-senha" />} nativeButton={false} size="lg" className="h-11 w-full font-semibold">
            Pedir novo link
          </Button>
          <Button variant="ghost" render={<Link to="/login" />} nativeButton={false} className="w-full">
            Voltar para o login
          </Button>
        </CardFooter>
      </>
    )
  } else {
    conteudo = (
      <form onSubmit={aoSalvar} className="contents">
        <CardHeader className="pt-4">
          <CardTitle className="font-heading text-2xl">Criar senha nova</CardTitle>
          <CardDescription>
            Conta: <strong>{sessao.user.email}</strong>
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="nova-senha">Senha nova</Label>
            <Input
              id="nova-senha"
              type="password"
              autoComplete="new-password"
              required
              autoFocus
              minLength={SENHA_MINIMA}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              aria-invalid={erro ? true : undefined}
              aria-describedby="dica-senha"
              className="h-10"
            />
            <p id="dica-senha" className="text-xs text-muted-foreground">
              Mínimo de {SENHA_MINIMA} caracteres.
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirmar-senha">Repita a senha nova</Label>
            <Input
              id="confirmar-senha"
              type="password"
              autoComplete="new-password"
              required
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? "erro-redefinir" : undefined}
              className="h-10"
            />
          </div>
          {erro && (
            <p id="erro-redefinir" role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
        </CardContent>

        <CardFooter>
          <Button type="submit" size="lg" className="h-11 w-full font-semibold" disabled={salvando}>
            {salvando && <Loader2Icon className="animate-spin" />} Salvar senha nova
          </Button>
        </CardFooter>
      </form>
    )
  }

  return (
    <div className="flex min-h-svh items-center justify-center px-4 py-10">
      <Card className="folha relative w-full max-w-sm overflow-visible">
        <PaperclipIcon
          aria-hidden="true"
          strokeWidth={1.6}
          className="absolute -top-6 left-6 size-12 -rotate-6 text-clipe"
        />
        {conteudo}
      </Card>
    </div>
  )
}
