# Como guardar as respostas da confirmação de fotos — Lise Cozinha

Guia simples para o Lucas. A página é `confirmacao-fotos.html` — **arquivo único**,
que funciona tanto sozinha (mandada como arquivo no WhatsApp) quanto publicada
junto com o site, no mesmo endereço (ex.: `seusite.pages.dev/confirmacao-fotos.html`).

## O caminho facinho (recomendado — funciona hoje, zero configuração)

### 1) Suba o zip no GitHub, como já está no LEIA-ME.md
1. No GitHub, abra o repositório do site e clique em **Add file > Upload files**.
2. Envie **TODOS os arquivos do zip** (inclusive a pasta `img/` e o arquivo novo
   `confirmacao-fotos.html`).
3. Espere cerca de 1 minuto (Cloudflare) e abra o site. Ctrl + F5 para ignorar
   a versão guardada.

> Não precisa subir nada a mais: a página de confirmação já vai dentro do
> mesmo zip/site. Não precisa instalar nada, nem criar login para a Lise.

### 2) Mande o link para a Lise no WhatsApp
Copie o endereço do site e acrescente `/confirmacao-fotos.html` no final.
Exemplo: se o site é `lisecozinha.pages.dev`, o link é
`lisecozinha.pages.dev/confirmacao-fotos.html`.

Mande algo assim:

> Oi, Lise! Abre esse link no celular e confirma as fotos do cardápio pra
> gente, por favor: `lisecozinha.pages.dev/confirmacao-fotos.html`
> É só tocar em Sim / Não / Não sei em cada prato. No final, toca em
> “Enviar respostas” que chega pra mim no WhatsApp.

**Alternativa sem publicar:** dá para mandar o arquivo `confirmacao-fotos.html`
sozinho no WhatsApp como **Documento** (anexo > Documento). A Lise abre o
arquivo no iPhone (Safari ou app Arquivos) e as fotos aparecem — elas já
estão dentro do arquivo, não dependem de nenhuma pasta.

### 3) Ela abre, confirma e envia — e as respostas voltam para você
- A Lise abre o link no iPhone (Safari), escreve o nome dela e toca nos
  botões grandes (mín. 52 px) em cada prato: **Sim, está certa** / **Não,
  está errada** / **Não sei**. Se tocar em “Não”, aparece um campo para
  escolher qual é o prato certo.
- O progresso fica salvo no celular dela automaticamente — ela pode fechar
  e voltar depois sem perder nada.
- Para os pratos sem foto (01, 10, 15, 30 e tilápia), há um botão
  **Adicionar foto**: no iPhone abre “Tirar foto / Biblioteca de fotos”.
  Ela pode fotografar na hora ou escolher da galeria. A foto é comprimida
  no celular antes de guardar.
- No final ela toca em **Enviar respostas**: abre o compartilhamento do
  celular (no iPhone, a tela de compartilhar). Ela escolhe o **WhatsApp** e
  depois escolhe **o Lucas** na lista de conversas — o resumo pronto, curto
  e legível, vai como mensagem dela na conversa de vocês, por exemplo:
  `CERTO: 12, 04… / TROCAR: 24 -> 23… / FOTOS NOVAS: 01…`
  (A página NÃO manda sozinha para um número fixo: ela mostra a tela de
  compartilhar e a Lise escolhe para quem enviar. Se o compartilhamento
  não aparecer, abre o WhatsApp sem contato definido e ela escolhe o Lucas.)
- **As fotos novas vão junto:** o resumo de texto do WhatsApp **não
  carrega as imagens**, mas logo depois dele aparece sozinha uma tela
  "Só faltam as fotos!", com um botão só — **"Enviar as fotos no
  WhatsApp"**. Ela toca e as fotos chegam no mesmo chat, na mesma ordem
  da lista "FOTOS NOVAS" do resumo. Se o celular não deixar compartilhar
  as fotos, aparece o plano B: cada foto com "Salvar no celular", e ela
  manda as fotos no chat do jeito normal. O botão **Baixar respostas
  (.json)** continua lá, só como reserva — com ele você vê tudo:
  respostas + fotos embutidas.

### 4) O que você faz quando a resposta chegar
1. Abra o `.json` (ou leia o resumo do WhatsApp).
2. Para cada prato confirmado, tire o código do objeto `ATENCAO` em
   `index.html` e em `cardapio.html` — o selo some sozinho.
3. Para cada troca, ajuste o mapa `IMG` para a foto certa (ou troque a
   foto em `img/prato-<código>.jpg`).
4. Reconstrua o zip e suba de novo no GitHub (passo 1).

---

## O caminho com banco de dados (opcional, para depois)

**Você não precisa disto para funcionar.** O WhatsApp + JSON acima já
resolve. O banco só serve para as respostas ficarem guardadas no Supabase
e aparecerem no sistema, sem depender de você colar a resposta no chat.

Se quiser ativar depois, são 2 passos:

### Passo A — Rodar o SQL no Supabase
Abra o **SQL Editor** do Supabase, cole o trecho abaixo e clique em **Run**.
Ele cria a tabela `confirmacoes_fotos`, as permissões (no mesmo padrão da
tabela `respostas` do `schema.sql`: qualquer visitante pode **enviar**, só
quem está logada pode **ler/alterar/apagar**) e a função
`web_enviar_confirmacao` (no mesmo padrão de `web_criar_pedido`).
Também cria o bucket de fotos `fotos-confirmacao`. Pode rodar quantas
vezes quiser: nada é apagado.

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

### Passo B — Ativar na página
1. Abra o arquivo `confirmacao-fotos.html` e, no começo do `<script>`,
   preencha as duas constantes (hoje vazias):
   - `SUPABASE_URL` — copie de `config.js` (`window.SUPABASE_URL`).
   - `SUPABASE_ANON_KEY` — copie de `config.js` (`window.SUPABASE_KEY`,
     a chave *publishable*, feita para ficar no site).
2. Suba o arquivo atualizado no GitHub novamente (passo 1 do caminho facinho).

Pronto. A partir daí, quando a Lise tocar em **Enviar respostas**, a página
tenta primeiro salvar no banco (e mandar as fotos novas para o bucket
`fotos-confirmacao`) e **depois** abre o WhatsApp com o resumo, como antes.

### E se o Supabase falhar?
Nada trava: a página tem tempo limite de 20 segundos para o banco e, se
der qualquer erro (sem internet, SQL não rodado, chave errada), ela ignora
o banco e segue normalmente para o **WhatsApp + JSON**. O envio por
WhatsApp continua funcionando mesmo sem o SQL rodado — o banco é só um
extra, nunca um bloqueio.

---

## Resumo rápido

| | WhatsApp + JSON (hoje) | + Supabase (depois) |
|---|---|---|
| Configuração | nenhuma | rodar 1 SQL + preencher 2 constantes |
| Resposta chega por | WhatsApp (resumo) + arquivo `.json` | também no banco `confirmacoes_fotos` |
| Fotos novas | no `.json` + mandar no chat | também no bucket `fotos-confirmacao` |
| Se falhar | — | cai para WhatsApp + JSON, nunca trava |
