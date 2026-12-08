#!/usr/bin/env python3
"""Puts the nature recordings Walter chose into the app: each chosen candidate (made by
tools/natureza-candidatos.py, in audio/candidatos/) becomes native/midia/sons/<id>.ogg as it is
(no new encoding), with a gentle 8D copy that keeps the recording's own space
(som8d.oito_d_ambiente), and its credit goes into web/src/creditos.json.
Usage: python3 tools/natureza-escolhidas.py PASTA_DOS_CANDIDATOS N01=A N06=B ..."""
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import midia_lib as M  # noqa: E402
from som8d import oito_d_ambiente  # noqa: E402

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
pasta = sys.argv[1]
escolhas = dict(a.split('=') for a in sys.argv[2:])
cfg = json.load(open(os.path.join(RAIZ, 'audio', 'natureza-candidatos.json'), encoding='utf-8'))
creditos = json.load(open(os.path.join(RAIZ, 'web', 'src', 'creditos.json'), encoding='utf-8'))
for s in cfg['sons']:
    letra = escolhas.get(s['id'])
    if not letra:
        continue
    o = next(x for x in s['opcoes'] if x['letra'] == letra)
    origem = os.path.join(pasta, f"{s['id']}-{letra}.ogg")
    destino = os.path.join(RAIZ, 'native', 'midia', 'sons', s['id'] + '.ogg')
    shutil.copy(origem, destino)
    x = M.ler(origem)
    M.gravar(oito_d_ambiente(x, 40.0, True), os.path.join(RAIZ, 'native', 'midia', '8d', 'sons', s['id'] + '.ogg'), 96)
    som = o.get('usado', o['freesound'])
    cred = {'id': s['id'], 'titulo': o['titulo'], 'autor': o['autor'], 'fonte': 'Freesound.org', 'licenca': o['licenca'],
            'url': f'https://freesound.org/s/{som}/'}
    creditos = [c for c in creditos if c['id'] != s['id']] + [cred]
    print(f"{s['id']} = {letra}: {o['titulo']} — {o['autor']} ({o['licenca']}), {len(x) / M.SR:.0f} s")
ordem = {c: i for i, c in enumerate(['N01', 'N06', 'N02', 'N03', 'N04', 'N05'])}
creditos.sort(key=lambda c: (0, ordem[c['id']]) if c['id'] in ordem else (1, c['id']))
json.dump(creditos, open(os.path.join(RAIZ, 'web', 'src', 'creditos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
