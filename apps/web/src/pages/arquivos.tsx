/**
 * Tela Arquivos (rota "/") — a tela principal.
 *
 * Tópicos:
 * - É a "maestra": guarda o estado da tela (busca, seleção, arquivo aberto,
 *   envios em andamento) e distribui para as quatro áreas do esboço:
 *     A → <BarraSuperior />     B → <MenuConta />
 *     C → <AreaEnvio /> ou <DetalhesArquivo />
 *     D → <ListaArquivos /> (lateral no computador, gaveta no celular)
 * - Os componentes filhos só mostram coisas e avisam eventos ("clicaram em
 *   apagar"). As decisões ficam aqui. Esse padrão ("componentes de
 *   apresentação" + "componente container") deixa cada peça simples.
 * - Arrastar e soltar (RF04) cobre a página inteira via react-dropzone.
 */
import * as React from "react"
import { useDropzone, type FileRejection } from "react-dropzone"
import { toast } from "sonner"

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@workspace/ui/components/sheet"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import { AreaEnvio } from "@/components/arquivos/area-envio"
import { BarraSuperior } from "@/components/arquivos/barra-superior"
import { DetalhesArquivo } from "@/components/arquivos/detalhes-arquivo"
import { DialogoApagar } from "@/components/arquivos/dialogo-apagar"
import { DialogoTextoRapido } from "@/components/arquivos/dialogo-texto-rapido"
import { FilaEnvio } from "@/components/arquivos/fila-envio"
import { ListaArquivos } from "@/components/arquivos/lista-arquivos"
import { MenuConta } from "@/components/menu-conta"
import { useAuth } from "@/contexts/auth-context"
import { useAgora } from "@/hooks/use-agora"
import { useArquivos } from "@/hooks/use-arquivos"
import { useTempoPadrao } from "@/hooks/use-tempo-padrao"
import { apagarArquivos, baixarArquivos, enviarArquivo } from "@/lib/arquivos"
import { estaExpirado } from "@/lib/expiracao"
import { formatarTamanho } from "@/lib/formatar"
import { TAMANHO_MAXIMO } from "@/lib/supabase"
import type { Arquivo, EnvioEmAndamento } from "@/lib/tipos"

