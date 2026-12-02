/**
 * Tela "Esqueci minha senha" (rota "/esqueci-senha") — passo 1 de 2.
 *
 * Tópicos:
 * - A pessoa digita o e-mail e o Supabase envia um link de recuperação.
 * - O link leva para "/redefinir-senha" (passo 2), onde ela cria a senha nova.
 * - A mensagem de sucesso é sempre a mesma, exista ou não a conta: assim
 *   ninguém usa esta tela para descobrir quais e-mails estão cadastrados.
 * - Quem já está logado não precisa disto e vai direto para os arquivos.
 */
import * as React from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowLeftIcon, Loader2Icon, MailCheckIcon, PaperclipIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { useAuth } from "@/contexts/auth-context"

export function PaginaEsqueciSenha() {
  const { sessao, recuperarSenha } = useAuth()

  const [email, setEmail] = React.useState("")
  const [enviando, setEnviando] = React.useState(false)
  const [enviado, setEnviado] = React.useState(false)
  const [erro, setErro] = React.useState<string | null>(null)

  if (sessao) return <Navigate to="/" replace />

  async function aoEnviar(evento: React.FormEvent) {
    evento.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await recuperarSenha(email.trim())
      setEnviado(true)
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

        {enviado ? (
          <>
            <CardHeader className="pt-4">
              <CardTitle className="flex items-center gap-2 font-heading text-2xl">
                <MailCheckIcon aria-hidden="true" className="size-6" /> Confira seu e-mail
              </CardTitle>
              <CardDescription>
                Se <strong>{email.trim()}</strong> tiver uma conta, você vai receber um link
                para criar uma senha nova. Olhe também a caixa de spam.
              </CardDescription>
            </CardHeader>
            <CardFooter className="flex-col gap-2">
              <Button render={<Link to="/login" />} nativeButton={false} size="lg" className="h-11 w-full font-semibold">
                Voltar para o login
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setEnviado(false)}>
                Não chegou? Enviar de novo
              </Button>
            </CardFooter>
          </>
        ) : (
          <form onSubmit={aoEnviar} className="contents">
            <CardHeader className="pt-4">
              <CardTitle className="font-heading text-2xl">Esqueci minha senha</CardTitle>
              <CardDescription>
                Digite seu e-mail e enviaremos um link para você criar uma senha nova.
              </CardDescription>
            </CardHeader>

            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={erro ? true : undefined}
                  aria-describedby={erro ? "erro-recuperar" : undefined}
                  className="h-10"
                />
              </div>
              {erro && (
                <p id="erro-recuperar" role="alert" className="text-sm text-destructive">
                  {erro}
                </p>
              )}
            </CardContent>

            <CardFooter className="flex-col gap-2">
              <Button type="submit" size="lg" className="h-11 w-full font-semibold" disabled={enviando}>
                {enviando && <Loader2Icon className="animate-spin" />} Enviar link
              </Button>
              <Button variant="ghost" render={<Link to="/login" />} nativeButton={false} className="w-full">
                <ArrowLeftIcon /> Voltar para o login
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  )
}
