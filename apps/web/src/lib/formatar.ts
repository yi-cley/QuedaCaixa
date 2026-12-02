/**
 * Funções de formatação de texto (tamanho, datas e tempo restante).
 *
 * Tópicos:
 * - São "funções puras": recebem um valor e devolvem um texto, sem mexer
 *   em nada fora delas. Isso as torna fáceis de testar e de reaproveitar.
 * - Ficam fora dos componentes para que o JSX fique limpo e legível.
 */

/**
 * Converte bytes em um texto legível (RF07).
 * - Ex.: 1536 → "1,5 KB"; 52428800 → "50 MB".
 * - Usa base 1024, que é como os sistemas operacionais mostram tamanhos.
 * - `toLocaleString("pt-BR")` coloca vírgula como separador decimal.
 */
export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const unidades = ["KB", "MB", "GB"]
  let valor = bytes / 1024
  let i = 0
  while (valor >= 1024 && i < unidades.length - 1) {
    valor /= 1024
    i++
  }
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${unidades[i]}`
}

/**
 * Formata a data de envio (RF07). Ex.: "01/12/2026 14:05".
 * - `Intl.DateTimeFormat` usa o fuso horário do aparelho automaticamente.
 */
const formatoData = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

export function formatarData(iso: string): string {
  return formatoData.format(new Date(iso))
}

/**
 * Transforma milissegundos restantes em texto de contagem regressiva (RF11).
 * - Formato de relógio, como no mockup: "00:47:12" (horas:minutos:segundos).
 * - Acima de 1 dia, os dias vêm na frente: "6 d 23:10:05" (opção de 7 dias).
 * - `padStart(2, "0")` garante sempre dois dígitos ("7" → "07"), para o
 *   texto não "pular" de largura a cada segundo.
 * - Quando o tempo acaba devolve "Expirado".
 */
export function formatarTempoRestante(ms: number): string {
  if (ms <= 0) return "Expirado"
  const totalSeg = Math.floor(ms / 1000)
  const dias = Math.floor(totalSeg / 86400)
  const horas = Math.floor((totalSeg % 86400) / 3600)
  const min = Math.floor((totalSeg % 3600) / 60)
  const seg = totalSeg % 60
  const dois = (n: number) => String(n).padStart(2, "0")

  const relogio = `${dois(horas)}:${dois(min)}:${dois(seg)}`
  return dias > 0 ? `${dias} d ${relogio}` : relogio
}

/**
 * Extensão curta do arquivo para a "etiqueta de papel" da lista (RF07).
 * - Ex.: "trabalho.pdf" → "PDF"; "planilha.xlsx" → "XLSX"; sem ponto → "ARQ".
 * - Limita a 4 letras para caber no desenho da folhinha.
 */
export function extensaoCurta(nome: string): string {
  const partes = nome.split(".")
  if (partes.length < 2) return "ARQ"
  return (partes.pop() ?? "").slice(0, 4).toUpperCase() || "ARQ"
}

/**
 * Gera um nome seguro para usar como caminho no Storage.
 * - O Supabase Storage recusa alguns caracteres em caminhos (acentos,
 *   emojis, barras, etc.). Por isso:
 *   1. `normalize("NFD")` separa a letra do acento ("é" → "e" + "´");
 *   2. o primeiro `replace` remove os acentos;
 *   3. o segundo troca qualquer coisa fora de [a-z 0-9 . _ -] por "_".
 * - O nome ORIGINAL continua salvo no banco e é usado no download.
 */
export function nomeSeguro(nome: string): string {
  const limpo = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(-100)
  return limpo || "arquivo"
}

/** Pega a primeira letra do e-mail para o círculo da conta (área B). */
export function inicialDoEmail(email?: string | null): string {
  return (email?.trim()[0] ?? "?").toUpperCase()
}
