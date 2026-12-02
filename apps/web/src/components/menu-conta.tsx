/**
 * Menu da conta — Área B (círculo no canto superior direito).
 *
 * Tópicos:
 * - Mostra a inicial do e-mail dentro de um círculo azul (Avatar do shadcn).
 * - Ao clicar abre um Dropdown Menu com: e-mail da conta, Configurações,
 *   tema claro/escuro/sistema (RF17), QR code (RF19) e Sair (RF03).
 * - O Dropdown Menu do shadcn/ui já fecha com Esc, navega com as setas e
 *   devolve o foco ao botão ao fechar (acessibilidade — RNF03).
 * - `render={<button />}` é o jeito do Base UI de dizer "use este elemento
 *   como gatilho" (equivalente ao `asChild` de outras bibliotecas).
 */
import * as React from "react"
import { useNavigate } from "react-router-dom"
import {
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  QrCodeIcon,
  SettingsIcon,
  SunIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import { useAuth } from "@/contexts/auth-context"
import { useTheme } from "@/components/theme-provider"
import { DialogoQrCode } from "@/components/dialogo-qrcode"
import { inicialDoEmail } from "@/lib/formatar"

export function MenuConta() {
  const { usuario, sair } = useAuth()
  const { theme, setTheme } = useTheme()
  const navegar = useNavigate()
  const [qrAberto, setQrAberto] = React.useState(false)

  /**
   * Sair (RF03): encerra a sessão no Supabase e leva ao Login.
   * - A rota protegida também redirecionaria sozinha; o `navegar` só deixa
   *   a transição imediata.
   */
  async function aoSair() {
    await sair()
    toast.success("Você saiu da conta.")
    navegar("/login", { replace: true })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Menu da conta"
          render={
            <button
              type="button"
              className="flex-none rounded-full shadow-[0_0_0_1px_var(--border),0_4px_10px_rgb(60_48_20/0.15)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          }
        >
          <Avatar className="size-12 border-3 border-card">
            <AvatarFallback className="bg-primary font-heading text-xl text-primary-foreground">
              {inicialDoEmail(usuario?.email)}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              Conectado como
              <span className="block truncate text-sm font-normal text-foreground">
                {usuario?.email}
              </span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => navegar("/configuracoes")}>
            <SettingsIcon /> Configurações
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setQrAberto(true)}>
            <QrCodeIcon /> Abrir no celular
          </DropdownMenuItem>
          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuLabel>Tema</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={theme}
              onValueChange={(v) => setTheme(v as "light" | "dark" | "system")}
            >
              <DropdownMenuRadioItem value="light">
                <SunIcon /> Claro
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <MoonIcon /> Escuro
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">
                <MonitorIcon /> Igual ao sistema
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />

          <DropdownMenuItem variant="destructive" onClick={aoSair}>
            <LogOutIcon /> Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DialogoQrCode aberto={qrAberto} aoMudar={setQrAberto} />
    </>
  )
}
