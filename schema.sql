-- Lise Cozinha: cole TUDO isto no Supabase (SQL Editor) e clique em Run.
-- Pode rodar quantas vezes quiser: nada é apagado e nada dá erro se já existir.

-- 1) Dados do sistema
create table if not exists public.kv (
  key text primary key,
  value jsonb not null,
  by text,
  updated_at timestamptz not null default now()
);
alter table public.kv enable row level security;
drop policy if exists "usuarias logadas" on public.kv;
create policy "usuarias logadas" on public.kv for all to authenticated using (true) with check (true);

-- 2) Respostas do questionário de preferências (o cliente envia sem login; só as usuárias logadas leem)
create table if not exists public.respostas (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  nome text not null check (char_length(nome) between 1 and 120),
  tel text check (char_length(tel) <= 40),
  dados jsonb not null check (pg_column_size(dados) < 20000),
  resumo text not null check (char_length(resumo) < 6000),
  visto boolean not null default false
);
alter table public.respostas enable row level security;
drop policy if exists "qualquer um envia" on public.respostas;
create policy "qualquer um envia" on public.respostas for insert to anon, authenticated with check (visto = false);
drop policy if exists "logadas leem" on public.respostas;
create policy "logadas leem" on public.respostas for select to authenticated using (true);
drop policy if exists "logadas atualizam" on public.respostas;
create policy "logadas atualizam" on public.respostas for update to authenticated using (true) with check (true);
drop policy if exists "logadas apagam" on public.respostas;
create policy "logadas apagam" on public.respostas for delete to authenticated using (true);

-- 3) Cardápio online: clientes e pedidos feitos pelo site (o cliente não faz login)
create table if not exists public.clientes_web (
  id bigint generated always as identity primary key,
  telefone text not null unique check (telefone ~ '^[0-9]{10,13}$'),
  nome text not null check (char_length(nome) between 3 and 120),
  cidade text check (char_length(cidade) <= 60),
  bairro text check (char_length(bairro) <= 80),
  endereco text check (char_length(endereco) <= 200),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create table if not exists public.pedidos_web (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references public.clientes_web(id) on delete cascade,
  criado_em timestamptz not null default now(),
  entrega text not null check (entrega in ('entrega','retirada')),
  cidade text check (char_length(cidade) <= 60),
  bairro text check (char_length(bairro) <= 80),
  endereco text check (char_length(endereco) <= 200),
  pagamento text check (char_length(pagamento) <= 30),
  obs text check (char_length(obs) <= 400),
  itens jsonb not null check (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) between 1 and 60),
  subtotal numeric(10,2) not null check (subtotal >= 0),
  desconto numeric(10,2) not null default 0 check (desconto >= 0),
  frete numeric(10,2),
  total numeric(10,2) not null check (total >= 0),
  status text not null default 'novo' check (status in ('novo','confirmado','cancelado')),
  visto boolean not null default false,
  resumo text not null check (char_length(resumo) < 6000)
);
create table if not exists public.limite_web (
  ip text not null,
  acao text not null,
  em timestamptz not null default now()
);
create index if not exists limite_web_idx on public.limite_web (ip, acao, em);
alter table public.clientes_web enable row level security;
alter table public.pedidos_web enable row level security;
alter table public.limite_web enable row level security;
drop policy if exists "logadas gerenciam clientes_web" on public.clientes_web;
create policy "logadas gerenciam clientes_web" on public.clientes_web for all to authenticated using (true) with check (true);
drop policy if exists "logadas gerenciam pedidos_web" on public.pedidos_web;
create policy "logadas gerenciam pedidos_web" on public.pedidos_web for all to authenticated using (true) with check (true);

-- Funções que o site usa (o acesso direto às tabelas acima continua fechado para visitantes)
create or replace function public.web_ip() returns text
language sql stable as $$
  select coalesce(nullif(split_part(coalesce((nullif(current_setting('request.headers', true), ''))::json ->> 'x-forwarded-for', ''), ',', 1), ''), 'desconhecido')
