/**
 * "Folhinha" com a extensão do arquivo — o ícone do tipo (RF07).
 *
 * Tópicos:
 * - Segue o mockup: um retângulo com borda azul e a extensão escrita
 *   embaixo ("PDF", "PNG", "ZIP"...).
 * - Por que extensão em vez de um desenho por tipo? Funciona com QUALQUER
 *   arquivo (RF06), mesmo tipos que não previmos, e é fácil de ler.
 * - `tamanho` permite reaproveitar o mesmo componente na lista (pequeno) e
 *   no painel de detalhes (grande).
 */
import { cn } from "@workspace/ui/lib/utils"
import { extensaoCurta } from "@/lib/formatar"

type Props = { nome: string; tamanho?: "pequeno" | "grande" }

export function EtiquetaArquivo({ nome, tamanho = "pequeno" }: Props) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex flex-none items-end justify-center rounded-[3px] border-[1.5px] border-primary bg-accent font-semibold tracking-wide text-primary",
        tamanho === "pequeno"
          ? "h-[46px] w-[38px] pb-1.5 text-[10px]"
          : "h-28 w-24 pb-3 text-base"
      )}
    >
      {extensaoCurta(nome)}
    </div>
  )
}
