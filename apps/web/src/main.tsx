/**
 * Ponto de entrada do React: monta o app dentro de <div id="root"> do index.html.
 *
 * Tópicos:
 * - Ordem dos "provedores" (cada um envolve o próximo e oferece algo para
 *   todos os componentes de dentro):
 *   1. StrictMode     → modo de desenvolvimento que avisa sobre más práticas.
 *   2. BrowserRouter  → habilita as rotas (react-router-dom).
 *   3. ThemeProvider  → tema claro/escuro (já vinha no template do shadcn).
 *   4. AuthProvider   → quem está logado (Supabase Auth).
 *   5. Toaster        → onde os avisos de sucesso/erro aparecem (Sonner, RF14).
 * - As fontes do mockup são importadas aqui como pacotes npm (fontsource):
 *   ficam dentro do próprio site, sem depender do Google Fonts.
 */
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import "@fontsource/ibm-plex-sans/400.css"
import "@fontsource/ibm-plex-sans/500.css"
import "@fontsource/ibm-plex-sans/600.css"
import "@fontsource/special-elite/400.css"
import "@workspace/ui/globals.css"

import { Toaster } from "@workspace/ui/components/sonner"
import { App } from "./App.tsx"
import { ThemeProvider, useTheme } from "@/components/theme-provider.tsx"
import { AuthProvider } from "@/contexts/auth-context.tsx"

/**
 * Toaster ligado ao nosso tema.
 * - O Toaster do template lê o tema do pacote `next-themes`, mas o app usa o
 *   ThemeProvider próprio do template Vite. Aqui repassamos o tema certo
 *   para os avisos acompanharem o claro/escuro.
 */
function Avisos() {
  const { theme } = useTheme()
  return <Toaster theme={theme} position="bottom-center" richColors closeButton />
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider defaultTheme="light">
        <AuthProvider>
          <App />
          <Avisos />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
)
