# Configuração externa: Supabase + Vercel

O front-end do QuedaCaixa já está pronto em `apps/web`. Para ele funcionar de verdade, falta montar o back-end no **Supabase** e publicar o site na **Vercel**. Este guia mostra cada passo, na ordem, com o código pronto para copiar e colar.

**Tempo estimado:** 30 a 45 minutos.
**Custo:** zero. Os dois serviços têm plano gratuito.

| Parte | O que você vai criar | Requisitos atendidos |
| --- | --- | --- |
| 1. Projeto Supabase | O projeto e as chaves | RNF04 |
| 2. Banco de dados | Tabelas, gatilho, regras de acesso (RLS) e Realtime | RF07, RF10, RF13, RF21, RNF08 |
| 3. Storage | Bucket privado e regras de acesso | RF04 a RF09, RNF07, RNF08 |
| 4. Auth | A conta do dono e o bloqueio de cadastro público | RF01, escopo |
| 5. Limpeza automática | Edge Function chamada a cada minuto pelo pg_cron | RF12 |
| 6. Rodar localmente | O arquivo `.env.local` | RNF04 |
| 7. Vercel | A publicação do site | Publicação, RF21 |
| 8. Testes finais | O roteiro dos critérios de aceite | Todos |

---

## 1. Criar o projeto no Supabase

1. Entre em <https://supabase.com> e crie uma conta (pode entrar com o GitHub).
2. Clique em **New project**.
   - **Name:** `quedacaixa`
   - **Database Password:** gere uma senha forte e **guarde-a** (não é usada no site, mas pode ser útil depois).
   - **Region:** `South America (São Paulo)`, que fica mais perto e responde mais rápido.
3. Espere uns 2 minutos até o projeto ficar pronto.
4. Abra **Project Settings → API** (ou o botão **Connect** no topo) e anote:
   - **Project URL**, algo como `https://abcdxyz.supabase.co`
   - **anon public key** (ou **publishable key**): é a chave **pública**

> ⚠️ **Nunca** use a chave `service_role` (ou `secret`) no front-end nem a coloque no GitHub. Ela ignora todas as regras de segurança. Ela só aparece aqui dentro do Supabase, na Edge Function da Parte 5.

---

## 2. Banco de dados: tabelas, regras e Realtime

Abra **SQL Editor → New query**, cole o script inteiro abaixo e clique em **Run**. Os comentários do script explicam cada parte.

```sql
-- =====================================================================
-- QuedaCaixa: estrutura do banco
-- =====================================================================

-- ---------- Tabela de arquivos (um registro por arquivo enviado) ----------
create table public.arquivos (
  id          uuid primary key default gen_random_uuid(),
  dono        uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  nome        text not null,
  tipo        text not null default 'application/octet-stream',
  tamanho     bigint not null check (tamanho between 0 and 52428800), -- 50 MB
  enviado_em  timestamptz not null default now(),
  expira_em   timestamptz not null,
  caminho     text not null unique  -- caminho do arquivo no Storage
);

-- Índices: deixam rápidas a listagem (por dono) e a limpeza (por vencimento).
create index arquivos_dono_enviado_idx on public.arquivos (dono, enviado_em desc);
create index arquivos_expira_idx on public.arquivos (expira_em);

-- ---------- Tabela de configurações (uma linha por usuário) ----------
create table public.configuracoes (
  dono                  uuid primary key default auth.uid()
                        references auth.users (id) on delete cascade,
  tempo_padrao_minutos  integer not null default 60
                        check (tempo_padrao_minutos between 1 and 10080) -- até 7 dias
);

-- ---------- Gatilho: horários sempre pelo relógio do SERVIDOR ----------
-- O front envia enviado_em e expira_em. Se o relógio do celular estiver
-- errado, a expiração sairia errada. O gatilho guarda só a DURAÇÃO pedida
-- e recalcula os dois horários com now() do servidor.
create or replace function public.ajustar_horarios_arquivo()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  duracao interval := new.expira_em - new.enviado_em;
begin
  if duracao is null or duracao <= interval '0' then
    duracao := interval '1 hour';
  elsif duracao > interval '7 days' then
    duracao := interval '7 days';
  end if;
  new.enviado_em := now();
  new.expira_em  := now() + duracao;
  return new;
end;
$$;

create trigger antes_de_inserir_arquivo
  before insert on public.arquivos
  for each row execute function public.ajustar_horarios_arquivo();

-- ---------- Regras de acesso (RLS): cada um só vê o que é seu ----------
alter table public.arquivos      enable row level security;
alter table public.configuracoes enable row level security;

create policy "arquivos: dono lê"
  on public.arquivos for select to authenticated
  using ((select auth.uid()) = dono);

create policy "arquivos: dono insere"
  on public.arquivos for insert to authenticated
  with check ((select auth.uid()) = dono);

create policy "arquivos: dono apaga"
  on public.arquivos for delete to authenticated
  using ((select auth.uid()) = dono);
-- (Sem política de UPDATE: o app nunca altera um arquivo depois de enviado.)

create policy "configuracoes: dono lê"
  on public.configuracoes for select to authenticated
  using ((select auth.uid()) = dono);

create policy "configuracoes: dono insere"
  on public.configuracoes for insert to authenticated
  with check ((select auth.uid()) = dono);

create policy "configuracoes: dono altera"
  on public.configuracoes for update to authenticated
  using ((select auth.uid()) = dono)
  with check ((select auth.uid()) = dono);

-- ---------- Permissões das tabelas (GRANT) ----------
-- Projetos novos do Supabase NÃO liberam sozinhos as tabelas criadas em
-- "public". Sem isto o app recebe "permission denied for table arquivos".
-- O GRANT abre a porta; o RLS acima continua decidindo QUAIS linhas cada um vê.
grant select, insert, delete         on public.arquivos      to authenticated;
grant select, insert, update         on public.configuracoes to authenticated;
grant all                            on public.arquivos      to service_role;  -- limpeza automática
grant all                            on public.configuracoes to service_role;

-- ---------- Realtime: avisar os aparelhos quando a lista muda (RF21) ----------
alter publication supabase_realtime add table public.arquivos;
```

