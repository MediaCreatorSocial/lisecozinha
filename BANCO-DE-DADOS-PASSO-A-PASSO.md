# Banco de dados — passo a passo bem simples — Lise Cozinha

Escrito para o Lucas, sem palavra difícil. Se alguma parte parecer "chinês",
pode pular: **a Parte A já resolve tudo hoje, sem banco de dados.**

---

## Parte A — O jeito que já funciona hoje (sem banco, recomendado)

É assim que a confirmação funciona agora, sem você precisar fazer nada
no banco de dados:

1. Você manda a página **`confirmacao-simples.html`** para a Lise no WhatsApp
   como **Documento** (anexo > Documento). Ela abre no iPhone e responde
   uma foto por vez, tocando em SIM ou NÃO.
2. Nos pratos que ainda não têm foto (01, 10, 15, 30 e tilápia), não tem
   botão de foto nenhuma: aparece só um aviso e o botão **"Entendi,
   próxima"**. A página é **só confirmação** — ela não manda foto por lá.
3. No final ela toca em **"Enviar para o Lucas no WhatsApp"**. Como o seu
   número já está na página, abre **direto a conversa com você** no
   WhatsApp, com o resumo pronto. Ela só confirma o envio.
4. O resumo chega para você como uma **mensagem dela na conversa de
   vocês no WhatsApp**, num texto curto e codificado. Por exemplo:

   ```
   LISE COZINHA — CONFIRMAÇÃO DE FOTOS (Lise)

   ENVIAR FOTOS DE: 01, 10, 15, 30, tilápia

   APENAS PARA CONFIRMAÇÃO (S=sim, N=não, ?=não sei/sem foto):
   01?, 04S, 05S, 10?, 12S, 13S, 14N→06, 15?, 16S, 17S, 20S, 23?, 24S, 25S, 27S, 28S, 29?, 30?, N2S, N4S, N5?, N7S, N8?, N9S, N10?, N11S, N13S

   DÚVIDAS: D1S D2N D3S D4? D5=17

   FORA DO CARDÁPIO: MACARRÃO S, PARMEGIANA N
   ```

   Como ler: cada prato tem uma letra — **S** = a foto está certa,
   **N** = está errada, **?** = não sei / sem foto. Quando está errada e
   ela disse qual prato é, vem assim: **14N→06** (o 14 não é o 14, é o 06).
   Nas dúvidas, **D5=17** quer dizer que ela escolheu o 17.
5. As **fotos** dos pratos 01, 10, 15, 30 e da tilápia ela manda **direto
   na conversa do WhatsApp**, do jeito normal que ela já manda foto.
   A lista "ENVIAR FOTOS DE:" no começo da mensagem é o lembrete do
   que falta chegar. **Confira que as 5 fotos chegaram** — a página não
   controla mais isso, então se alguma faltar, é só pedir para ela
   mandar no chat.
6. Quando chegar, você **cola a resposta dela aqui no chat com o Muse**
   e pede para tirar os selos confirmados e corrigir os trocados. Pronto.

**Onde aparece a resposta?** Só no seu WhatsApp, na conversa com ela.
Não aparece em nenhum painel, nenhum sistema e nenhum banco de dados.
É de propósito: simples e sem nada para configurar.

### Já está mais fácil para ela (feito em 2026-12-08)

Você já me passou **o SEU número de WhatsApp** e ele já está na página:
o botão "Enviar" abre **direto a conversa com você** — ela nem precisa
escolher o contato na lista. O lugar é no começo do código da página
`confirmacao-simples.html`, na linha `const DESTINO_LUCAS = '...'`
(já preenchida com o seu número).

---

## Parte B — Colocar no banco de dados (opcional, só quando você quiser)

**Você NÃO precisa fazer isto para a confirmação funcionar.** A Parte A
já resolve. O banco só serve para as respostas ficarem guardadas no
Supabase, sem depender da mensagem do WhatsApp.

**Atenção, para não confundir:** hoje **não existe nada** no banco sobre
essas confirmações — a tabela ainda não foi criada e a função também não.
Isso foi verificado e é normal: é exatamente o que os passos abaixo criam.

