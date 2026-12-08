#!/usr/bin/env python3
"""Downloads the candidate nature recordings in audio/natureza-candidatos.json (Freesound, CC0 or
CC BY 4.0) and makes each one the way the app will play it, so they can be heard and compared:

  - the high-quality Freesound preview (the page is read to find it);
  - a long stretch (up to 5 min, or the given 'segundos'), avoiding a passing car or machine;
  - one fixed gain toward -25 LUFS with at most 3 dB taken off the very tips of drops and crackles
    (the old processing took up to 12 dB, which flattened them and made them sound synthetic);
  - a seamless 6 s loop joint; Opus 112 kbps.

Writes audio/candidatos/<id>-<letra>.ogg and audio/candidatos/relatorio.txt.
Usage: python3 tools/natureza-candidatos.py audio/natureza-candidatos.json"""
import json
import os
import re
import sys
import tempfile
import time
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import midia_lib as M  # noqa: E402

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SAIDA = os.path.join(RAIZ, 'audio', 'candidatos')
UA = {'User-Agent': 'ForNowApp/1.0 (personal app; github.com/wsqm1990-collab/FOR-NOW)'}
rel = []


def pegar(url, destino=None):
    ultimo = None
    for tent in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=120) as r:
                dados = r.read()
            if destino:
                with open(destino, 'wb') as f:
                    f.write(dados)
            return dados
        except Exception as e:  # noqa: BLE001
            ultimo = e
            time.sleep(3 * (tent + 1))
    raise ultimo


def previa(som, pasta):
    """The best preview of a Freesound sound: read its page for the preview address, then try the
    high-quality Ogg (about 192 kbps) before the high-quality MP3."""
    html = pegar(f'https://freesound.org/s/{som}/').decode('utf-8', 'replace')
    m = re.search(r'https://cdn\.freesound\.org/previews/(\d+)/(\d+)_(\d+)-(?:hq|lq)\.(?:mp3|ogg)', html)
    if not m:
        raise RuntimeError('preview address not found on the page')
    pasta_id, sid, uid = m.groups()
    for ext in ('ogg', 'mp3'):
        url = f'https://cdn.freesound.org/previews/{pasta_id}/{sid}_{uid}-hq.{ext}'
        dest = os.path.join(pasta, f'{sid}.{ext}')
        try:
            pegar(url, dest)
            x = M.ler(dest)
            if len(x) > M.SR * 20:
                return dest, url, x
            rel.append(f'   {url}: curto demais ({len(x) / M.SR:.0f} s)')
        except Exception as e:  # noqa: BLE001
            rel.append(f'   {url}: {e}')
    raise RuntimeError('no preview could be read')


def tratar(x, segundos):
    n = len(x) / M.SR
    alvo = min(segundos, n)
    if n > alvo + 8:
        x = M.trecho_calmo(x, alvo + 6)
    y, g = M.nivelar(x, -25.0, limitar=True, max_lim=3.0)
    i, tp = M.medir(y)
    return M.laco(y, 6.0), g, i, tp


def main():
    cfg = json.load(open(sys.argv[1], encoding='utf-8'))
    os.makedirs(SAIDA, exist_ok=True)
    falhas = 0
    with tempfile.TemporaryDirectory() as tmp:
        for s in cfg['sons']:
            rel.append(f"{s['id']} {s['nome']}")
            for o in s['opcoes']:
                rel.append(f"  {o['letra']}: freesound {o['freesound']} {o['titulo']} — {o['autor']} ({o['licenca']})")
                feito = False
                for som in [o['freesound']] + ([o['reserva']] if o.get('reserva') else []):
                    try:
                        arq, url, x = previa(som, tmp)
                        rel.append(f'   baixou {url} ({len(x) / M.SR:.0f} s, bandas {M.bandas(x)})')
                        y, g, i, tp = tratar(x, o.get('segundos', 300))
                        dest = os.path.join(SAIDA, f"{s['id']}-{o['letra']}.ogg")
                        M.gravar(y, dest, 112)
                        rel.append(f'   pronto{" (reserva " + str(som) + ")" if som != o["freesound"] else ""}: {len(y) / M.SR:.0f} s, '
                                   f'ganho {g:+.1f} dB, {i:.1f} LUFS, pico {tp:.1f} dBFS, {os.path.getsize(dest) // 1024} KB')
                        feito = True
                        break
                    except Exception as e:  # noqa: BLE001
                        rel.append(f'   freesound {som}: FALHOU {e}')
                if not feito:
                    falhas += 1
    with open(os.path.join(SAIDA, 'relatorio.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(rel) + '\n')
    print('\n'.join(rel))
    print(f'{falhas} falha(s)')


if __name__ == '__main__':
    main()
