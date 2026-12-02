/**
 * Página 404 — qualquer endereço que não existe.
 * - Evita uma tela em branco se alguém digitar uma URL errada.
 */
import { Link } from "react-router-dom"
import { Button } from "@workspace/ui/components/button"

export function PaginaNaoEncontrada() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-heading text-4xl">404</h1>
      <p className="text-muted-foreground">Esta página caiu da caixa e sumiu.</p>
      <Button render={<Link to="/" />} nativeButton={false}>
        Voltar para os arquivos
      </Button>
    </div>
  )
}
