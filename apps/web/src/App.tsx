/**
 * Mapa de rotas do app (react-router-dom).
 *
 * Tópicos:
 * - Cada <Route> liga um endereço a uma tela:
 *     /login          → Login (pública)
 *     /esqueci-senha  → Pedir link de recuperação (pública)
 *     /redefinir-senha→ Criar senha nova, aberta pelo link do e-mail (pública)
 *     /               → Arquivos (protegida)
 *     /configuracoes  → Configurações (protegida)
 *     qualquer outro  → 404
 * - As rotas protegidas ficam "dentro" de <RotaProtegida />: ela decide se
 *   mostra a tela ou manda para o Login (RF02). Assim a regra é escrita uma
 *   vez só, e não repetida em cada página.
 * - Por que react-router-dom: o site tem várias telas, mas é uma SPA
 *   (Single Page Application). O roteador troca a tela sem recarregar a
 *   página, deixando a navegação instantânea.
 */
import { Route, Routes } from "react-router-dom"

import { RotaProtegida } from "@/components/rota-protegida"
import { PaginaArquivos } from "@/pages/arquivos"
import { PaginaConfiguracoes } from "@/pages/configuracoes"
import { PaginaEsqueciSenha } from "@/pages/esqueci-senha"
import { PaginaRedefinirSenha } from "@/pages/redefinir-senha"
import { PaginaLogin } from "@/pages/login"
import { PaginaNaoEncontrada } from "@/pages/nao-encontrada"

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<PaginaLogin />} />
      <Route path="/esqueci-senha" element={<PaginaEsqueciSenha />} />
      <Route path="/redefinir-senha" element={<PaginaRedefinirSenha />} />
      <Route element={<RotaProtegida />}>
        <Route path="/" element={<PaginaArquivos />} />
        <Route path="/configuracoes" element={<PaginaConfiguracoes />} />
      </Route>
      <Route path="*" element={<PaginaNaoEncontrada />} />
    </Routes>
  )
}