**Como conferir:** em **Table Editor** devem aparecer `arquivos` e `configuracoes`, as duas com o selo **RLS enabled**. Em **Database → Publications → supabase_realtime**, a tabela `arquivos` deve estar marcada.

> 💡 **Por que RLS?** A chave do front é pública: qualquer pessoa pode abri-la no navegador. Quem impede um usuário de ler os arquivos de outro é o banco, com as políticas acima (RNF08). Sem RLS, a chave pública daria acesso a tudo.

---

## 3. Storage: bucket privado

Em uma **nova query** no SQL Editor, rode:

```sql
-- Bucket PRIVADO (public = false) com limite de 50 MB por arquivo.
insert into storage.buckets (id, name, public, file_size_limit)
values ('arquivos', 'arquivos', false, 52428800);

-- O front salva cada arquivo em "<id do usuário>/<uuid>-<nome>".
-- As regras conferem se a PRIMEIRA PASTA do caminho é o id de quem está logado.

create policy "storage: dono lê"
  on storage.objects for select to authenticated
  using (bucket_id = 'arquivos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "storage: dono envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'arquivos'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "storage: dono apaga"
  on storage.objects for delete to authenticated
  using (bucket_id = 'arquivos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);
```

**Como conferir:** em **Storage** deve aparecer o bucket `arquivos`, **sem** o selo "Public".

Confira também o limite global em **Storage → Settings → Global file size limit**. No plano gratuito ele já é 50 MB. Se estiver menor, aumente para 50 MB.

> O nome do bucket **precisa** ser `arquivos`, porque é o nome usado em `apps/web/src/lib/supabase.ts` (`BUCKET`).

---

## 4. Auth: criar a conta do dono

1. **Authentication → Users → Add user → Create new user**
   - Preencha e-mail e senha.
   - Marque **Auto Confirm User**, assim não é preciso confirmar por e-mail.
2. **Bloqueie o cadastro público** (fora do escopo do projeto):
   **Authentication → Sign In / Providers**, desligue **Allow new users to sign up** e salve.
3. *(Opcional)* Para testar o critério "os arquivos de um usuário não aparecem para outro", crie um **segundo usuário** do mesmo jeito.
4. Depois de publicar na Vercel (Parte 7), volte em **Authentication → URL Configuration** e coloque o endereço da Vercel em **Site URL**. O login por senha funciona sem isso, mas essa URL é usada em e-mails (como recuperação de senha).

### 4.1 "Esqueci minha senha"

O site já tem as telas `/esqueci-senha` (pede o link) e `/redefinir-senha` (cria a senha nova). No Supabase, falta só liberar o endereço para onde o link do e-mail leva:

