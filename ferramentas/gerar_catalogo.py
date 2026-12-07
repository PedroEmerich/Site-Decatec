"""Gera o catálogo a partir da leitura da loja antiga (lista.json).

Uso: python3 ferramentas/gerar_catalogo.py caminho/lista.json
Saída: assets/img/catalogo/*.webp, assets/data/catalogo.json e os cards estáticos dentro de catalogo.html
(entre <!-- CARDS --> e <!-- /CARDS -->). Os cards ficam no HTML para buscadores e para quem está sem JavaScript.
"""
import html, io, json, os, re, subprocess, sys, unicodedata
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO_IMG = os.path.join(RAIZ, 'assets', 'img', 'catalogo')

def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()

# categorias da loja antiga -> filtros do catálogo novo
CATEGORIAS = [  # (id, nome, nomes antigos)
    ('descarga', 'Descarga e caixa acoplada', ['válvula hydra/caixa acoplada', 'max/duo/eco/plus/slim', '2515 lisa-2516 vce-2511 vcr', '2520 luxo-2530 master', 'caixa acoplada deca']),
    ('registros', 'Registros', ['registro pressão e gaveta']),
    ('torneiras', 'Torneiras e misturadores', ['torneiras/registros/misturadores']),
    ('cozinha', 'Cozinha e banheiro', ['cozinha e banheiro']),
    ('duchas', 'Duchas e chuveiros', ['duchas']),
    ('escoamento', 'Válvulas de escoamento', ['válvulas de escoamento']),
    ('sifoes', 'Sifões', ['sifões cozinha e lavatório']),
    ('basicos', 'Básicos residenciais', ['básicos residenciais']),
]
LINHAS = [  # linha da válvula Hydra / caixa
    ('max-duo', 'Hydra Max, Duo, Eco, Plus e Slim', 'max/duo/eco/plus/slim'),
    ('2515', 'Hydra 2511, 2515 e 2516', '2515 lisa-2516 vce-2511 vcr'),
    ('2520', 'Hydra Luxo 2520 e Master 2530', '2520 luxo-2530 master'),
    ('caixa-acoplada', 'Caixa acoplada Deca', 'caixa acoplada deca'),
]
TIPOS = [  # (nome, palavras), na ordem de prioridade
    ('Prolongador', ['prolongador', 'suplemento']),
    ('Canopla e acabamento', ['canopla', 'acabamento', 'volante', 'manopla', 'cruzeta', 'alavanca', 'botao', 'tecla', 'placa']),
    ('Acionador e mecanismo', ['acionador', 'mecanismo', 'sub conjunto', 'subconjunto']),
    ('Reparo', ['reparo', 'mvs', 'mvr', 'mvc']),
    ('Vedação', ['vedante', 'vedacao', 'anel', 'o-ring', 'oring', 'guarnicao', 'arruela', 'junta', 'borracha', 'sede']),
    ('Arejador e restritor', ['arejador', 'restritor', 'regulador']),
    ('Filtro e refil', ['filtro', 'refil', 'vela', 'cartucho']),
    ('Ducha e chuveiro', ['ducha', 'duchinha', 'chuveiro', 'crivo', 'espalhador']),
    ('Sifão e tubo', ['sifao', 'tubo', 'pescoco', 'flexivel', 'engate', 'mangueira']),
    ('Válvula', ['valvula']),
    ('Parafuso e fixação', ['parafuso', 'fixacao', 'porca', 'bucha']),
    ('Kit', ['kit', 'conversor']),
]
SIGLAS = {'mvs', 'mvsii', 'mvr', 'mvc', 'vce', 'vcr', 'ii', 'll', 'pvc', 'abs', 'c', 'dn', 'lts', 'gd'}
DESTAQUE = ['4686874', '4686013', '4336004', '4390060', '4688224', '4688204', '4152084', '4688124', '4160014', '4686019', '4180522', '4504020']

