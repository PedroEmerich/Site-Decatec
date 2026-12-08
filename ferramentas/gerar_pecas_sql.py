"""Gera supabase/pecas.sql a partir de assets/data/catalogo.json (carga inicial do banco).

    python3 ferramentas/gerar_pecas_sql.py
"""
import json, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(RAIZ, 'assets', 'data', 'catalogo.json')))

def txt(s):
    return "'" + (s or '').replace("'", "''") + "'"

def arr(xs):
    return 'array[' + ','.join(txt(x) for x in xs) + ']::text[]' if xs else "'{}'::text[]"

linhas = []
for p in d['pecas']:
    fotos = [p['img']] if p.get('img') else []
    linhas.append('(' + ', '.join([
        txt(p['id']), txt(p['nome']), txt(p['codigo']), txt(p['marca']), arr(p['cats']), arr(p['linhas']),
        txt(p['tipo']), arr(p['bitolas']), txt(p.get('desc')), txt(p.get('info')), txt(p.get('img')), arr(fotos),
        "'{}'::text[]", 'true', str(p.get('rel', 999)),
    ]) + ')')
sql = ('-- Carga inicial: as peças do catálogo atual. Gerado por ferramentas/gerar_pecas_sql.py.\n'
       'insert into public.pecas (id, nome, codigo, marca, cats, linhas, tipo, bitolas, descricao, info, img, fotos, videos, ativo, rel) values\n'
       + ',\n'.join(linhas) + '\non conflict (id) do nothing;\n')
open(os.path.join(RAIZ, 'supabase', 'pecas.sql'), 'w').write(sql)
print(len(linhas), 'peças')
