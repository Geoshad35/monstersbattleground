#!/usr/bin/env python3
"""
fx_tool.py - transforma a folha de quadros (spreadsheet) de uma skill num APNG limpo para o jogo.

Uso rapido (Windows: python fx_tool.py ...):
  python fx_tool.py pasta_de_quadros --bg black --fps 16 -o fx/hydro_pump.png      (quadros soltos, ex.: de um video)
  python fx_tool.py folha.png --cols 4 --rows 3 --bg black  --fps 18 --smooth 2 -o fx/thunderbolt.png
  python fx_tool.py folha.png --cols 4 --rows 3 --bg green  --fps 18 --smooth 2 -o fx/leaf_storm.png
  python fx_tool.py folha.png --cols 4 --rows 3 --bg alpha  --fps 18            -o fx/scary_face.png

--bg  (o que tem ATRAS do desenho na folha)
   alpha : a folha ja tem transparencia de verdade (PNG com alfa)
   black : fundo PRETO (ideal para fogo, raio, agua brilhante, magia: o brilho vira transparencia, SEM borda escura)
   green : fundo verde chroma #00FF00 (ideal para efeitos solidos: garras, pedras, folhas)
   white : fundo branco
--cols/--rows  (folha unica) quantos quadros na horizontal/vertical (ex.: folha 4x3 = 12 quadros)
--frames       usa so os N primeiros quadros (padrao: cols*rows)
--fps          velocidade base (padrao 16)
--smooth K     cria K-1 quadros intermediarios entre cada par (mistura suave): 12 quadros x2 = 24 quadros
--hold MS      segura o ultimo quadro MS milissegundos (evita o "corte seco" no fim)
--loop N       1 = toca uma vez (padrao); 0 = repete para sempre
--bleed N      raio (px) para "espalhar" a cor das bordas opacas para os pixels semi-transparentes (remove halo escuro)
--tol          tolerancia da chave de cor (green/white), 0-255 (padrao 60)
--size WxH     redimensiona cada quadro no fim (ex.: 256x256)
--check        gera tambem NOME_check.png: os quadros sobre fundo claro, escuro e xadrez (para ver bordas escuras)

Requer: pip install pillow numpy scipy
"""
import argparse, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def split_sheet(img, cols, rows, frames):
    W, H = img.size
    fw, fh = W // cols, H // rows
    out = []
    for r in range(rows):
        for c in range(cols):
            if len(out) >= frames:
                break
            out.append(img.crop((c * fw, r * fh, (c + 1) * fw, (r + 1) * fh)))
    return out


def key_black(a):
    """fundo preto -> alfa pela luminosidade, cor 'desmultiplicada' (sem borda escura)."""
    rgb = a[..., :3].astype(np.float32)
    al = rgb.max(axis=2)  # brilho maximo do pixel = quanto ele 'existe'
    al_safe = np.maximum(al, 1)
    col = np.clip(rgb / al_safe[..., None] * 255.0, 0, 255)
    return np.dstack([col, al]).astype(np.float32)


def key_color(a, color, tol):
    """chave de cor com suavizacao + despill (tira o reflexo da cor de fundo nas bordas)."""
    rgb = a[..., :3].astype(np.float32)
    d = np.sqrt(((rgb - np.array(color, np.float32)) ** 2).sum(axis=2))
    hard, soft = tol * 0.55, tol * 1.35
    al = np.clip((d - hard) / max(soft - hard, 1), 0, 1) * 255.0
    out = rgb.copy()
    if color[1] > color[0] and color[1] > color[2]:  # verde: limita o G ao maior entre R e B
        out[..., 1] = np.minimum(out[..., 1], np.maximum(out[..., 0], out[..., 2]))
    elif color[0] > 200 and color[1] > 200 and color[2] > 200:  # branco: nada a fazer
        pass
    return np.dstack([out, al]).astype(np.float32)


def bleed_colors(a, radius):
    """espalha a cor dos pixels bem opacos para os vizinhos semi-transparentes: acaba com o halo escuro."""
    if radius <= 0:
        return a
    rgb, al = a[..., :3].copy(), a[..., 3]
    solid = al >= 200
    if not solid.any():
        return a
    # indice do pixel 'solido' mais proximo para cada pixel
    dist, (iy, ix) = ndi.distance_transform_edt(~solid, return_indices=True)
    near = rgb[iy, ix]
    mask = (~solid) & (dist <= radius) & (al > 0)
    rgb[mask] = near[mask]
    return np.dstack([rgb, al])


