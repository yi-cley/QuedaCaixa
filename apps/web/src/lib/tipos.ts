/**
 * Tipos (TypeScript) que espelham as tabelas do banco.
 *
 * Tópicos:
 * - Por que existem: o TypeScript avisa no editor se escrevermos um campo
 *   errado (ex.: `arquivo.nmoe`), antes mesmo de rodar o site.
 * - Os nomes dos campos são IGUAIS aos nomes das colunas no Postgres
 *   (snake_case), para não precisar converter nada.
 */

/** Uma linha da tabela `public.arquivos` (registro de um arquivo enviado). */
export type Arquivo = {
  /** Identificador único (uuid gerado pelo banco). */
  id: string
  /** Id do usuário dono (auth.users.id). As regras RLS usam este campo. */
  dono: string
  /** Nome original do arquivo, como o usuário enviou. */
  nome: string
  /** Tipo MIME, ex.: "image/png". Usado para escolher o ícone. */
  tipo: string
  /** Tamanho em bytes. */
  tamanho: number
  /** Data/hora do envio (ISO 8601, definida pelo servidor). */
  enviado_em: string
  /** Data/hora em que o arquivo vence (RF10). */
  expira_em: string
  /** Caminho do arquivo dentro do bucket no Storage: "<dono>/<uuid>-<nome>". */
  caminho: string
}

/** Uma linha da tabela `public.configuracoes` (uma por usuário). */
export type Configuracao = {
  dono: string
  /** Tempo padrão de expiração, em minutos (RF13). */
  tempo_padrao_minutos: number
}

/** Estado de um envio em andamento, mostrado na fila com barra de progresso (RF16). */
export type EnvioEmAndamento = {
  /** Id temporário, só no navegador. */
  id: string
  nome: string
  tamanho: number
  /** Porcentagem de 0 a 100. */
  progresso: number
  status: "enviando" | "concluido" | "erro"
}