export function PaginaArquivos() {
  const { usuario } = useAuth()
  const { arquivos, carregando, erro, recarregar } = useArquivos(usuario?.id)
  const tempoPadrao = useTempoPadrao()
  const agora = useAgora()

  // ---- Estado da tela ----
  const [busca, setBusca] = React.useState("")
  const [selecionados, setSelecionados] = React.useState<Set<string>>(new Set())
  const [ativoId, setAtivoId] = React.useState<string | null>(null)
  const [envios, setEnvios] = React.useState<EnvioEmAndamento[]>([])
  const [gavetaAberta, setGavetaAberta] = React.useState(false)
  const [textoAberto, setTextoAberto] = React.useState(false)
  const [paraApagar, setParaApagar] = React.useState<Arquivo[] | null>(null)
  const [apagando, setApagando] = React.useState(false)
  // Tempo só para os próximos envios (RF15). null = "usar o padrão".
  const [tempoEscolhido, setTempoEscolhido] = React.useState<number | null>(null)
  const tempoEnvio = tempoEscolhido ?? tempoPadrao.minutos

  /**
   * Lista que aparece na tela (valores DERIVADOS, recalculados a cada render).
   * - Esconde os vencidos na hora certa (regra do documento), usando `agora`.
   * - Aplica a busca por nome sem diferenciar maiúsculas (RF18).
   * - Não guardamos isso em estado: derivar evita a lista "dessincronizar".
   */
  const naoVencidos = arquivos.filter((a) => !estaExpirado(a.expira_em, agora))
  const termo = busca.trim().toLowerCase()
  const visiveis = termo ? naoVencidos.filter((a) => a.nome.toLowerCase().includes(termo)) : naoVencidos
  const ativo = naoVencidos.find((a) => a.id === ativoId) ?? null
  const selecionadosVisiveis = naoVencidos.filter((a) => selecionados.has(a.id))

  // Avisa erro ao carregar a lista (RF14).
  React.useEffect(() => {
    if (erro) toast.error(`Não foi possível carregar os arquivos: ${erro}`)
  }, [erro])

  /**
   * Atualiza um item da fila de envio sem mexer nos outros.
   * - Usa a forma de função do setState (`atual => ...`) porque vários
   *   envios atualizam a fila ao mesmo tempo; assim nenhum sobrescreve o outro.
   */
  const atualizarEnvio = React.useCallback((id: string, dados: Partial<EnvioEmAndamento>) => {
    setEnvios((atual) => atual.map((e) => (e.id === id ? { ...e, ...dados } : e)))
  }, [])

  /**
   * Envia vários arquivos de uma vez (RF04, RF05, RF06, RF14, RF16).
   * - Coloca todos na fila e envia em paralelo (`Promise.allSettled` espera
   *   todos terminarem, mesmo que algum falhe).
   * - Cada arquivo tem seu próprio aviso de sucesso ou erro.
   * - No fim recarrega a lista e, depois de 2,5 s, limpa a fila da tela.
   */
  const enviarVarios = React.useCallback(
    async (lista: File[]) => {
      if (lista.length === 0) return
      const novos: EnvioEmAndamento[] = lista.map((f) => ({
        id: crypto.randomUUID(),
        nome: f.name,
        tamanho: f.size,
        progresso: 0,
        status: "enviando",
      }))
      setEnvios((atual) => [...atual, ...novos])

      const resultados = await Promise.allSettled(
        lista.map((arquivo, i) =>
          enviarArquivo(arquivo, tempoEnvio, (p) => atualizarEnvio(novos[i].id, { progresso: p }))
            .then(() => {
              atualizarEnvio(novos[i].id, { progresso: 100, status: "concluido" })
            })
            .catch((e: Error) => {
              atualizarEnvio(novos[i].id, { status: "erro" })
              toast.error(`Erro ao enviar "${arquivo.name}": ${e.message}`)
              throw e
            })
        )
      )

      const ok = resultados.filter((r) => r.status === "fulfilled").length
      if (ok > 0) toast.success(ok === 1 ? "Arquivo enviado." : `${ok} arquivos enviados.`)
      recarregar()

      const ids = new Set(novos.map((n) => n.id))
      setTimeout(() => setEnvios((atual) => atual.filter((e) => !ids.has(e.id))), 2500)
    },
    [tempoEnvio, atualizarEnvio, recarregar]
  )

  /**
   * Arquivos recusados pelo react-dropzone (ex.: acima de 50 MB — RNF07).
   * - O dropzone já confere o tamanho ANTES de enviar, poupando internet.
   */
  const aoRecusar = React.useCallback((recusados: FileRejection[]) => {
    for (const { file, errors } of recusados) {
      const grande = errors.some((e) => e.code === "file-too-large")
      toast.error(
        grande
          ? `"${file.name}" tem ${formatarTamanho(file.size)} e passa do limite de 50 MB.`
          : `"${file.name}" não pôde ser enviado.`
      )
    }
  }, [])

  /**
   * react-dropzone: transforma a página inteira em área de soltar (RF04).
   * - `noClick`: clicar em qualquer lugar NÃO abre o seletor (só o botão "+"
   *   e o "Enviar arquivos" abrem, chamando `open()` — RF05).
   * - `noKeyboard`: evita que a página toda vire um elemento focável.
   * - `maxSize`: recusa arquivos acima de 50 MB (RNF07).
   * - Sem `accept`: aceita qualquer tipo de arquivo (RF06).
   */
  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    onDrop: (aceitos) => enviarVarios(aceitos),
    onDropRejected: aoRecusar,
    noClick: true,
    noKeyboard: true,
    multiple: true,
    maxSize: TAMANHO_MAXIMO,
  })

  /** Marca ou desmarca um arquivo para ações em grupo. */
  function alternarSelecao(id: string, marcado: boolean) {
    setSelecionados((atual) => {
      const novo = new Set(atual)
      if (marcado) novo.add(id)
      else novo.delete(id)
      return novo
    })
  }

  /** Baixar (RF08) com aviso de erro (RF14). */
  async function baixar(lista: Arquivo[]) {
    try {
      await baixarArquivos(lista)
    } catch (e) {
      toast.error(`Erro ao baixar: ${(e as Error).message}`)
    }
  }

  /**
   * Apagar depois da confirmação (RF09, RF14).
   * - Limpa seleção e fecha os detalhes se o arquivo aberto foi apagado.
   */
  async function confirmarApagar() {
    if (!paraApagar) return
    setApagando(true)
    try {
      await apagarArquivos(paraApagar)
      toast.success(paraApagar.length === 1 ? "Arquivo apagado." : `${paraApagar.length} arquivos apagados.`)
      const ids = new Set(paraApagar.map((a) => a.id))
      setSelecionados((atual) => new Set([...atual].filter((id) => !ids.has(id))))
      if (ativoId && ids.has(ativoId)) setAtivoId(null)
      setParaApagar(null)
      recarregar()
    } catch (e) {
      toast.error(`Erro ao apagar: ${(e as Error).message}`)
    } finally {
      setApagando(false)
    }
  }

  const lista = (
    <ListaArquivos
      arquivos={visiveis}
      agora={agora}
      ativoId={ativoId}
      selecionados={selecionados}
      busca={busca}
      aoAbrir={(a) => {
        setAtivoId(a.id)
        setGavetaAberta(false)
      }}
      aoSelecionar={alternarSelecao}
      aoSelecionarTodos={(marcado) => setSelecionados(marcado ? new Set(visiveis.map((a) => a.id)) : new Set())}
    />
  )

  return (
    <div
      {...getRootProps()}
      className="mx-auto flex min-h-svh max-w-[1400px] flex-col gap-5 px-4 py-4 outline-none sm:px-8 sm:py-6"
    >
      {/* Input escondido que o react-dropzone usa para abrir o seletor do aparelho. */}
      <input {...getInputProps()} aria-label="Escolher arquivos" />

      {/* Áreas A e B */}
      <header className="flex items-center gap-3.5">
        <BarraSuperior
          busca={busca}
          aoBuscar={setBusca}
          aoEnviar={open}
          tempoPadrao={tempoPadrao.minutos}
          quantidadeSelecionada={selecionadosVisiveis.length}
          aoCancelarSelecao={() => setSelecionados(new Set())}
          aoBaixarSelecionados={() => baixar(selecionadosVisiveis)}
          aoApagarSelecionados={() => setParaApagar(selecionadosVisiveis)}
          totalArquivos={naoVencidos.length}
          aoAbrirGaveta={() => setGavetaAberta(true)}
        />
        <MenuConta />
      </header>

      {/* "Mesa" que segura a lista (D) e a área principal (C). */}
      <div className="flex min-h-[620px] flex-1 gap-5 rounded-[14px] border border-mesa-borda bg-mesa p-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] sm:p-[18px] dark:shadow-none">
        {/* Área D — só aparece quando há arquivos; escondida no celular. */}
        {carregando ? (
          <aside className="folha hidden w-[300px] flex-none flex-col gap-4 p-4 md:flex">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </aside>
        ) : (
          naoVencidos.length > 0 && (
            <aside
              aria-label="Lista de arquivos"
              className="folha hidden max-h-[calc(100svh-150px)] w-[300px] flex-none flex-col p-4 md:sticky md:top-6 md:flex lg:w-[320px]"
            >
              {lista}
            </aside>
          )
        )}

        {/* Área C */}
        <main
          className={cn(
            "flex min-w-0 flex-1 flex-col items-center rounded-[10px] border-2 border-dashed border-[#b9ad8f] bg-card p-5 transition-colors sm:p-8 dark:border-border",
            isDragActive && "border-primary bg-accent"
          )}
        >
          {ativo && !isDragActive ? (
            <DetalhesArquivo
              key={ativo.id}
              arquivo={ativo}
              agora={agora}
              aoBaixar={() => baixar([ativo])}
              aoApagar={() => setParaApagar([ativo])}
              aoFechar={() => setAtivoId(null)}
            />
          ) : (
            <AreaEnvio
              abrirSeletor={open}
              arrastando={isDragActive}
              tempoEnvio={tempoEnvio}
              aoMudarTempo={setTempoEscolhido}
              aoAbrirTexto={() => setTextoAberto(true)}
            />
          )}
          <FilaEnvio envios={envios} />
        </main>
      </div>

      {/* Área D no celular: gaveta (Sheet) aberta pelo botão da barra. */}
      <Sheet open={gavetaAberta} onOpenChange={(v) => setGavetaAberta(v)}>
        <SheetContent side="left" className="w-[88%] bg-card p-4">
          <SheetHeader className="sr-only">
            <SheetTitle>Lista de arquivos</SheetTitle>
            <SheetDescription>Toque em um arquivo para ver os detalhes.</SheetDescription>
          </SheetHeader>
          {lista}
        </SheetContent>
      </Sheet>

      <DialogoTextoRapido
        aberto={textoAberto}
        aoMudar={setTextoAberto}
        minutos={tempoEnvio}
        aoEnviado={recarregar}
      />
      <DialogoApagar
        arquivos={paraApagar}
        apagando={apagando}
        aoCancelar={() => setParaApagar(null)}
        aoConfirmar={confirmarApagar}
      />
    </div>
  )
}
