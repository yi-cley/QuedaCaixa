/**
 * Serviço de arquivos: toda conversa com o banco e o Storage sobre arquivos.
 *
 * Tópicos:
 * - Por que um "serviço": os componentes (telas) só chamam funções como
 *   `enviarArquivo()` ou `apagarArquivos()`, sem saber detalhes do Supabase.
 *   Se um dia trocarmos o back-end, mexemos só aqui.
 * - Cada arquivo existe em DOIS lugares, e as funções cuidam dos dois:
 *   1. o conteúdo, no Storage (bucket privado `arquivos`);
 *   2. o registro (nome, tamanho, vencimento...), na tabela `arquivos`.
 * - Segurança: todas as consultas passam pelas regras RLS do banco, então
 *   mesmo que alguém altere este código no navegador, só verá os próprios
 *   arquivos (RNF08).
 */
import {
  BUCKET,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  TAMANHO_MAXIMO,
  supabase,
} from "@/lib/supabase"
import { calcularExpiracao } from "@/lib/expiracao"
import { nomeSeguro } from "@/lib/formatar"
import type { Arquivo } from "@/lib/tipos"

/**
 * Lista os arquivos do usuário logado que ainda não venceram (RF07, RF21).
 * - Não precisa filtrar por dono: a regra RLS já devolve só os do usuário.
 * - `gt("expira_em", agora)` evita mostrar vencidos que a rotina de limpeza
 *   ainda não teve tempo de apagar.
 * - Ordena do mais recente para o mais antigo.
 */
export async function listarArquivos(): Promise<Arquivo[]> {
  const { data, error } = await supabase
    .from("arquivos")
    .select("*")
    .gt("expira_em", new Date().toISOString())
    .order("enviado_em", { ascending: false })

  if (error) throw new Error(traduzirErro(error.message))
  return data ?? []
}

/**
 * Envia o conteúdo ao Storage mostrando o progresso (RF16).
 * - Por que XMLHttpRequest e não `supabase.storage.upload()`? O método
 *   pronto da biblioteca não informa o progresso do envio. O XHR tem o
 *   evento `upload.onprogress`, que diz quantos bytes já subiram.
 * - Chamamos o MESMO endereço que a biblioteca usaria
 *   (`/storage/v1/object/<bucket>/<caminho>`), enviando o token do usuário
 *   logado. Assim as regras de acesso do Storage continuam valendo.
 * - Devolve uma Promise para podermos usar `await` normalmente.
 */
function enviarAoStorage(
  caminho: string,
  arquivo: Blob,
  token: string,
  aoProgredir?: (porcentagem: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    // Cada pedaço do caminho é codificado para aceitar espaços etc. com segurança.
    const caminhoUrl = caminho.split("/").map(encodeURIComponent).join("/")
    xhr.open("POST", `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${caminhoUrl}`)
    xhr.setRequestHeader("Authorization", `Bearer ${token}`)
    xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY ?? "")
    xhr.setRequestHeader("x-upsert", "false")
    xhr.setRequestHeader(
      "Content-Type",
      arquivo.type || "application/octet-stream"
    )

    xhr.upload.onprogress = (evento) => {
      if (evento.lengthComputable && aoProgredir) {
        aoProgredir(Math.round((evento.loaded / evento.total) * 100))
      }
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let mensagem = `Falha no envio (código ${xhr.status})`
      try {
        mensagem = JSON.parse(xhr.responseText).message ?? mensagem
      } catch {
        /* resposta não era JSON; mantém a mensagem genérica */
      }
      reject(new Error(traduzirErro(mensagem)))
    }
    xhr.onerror = () => reject(new Error("Sem conexão com o servidor."))
    xhr.send(arquivo)
  })
}

/**
 * Envia UM arquivo completo: Storage + registro no banco (RF04, RF05, RF06, RF10).
 *
 * Passo a passo:
 * 1. Confere o limite de 50 MB (RNF07) antes de gastar internet.
 * 2. Monta o caminho `<id do usuário>/<uuid>-<nome seguro>`.
 *    - A primeira pasta = id do dono: é isso que a regra do Storage confere.
 *    - O uuid evita que dois arquivos com o mesmo nome se sobrescrevam.
 * 3. Sobe o conteúdo (com progresso).
 * 4. Grava o registro com `expira_em` = agora + minutos escolhidos (RF10).
 * 5. Se o passo 4 falhar, apaga o conteúdo do passo 3 para não deixar um
 *    arquivo "órfão" ocupando espaço no Storage.
 */
export async function enviarArquivo(
  arquivo: File,
  minutos: number,
  aoProgredir?: (porcentagem: number) => void
): Promise<Arquivo> {
  if (arquivo.size > TAMANHO_MAXIMO) {
    throw new Error(`"${arquivo.name}" passa do limite de 50 MB.`)
  }

  const { data: sessao } = await supabase.auth.getSession()
  const usuario = sessao.session?.user
  const token = sessao.session?.access_token
  if (!usuario || !token) throw new Error("Sessão expirada. Entre novamente.")

  const caminho = `${usuario.id}/${crypto.randomUUID()}-${nomeSeguro(arquivo.name)}`
  await enviarAoStorage(caminho, arquivo, token, aoProgredir)

  const agora = new Date()
  const { data, error } = await supabase
    .from("arquivos")
    .insert({
      dono: usuario.id,
      nome: arquivo.name,
      tipo: arquivo.type || "application/octet-stream",
      tamanho: arquivo.size,
      enviado_em: agora.toISOString(),
      expira_em: calcularExpiracao(agora, minutos).toISOString(),
      caminho,
    })
    .select()
    .single()

  if (error) {
    await supabase.storage.from(BUCKET).remove([caminho])
    throw new Error(traduzirErro(error.message))
  }
  return data
}