1. **Authentication → URL Configuration → Redirect URLs → Add URL** e adicione:
   - `http://localhost:5173/redefinir-senha` (para testar localmente)
   - `https://SEU-SITE.vercel.app/redefinir-senha` (o endereço da Parte 7)
   - *(Opcional)* `https://*-SEU-USUARIO.vercel.app/redefinir-senha`, para os deploys de *Preview*

   Sem isso, o Supabase ignora o endereço pedido e manda para a **Site URL**. O app ainda percebe o evento de recuperação e leva para a tela certa, mas é melhor deixar configurado.
2. **Authentication → Emails → Templates → Reset Password**: o modelo padrão já funciona (usa `{{ .ConfirmationURL }}`). Se quiser, traduza o texto. Exemplo:

   ```html
   <h2>Criar senha nova no QuedaCaixa</h2>
   <p>Clique no link abaixo para criar uma senha nova:</p>
   <p><a href="{{ .ConfirmationURL }}">Criar senha nova</a></p>
   <p>Se você não pediu isto, ignore este e-mail.</p>
   ```
3. **Limites do e-mail padrão do Supabase** (sem SMTP próprio):
   - Só envia para e-mails de **membros da equipe** do projeto (**Organization → Team**). Se o e-mail do usuário não for de um membro, o pedido "dá certo" na tela, mas o e-mail nunca chega.
   - Envia poucos e-mails por hora. Se aparecer "Muitos pedidos seguidos", espere.
   - Para tirar esses limites, configure um SMTP próprio em **Project Settings → Authentication → SMTP Settings** (por exemplo Resend, Brevo ou o SMTP do Gmail com senha de app).
4. *(Opcional)* **Authentication → Providers → Email → Minimum password length**: o padrão é 6, o mesmo mínimo que a tela usa (`SENHA_MINIMA` em `apps/web/src/pages/redefinir-senha.tsx`). Se mudar um, mude o outro.

> 💡 O link de recuperação vale uma vez só e vence em 1 hora (ajustável em **Authentication → Providers → Email → Email OTP Expiration**).

---

## 5. Limpeza automática dos vencidos (RF12)

O site já esconde os arquivos vencidos enquanto está aberto. Para **apagá-los de verdade, mesmo com o site fechado**, montamos uma rotina no servidor:

```
pg_cron (a cada 1 min) ──HTTP──▶ Edge Function "limpar-expirados"
                                   1. busca registros com expira_em <= agora
                                   2. apaga os arquivos no Storage (API)
                                   3. apaga os registros no banco
```

> **Por que não apagar só a linha do banco com SQL?** Apagar o registro não remove o arquivo do Storage, que ficaria órfão ocupando espaço. Só a API do Storage apaga o conteúdo, e por isso usamos uma Edge Function.

### 5.1 Criar um segredo para proteger a função

Invente uma senha longa e aleatória, por exemplo gerada em <https://1password.com/password-generator> (40 caracteres, sem símbolos). Ela será chamada de **SEGREDO_LIMPEZA** daqui em diante.

Em **Edge Functions → Secrets** (ou **Project Settings → Edge Functions**), adicione:

| Name | Value |
| --- | --- |
| `LIMPEZA_SEGREDO` | o seu SEGREDO_LIMPEZA |

### 5.2 Criar a Edge Function

**Opção A, pelo painel (mais simples):** **Edge Functions → Deploy a new function → Via Editor**. Dê o nome `limpar-expirados`, apague o código de exemplo, cole o código abaixo e clique em **Deploy**.

**Opção B, pela CLI:** salve o código em `supabase/functions/limpar-expirados/index.ts` e rode
`npx supabase functions deploy limpar-expirados --no-verify-jwt --project-ref SEU_REF`.

```ts
// Edge Function: limpar-expirados
// Apaga do Storage e do banco todos os arquivos vencidos.
// Roda no servidor do Supabase (Deno), chamada pelo pg_cron a cada minuto.
import { createClient } from "npm:@supabase/supabase-js@2"

Deno.serve(async (req) => {
  // 1) Só aceita chamadas com o segredo certo (quem chama é o pg_cron).
  const segredo = Deno.env.get("LIMPEZA_SEGREDO")
  if (!segredo || req.headers.get("x-limpeza-segredo") !== segredo) {
    return new Response("Não autorizado", { status: 401 })
  }

  // 2) Cliente com a chave service_role: ignora a RLS, porque precisa ver os
  //    arquivos de TODOS os usuários. Esta chave existe só aqui, no servidor.
  //    SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm prontas nas Edge Functions.
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  )

  // 3) Busca os vencidos (em lotes de até 500 por execução).
  const { data: vencidos, error } = await supabase
    .from("arquivos")
    .select("id, caminho")
    .lte("expira_em", new Date().toISOString())
    .limit(500)

  if (error) return Response.json({ erro: error.message }, { status: 500 })
  if (!vencidos || vencidos.length === 0) return Response.json({ apagados: 0 })

  // 4) PRIMEIRO apaga o conteúdo no Storage...
  const { error: erroStorage } = await supabase.storage
    .from("arquivos")
    .remove(vencidos.map((a) => a.caminho))
  if (erroStorage) return Response.json({ erro: erroStorage.message }, { status: 500 })

  // 5) ...DEPOIS o registro no banco. Os aparelhos abertos recebem o aviso
  //    pelo Realtime e atualizam a lista sozinhos.
  const { error: erroBanco } = await supabase
    .from("arquivos")
    .delete()
    .in("id", vencidos.map((a) => a.id))
  if (erroBanco) return Response.json({ erro: erroBanco.message }, { status: 500 })

  return Response.json({ apagados: vencidos.length })
})
```

