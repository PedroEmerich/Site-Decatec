"""Gera o fundo do topo do catálogo (assets/img/fundos/pecas.webp).

Usa as fotos reais das peças do catálogo (fundo branco): recorta cada uma,
espalha sobre uma bancada escura, com sombra, e desfoca as que estão longe do
ponto de foco, como uma foto de mesa com pouca profundidade de campo.
O lado esquerdo fica mais vazio e escuro, para o título.

    python3 ferramentas/gerar_fundo_catalogo.py
"""
import math
import os
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

RAIZ = os.path.join(os.path.dirname(__file__), '..')
FOTOS = os.path.join(RAIZ, 'assets', 'img', 'catalogo')
DESTINO = os.path.join(RAIZ, 'assets', 'img', 'fundos', 'pecas.webp')
W, H = 2400, 1000
FOCO = (W * 0.7, H * 0.5)
rnd = random.Random(11)


def recorte(caminho):
    """Peça sem o fundo branco: alfa vem da distância ao branco."""
    im = Image.open(caminho).convert('RGB')
    # só fotos de fundo branco por inteiro (borda toda clara)
    w, h = im.size
    borda = [im.getpixel((x, y)) for x in range(0, w, 6) for y in (0, 1, h - 2, h - 1)]
    borda += [im.getpixel((x, y)) for y in range(0, h, 6) for x in (0, 1, w - 2, w - 1)]
    if min(min(p) for p in borda) < 225:
        return None
    dist = ImageChops.difference(im, Image.new('RGB', im.size, 'white')).convert('L')
    alfa = dist.point(lambda v: 0 if v < 10 else min(255, (v - 10) * 9))
    alfa = alfa.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    caixa = alfa.getbbox()
    if not caixa:
        return None
    peca = im.convert('RGBA')
    peca.putalpha(alfa)
    peca = peca.crop(caixa)
    # escurece o branco do plástico para casar com a luz baixa da cena
    rgb = ImageOps.autocontrast(peca.convert('RGB'), cutoff=1).point(lambda v: int(v * 0.82))
    rgb = Image.blend(rgb, ImageOps.grayscale(rgb).convert('RGB'), 0.7)  # menos cor solta
    rgb.putalpha(peca.getchannel('A'))
    return rgb


def bancada():
    """Superfície escura com textura fina e luz vinda do alto à direita."""
    base = Image.new('RGB', (W, H), (9, 24, 39))
    ruido = Image.effect_noise((W // 3, H // 3), 28).resize((W, H), Image.BICUBIC)
    ruido = ruido.filter(ImageFilter.GaussianBlur(1.2))
    base = ImageChops.add(base, ruido.convert('RGB').point(lambda v: max(0, v - 118) // 6))
    luz = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(luz)
    for i in range(40, 0, -1):
        r = 1100 * i / 40
        d.ellipse((W * 0.78 - r, -H * 0.1 - r * 0.7, W * 0.78 + r, -H * 0.1 + r * 0.7), fill=int(70 * (1 - i / 40) ** 1.5))
    luz = luz.filter(ImageFilter.GaussianBlur(60))
    azul = Image.new('RGB', (W, H), (70, 120, 170))
    return base, luz, azul


def main():
    nomes = sorted(f for f in os.listdir(FOTOS) if f.endswith('.webp'))
    rnd.shuffle(nomes)
    pecas = [p for p in (recorte(os.path.join(FOTOS, n)) for n in nomes) if p is not None]

    fundo, luz, azul = bancada()
    fundo = Image.composite(azul, fundo, luz.point(lambda v: v * 0.6))
    fundo = fundo.convert('RGBA')

    # grade com sorteio: mais cheia à direita, rala à esquerda
    passo = 185
    lugares = []
    for gy in range(-1, H // passo + 2):
        for gx in range(-1, W // passo + 2):
            x = gx * passo + (passo / 2 if gy % 2 else 0) + rnd.uniform(-70, 70)
            y = gy * passo + rnd.uniform(-60, 60)
            if rnd.random() < 0.15 + 0.85 * min(1, max(0, x / W - 0.1) / 0.5):
                lugares.append((x, y))
    rnd.shuffle(lugares)
    # longe do foco primeiro (ficam por baixo)
    lugares.sort(key=lambda p: -math.hypot(p[0] - FOCO[0], (p[1] - FOCO[1]) * 1.4))

    for i, (x, y) in enumerate(lugares):
        p = pecas[i % len(pecas)]
        dist = math.hypot(x - FOCO[0], (y - FOCO[1]) * 1.4) / W
        escala = rnd.uniform(0.95, 1.3) * (1.15 - dist * 0.3)
        p = p.resize((max(1, int(p.width * escala)), max(1, int(p.height * escala))), Image.LANCZOS)
        p = p.rotate(rnd.uniform(-35, 35), resample=Image.BICUBIC, expand=True)
        desfoque = max(0, (dist - 0.08) * 26)
        # sombra macia, luz vem do alto
        a = p.getchannel('A')
        sombra = Image.new('RGBA', p.size, (2, 8, 14, 0))
        sombra.putalpha(a.point(lambda v: v * 0.75))
        sombra = sombra.filter(ImageFilter.GaussianBlur(10 + desfoque))
        if desfoque > 0.3:
            p = p.filter(ImageFilter.GaussianBlur(desfoque))
        px, py = int(x - p.width / 2), int(y - p.height / 2)
        camada = Image.new('RGBA', fundo.size, (0, 0, 0, 0))
        camada.paste(sombra, (px + 8, py + 22), sombra)
        camada.paste(p, (px, py), p)
        fundo = Image.alpha_composite(fundo, camada)

    img = fundo.convert('RGB')
    # escurece o lado do título e as bordas
    m = Image.linear_gradient('L').rotate(90, expand=True).resize((W, H))  # 255 à esquerda
    escuro = Image.new('RGB', (W, H), (6, 17, 29))
    img = Image.composite(escuro, img, m.point(lambda v: int(v * 0.55)))
    img = img.filter(ImageFilter.GaussianBlur(0.6))
    os.makedirs(os.path.dirname(DESTINO), exist_ok=True)
    img.save(DESTINO, 'WEBP', quality=72, method=6)
    print('ok', DESTINO, os.path.getsize(DESTINO) // 1024, 'KB')


if __name__ == '__main__':
    main()
