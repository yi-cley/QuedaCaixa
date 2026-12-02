/**
 * Cliente do Supabase — a ÚNICA porta de entrada do front-end para o back-end.
 *
 * Tópicos:
 * - O que é: um objeto criado uma vez só e importado por todo o app
 *   (login, banco de dados, Storage e Realtime saem todos daqui).
 * - Por que um arquivo separado: se a URL ou a chave mudarem, muda em um
 *   lugar só. Também evita criar vários clientes, o que duplicaria
 *   conexões e sessões.
 * - De onde vêm as chaves: das variáveis de ambiente `VITE_SUPABASE_URL` e
 *   `VITE_SUPABASE_ANON_KEY` (arquivo `.env.local` no computador e painel
 *   da Vercel em produção). O Vite só expõe ao navegador variáveis que
 *   começam com `VITE_`.
 * - Segurança (RNF08): a chave "anon"/"publishable" é PÚBLICA de propósito.
 *   Quem protege os dados são as regras RLS no banco. A chave
 *   "service_role" (secreta) NUNCA entra neste código.
 */
import { createClient } from "@supabase/supabase-js"

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as
  | string
  | undefined
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined

/** Nome do bucket privado no Storage onde ficam os arquivos. */
export const BUCKET = "arquivos"

/** Limite por arquivo do plano gratuito do Supabase (RNF07): 50 MB. */
export const TAMANHO_MAXIMO = 50 * 1024 * 1024

/**
 * Indica se as variáveis de ambiente foram preenchidas.
 * - Usado pela tela de Login para mostrar um aviso claro em vez de um
 *   erro confuso quando o aluno esquece de criar o `.env.local`.
 */
export const supabaseConfigurado = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

if (!supabaseConfigurado) {
  console.warn(
    "[QuedaCaixa] Faltam VITE_SUPABASE_URL e/ou VITE_SUPABASE_ANON_KEY. " +
      "Copie apps/web/.env.example para apps/web/.env.local e preencha."
  )
}

/**
 * Instância única do cliente.
 * - `persistSession`: guarda a sessão no navegador, então o usuário continua
 *   logado ao recarregar a página.
 * - `autoRefreshToken`: renova o token de acesso sozinho antes de vencer.
 * - Os valores "placeholder" só existem para o app abrir sem quebrar
 *   enquanto o `.env.local` não foi criado.
 */
export const supabase = createClient(
  SUPABASE_URL ?? "https://placeholder.supabase.co",
  SUPABASE_ANON_KEY ?? "placeholder",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
)
