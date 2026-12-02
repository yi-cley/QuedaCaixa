/**
 * Tela de Configurações (rota "/configuracoes") — RF13.
 *
 * Tópicos:
 * - Escolha do tempo padrão de expiração + botão Salvar (Card, Select,
 *   Label e Button do shadcn/ui).
 * - Guarda a escolha num estado LOCAL (`escolha`) até a pessoa clicar em
 *   Salvar; só então grava no banco. O botão fica desabilitado se nada mudou.
 * - O texto lembra a regra: o novo tempo vale só para os próximos envios.
 */
import * as React from "react"
import { Link } from "react-router-dom"
import { ArrowLeftIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Label } from "@workspace/ui/components/label"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { Marca } from "@/components/marca"
import { MenuConta } from "@/components/menu-conta"
import { SeletorTempo } from "@/components/seletor-tempo"
import { useTempoPadrao } from "@/hooks/use-tempo-padrao"

export function PaginaConfiguracoes() {
  const { minutos, carregando, erro, salvar } = useTempoPadrao()
  const [escolha, setEscolha] = React.useState<number | null>(null)
  const [salvando, setSalvando] = React.useState(false)
  const valor = escolha ?? minutos

  React.useEffect(() => {
    if (erro) toast.error(`Não foi possível carregar: ${erro}`)
  }, [erro])

  async function aoSalvar(evento: React.FormEvent) {
    evento.preventDefault()
    setSalvando(true)
    try {
      await salvar(valor)
      setEscolha(null)
      toast.success("Tempo padrão salvo. Vale para os próximos envios.")
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-svh max-w-[1400px] flex-col gap-5 px-4 py-4 sm:px-8 sm:py-6">
      <header className="flex items-center gap-3.5">
        <div className="folha flex min-h-[66px] flex-1 items-center gap-3 px-4 py-2.5">
          <Button variant="ghost" size="icon" render={<Link to="/" />} nativeButton={false} aria-label="Voltar para os arquivos">
            <ArrowLeftIcon />
          </Button>
          <Marca />
        </div>
        <MenuConta />
      </header>

      <div className="flex flex-1 items-start justify-center rounded-[14px] border border-mesa-borda bg-mesa p-4 sm:p-10">
        <Card className="folha w-full max-w-md">
          <form onSubmit={aoSalvar} className="contents">
            <CardHeader>
              <CardTitle className="font-heading text-2xl">Configurações</CardTitle>
              <CardDescription>
                Por quanto tempo cada arquivo fica guardado antes de sumir sozinho.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              <Label htmlFor="tempo-padrao">Tempo padrão de expiração</Label>
              {carregando ? (
                <Skeleton className="h-8 w-full" />
              ) : (
                <SeletorTempo id="tempo-padrao" valor={valor} aoMudar={setEscolha} className="w-full" />
              )}
              <p className="text-xs text-muted-foreground">
                Mudar o tempo vale só para os próximos envios. Arquivos já
                enviados mantêm o vencimento original.
              </p>
            </CardContent>
            <CardFooter>
              <Button
                type="submit"
                size="lg"
                className="h-11 w-full font-semibold"
                disabled={carregando || salvando || valor === minutos}
              >
                {salvando && <Loader2Icon className="animate-spin" />} Salvar
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  )
}