/**
 * Caixa de texto rápida (RF20): envia um trecho ou link sem o usuário
 * precisar criar um arquivo.
 * - Por baixo, o texto vira um `.txt` e segue o MESMO caminho de um arquivo
 *   comum. Vantagem: herda download, expiração, limpeza automática e
 *   sincronização entre aparelhos sem nenhum código extra no back-end.
 */
export async function enviarTexto(texto: string, minutos: number) {
  const agora = new Date()
  const carimbo = agora
    .toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
    .replace(/[/:]/g, "-")
    .replace(",", "")
  const arquivo = new File([texto], `Texto rápido ${carimbo}.txt`, {
    type: "text/plain",
  })
  return enviarArquivo(arquivo, minutos)
}

/**
 * Gera um link temporário e assinado para um arquivo do bucket privado.
 * - Bucket privado = ninguém abre o arquivo pela URL pública. Para baixar,
 *   pedimos ao Supabase um link que vale por poucos segundos.
 * - Com `download`, o navegador salva o arquivo com o nome original em vez
 *   de tentar abri-lo.
 */
export async function gerarLink(
  arquivo: Arquivo,
  opcoes: { download?: boolean; segundos?: number } = {}
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(arquivo.caminho, opcoes.segundos ?? 60, {
      download: opcoes.download ? arquivo.nome : undefined,
    })
  if (error || !data) throw new Error(traduzirErro(error?.message ?? ""))
  return data.signedUrl
}

/**
 * Baixa um ou vários arquivos (RF08).
 * - Cria um link `<a>` invisível e "clica" nele: é o jeito padrão de
 *   iniciar um download pelo JavaScript.
 * - Entre um arquivo e outro espera um pouco, porque alguns navegadores
 *   bloqueiam vários downloads disparados no mesmo instante.
 */
export async function baixarArquivos(arquivos: Arquivo[]) {
  for (const [i, arquivo] of arquivos.entries()) {
    const url = await gerarLink(arquivo, { download: true })
    const link = document.createElement("a")
    link.href = url
    link.download = arquivo.nome
    document.body.appendChild(link)
    link.click()
    link.remove()
    if (i < arquivos.length - 1) await new Promise((r) => setTimeout(r, 400))
  }
}

/**
 * Apaga um ou vários arquivos (RF09).
 * - ORDEM IMPORTA: primeiro o conteúdo no Storage, depois o registro no
 *   banco. Se apagássemos só a linha, o arquivo ficaria órfão no Storage
 *   (o mesmo cuidado que a rotina de limpeza tem no servidor).
 * - Faz tudo em lote: uma chamada para o Storage e uma para o banco.
 */
export async function apagarArquivos(arquivos: Arquivo[]) {
  if (arquivos.length === 0) return
  const { error: erroStorage } = await supabase.storage
    .from(BUCKET)
    .remove(arquivos.map((a) => a.caminho))
  if (erroStorage) throw new Error(traduzirErro(erroStorage.message))

  const { error } = await supabase
    .from("arquivos")
    .delete()
    .in(
      "id",
      arquivos.map((a) => a.id)
    )
  if (error) throw new Error(traduzirErro(error.message))
}

/**
 * Lê o conteúdo de um arquivo de texto para a pré-visualização.
 * - Usado no painel de detalhes para mostrar notas do "Texto rápido".
 * - Limita a 100 KB para não travar a tela com textos enormes.
 */
export async function lerTexto(arquivo: Arquivo): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .download(arquivo.caminho)
  if (error || !data) throw new Error(traduzirErro(error?.message ?? ""))
  return (await data.slice(0, 100 * 1024).text()).toString()
}

/**
 * Traduz as mensagens de erro mais comuns do Supabase para português (RF14).
 * - O usuário final não precisa ver "new row violates row-level security".
 */
export function traduzirErro(mensagem: string): string {
  const m = mensagem.toLowerCase()
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos."
  if (m.includes("email not confirmed")) return "E-mail ainda não confirmado."
  if (m.includes("for security purposes") || m.includes("rate limit"))
    return "Muitos pedidos seguidos. Espere um pouco e tente de novo."
  if (m.includes("should be different from the old password"))
    return "A senha nova precisa ser diferente da atual."
  if (m.includes("password should be at least"))
    return "A senha precisa ter pelo menos 6 caracteres."
  if (m.includes("auth session missing"))
    return "Link inválido ou vencido. Peça um novo em \"Esqueci minha senha\"."
  if (m.includes("row-level security") || m.includes("unauthorized"))
    return "Sem permissão para esta ação. Entre novamente."
  if (m.includes("payload too large") || m.includes("exceeded the maximum"))
    return "Arquivo grande demais (limite de 50 MB)."
  if (m.includes("bucket not found"))
    return "Bucket de arquivos não encontrado no Supabase."
  if (m.includes("failed to fetch") || m.includes("network"))
    return "Sem conexão com o servidor."
  return mensagem || "Algo deu errado. Tente novamente."
}
