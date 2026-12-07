"""Gera os fundos desfocados do site (cozinha, banheiro, bancada, loja).

São cenas desenhadas por código e depois muito desfocadas, como uma foto com o
fundo fora de foco: luzes viram círculos de bokeh, móveis viram manchas suaves.
Assim não dependem de banco de imagens nem de licença.

    python3 ferramentas/gerar_fundos.py
"""
import math
import os
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

DESTINO = os.path.join(os.path.dirname(__file__), '..', 'assets', 'img', 'fundos')
W, H = 2400, 1350


def gradiente(w, h, cima, baixo):
    g = Image.new('RGB', (1, h))
    for y in range(h):
        t = y / (h - 1)
        g.putpixel((0, y), tuple(int(cima[i] + (baixo[i] - cima[i]) * t) for i in range(3)))
    return g.resize((w, h))


def brilho(base, cx, cy, raio, cor, forca=1.0):
    """Mancha de luz radial somada à imagem."""
    camada = Image.new('RGB', base.size, 'black')
    d = ImageDraw.Draw(camada)
    passos = 40
    for i in range(passos, 0, -1):
        r = raio * i / passos
        k = (1 - i / passos) ** 2 * forca
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=tuple(int(c * k) for c in cor))
    return ImageChops.add(base, camada.filter(ImageFilter.GaussianBlur(raio * 0.15)))


def bokeh(base, pontos, cor, raio_min, raio_max, alfa=0.55, semente=1):
    """Discos de bokeh: borda um pouco mais clara, como lente de verdade."""
    rnd = random.Random(semente)
    camada = Image.new('RGB', base.size, 'black')
    d = ImageDraw.Draw(camada)
    for (x, y) in pontos:
        r = rnd.uniform(raio_min, raio_max)
        k = rnd.uniform(0.5, 1.0) * alfa
        c = tuple(int(v * k) for v in cor)
        d.ellipse((x - r, y - r, x + r, y + r), fill=c)
        borda = tuple(min(255, int(v * k * 1.35)) for v in cor)
        d.ellipse((x - r, y - r, x + r, y + r), outline=borda, width=max(2, int(r * 0.08)))
    return ImageChops.add(base, camada.filter(ImageFilter.GaussianBlur(2.2)))