**Importante 2:** o banco funciona com a página **`confirmacao-fotos.html`**
(a versão anterior, que já tem o código do banco dentro dela). A página
nova e simples, `confirmacao-simples.html`, foi feita de propósito **sem**
nada de banco, para a Lise não se confundir — ela só manda pelo WhatsApp.
Se depois você quiser a página simples **também** salvando no banco,
é só me pedir que eu coloco.

### Passo 1 — Abrir o Supabase

1. Abra o navegador e entre em **supabase.com**.
2. Faça login com a mesma conta que foi usada para criar o projeto
   da Lise Cozinha.
3. Na tela inicial, clique no projeto da Lise Cozinha
   (é o mesmo projeto que já guarda os clientes e os pedidos do site).

### Passo 2 — Abrir o editor de SQL

1. No menu da esquerda, clique em **SQL Editor**
   (o ícone parece uma folha com `>_` ou diz "SQL").
2. Clique em **New query** (nova consulta). Vai abrir uma folha em branco.

### Passo 3 — Colar o texto abaixo e clicar em Run

Copie TODO o bloco abaixo, cole na folha em branco e clique no botão
**Run** (fica no canto inferior direito, ou aperte Ctrl+Enter).

```sql
-- Confirmações de fotos da Lise Cozinha (OPCIONAL — a página funciona sem isto)
create table if not exists public.confirmacoes_fotos (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  quem text check (char_length(quem) <= 120),
  prato_codigo text check (char_length(prato_codigo) <= 10),
  foto_arquivo text check (char_length(foto_arquivo) <= 300),
  resposta text check (resposta in ('sim','nao','nao_sei','outro')),
  prato_correto text check (char_length(prato_correto) <= 10),
  observacao text check (char_length(observacao) <= 400),
  dados jsonb not null default '{}'::jsonb,
  visto boolean not null default false
);
alter table public.confirmacoes_fotos enable row level security;
drop policy if exists "qualquer um envia" on public.confirmacoes_fotos;
create policy "qualquer um envia" on public.confirmacoes_fotos
  for insert to anon, authenticated with check (visto = false);
drop policy if exists "logadas leem" on public.confirmacoes_fotos;
create policy "logadas leem" on public.confirmacoes_fotos
  for select to authenticated using (true);
drop policy if exists "logadas atualizam" on public.confirmacoes_fotos;
create policy "logadas atualizam" on public.confirmacoes_fotos
  for update to authenticated using (true) with check (true);
drop policy if exists "logadas apagam" on public.confirmacoes_fotos;
create policy "logadas apagam" on public.confirmacoes_fotos
  for delete to authenticated using (true);

-- Função que a página chama (mesmo padrão de web_criar_pedido).
-- Recebe o questionário inteiro em p_dados e grava uma linha por resposta.
create or replace function public.web_enviar_confirmacao(p_quem text, p_dados jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_n int := 0; r jsonb;
begin
  if not public.web_limita('confirmacao', 20) then
    return jsonb_build_object('ok', false, 'erro', 'limite');
  end if;
  for r in select * from jsonb_array_elements(coalesce(p_dados -> 'pratos', '[]'::jsonb)) loop
    insert into public.confirmacoes_fotos (quem, prato_codigo, resposta, prato_correto, observacao, dados)
    values (nullif(trim(coalesce(p_quem, '')), ''), r ->> 'cod', r ->> 'resposta',
            nullif(r ->> 'correto', ''), nullif(r ->> 'obs', ''), p_dados);
    v_n := v_n + 1;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_dados -> 'duvidas', '[]'::jsonb)) loop
    insert into public.confirmacoes_fotos (quem, prato_codigo, resposta, prato_correto, dados)
    values (nullif(trim(coalesce(p_quem, '')), ''), r ->> 'id', r ->> 'resposta',
            nullif(r ->> 'correto', ''), p_dados);
    v_n := v_n + 1;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_dados -> 'fotos', '[]'::jsonb)) loop
    insert into public.confirmacoes_fotos (quem, prato_codigo, foto_arquivo, resposta, dados)
    values (nullif(trim(coalesce(p_quem, '')), ''), r ->> 'slot',
            coalesce((p_dados -> 'fotos_paths') ->> (r ->> 'slot'), ''), 'outro', p_dados);
    v_n := v_n + 1;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_dados -> 'fora', '[]'::jsonb)) loop
    insert into public.confirmacoes_fotos (quem, prato_codigo, resposta, dados)
    values (nullif(trim(coalesce(p_quem, '')), ''), r ->> 'id', r ->> 'entra', p_dados);
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'linhas', v_n);
end $$;
grant execute on function public.web_enviar_confirmacao(text, jsonb) to anon, authenticated;

-- Bucket para as fotos novas (só usado se o Supabase estiver ativado na página)
insert into storage.buckets (id, name, public)
values ('fotos-confirmacao', 'fotos-confirmacao', false)
on conflict (id) do nothing;
drop policy if exists "qualquer um envia foto" on storage.objects;
create policy "qualquer um envia foto" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'fotos-confirmacao');
drop policy if exists "logadas veem fotos" on storage.objects;
create policy "logadas veem fotos" on storage.objects
  for select to authenticated using (bucket_id = 'fotos-confirmacao');
drop policy if exists "logadas apagam fotos" on storage.objects;
create policy "logadas apagam fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos-confirmacao');

-- Atualização em tempo real (opcional, mesmo padrão do schema.sql)
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'confirmacoes_fotos') then
    execute 'alter publication supabase_realtime add table public.confirmacoes_fotos';
  end if;
end $$;
```

