/**
 * Hook que carrega o tempo padrão de expiração do usuário (RF13).
 *
 * Tópicos:
 * - Usado na tela Arquivos (etiqueta da barra superior e valor inicial do
 *   seletor de envio) e na tela Configurações.
 * - Enquanto carrega, usa o tempo inicial (1 h) para a tela não ficar vazia.
 * - `salvar()` grava no banco e já atualiza o valor na tela.
 */
import * as React from "react"

import { buscarTempoPadrao, salvarTempoPadrao } from "@/lib/configuracoes"
import { TEMPO_PADRAO_INICIAL } from "@/lib/expiracao"

export function useTempoPadrao() {
  const [minutos, setMinutos] = React.useState(TEMPO_PADRAO_INICIAL)
  const [carregando, setCarregando] = React.useState(true)
  const [erro, setErro] = React.useState<string | null>(null)

  React.useEffect(() => {
    // `ativo` evita atualizar o estado se a tela já foi fechada antes da
    // resposta chegar (aviso clássico do React sobre componente desmontado).
    let ativo = true
    buscarTempoPadrao()
      .then((valor) => ativo && setMinutos(valor))
      .catch((e: Error) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false))
    return () => {
      ativo = false
    }
  }, [])

  const salvar = React.useCallback(async (novo: number) => {
    await salvarTempoPadrao(novo)
    setMinutos(novo)
  }, [])

  return { minutos, carregando, erro, salvar }
}
