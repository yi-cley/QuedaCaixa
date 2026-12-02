# QuedaCaixa

**QuedaCaixa** é um site pessoal para **enviar e baixar arquivos entre os seus aparelhos** (computador ↔ celular), com **armazenamento temporário**: cada arquivo some sozinho depois de um tempo configurado.

Você entra com e-mail e senha, arrasta arquivos para a tela e eles aparecem em qualquer outro aparelho logado na mesma conta. Uma contagem regressiva mostra quanto tempo falta para cada um sumir.

O projeto também é um **trabalho de faculdade sobre frameworks**. Por isso o código é todo comentado: cada arquivo começa com um bloco que explica *o que ele faz* e *por que foi feito assim*.

> 📘 Para configurar o back-end (Supabase) e publicar o site (Vercel), siga o guia **[CONFIGURACAO-SUPABASE-VERCEL.md](CONFIGURACAO-SUPABASE-VERCEL.md)**.

---

## Sumário

1. [Como o sistema funciona](#1-como-o-sistema-funciona)
2. [Tecnologias e por que cada uma](#2-tecnologias-e-por-que-cada-uma)
3. [Como rodar o projeto](#3-como-rodar-o-projeto)
4. [Estrutura de pastas](#4-estrutura-de-pastas)
5. [As telas](#5-as-telas)
6. [Os fluxos principais, passo a passo](#6-os-fluxos-principais-passo-a-passo)
7. [Dados e regra de expiração](#7-dados-e-regra-de-expiração)
8. [Segurança](#8-segurança)
9. [Onde cada requisito foi atendido](#9-onde-cada-requisito-foi-atendido)
10. [Conceitos de React usados (glossário)](#10-conceitos-de-react-usados-glossário)
11. [Scripts disponíveis](#11-scripts-disponíveis)
12. [Evoluções futuras](#12-evoluções-futuras)

---

## 1. Como o sistema funciona

O sistema tem duas metades: o **front-end** (o site que roda no navegador) e o **back-end** (o Supabase, que guarda usuários, registros e arquivos).

```
┌──────────────── Navegador (computador ou celular) ────────────────┐
│                                                                   │
│   React + Vite + Tailwind + shadcn/ui + react-router + dropzone   │
│   (o site, publicado na Vercel)                                   │
│                                                                   │
└──────┬──────────────┬───────────────┬───────────────┬─────────────┘
       │ login        │ registros     │ conteúdo      │ avisos ao vivo
       ▼              ▼               ▼               ▼
┌──────────────────────────── Supabase ─────────────────────────────┐
│  Auth            Postgres           Storage          Realtime     │
│  (e-mail/senha)  tabelas arquivos   bucket privado   "a tabela    │
│                  e configuracoes    "arquivos"       mudou!"      │
│                  + regras RLS       + regras                      │
│                                                                   │
│  pg_cron ──(a cada 1 min)──▶ Edge Function "limpar-expirados"     │
│                              apaga vencidos do Storage e do banco │
└───────────────────────────────────────────────────────────────────┘
```

Cada arquivo existe em **dois lugares**:

1. o **conteúdo** (os bytes) fica no **Storage**, em um bucket privado;
2. o **registro** (nome, tamanho, data de envio, data de vencimento, caminho) fica numa **tabela do Postgres**.

O site fala com os dois, e a rotina de limpeza apaga dos dois.

---

## 2. Tecnologias e por que cada uma

| Tecnologia | Papel | Por que foi escolhida |
| --- | --- | --- |
| **React** | Constrói a interface em componentes | Cada parte da tela (item da lista, barra superior, diálogo) é um componente reaproveitável. Quando o estado muda (chega um arquivo novo, o contador anda), o React atualiza só o necessário |
| **Vite** | Servidor de desenvolvimento e compilador | Abre o projeto em menos de 1 s e atualiza a tela na hora ao salvar (HMR). No `build`, gera arquivos pequenos e otimizados para publicar |
| **TypeScript** | JavaScript com tipos | Avisa erros no editor antes de rodar: um campo escrito errado (`arquivo.nmoe`) ou uma função chamada com o tipo errado. Os tipos em `lib/tipos.ts` espelham as tabelas do banco |
| **Tailwind CSS** | Estilos por classes utilitárias | O estilo fica junto do JSX (`className="flex gap-4 rounded-lg"`), sem arquivos CSS separados para manter. As cores do tema são variáveis, o que facilita o tema escuro |
| **shadcn/ui** | Componentes visuais (Button, Card, Dialog, Select, Sheet...) | Os componentes são **copiados** para o projeto (`packages/ui/src/components`), então podemos lê-los e alterá-los. Já vêm acessíveis: foco, teclado e leitores de tela (RNF03). Este template usa a variação construída sobre o **Base UI** |
| **react-router-dom** | Navegação entre telas e proteção de rotas | Troca de tela sem recarregar a página (SPA). Permite a `RotaProtegida`, que manda para o Login quem não entrou |
| **react-dropzone** | Área de arrastar e soltar | Cuida de toda a parte difícil de arrastar e soltar (eventos do navegador, várias formas de soltar, validação de tamanho) e também abre o seletor de arquivos do aparelho |
| **Supabase** | Back-end pronto | Entrega login (Auth), banco Postgres, armazenamento (Storage), avisos em tempo real (Realtime) e funções no servidor (Edge Functions), sem precisarmos escrever e hospedar um servidor próprio |
| **Vercel** | Publicação do site | Publica a cada `git push`, com HTTPS e um endereço acessível de qualquer aparelho |

**Bibliotecas de apoio:**

| Biblioteca | Para quê |
| --- | --- |
| `@supabase/supabase-js` | Cliente oficial para falar com o Supabase pelo JavaScript |
| `sonner` | Avisos de sucesso e de erro (os "toasts") (RF14) |
| `lucide-react` | Ícones (clipe, lixeira, download...) |
| `qrcode.react` | QR code para abrir o site no celular (RF19) |
| `@fontsource/*` | Fontes do mockup (IBM Plex Sans e Special Elite) instaladas dentro do projeto |
| `turbo` | Roda os comandos do monorepo (`npm run dev` na raiz chama o `dev` do app) |

> **Por que monorepo?** O template do shadcn (`init -t vite`) gera duas partes: `apps/web` (o site) e `packages/ui` (os componentes visuais). Separar facilita reaproveitar os componentes em outro app no futuro.

---

## 3. Como rodar o projeto

**Pré-requisitos:** Node.js LTS (20.19 ou mais novo), npm e Git, além do projeto Supabase já configurado ([guia](CONFIGURACAO-SUPABASE-VERCEL.md)).

```bash
# 1. Baixe o código
git clone https://github.com/yi-cley/QuedaCaixa.git
cd QuedaCaixa

# 2. Instale as dependências (de todo o monorepo)
npm install

# 3. Crie o arquivo de variáveis de ambiente e preencha com as chaves do Supabase
cp apps/web/.env.example apps/web/.env.local
#    (PowerShell: copy apps\web\.env.example apps\web\.env.local)

# 4. Rode
npm run dev
```

Abra <http://localhost:5173>.

O arquivo `apps/web/.env.local` precisa de duas linhas:

```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

> Sem esse arquivo, a tela de Login mostra um aviso amarelo explicando o que falta.

---

## 4. Estrutura de pastas

O código fica organizado por **função** (RNF05):

```
QuedaCaixa/
├── apps/web/                       ← O SITE
│   ├── index.html                  página base onde o React é montado
│   ├── vercel.json                 faz as rotas funcionarem na Vercel
│   ├── .env.example                modelo das variáveis de ambiente
│   ├── public/favicon.svg          ícone da aba
│   └── src/
│       ├── main.tsx                ponto de entrada: provedores (rotas, tema, login, avisos)
│       ├── App.tsx                 mapa de rotas
│       │
│       ├── pages/                  UMA PASTA POR TELA
│       │   ├── login.tsx           /login
│       │   ├── arquivos.tsx        /  (tela principal, organiza as áreas A–D)
│       │   ├── configuracoes.tsx   /configuracoes
│       │   └── nao-encontrada.tsx  404
│       │
│       ├── components/             PEÇAS DA INTERFACE
│       │   ├── arquivos/           peças da tela Arquivos
│       │   │   ├── barra-superior.tsx        Área A
│       │   │   ├── area-envio.tsx            Área C (vazia)
│       │   │   ├── detalhes-arquivo.tsx      Área C (arquivo aberto)
│       │   │   ├── lista-arquivos.tsx        Área D
│       │   │   ├── item-arquivo.tsx          item da lista
│       │   │   ├── etiqueta-arquivo.tsx      "folhinha" com a extensão
│       │   │   ├── tempo-restante.tsx        contagem regressiva + barra
│       │   │   ├── fila-envio.tsx            progresso dos envios
│       │   │   ├── dialogo-apagar.tsx        confirmação
│       │   │   └── dialogo-texto-rapido.tsx  caixa de texto rápida
│       │   ├── menu-conta.tsx      Área B
│       │   ├── dialogo-qrcode.tsx  QR code
│       │   ├── seletor-tempo.tsx   select de tempo (reaproveitado)
│       │   ├── rota-protegida.tsx  porteiro das telas internas
│       │   ├── marca.tsx           logo
│       │   └── theme-provider.tsx  tema claro/escuro (veio do template)
│       │
│       ├── contexts/
│       │   └── auth-context.tsx    "quem está logado", para o app todo
│       │
│       ├── hooks/                  LÓGICA REAPROVEITÁVEL COM ESTADO
│       │   ├── use-arquivos.ts     lista + Realtime
│       │   ├── use-tempo-padrao.ts configuração do usuário
│       │   └── use-agora.ts        relógio que anda a cada segundo
│       │
│       └── lib/                    FUNÇÕES SEM INTERFACE
│           ├── supabase.ts         cliente único do Supabase
│           ├── arquivos.ts         enviar, listar, baixar, apagar
│           ├── configuracoes.ts    ler e salvar o tempo padrão
│           ├── expiracao.ts        opções e regra de vencimento
│           ├── formatar.ts         tamanho, datas, contagem regressiva
│           └── tipos.ts            tipos TypeScript das tabelas
│
├── packages/ui/                    ← COMPONENTES DO shadcn/ui
│   └── src/
│       ├── components/             button, card, dialog, select, sheet...
│       └── styles/globals.css      TEMA: cores do mockup, fontes, modo escuro
│
├── CONFIGURACAO-SUPABASE-VERCEL.md ← guia do back-end e da publicação
└── package.json                    scripts da raiz (turbo)
```

**A regra de ouro da organização:**
- `pages/` **decidem** (guardam o estado da tela e chamam os serviços);
- `components/` **mostram** (recebem dados por *props* e avisam eventos);
- `lib/` **conversam com o back-end** e fazem contas;
- `hooks/` **juntam estado e efeitos** que mais de uma tela usa.

---

## 5. As telas

| Tela | Rota | Quem acessa | O que tem |
| --- | --- | --- | --- |
| **Login** | `/login` | Todos | Card centralizado com e-mail, senha e Entrar |
| **Arquivos** | `/` | Só logado | Áreas A, B, C e D (abaixo) |
| **Configurações** | `/configuracoes` | Só logado | Escolha do tempo padrão e Salvar |

### Áreas da tela Arquivos

```
┌──────────────────────────── A ─────────────────────────────┐ ┌─B─┐
│ 📎 QuedaCaixa  [🔍 Buscar por nome]  [+ Enviar]  (Expira 1 h) │ │ U │
└────────────────────────────────────────────────────────────┘ └───┘
┌──────────── mesa ──────────────────────────────────────────────────┐
│ ┌──── D ──────┐ ┌──────────────────── C ──────────────────────────┐ │
│ │ Meus arqu. 4│ │                                                 │ │
│ │ ┌─────────┐ │ │                ┌───────┐                        │ │
│ │ │PDF nome │ │ │                │   +   │                        │ │
│ │ │vence em │ │ │                └───────┘                        │ │
│ │ │00:47:12 │ │ │        Arraste arquivos para cá                 │ │
│ │ └─────────┘ │ │    ou clique para escolher no aparelho          │ │
│ │ ...         │ │                                                 │ │
│ └─────────────┘ └─────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

| Área | Componente | O que faz |
| --- | --- | --- |
| **A** | `barra-superior.tsx` | **Sem seleção:** nome do app, busca, Enviar arquivos e o post-it com o tempo padrão (leva às Configurações). **Com seleção:** quantidade, cancelar, Baixar e Apagar |
| **B** | `menu-conta.tsx` | Círculo com a inicial. Abre e-mail, Configurações, QR code, tema e Sair |
| **C** | `area-envio.tsx` / `detalhes-arquivo.tsx` | Área de soltar com o "+" no centro. Com um arquivo escolhido, mostra os detalhes, a pré-visualização e os botões |
| **D** | `lista-arquivos.tsx` | Só aparece quando há arquivos. Cada item mostra a folhinha com a extensão, o nome, o tamanho e o tempo restante. **No celular** vira uma gaveta (Sheet), aberta pelo botão com o número de arquivos |

**Visual (RNF01):** segue o mockup de "mesa de papelaria": papel creme pautado, cartões presos com clipe, tinta azul-marinho como cor de destaque, post-it amarelo e fonte de máquina de escrever nos títulos e relógios. Os arquivos do mockup eram só exemplos; a lista real vem do banco. As cores ficam em `packages/ui/src/styles/globals.css`, e o tema escuro (RF17) redefine as mesmas variáveis.

---

## 6. Os fluxos principais, passo a passo

### 6.1 Login (RF01–RF03)

1. A pessoa preenche e-mail e senha em `pages/login.tsx`.
2. `entrar()` (em `contexts/auth-context.tsx`) chama `supabase.auth.signInWithPassword`.
3. O Supabase confere a senha e devolve uma **sessão** (um token), que fica salva no navegador.
4. O `onAuthStateChange` avisa o contexto, e todo o app passa a "saber" que há alguém logado.
5. A `RotaProtegida` libera `/` e `/configuracoes`. Sem sessão, ela redireciona para `/login`.
6. **Sair** chama `supabase.auth.signOut()`, que apaga o token.

### 6.2 Enviar arquivos (RF04–RF06, RF10, RF14–RF16)

1. A pessoa **arrasta** arquivos para qualquer lugar da página ou **clica** no "+"/"Enviar arquivos". Quem cuida disso é o `useDropzone` em `pages/arquivos.tsx`.
2. O react-dropzone **recusa** na hora arquivos acima de 50 MB e mostra um aviso (RNF07).
3. Para cada arquivo aceito, `enviarArquivo()` (em `lib/arquivos.ts`):
   1. monta o caminho `"<id do usuário>/<uuid>-<nome-seguro>"`;
   2. sobe o conteúdo para o Storage com **XMLHttpRequest**, que informa o **progresso** (RF16). A biblioteca do Supabase não informa progresso;
   3. grava o registro na tabela com `expira_em = agora + tempo escolhido` (RF10);
   4. se a gravação falhar, apaga o conteúdo enviado, para não deixar lixo no Storage.
4. Um aviso de sucesso ou de erro aparece para cada arquivo (RF14).
5. O tempo usado é o do seletor **"Expira em"** da área C (RF15), que começa com o tempo padrão das Configurações.

### 6.3 Ver a lista em todos os aparelhos (RF07, RF21)

1. `useArquivos()` busca a lista no banco. A regra RLS devolve **só os arquivos do usuário logado**.
2. O hook assina o **Supabase Realtime**: quando qualquer aparelho envia ou apaga um arquivo (ou a rotina de limpeza apaga um vencido), o banco avisa e a lista é recarregada.
3. Plano B: ao voltar para a aba (por exemplo, ao desbloquear o celular), a lista também recarrega.

### 6.4 Baixar e apagar (RF08, RF09)

- **Baixar:** o bucket é **privado**, então não existe link público. `gerarLink()` pede ao Supabase um **link assinado** que vale por 60 segundos, e um `<a download>` invisível inicia o download com o nome original.
- **Apagar:** depois da confirmação, `apagarArquivos()` apaga **primeiro do Storage e depois do banco**. Se apagássemos só o registro, o arquivo ficaria órfão ocupando espaço.
- Dá para fazer as duas coisas com **vários arquivos de uma vez**, marcando as caixinhas na lista.

### 6.5 Expiração e contagem regressiva (RF10–RF12)

1. **Na tela:** `useAgora()` atualiza a hora a cada segundo. Cada item calcula `expira_em − agora` e mostra no formato `00:47:12`, com uma barrinha. Nos últimos 5 minutos, tudo fica na cor de alerta. Quando chega a zero, o item **some da lista na hora** (RF11).
2. **No servidor, mesmo com o site fechado (RF12):** a cada minuto, o `pg_cron` chama a Edge Function `limpar-expirados`, que apaga os vencidos do Storage e do banco. O Realtime avisa os aparelhos abertos.
3. **Relógio confiável:** um gatilho no banco recalcula `enviado_em` e `expira_em` com a hora **do servidor**. Assim, um celular com o relógio errado não estraga a expiração.

### 6.6 Extras (RF17–RF20)

| Recurso | Onde | Como funciona |
| --- | --- | --- |
| Tema claro/escuro (RF17) | Menu da conta | O `theme-provider.tsx` do template coloca a classe `dark` no `<html>`; as variáveis de cor mudam. Atalho: tecla **D** |
| Busca por nome (RF18) | Barra superior | Filtra a lista enquanto você digita, sem diferenciar maiúsculas |
| QR code (RF19) | Menu da conta → Abrir no celular | Mostra o endereço do site em QR code |
| Texto rápido (RF20) | Área C → Texto rápido | O texto vira um `.txt` por baixo, herdando download, expiração e sincronização. Nos detalhes aparecem o texto, o botão Copiar e, se for um link, o botão Abrir link |

---

## 7. Dados e regra de expiração

| Dado | Onde fica | Campos |
| --- | --- | --- |
| Usuário | Supabase Auth | e-mail, senha (criptografada pelo Supabase) |
| Arquivo (registro) | Tabela `arquivos` | `id`, `dono`, `nome`, `tipo`, `tamanho`, `enviado_em`, `expira_em`, `caminho` |
| Arquivo (conteúdo) | Storage, bucket privado `arquivos` | o arquivo em si, em `<dono>/<uuid>-<nome>` |
| Configuração | Tabela `configuracoes` | `dono`, `tempo_padrao_minutos` |

**Regras:**
- `expira_em = enviado_em + tempo escolhido`.
- Mudar o tempo padrão vale **só para os próximos envios**.
- As opções de tempo são 1 minuto (para teste), 15 minutos, 1 hora, 24 horas e 7 dias. A lista fica em `lib/expiracao.ts`.

---

## 8. Segurança

| Medida | Como funciona |
| --- | --- |
| **Chave pública no front** | O site só usa a chave `anon`/`publishable`, que é pública de propósito. A chave secreta (`service_role`) existe apenas dentro da Edge Function, no servidor (RNF08) |
| **RLS (Row Level Security)** | Regras no Postgres que filtram cada consulta: `auth.uid() = dono`. Mesmo que alguém altere o JavaScript no navegador, o banco não entrega dados de outra pessoa |
| **Regras do Storage** | Só é possível ler, enviar e apagar dentro da pasta com o próprio id |
| **Bucket privado + links assinados** | Os arquivos não têm URL pública; cada download usa um link que expira em segundos |
| **Variáveis de ambiente** | As chaves ficam no `.env.local` (ignorado pelo Git) e no painel da Vercel, nunca escritas no código |
| **Sem cadastro público** | A conta é criada pelo dono no painel do Supabase |

> A `RotaProtegida` é só a proteção **visual**. A proteção **real** dos dados é a RLS.

---

## 9. Onde cada requisito foi atendido

| ID | Requisito | Onde está |
| --- | --- | --- |
| RF01 | Login com Supabase Auth | `pages/login.tsx`, `contexts/auth-context.tsx` |
| RF02 | Telas internas só com login | `components/rota-protegida.tsx`, `App.tsx` |
| RF03 | Sair | `components/menu-conta.tsx` |
| RF04 | Arrastar e soltar | `pages/arquivos.tsx` (`useDropzone`) |
| RF05 | Botão de selecionar | `area-envio.tsx`, `barra-superior.tsx` (`open()`) |
| RF06 | Vários arquivos, qualquer tipo | `useDropzone({ multiple: true })` sem `accept` |
| RF07 | Lista com ícone, nome, tamanho, data, tempo | `lista-arquivos.tsx`, `item-arquivo.tsx`, `detalhes-arquivo.tsx` |
| RF08 | Baixar | `lib/arquivos.ts` → `baixarArquivos()` |
| RF09 | Apagar | `lib/arquivos.ts` → `apagarArquivos()`, `dialogo-apagar.tsx` |
| RF10 | Calcular expiração e gravar | `lib/expiracao.ts` → `calcularExpiracao()`, gatilho SQL |
| RF11 | Contagem regressiva | `hooks/use-agora.ts`, `tempo-restante.tsx` |
| RF12 | Limpeza automática no servidor | Edge Function + pg_cron ([guia](CONFIGURACAO-SUPABASE-VERCEL.md#5-limpeza-automática-dos-vencidos-rf12)) |
| RF13 | Configurar tempo padrão | `pages/configuracoes.tsx`, `lib/configuracoes.ts` |
| RF14 | Avisos de sucesso/erro | `sonner` em `main.tsx`; `traduzirErro()` em `lib/arquivos.ts` |
| RF15 | Tempo no momento do envio | `area-envio.tsx` (seletor "Expira em") |
| RF16 | Barra de progresso | `fila-envio.tsx`, `enviarAoStorage()` com XHR |
| RF17 | Tema claro e escuro | `menu-conta.tsx`, `theme-provider.tsx`, `globals.css` |
| RF18 | Busca por nome | `barra-superior.tsx`, filtro em `pages/arquivos.tsx` |
| RF19 | QR code | `dialogo-qrcode.tsx` |
| RF20 | Texto rápido | `dialogo-texto-rapido.tsx`, `enviarTexto()` |
| RF21 | Igual em todos os aparelhos | `hooks/use-arquivos.ts` (Realtime) |
| RNF01 | Visual simples, uma cor de destaque | `globals.css` (tema do mockup) |
| RNF02 | Responsivo | Classes `sm:`/`md:` do Tailwind; gaveta (Sheet) no celular |
| RNF03 | Acessível | Componentes shadcn/ui, `aria-label`, botões de verdade, foco visível |
| RNF04 | `npm run dev` | `package.json` (turbo) |
| RNF05 | Pastas por função | `pages/`, `components/`, `hooks/`, `lib/` |
| RNF06 | Motivo de cada biblioteca | Seção 2 deste README e comentários no código |
| RNF07 | Limite de 50 MB | `TAMANHO_MAXIMO` (`lib/supabase.ts`), `maxSize` no dropzone, `file_size_limit` no bucket |
| RNF08 | Cada um só vê o seu; sem chave secreta no front | RLS + regras do Storage; só a chave pública em `.env.local` |

---

## 10. Conceitos de React usados (glossário)

| Conceito | O que é | Exemplo no projeto |
| --- | --- | --- |
| **Componente** | Função que devolve JSX (o "HTML" do React) | `ItemArquivo`, `BarraSuperior` |
| **Props** | Dados que o componente pai passa ao filho | `<TempoRestante expiraEm={...} agora={agora} />` |
| **Estado (`useState`)** | Valor que, ao mudar, faz o componente desenhar de novo | `busca`, `selecionados`, `envios` em `pages/arquivos.tsx` |
| **Efeito (`useEffect`)** | Código que roda *depois* de desenhar, para falar com o "mundo de fora" (timers, rede, eventos) | o relógio em `use-agora.ts`, a assinatura do Realtime |
| **Função de limpeza** | O `return () => ...` de um efeito, que desfaz o que ele criou | `clearInterval`, `removeChannel` |
| **Hook personalizado** | Função `useAlgo` que junta estados e efeitos para reaproveitar | `useArquivos`, `useTempoPadrao`, `useAgora` |
| **Context** | Compartilhar um valor com toda a árvore sem passar props uma a uma | `AuthProvider` / `useAuth()` |
| **`useCallback` / `useMemo`** | Guardam a mesma função ou o mesmo objeto entre renders, para evitar trabalho repetido | `recarregar`, valor do `AuthContext` |
| **Valor derivado** | Algo calculado a partir do estado, em vez de guardado em outro estado | `visiveis` (lista filtrada pela busca e pelo vencimento) |
| **Componente controlado** | Campo de formulário cujo valor vem do estado | inputs do Login, o `SeletorTempo` |
| **`key`** | Identifica cada item de uma lista para o React | `key={arquivo.id}`. Em `DetalhesArquivo`, a `key` faz o componente "nascer de novo" ao trocar de arquivo |
| **SPA e rotas** | Uma única página HTML; o roteador troca o conteúdo conforme a URL | `App.tsx` com `<Routes>` |

---

## 11. Scripts disponíveis

Rode na **raiz** do projeto:

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sobe o site em modo de desenvolvimento (<http://localhost:5173>) |
| `npm run build` | Gera a versão de produção em `apps/web/dist` (é o que a Vercel roda) |
| `npm run lint` | Procura problemas no código (ESLint) |
| `npm run typecheck` | Confere os tipos do TypeScript |
| `npm run format` | Formata o código (Prettier) |

**Adicionar outro componente do shadcn/ui:**

```bash
npx shadcn@latest add nome-do-componente -c apps/web
```

O componente é criado em `packages/ui/src/components` e importado assim:

```tsx
import { Button } from "@workspace/ui/components/button"
```

---

## 12. Evoluções futuras

- Link de compartilhamento para cada arquivo, com prazo.
- Instalação como PWA (atalho na tela inicial do celular).
- Cadastro de mais usuários, se o site deixar de ser pessoal.
- Dividir o código em partes carregadas sob demanda (`React.lazy`), para o site abrir ainda mais rápido.