def grao(img, forca=7, semente=3):
    rnd = random.Random(semente)
    ruido = Image.effect_noise((img.width // 2, img.height // 2), 40).resize(img.size).convert('RGB')
    ruido = ImageChops.subtract(ruido, Image.new('RGB', img.size, (128, 128, 128)))
    return ImageChops.add(img, ruido.point(lambda v: v * forca // 40))


def vinheta(img, forca=0.55):
    m = Image.new('L', img.size, 0)
    d = ImageDraw.Draw(m)
    w, h = img.size
    for i in range(30):
        k = i / 30
        d.ellipse((-w * 0.25 + w * 0.25 * k, -h * 0.35 + h * 0.3 * k, w * 1.25 - w * 0.25 * k, h * 1.35 - h * 0.3 * k), fill=int(255 * k))
    m = m.filter(ImageFilter.GaussianBlur(80))
    escuro = Image.new('RGB', img.size, 'black')
    return Image.composite(img, Image.blend(img, escuro, forca), m)


def salvar(img, nome, largura=None):
    os.makedirs(DESTINO, exist_ok=True)
    if largura:
        img = img.resize((largura, round(img.height * largura / img.width)), Image.LANCZOS)
    img.save(os.path.join(DESTINO, nome + '.webp'), 'WEBP', quality=78, method=6)


# ---------------------------------------------------------------------------
def cozinha():
    """Cozinha ao anoitecer, armários azul-noite, pendentes de latão acesos."""
    img = gradiente(W, H, (14, 30, 48), (8, 18, 30))
    d = ImageDraw.Draw(img)
    # janela grande à esquerda, luz fria do fim de tarde
    d.rectangle((180, 120, 980, 900), fill=(70, 100, 128))
    for x in (440, 720):
        d.rectangle((x - 10, 120, x + 10, 900), fill=(28, 44, 60))
    d.rectangle((180, 470, 980, 486), fill=(28, 44, 60))
    # céu mais claro embaixo da janela (horizonte)
    img = brilho(img, 580, 820, 520, (90, 110, 120), 0.6)
    d = ImageDraw.Draw(img)
    # armários superiores à direita (painéis azul-noite com friso claro)
    for i, x in enumerate(range(1200, 2400, 300)):
        d.rectangle((x + 8, 60, x + 292, 560), fill=(16, 38, 60))
        d.rectangle((x + 8, 60, x + 16, 560), fill=(36, 62, 88))
        d.rectangle((x + 250, 300, x + 258, 380), fill=(150, 128, 90))  # puxador de latão
    # revestimento (azulejo metrô) atrás da bancada
    for y in range(590, 900, 44):
        d.line((1000, y, 2400, y), fill=(24, 44, 64), width=3)
    # luz de LED embaixo dos armários lavando a parede
    img = brilho(img, 1800, 600, 700, (120, 90, 50), 0.55)
    d = ImageDraw.Draw(img)
    # bancada de pedra escura com fio de luz na borda
    d.rectangle((0, 960, W, 1010), fill=(40, 48, 58))
    d.rectangle((0, 960, W, 968), fill=(120, 126, 132))
    d.rectangle((0, 1010, W, H), fill=(10, 16, 24))
    # vaso de plantas e potes como manchas
    d.ellipse((1320, 760, 1460, 960), fill=(26, 50, 38))
    d.rectangle((1520, 820, 1600, 960), fill=(140, 120, 96))
    d.rectangle((1630, 860, 1690, 960), fill=(180, 170, 150))
    img = img.filter(ImageFilter.GaussianBlur(34))
    # pendentes de latão: luz quente forte, vira bokeh grande
    for x, y in ((1450, 230), (1850, 210), (2250, 240)):
        img = brilho(img, x, y, 300, (230, 150, 70), 0.75)
    img = bokeh(img, [(1450, 230), (1850, 210), (2250, 240)], (240, 170, 90), 64, 80, 0.42, 5)
    # bokeh pequeno: luzes da rua pela janela e reflexos
    rnd = random.Random(11)
    pts = [(rnd.uniform(220, 940), rnd.uniform(640, 880)) for _ in range(11)]
    img = bokeh(img, pts, (230, 170, 100), 16, 30, 0.28, 7)
    pts = [(rnd.uniform(1100, 2350), rnd.uniform(930, 990)) for _ in range(10)]
    img = bokeh(img, pts, (150, 170, 190), 10, 22, 0.22, 8)
    img = vinheta(img, 0.5)
    return grao(img)


def banheiro():
    """Banheiro claro: mármore, luz de janela, metais cromados desfocados."""
    img = gradiente(W, H, (236, 238, 238), (214, 218, 220))
    d = ImageDraw.Draw(img)
    # luz da janela vindo da direita
    d.rectangle((1700, 0, 2400, 1100), fill=(250, 250, 246))
    # veios do mármore
    rnd = random.Random(4)
    for _ in range(26):
        x = rnd.uniform(-200, 1800); y = rnd.uniform(0, H)
        pts = [(x + k * 60, y + math.sin(k * 0.6 + x) * 60 + k * rnd.uniform(-20, 20)) for k in range(30)]
        d.line(pts, fill=(196, 196, 190), width=rnd.choice((3, 5, 8)))
    # bancada de madeira clara e cuba branca
    d.rectangle((0, 980, W, 1060), fill=(186, 160, 128))
    d.ellipse((520, 900, 1180, 1020), fill=(248, 248, 248))
    # espelho redondo com borda de latão
    d.ellipse((520, 120, 1180, 780), outline=(196, 170, 120), width=22)
    d.ellipse((542, 142, 1158, 758), fill=(222, 228, 230))
    # plantas
    d.ellipse((1380, 640, 1640, 980), fill=(120, 150, 120))
    img = img.filter(ImageFilter.GaussianBlur(38))
    img = brilho(img, 2050, 400, 800, (40, 36, 20), 0.6)
    rnd = random.Random(9)
    pts = [(rnd.uniform(400, 1300), rnd.uniform(900, 1020)) for _ in range(8)]
    img = bokeh(img, pts, (40, 40, 36), 12, 26, 0.35, 2)
    return grao(img, 5)


def bancada():
    """Bancada técnica escura: luz de recorte quente, reflexos de metal."""
    img = gradiente(W, H, (10, 24, 40), (6, 14, 24))
    d = ImageDraw.Draw(img)
    # prateleira com caixas ao fundo
    for x in range(0, W, 210):
        h = random.Random(x).uniform(140, 260)
        d.rectangle((x + 20, 420 - h, x + 190, 420), fill=(22, 40, 60))
    d.rectangle((0, 420, W, 440), fill=(40, 60, 80))
    for x in range(60, W, 170):
        h = random.Random(x + 1).uniform(120, 220)
        d.rectangle((x, 640 - h, x + 140, 640), fill=(18, 34, 52))
    d.rectangle((0, 640, W, 660), fill=(36, 56, 76))
    # tampo
    d.rectangle((0, 1000, W, H), fill=(14, 22, 30))
    d.rectangle((0, 1000, W, 1006), fill=(70, 90, 110))
    img = img.filter(ImageFilter.GaussianBlur(30))
    img = brilho(img, 1700, 700, 900, (60, 110, 170), 0.55)
    img = brilho(img, 400, 200, 500, (200, 150, 80), 0.35)
    rnd = random.Random(21)
    pts = [(rnd.uniform(0, W), rnd.uniform(150, 650)) for _ in range(18)]
    img = bokeh(img, pts, (220, 170, 110), 14, 34, 0.26, 4)
    pts = [(rnd.uniform(0, W), rnd.uniform(980, 1030)) for _ in range(14)]
    img = bokeh(img, pts, (140, 170, 200), 8, 20, 0.22, 6)
    img = vinheta(img, 0.45)
    return grao(img)


def loja():
    """Loja de peças clara: prateleiras com caixas e metais, luz quente."""
    img = gradiente(W, H, (232, 236, 240), (210, 216, 222))
    d = ImageDraw.Draw(img)
    rnd = random.Random(2)
    cores = [(30, 60, 100), (200, 200, 205), (180, 150, 100), (230, 230, 232), (70, 100, 140), (150, 160, 170)]
    for prat in range(4):
        y0 = 120 + prat * 290
        d.rectangle((0, y0 + 230, W, y0 + 250), fill=(170, 176, 184))
        x = 0
        while x < W:
            w = rnd.uniform(60, 150); h = rnd.uniform(90, 220)
            d.rectangle((x + 6, y0 + 230 - h, x + w, y0 + 230), fill=rnd.choice(cores))
            x += w + rnd.uniform(4, 20)
    img = img.filter(ImageFilter.GaussianBlur(60))
    img = Image.blend(img, Image.new('RGB', img.size, (236, 240, 244)), 0.4)
    pts = [(rnd.uniform(0, W), rnd.uniform(0, 260)) for _ in range(10)]
    img = bokeh(img, pts, (40, 34, 20), 24, 50, 0.25, 3)
    return grao(img, 4)


if __name__ == '__main__':
    salvar(cozinha(), 'cozinha', 2000)
    salvar(banheiro(), 'banheiro', 1600)
    salvar(bancada(), 'bancada', 1800)
    salvar(loja(), 'loja', 1600)
    print('ok')