def to_rgba(frame, bg, tol, bleed, cut):
    a = np.array(frame.convert('RGBA'), dtype=np.float32)
    if bg == 'black':
        a = key_black(a)
    elif bg == 'green':
        a = key_color(a, (0, 255, 0), tol)
    elif bg == 'white':
        a = key_color(a, (255, 255, 255), tol)
    a = bleed_colors(a, bleed)
    if cut > 0:
        a[..., 3] = np.where(a[..., 3] < cut, 0, a[..., 3])
    return a


def blend(a, b, t):
    """mistura em alfa pre-multiplicado (sem escurecer as bordas)."""
    pa = a[..., :3] * (a[..., 3:4] / 255.0)
    pb = b[..., :3] * (b[..., 3:4] / 255.0)
    al = a[..., 3] * (1 - t) + b[..., 3] * t
    pm = pa * (1 - t) + pb * t
    col = np.where(al[..., None] > 0, pm / np.maximum(al[..., None] / 255.0, 1e-3), 0)
    return np.dstack([np.clip(col, 0, 255), al])


def make_check(frames, path):
    n = min(len(frames), 8)
    idx = np.linspace(0, len(frames) - 1, n).astype(int)
    fw, fh = frames[0].size
    bgs = [(235, 235, 235), (20, 24, 30), None]
    sheet = Image.new('RGB', (fw * n, fh * len(bgs)))
    for r, bg in enumerate(bgs):
        for c, i in enumerate(idx):
            if bg is None:
                tile = Image.new('RGB', (fw, fh))
                px = tile.load()
                for y in range(fh):
                    for x in range(fw):
                        px[x, y] = (200, 200, 200) if ((x // 16) + (y // 16)) % 2 else (150, 150, 150)
            else:
                tile = Image.new('RGB', (fw, fh), bg)
            tile.paste(frames[i], (0, 0), frames[i])
            sheet.paste(tile, (c * fw, r * fh))
    sheet.save(path)


def main():
    ap = argparse.ArgumentParser(description='Folha de quadros -> APNG limpo')
    ap.add_argument('sheet')
    ap.add_argument('--cols', type=int, default=0)
    ap.add_argument('--rows', type=int, default=0)
    ap.add_argument('--frames', type=int)
    ap.add_argument('--bg', choices=['alpha', 'black', 'green', 'white'], default='alpha')
    ap.add_argument('--fps', type=float, default=16)
    ap.add_argument('--smooth', type=int, default=1)
    ap.add_argument('--hold', type=int, default=0)
    ap.add_argument('--loop', type=int, default=1)
    ap.add_argument('--bleed', type=int, default=3)
    ap.add_argument('--tol', type=int, default=60)
    ap.add_argument('--cut', type=int, default=6)
    ap.add_argument('--size')
    ap.add_argument('--check', action='store_true')
    ap.add_argument('-o', '--out')
    o = ap.parse_args()
    if os.path.isdir(o.sheet):   # pasta de quadros soltos (ex.: saida do ffmpeg), em ordem alfabetica
        fl = sorted(f for f in os.listdir(o.sheet) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')))
        raw = [Image.open(os.path.join(o.sheet, f)) for f in fl][: (o.frames or 10**6)]
        if not raw:
            sys.exit('pasta sem imagens')
    else:
        if not (o.cols and o.rows):
            sys.exit('informe --cols e --rows (ou passe uma PASTA de quadros)')
        raw = split_sheet(Image.open(o.sheet), o.cols, o.rows, o.frames or o.cols * o.rows)
    arr = [to_rgba(f, o.bg, o.tol, o.bleed, o.cut) for f in raw]
    seq = []
    for i, a in enumerate(arr):
        seq.append(a)
        if i < len(arr) - 1:
            for s in range(1, max(1, o.smooth)):
                seq.append(blend(a, arr[i + 1], s / max(1, o.smooth)))
    frames = [Image.fromarray(np.clip(x, 0, 255).astype(np.uint8), 'RGBA') for x in seq]
    if o.size:
        w, h = [int(v) for v in o.size.lower().split('x')]
        frames = [f.resize((w, h), Image.LANCZOS) for f in frames]
    step = int(round(1000.0 / (o.fps * max(1, o.smooth))))
    dur = [step] * len(frames)
    dur[-1] += o.hold
    out = o.out or os.path.splitext(o.sheet)[0] + '_apng.png'
    frames[0].save(out, format='PNG', save_all=True, append_images=frames[1:], duration=dur, loop=o.loop, disposal=1, blend=0)
    print(f'OK: {out}  ({len(frames)} quadros, {sum(dur)} ms, {frames[0].size[0]}x{frames[0].size[1]})')
    if o.check:
        cp = os.path.splitext(out)[0] + '_check.png'
        make_check(frames, cp)
        print('Conferencia (claro / escuro / xadrez):', cp)


if __name__ == '__main__':
    main()
