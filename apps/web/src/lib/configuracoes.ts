/**
 * Serviço de configurações: lê e grava o tempo padrão de expiração (RF13).
 *
 * Tópicos:
 * - Fica no banco (e não no navegador) para valer em TODOS os aparelhos:
 *   mudou no computador, o celular passa a usar o mesmo tempo.
 * - Uma linha por usuário na tabela `configuracoes`, com `dono` como chave.
 */
import { supabase } from "@/lib/supabase"
import { TEMPO_PADRAO_INICIAL } from "@/lib/expiracao"
import { traduzirErro } from "@/lib/arquivos"

/**
 * Busca o tempo padrão do usuário logado.
 * - `maybeSingle()` devolve `null` (em vez de erro) se o usuário ainda não
 *   salvou nada; nesse caso usamos o tempo inicial (1 hora).
 */
export async function buscarTempoPadrao(): Promise<number> {
  const { data, error } = await supabase
    .from("configuracoes")
    .select("tempo_padrao_minutos")
    .maybeSingle()
  if (error) throw new Error(traduzirErro(error.message))
  return data?.tempo_padrao_minutos ?? TEMPO_PADRAO_INICIAL
}

/**
 * Salva o tempo padrão.
 * - `upsert` = "insert ou update": cria a linha na primeira vez e atualiza
 *   nas próximas, sem precisarmos verificar antes se ela existe.
 * - Vale só para os PRÓXIMOS envios; arquivos já enviados mantêm o
 *   vencimento que receberam (regra do documento).
 */
export async function salvarTempoPadrao(minutos: number): Promise<void> {
  const { data: sessao } = await supabase.auth.getSession()
  const dono = sessao.session?.user.id
  if (!dono) throw new Error("Sessão expirada. Entre novamente.")

  const { error } = await supabase
    .from("configuracoes")
    .upsert({ dono, tempo_padrao_minutos: minutos }, { onConflict: "dono" })
  if (error) throw new Error(traduzirErro(error.message))
}