def bonito(nome):
    """Nome em caixa normal: 'REPARO DECA 4688933 MVR ll' -> 'Reparo Deca 4688933 MVR II'."""
    nome = re.sub(r'\s+', ' ', nome.replace('&quot;', '"')).strip()
    nome = re.sub(r'\bquot\b', '"', nome)
    saida = []
    for i, p in enumerate(nome.split(' ')):
        b = sem_acento(p).strip('.,;:()/-')
        if any(ch.isdigit() for ch in p) or b in SIGLAS:
            saida.append(p.upper())
        elif b in ('deca', 'hydra', 'docol', 'twin', 'aspen', 'duna', 'polo', 'dream', 'drean', 'level', 'drop', 'belle', 'epoque', 'max', 'duo', 'eco', 'plus', 'slim', 'luxo', 'master', 'lisa', 'flex', 'link', 'axis', 'unic', 'smart', 'vogue', 'clean', 'pro', 'izy', 'link'):
            saida.append(p[:1].upper() + p[1:].lower())
        else:
            saida.append(p.lower() if i else p[:1].upper() + p[1:].lower())
    nome = ' '.join(saida)
    return nome[:1].upper() + nome[1:]

def frase(t):
    t = re.sub(r'\s+', ' ', t).strip()
    if not t or 'ainda não possui' in t.lower() or re.fullmatch(r'[\d\s-]+', t):
        return ''
    return bonito(t)

def cp1252(t):
    """A loja antiga manda latin-1, mas usa travessão e aspas do Windows (0x80–0x9F)."""
    return re.sub(r'[\x80-\x9f]', lambda m: m.group().encode('latin-1').decode('cp1252', 'ignore'), t or '')

def codigo(p):
    for fonte in (p['h1'], p['nome'], p.get('desc', ''), p.get('img_g', ''), p['img']):
        m = re.search(r'(?<!\d)(4\d{6})(?!\d)', fonte) or re.search(r'(?<!\d)(4\d{3})[-. ](\d{3})(?!\d)', fonte)
        if m: return ''.join(m.groups())
    for fonte in (p['h1'], p['nome']):
        m = re.search(r'(?<![\w])([A-Z]{2}\d{4,}|\d{4}C[A-Z]{2,})(?![\w])', fonte, re.I)
        if m: return m.group(1).upper()
    return ''

def bitolas(t):
    t = sem_acento(t).replace('&quot;', '"').replace("''", '"')
    achou = []
    for rx, nome in [(r'1[ .]?1/2|11/2', '1½"'), (r'1[ .]?1/4|11/4', '1¼"')]:
        if re.search(rx, t): achou.append(nome); t = re.sub(rx, ' ', t)
    if re.search(r'(?<![\d/])1/2', t): achou.append('½"')
    if re.search(r'(?<![\d/])3/4', t): achou.append('¾"')
    if re.search(r'(?<![\d/.,])1 ?("|pol)', t): achou.append('1"')
    ordem = ['½"', '¾"', '1"', '1¼"', '1½"']
    return sorted(set(achou), key=ordem.index)

def tipo(t):
    t = sem_acento(t)
    for nome, palavras in TIPOS:
        if any(re.search(r'\b' + re.escape(w), t) for w in palavras): return nome
    return 'Outros'

def limpar_fundo(im):
    """Fundo claro (cinza ou azulado) que encosta na borda vira branco puro."""
    from PIL import ImageDraw, ImageChops
    r, g, b = im.split()
    mx = ImageChops.lighter(ImageChops.lighter(r, g), b); mn = ImageChops.darker(ImageChops.darker(r, g), b)
    claro = mn.point(lambda v: 255 if v >= 222 else 0)
    neutro = ImageChops.subtract(mx, mn).point(lambda v: 255 if v <= 22 else 0)
    m = ImageChops.multiply(claro, neutro)
    w, h = m.size
    for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if m.getpixel((x, y)) == 255: ImageDraw.floodfill(m, (x, y), 128)
    alvo = m.point(lambda v: 255 if v == 128 else 0)
    return Image.composite(Image.new('RGB', im.size, 'white'), im, alvo)

