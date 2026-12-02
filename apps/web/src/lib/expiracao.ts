/**
 * Regras e opções de expiração (RF10, RF11, RF13, RF15).
 *
 * Tópicos:
 * - Centraliza as opções de tempo para que a tela de Configurações, a
 *   etiqueta da barra superior e o seletor no envio mostrem sempre os
 *   mesmos valores.
 * - O valor guardado no banco é sempre em MINUTOS (número inteiro), o que
 *   facilita a conta `expira em = enviado em + minutos`.
 */

export type OpcaoTempo = {
  /** Valor em minutos, guardado no banco. */
  minutos: number
  /** Texto longo, usado nos seletores. */
  rotulo: string
  /** Texto curto, usado na etiqueta da barra superior. */
  curto: string
}

/**
 * Opções oferecidas ao usuário.
 * - "1 minuto" existe para cumprir o critério de aceite (arquivo some
 *   depois de 1 minuto) e facilitar a demonstração ao professor.
 */
export const OPCOES_TEMPO: OpcaoTempo[] = [
  { minutos: 1, rotulo: "1 minuto (teste)", curto: "1 min" },
  { minutos: 15, rotulo: "15 minutos", curto: "15 min" },
  { minutos: 60, rotulo: "1 hora", curto: "1 h" },
  { minutos: 60 * 24, rotulo: "24 horas", curto: "24 h" },
  { minutos: 60 * 24 * 7, rotulo: "7 dias", curto: "7 dias" },
]

/** Tempo usado quando o usuário ainda não salvou nenhuma configuração. */
export const TEMPO_PADRAO_INICIAL = 60

/**
 * Devolve o texto de uma opção a partir dos minutos.
 * - Se o valor não estiver na lista (ex.: alterado direto no banco),
 *   mostra "X min" para não quebrar a tela.
 */
export function rotuloDoTempo(minutos: number, curto = false): string {
  const opcao = OPCOES_TEMPO.find((o) => o.minutos === minutos)
  if (!opcao) return `${minutos} min`
  return curto ? opcao.curto : opcao.rotulo
}

/**
 * Calcula a data de vencimento (RF10).
 * - Regra do documento: `expira em` = `enviado em` + tempo escolhido.
 * - Recebe a data de envio para ser fácil de testar e de explicar.
 * - Observação: o banco recalcula este valor com o relógio do servidor
 *   (gatilho no SQL), para que um celular com a hora errada não estrague a
 *   expiração. Aqui no front ele serve como "pedido" do tempo desejado.
 */
export function calcularExpiracao(enviadoEm: Date, minutos: number): Date {
  return new Date(enviadoEm.getTime() + minutos * 60 * 1000)
}

/**
 * Diz se um arquivo já venceu (usado para escondê-lo da lista).
 * - Compara com `agora`, que é atualizado a cada segundo pela página.
 */
export function estaExpirado(expiraEm: string, agora: number): boolean {
  return new Date(expiraEm).getTime() <= agora
}