### Passo 4 — Ver se deu certo

Se der certo, aparece uma mensagem de **"Success. No rows returned"**
ou algo parecido, sem nenhuma linha vermelha.

**Se der erro:** não mexe em mais nada. Copia a mensagem de erro
inteira (o texto em vermelho) e me manda aqui no chat.

Pode rodar esse texto quantas vezes quiser: ele não apaga nada
e não dá erro se já existir.

### Passo 5 — Onde ver as respostas depois

Depois que a Lise responder (usando a página `confirmacao-fotos.html`
com o banco ativado):

1. No Supabase, no menu da esquerda, clique em **Table Editor**
   (o ícone parece uma tabelinha).
2. Clique na tabela **`confirmacoes_fotos`**. Cada linha é uma resposta:
   - `quem` = quem respondeu (a Lise);
   - `prato_codigo` = o código do prato (01, 12, N7...);
   - `resposta` = `sim`, `nao` ou `nao_sei`;
   - `prato_correto` = quando ela disse NÃO, qual prato ela escolheu;
   - `visto` = se você já olhou aquela resposta (começa em `false`).
3. Para ver as **fotos novas** que ela mandou: no menu da esquerda,
   clique em **Storage** e depois no balde (bucket)
   **`fotos-confirmacao`**. As fotos ficam lá dentro.

### Passo 6 — Ativar na página (só depois do Passo 4)

1. Abra o arquivo **`confirmacao-fotos.html`** e, no começo do código,
   preencha as duas linhas que hoje estão vazias:
   - `SUPABASE_URL` — copie de `config.js` (a linha `window.SUPABASE_URL`).
   - `SUPABASE_ANON_KEY` — copie de `config.js` (a linha
     `window.SUPABASE_KEY`, a chave *publishable*, feita para ficar no site).
2. Suba o arquivo atualizado no GitHub de novo, como no `LEIA-ME.md`.

Pronto. A partir daí, quando a Lise tocar em **Enviar respostas**,
a página tenta primeiro salvar no banco (e mandar as fotos novas para
o balde `fotos-confirmacao`) e **depois** abre o WhatsApp com o resumo,
como antes.

### E se o banco falhar?

Nada trava: a página espera no máximo 20 segundos pelo banco e, se der
qualquer erro (sem internet, SQL não rodado, chave errada), ela ignora
o banco e segue normalmente para o **WhatsApp**. O envio por WhatsApp
continua funcionando mesmo sem o SQL rodado — o banco é só um extra,
nunca um bloqueio.

---

## Resumo rápido

| | WhatsApp (hoje) | + Banco de dados (depois) |
|---|---|---|
| Precisa configurar algo? | Não | Sim, os passos da Parte B |
| A resposta chega por | WhatsApp (resumo codificado) | Também na tabela `confirmacoes_fotos` |
| As fotos novas ficam | No chat do WhatsApp, mandadas por ela do jeito normal | Também no balde `fotos-confirmacao` |
| Se falhar | — | Cai para WhatsApp, nunca trava |