$$;

create or replace function public.web_limita(p_acao text, p_max int) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_ip text := public.web_ip(); v_n int;
begin
  delete from public.limite_web where em < now() - interval '1 day';
  select count(*) into v_n from public.limite_web where ip = v_ip and acao = p_acao and em > now() - interval '1 hour';
  if v_n >= p_max then return false; end if;
  insert into public.limite_web (ip, acao) values (v_ip, p_acao);
  return true;
end $$;
revoke all on function public.web_limita(text, int) from public, anon, authenticated;

create or replace function public.web_buscar_cliente(p_tel text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_tel text := regexp_replace(coalesce(p_tel, ''), '\D', '', 'g'); c public.clientes_web; u jsonb;
begin
  if char_length(v_tel) < 10 or char_length(v_tel) > 13 then return jsonb_build_object('ok', false, 'erro', 'telefone'); end if;
  if not public.web_limita('buscar', 20) then return jsonb_build_object('ok', false, 'erro', 'limite'); end if;
  select * into c from public.clientes_web where telefone = v_tel;
  if not found then return jsonb_build_object('ok', true, 'achou', false); end if;
  select itens into u from public.pedidos_web where cliente_id = c.id and status <> 'cancelado' order by criado_em desc limit 1;
  return jsonb_build_object('ok', true, 'achou', true, 'nome', c.nome, 'cidade', c.cidade, 'bairro', c.bairro,
    'dica', case when c.endereco is null then null else left(c.endereco, 3) || repeat('•', least(greatest(char_length(c.endereco) - 3, 0), 12)) end,
    'ultimo', u);
end $$;

create or replace function public.web_criar_pedido(
  p_nome text, p_tel text, p_entrega text, p_cidade text, p_bairro text, p_endereco text, p_pagamento text,
  p_obs text, p_itens jsonb, p_subtotal numeric, p_desconto numeric, p_frete numeric, p_total numeric, p_resumo text
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_tel text := regexp_replace(coalesce(p_tel, ''), '\D', '', 'g'); v_cli bigint; v_id bigint;
begin
  if char_length(v_tel) < 10 or char_length(v_tel) > 13 then return jsonb_build_object('ok', false, 'erro', 'telefone'); end if;
  if char_length(trim(coalesce(p_nome, ''))) < 3 then return jsonb_build_object('ok', false, 'erro', 'nome'); end if;
  if not public.web_limita('pedido', 15) then return jsonb_build_object('ok', false, 'erro', 'limite'); end if;
  insert into public.clientes_web (telefone, nome, cidade, bairro, endereco)
  values (v_tel, trim(p_nome), nullif(p_cidade, ''), nullif(p_bairro, ''), nullif(p_endereco, ''))
  on conflict (telefone) do update set nome = excluded.nome,
    cidade = coalesce(excluded.cidade, public.clientes_web.cidade),
    bairro = coalesce(excluded.bairro, public.clientes_web.bairro),
    endereco = coalesce(excluded.endereco, public.clientes_web.endereco),
    atualizado_em = now()
  returning id into v_cli;
  insert into public.pedidos_web (cliente_id, entrega, cidade, bairro, endereco, pagamento, obs, itens, subtotal, desconto, frete, total, resumo)
  values (v_cli, p_entrega, nullif(p_cidade, ''), nullif(p_bairro, ''), nullif(p_endereco, ''), p_pagamento, p_obs, p_itens,
    p_subtotal, coalesce(p_desconto, 0), p_frete, p_total, p_resumo)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

grant execute on function public.web_buscar_cliente(text) to anon, authenticated;
grant execute on function public.web_criar_pedido(text, text, text, text, text, text, text, text, jsonb, numeric, numeric, numeric, numeric, text) to anon, authenticated;

-- 4) Atualização em tempo real (só liga se ainda não estiver ligado)
do $$
declare t text;
begin
  foreach t in array array['kv','respostas','pedidos_web'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