def baixar(url, arq):
    if os.path.exists(arq):
        im = Image.open(arq).convert('RGB'); limpo = limpar_fundo(im)
        if ImageChops_diff(im, limpo): limpo.save(arq, 'WEBP', quality=80, method=6)
        return True
    r = subprocess.run(['curl', '-sL', '-m', '40', url], capture_output=True)
    if r.returncode or len(r.stdout) < 500: return False
    try:
        im = Image.open(io.BytesIO(r.stdout))
    except Exception:
        return False
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); fundo = Image.new('RGB', im.size, 'white'); fundo.paste(im, mask=im.split()[-1]); im = fundo
    im = im.convert('RGB')
    im.thumbnail((520, 520), Image.LANCZOS)
    # quadrado com fundo branco: card fica alinhado
    lado = max(im.size); q = Image.new('RGB', (lado, lado), 'white'); q.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2))
    limpar_fundo(q).save(arq, 'WEBP', quality=80, method=6)
    return True

def ImageChops_diff(a, b):
    from PIL import ImageChops
    return ImageChops.difference(a, b).getbbox() is not None

def main(lista):
    dados = json.load(open(lista))
    os.makedirs(DESTINO_IMG, exist_ok=True)
    pecas = []
    for slug, p in dados.items():
        p = {k: (cp1252(v) if isinstance(v, str) else [cp1252(x) for x in v] if isinstance(v, list) else v) for k, v in p.items()}
        nome_antigo = p.get('h1') or p['nome']
        cod = codigo(p)
        cats_antigas = [sem_acento(c) for c in (p.get('cats2') or [])] + [sem_acento(c) for c in p['cats']]
        cats = [cid for cid, _, antigos in CATEGORIAS if any(sem_acento(a) in cats_antigas for a in antigos)]
        # nomes do crawler da listagem (em português limpo)
        mapa_lista = {'Básicos residenciais': 'basicos', 'Registro pressão e gaveta': 'registros', 'Duchas': 'duchas', 'Sifões cozinha e lavatório': 'sifoes',
                      'Válvulas de escoamento': 'escoamento', 'Torneiras, registros e misturadores': 'torneiras', 'Cozinha e banheiro': 'cozinha',
                      'Válvula Hydra e caixa acoplada': 'descarga', 'Max, Duo, Eco, Plus e Slim': 'descarga', '2515 Lisa, 2516 VCE e 2511 VCR': 'descarga',
                      '2520 Luxo e 2530 Master': 'descarga', 'Caixa acoplada Deca': 'descarga'}
        for c in p['cats']:
            if c in mapa_lista and mapa_lista[c] not in cats: cats.append(mapa_lista[c])
        mapa_linha = {'Max, Duo, Eco, Plus e Slim': 'max-duo', '2515 Lisa, 2516 VCE e 2511 VCR': '2515', '2520 Luxo e 2530 Master': '2520', 'Caixa acoplada Deca': 'caixa-acoplada'}
        linhas = [lid for lid, _, antigo in LINHAS if sem_acento(antigo) in cats_antigas]
        for c in p['cats']:
            if c in mapa_linha and mapa_linha[c] not in linhas: linhas.append(mapa_linha[c])
        marca = (p.get('marca2') or p['marca'] or ('Hydra' if 'hydra' in sem_acento(nome_antigo) else 'Deca')).strip().title()
        if marca not in ('Deca', 'Hydra'): marca = 'Hydra' if 'hydra' in sem_acento(nome_antigo) else 'Deca'
        img_id = re.sub(r'[^a-z0-9-]', '', slug.replace('.html', ''))[:80]
        ok = baixar(p.get('img_g') or p['img'], os.path.join(DESTINO_IMG, img_id + '.webp')) or baixar(p['img'], os.path.join(DESTINO_IMG, img_id + '.webp'))
        desc, info = frase(p.get('desc', '')), frase(p.get('info', ''))
        if info == desc: info = ''
        pecas.append({
            'id': img_id, 'nome': bonito(nome_antigo), 'codigo': cod, 'marca': marca,
            'cats': cats, 'linhas': linhas, 'tipo': tipo(nome_antigo), 'bitolas': bitolas(nome_antigo + ' ' + p.get('desc', '')),
            'desc': desc, 'info': info, 'img': f'assets/img/catalogo/{img_id}.webp' if ok else '',
        })
    # relevância: mais procuradas primeiro, depois descarga, registros...
    ordem_cat = [c[0] for c in CATEGORIAS]
    for p in pecas:
        p['rel'] = (DESTAQUE.index(p['codigo']) if p['codigo'] in DESTAQUE else 100 + (ordem_cat.index(p['cats'][0]) if p['cats'] else 50))
    pecas.sort(key=lambda p: (p['rel'], p['nome']))
    for i, p in enumerate(pecas): p['rel'] = i
    meta = {'categorias': [[c[0], c[1]] for c in CATEGORIAS], 'linhas': [[l[0], l[1]] for l in LINHAS], 'tipos': [t[0] for t in TIPOS] + ['Outros']}
    os.makedirs(os.path.join(RAIZ, 'assets', 'data'), exist_ok=True)
    json.dump({'meta': meta, 'pecas': pecas}, open(os.path.join(RAIZ, 'assets', 'data', 'catalogo.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

    # cards estáticos
    e = lambda s: html.escape(s, quote=True)
    cards = []
    for p in pecas:
        curto = p['nome'] + (f' — código {p["codigo"]}' if p['codigo'] and p['codigo'] not in p['nome'] else '')
        img = (f'<img src="{p["img"]}" width="520" height="520" loading="lazy" decoding="async" alt="">' if p['img'] else '<span class="card__semfoto" aria-hidden="true">sem foto</span>')
        cod = f'<span class="card__cod"><span class="sr">código </span>{p["codigo"]}</span>' if p['codigo'] else ''
        sub = ' · '.join(x for x in [p['tipo'], ', '.join(p['bitolas'])] if x)
        cards.append(
            f'      <li class="card" id="p-{p["id"]}" data-id="{p["id"]}" data-marca="{p["marca"].lower()}" data-cats="{" ".join(p["cats"])}" data-linhas="{" ".join(p["linhas"])}" '
            f'data-tipo="{e(p["tipo"])}" data-bitolas="{e("|".join(p["bitolas"]))}" data-rel="{p["rel"]}">\n'
            f'        <div class="card__foto">{img}</div>\n'
            f'        <p class="card__topo"><span class="card__marca">{p["marca"]}</span>{cod}</p>\n'
            f'        <h3><button class="card__abrir" type="button" aria-haspopup="dialog">{e(p["nome"])}</button></h3>\n'
            f'        <p class="card__spec">{e(sub)}</p>\n'
            f'        <button class="btn btn--card" type="button" data-contato="zap" data-origem="catalogo" data-peca="{e(curto)}">Pedir preço<span class="sr"> de {e(p["nome"])}</span></button>\n'
            f'      </li>')
    arq = os.path.join(RAIZ, 'catalogo.html')
    s = open(arq).read()
    a, b = s.index('<!-- CARDS -->') + len('<!-- CARDS -->'), s.index('<!-- /CARDS -->')
    s = s[:a] + '\n' + '\n'.join(cards) + '\n      ' + s[b:]
    s = re.sub(r'data-total>\d*<', f'data-total>{len(pecas)}<', s)
    open(arq, 'w').write(s)
    print(len(pecas), 'peças;', sum(1 for p in pecas if p['img']), 'com foto;', sum(1 for p in pecas if p['codigo']), 'com código')

if __name__ == '__main__':
    main(sys.argv[1])
