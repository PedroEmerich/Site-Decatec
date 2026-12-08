-- Decatec — banco da área administrativa (Supabase).
-- Rode uma vez no Supabase: SQL Editor > New query > cole este arquivo > Run.
-- Depois rode supabase/pecas.sql para carregar as 195 peças do catálogo atual.

-- quem pode administrar (o login é criado em Authentication > Users)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- peças do catálogo
create table if not exists public.pecas (
  id text primary key,
  nome text not null,
  codigo text default '',
  marca text not null default 'Deca' check (marca in ('Deca', 'Hydra')),
  cats text[] not null default '{}',
  linhas text[] not null default '{}',
  tipo text not null default 'Outros',
  bitolas text[] not null default '{}',
  descricao text default '',
  info text default '',
  img text default '',
  fotos text[] not null default '{}',
  videos text[] not null default '{}',
  ativo boolean not null default true,
  rel integer not null default 999,
  atualizado_em timestamptz not null default now()
);

-- caminho de drone (4 trechos)
create table if not exists public.caminho (
  ordem integer primary key check (ordem between 1 and 4),
  titulo text default '',
  sub text default '',
  video text default '',
  capa text default ''
);

alter table public.admins enable row level security;
alter table public.pecas enable row level security;
alter table public.caminho enable row level security;

-- admins: cada um só vê a própria linha (serve para o login conferir o acesso)
drop policy if exists "admin ve a si" on public.admins;
create policy "admin ve a si" on public.admins for select using (user_id = auth.uid());

-- peças: o público vê só as ativas; admin vê e muda tudo; só exclui se estiver inativa
drop policy if exists "publico ve ativas" on public.pecas;
create policy "publico ve ativas" on public.pecas for select using (ativo or public.eh_admin());
drop policy if exists "admin cria" on public.pecas;
create policy "admin cria" on public.pecas for insert with check (public.eh_admin());
drop policy if exists "admin edita" on public.pecas;
create policy "admin edita" on public.pecas for update using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists "admin exclui inativa" on public.pecas;
create policy "admin exclui inativa" on public.pecas for delete using (public.eh_admin() and not ativo);

-- caminho: todos veem; só admin muda
drop policy if exists "publico ve caminho" on public.caminho;
create policy "publico ve caminho" on public.caminho for select using (true);
drop policy if exists "admin muda caminho" on public.caminho;
create policy "admin muda caminho" on public.caminho for all using (public.eh_admin()) with check (public.eh_admin());

-- fotos e vídeos: pasta pública "midia"; só admin envia ou apaga
insert into storage.buckets (id, name, public) values ('midia', 'midia', true)
  on conflict (id) do update set public = true;
drop policy if exists "admin ve midia" on storage.objects;
create policy "admin ve midia" on storage.objects for select using (bucket_id = 'midia' and public.eh_admin());
drop policy if exists "admin envia midia" on storage.objects;
create policy "admin envia midia" on storage.objects for insert with check (bucket_id = 'midia' and public.eh_admin());
drop policy if exists "admin muda midia" on storage.objects;
create policy "admin muda midia" on storage.objects for update using (bucket_id = 'midia' and public.eh_admin());
drop policy if exists "admin apaga midia" on storage.objects;
create policy "admin apaga midia" on storage.objects for delete using (bucket_id = 'midia' and public.eh_admin());

-- Para dar acesso a um login (troque o e-mail):
-- insert into public.admins (user_id) select id from auth.users where email = 'dono@decatec.com.br';