### 5.3 Desligar a verificação de JWT da função

Em **Edge Functions → limpar-expirados → Details/Settings**, **desligue "Enforce JWT Verification"** (Verify JWT) e salve. Na CLI, isso é o `--no-verify-jwt`.

*Por quê?* Quem chama a função é o próprio banco, não um usuário logado. A proteção fica a cargo do `x-limpeza-segredo`.

### 5.4 Agendar com pg_cron

1. **Database → Extensions:** ative **pg_cron** e **pg_net**.
2. No **SQL Editor**, rode o script abaixo **trocando os dois valores** (`SEU-PROJETO` e `SEGREDO_LIMPEZA`):

```sql
-- Guarda URL e segredo no Vault (cofre criptografado do Supabase),
-- para não deixá-los escritos no comando agendado.
select vault.create_secret('https://yeifqdspkerocwqfnqlq.supabase.co', 'url_projeto');
select vault.create_secret('yeifqdspkerocwqfnqlq', 'segredo_limpeza');

-- Agenda a chamada da função a cada minuto ("* * * * *").
-- A cada 1 minuto é o que permite o teste "arquivo de 1 min some".
select cron.schedule(
  'limpar-arquivos-expirados',
  '* * * * *',
  $$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'url_projeto')
               || '/functions/v1/limpar-expirados',
    headers := jsonb_build_object(
                 'Content-Type', 'application/json',
                 'x-limpeza-segredo',
                 (select decrypted_secret from vault.decrypted_secrets where name = 'segredo_limpeza')
               ),
    body    := '{}'::jsonb
  );
  $$
);
```

**Como conferir:**
- `select * from cron.job;` mostra o job `limpar-arquivos-expirados`.
- Depois de 1 a 2 minutos, `select * from cron.job_run_details order by start_time desc limit 5;` deve mostrar `succeeded`.
- `select status_code, content from net._http_response order by created desc limit 5;` deve mostrar `200` e `{"apagados":0}` (ou mais).
- Em **Edge Functions → limpar-expirados → Logs** aparecem as chamadas.

*Para parar a rotina:* `select cron.unschedule('limpar-arquivos-expirados');`

---

## 6. Rodar localmente

Na pasta do projeto (`QuedaCaixa`):

```bash
# 1. Copie o modelo de variáveis de ambiente
cp apps/web/.env.example apps/web/.env.local     # no PowerShell: copy apps\web\.env.example apps\web\.env.local

# 2. Edite apps/web/.env.local com a Project URL e a chave anon da Parte 1

# 3. Instale e rode
npm install
npm run dev
```

Abra <http://localhost:5173> e entre com o usuário da Parte 4.

> O `.env.local` está no `.gitignore` e **não** vai para o GitHub. Cada pessoa da equipe cria o seu.

---

## 7. Publicar na Vercel

1. Garanta que o código está no GitHub (`git push`).
2. Entre em <https://vercel.com> com a conta do GitHub, clique em **Add New → Project** e importe o repositório `QuedaCaixa`.
3. Na tela de configuração:

   | Campo | Valor |
   | --- | --- |
   | **Root Directory** | `apps/web` (clique em *Edit* e selecione a pasta) |
   | **Framework Preset** | `Vite` (detectado sozinho) |
   | **Build Command** | deixe o padrão (`npm run build`) |
   | **Output Directory** | deixe o padrão (`dist`) |
   | **Install Command** | deixe o padrão. A Vercel detecta o monorepo (npm workspaces) e instala a partir da raiz |

