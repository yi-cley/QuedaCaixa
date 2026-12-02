/**
 * Detalhes de um arquivo — Área C quando um arquivo da lista é escolhido.
 *
 * Tópicos:
 * - Mostra todas as informações do registro (nome, tipo, tamanho, envio,
 *   vencimento e contagem regressiva) e os botões Baixar (RF08) e Apagar (RF09).
 * - Pré-visualização:
 *   • imagens → pede um link assinado (o bucket é privado) e mostra a imagem;
 *   • textos (inclusive o "Texto rápido", RF20) → baixa o conteúdo e mostra,
 *     com botão de copiar. Se o texto for um link, aparece "Abrir link".
 * - O useEffect roda de novo sempre que `arquivo.id` muda, e a variável
 *   `ativo` descarta respostas antigas se o usuário trocar de arquivo rápido
 *   (evita mostrar a imagem do arquivo anterior).
 */
import * as React from "react"
import { CopyIcon, DownloadIcon, ExternalLinkIcon, Trash2Icon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { EtiquetaArquivo } from "@/components/arquivos/etiqueta-arquivo"
import { TempoRestante } from "@/components/arquivos/tempo-restante"
import { gerarLink, lerTexto } from "@/lib/arquivos"
import { formatarData, formatarTamanho } from "@/lib/formatar"
import type { Arquivo } from "@/lib/tipos"

type Props = {
  arquivo: Arquivo
  agora: number
  aoBaixar: () => void
  aoApagar: () => void
  aoFechar: () => void
}

type Previa =
  | { tipo: "nenhuma" }
  | { tipo: "carregando" }
  | { tipo: "imagem"; url: string }
  | { tipo: "texto"; conteudo: string }

export function DetalhesArquivo({ arquivo, agora, aoBaixar, aoApagar, aoFechar }: Props) {
  const ehImagem = arquivo.tipo.startsWith("image/")
  const ehTexto = arquivo.tipo.startsWith("text/") && arquivo.tamanho <= 1024 * 1024

  // A página monta este componente com `key={arquivo.id}`: trocar de arquivo
  // cria um componente novo, então o estado inicial já nasce certo.
  const [previa, setPrevia] = React.useState<Previa>(
    ehImagem || ehTexto ? { tipo: "carregando" } : { tipo: "nenhuma" }
  )

  React.useEffect(() => {
    if (!ehImagem && !ehTexto) return
    let ativo = true
    const pedido = ehImagem
      ? gerarLink(arquivo, { segundos: 300 }).then((url) => ({ tipo: "imagem", url }) as const)
      : lerTexto(arquivo).then((conteudo) => ({ tipo: "texto", conteudo }) as const)
    pedido
      .then((p) => ativo && setPrevia(p))
      .catch(() => ativo && setPrevia({ tipo: "nenhuma" }))
    return () => {
      ativo = false
    }
  }, [arquivo, ehImagem, ehTexto])

  /** Copia o texto para a área de transferência (útil para links e trechos). */
  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      toast.success("Texto copiado.")
    } catch {
      toast.error("Não foi possível copiar.")
    }
  }

  const textoEhLink = previa.tipo === "texto" && /^https?:\/\/\S+$/.test(previa.conteudo.trim())

  return (
    <article className="flex w-full max-w-xl flex-1 flex-col gap-6 py-2">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <EtiquetaArquivo nome={arquivo.nome} tamanho="grande" />
          <div className="min-w-0">
            <h2 className="font-heading text-xl break-words">{arquivo.nome}</h2>
            <p className="text-sm text-muted-foreground">{formatarTamanho(arquivo.tamanho)}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={aoFechar} aria-label="Fechar detalhes">
          <XIcon />
        </Button>
      </div>

      <TempoRestante enviadoEm={arquivo.enviado_em} expiraEm={arquivo.expira_em} agora={agora} />

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Tipo</dt>
        <dd className="truncate">{arquivo.tipo}</dd>
        <dt className="text-muted-foreground">Enviado em</dt>
        <dd>{formatarData(arquivo.enviado_em)}</dd>
        <dt className="text-muted-foreground">Expira em</dt>
        <dd>{formatarData(arquivo.expira_em)}</dd>
      </dl>

      {previa.tipo === "carregando" && <Skeleton className="h-40 w-full" />}
      {previa.tipo === "imagem" && (
        <img
          src={previa.url}
          alt={`Pré-visualização de ${arquivo.nome}`}
          className="max-h-72 w-full rounded-lg border bg-white object-contain"
        />
      )}
      {previa.tipo === "texto" && (
        <div className="space-y-2">
          <pre className="max-h-60 overflow-auto rounded-lg border bg-secondary p-3 font-sans text-sm whitespace-pre-wrap break-words">
            {previa.conteudo}
          </pre>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => copiar(previa.conteudo)}>
              <CopyIcon /> Copiar texto
            </Button>
            {textoEhLink && (
              <Button
                variant="outline"
                size="sm"
                render={<a href={previa.conteudo.trim()} target="_blank" rel="noreferrer" />}
                nativeButton={false}
              >
                <ExternalLinkIcon /> Abrir link
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-wrap gap-2">
        <Button size="lg" onClick={aoBaixar}>
          <DownloadIcon /> Baixar
        </Button>
        <Button size="lg" variant="destructive" onClick={aoApagar}>
          <Trash2Icon /> Apagar
        </Button>
      </div>
    </article>
  )
}