4. Em **Environment Variables**, adicione (para *Production* e *Preview*):

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | a Project URL |
   | `VITE_SUPABASE_ANON_KEY` | a chave anon/publishable |

5. Clique em **Deploy**. Em 1 a 2 minutos você recebe um endereço como `https://quedacaixa.vercel.app`.
6. Volte à Parte 4, passo 4, e coloque esse endereço em **Site URL** no Supabase.

**Detalhes importantes:**
- **Variáveis `VITE_` entram no código na hora do build.** Se você mudar uma variável na Vercel, faça um **Redeploy** para ela valer.
- O arquivo `apps/web/vercel.json` já manda todas as rotas para o `index.html`. Sem ele, recarregar a página em `/configuracoes` daria erro 404, porque é o React Router (no navegador) que conhece essa rota, e não o servidor.
- A cada `git push` na branch principal, a Vercel publica a versão nova sozinha.

---

## 8. Roteiro de testes (critérios de aceite)

| # | Teste | Resultado esperado |
| --- | --- | --- |
| 1 | Abrir o site sem login e digitar `/` ou `/configuracoes` | Volta para `/login` |
| 2 | Entrar, enviar 2+ arquivos de tipos diferentes (arrastando e pelo botão) | Barra de progresso, aviso de sucesso, itens na lista |
| 3 | Baixar e apagar um arquivo | O download começa; após confirmar, o item some |
| 4 | Enviar um arquivo de mais de 50 MB | Aviso de "arquivo grande demais", nada é enviado |
| 5 | Enviar pelo computador e abrir no celular (mesma conta) | O arquivo aparece no celular e pode ser baixado |
| 6 | Com os dois aparelhos abertos, enviar em um | O outro atualiza a lista sozinho (Realtime) |
| 7 | Em "Expira em", escolher **1 minuto (teste)** e enviar | A contagem chega a zero e o item some da tela |
| 8 | Depois do teste 7, olhar **Storage → arquivos** no Supabase | Em até ~1 minuto o arquivo some também do Storage |
| 9 | Mudar o tempo padrão nas Configurações e enviar outro arquivo | O novo arquivo vence no novo tempo; os antigos não mudam |
| 10 | Entrar com o 2º usuário | Não vê nenhum arquivo do 1º |
| 11 | Usar no celular | Lista na gaveta (botão com o número de arquivos), tudo clicável |
| 12 | `npm run dev` | Sobe sem erros |
| 13 | No Login, clicar em **Esqueci minha senha** e enviar o e-mail do dono | Tela "Confira seu e-mail"; o e-mail chega em até ~1 minuto |
| 14 | Abrir o link do e-mail, digitar a senha nova duas vezes e salvar | Aviso "Senha nova salva!" e entra direto nos arquivos |
| 15 | Sair e entrar com a senha nova; depois abrir o mesmo link de novo | O login funciona; o link antigo mostra "Link inválido ou vencido" |

---

## Problemas comuns

| Sintoma | Causa provável e solução |
| --- | --- |
| Aviso amarelo "Supabase não configurado" no Login | Falta o `apps/web/.env.local` (local) ou as variáveis na Vercel. Depois de criar, reinicie o `npm run dev` ou faça Redeploy |
| "E-mail ou senha incorretos" | Confira o usuário em Authentication → Users e se ele foi criado com **Auto Confirm** |
| "Sem permissão para esta ação" | Falta alguma política RLS (Partes 2 e 3). Rode os scripts de novo e confira os nomes |
| "permission denied for table arquivos" (ou `configuracoes`) | Faltam os `grant` da seção 2. Rode só o bloco "Permissões das tabelas (GRANT)" |
| "Bucket de arquivos não encontrado" | O bucket não se chama exatamente `arquivos` |
| A lista não atualiza sozinha no outro aparelho | Falta o `alter publication supabase_realtime add table public.arquivos;`. Como plano B, a lista também recarrega ao voltar para a aba |
| Arquivo some da tela, mas continua no Storage | A rotina da Parte 5 não está rodando. Veja `cron.job_run_details`, `net._http_response` e os Logs da função. Um `401` indica segredo diferente entre o Vault e o Secret da função |
| Na Vercel, recarregar `/configuracoes` dá 404 | Confira se o `vercel.json` está dentro de `apps/web` e se o Root Directory é `apps/web` |
| Build na Vercel falha na instalação | Confira se o Root Directory é `apps/web` e se o `package-lock.json` da raiz foi para o GitHub. Se o erro citar a versão do npm, remova o campo `packageManager` do `package.json` da raiz |
