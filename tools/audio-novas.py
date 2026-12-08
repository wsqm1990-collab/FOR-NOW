#!/usr/bin/env python3
"""Adds new voice blocks to the app without touching the clips it already has.

Reads audio/vozes-novas.json (for each language, block and voice: the ElevenLabs takes, best
first), downloads the first take, cuts it into one clip per sentence by what is actually said
(tools/audio-alinhar.py, script audio/roteiro-<lang>.json), and if a sentence was not heard well it
tries the next take for that sentence. The clips join native/midia/voz (Portuguese) or
native/midia/voz-<lang>/, and their map joins web/src/voz-<lang>.json; every other clip stays.
Writes the report to audio/vozes-novas-relatorio.txt.
Usage: python3 tools/audio-novas.py audio/vozes-novas.json"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
rel = []


def baixar(url, destino):
    ultimo = None
    for tent in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'ForNowApp/1.0'}), timeout=120) as r, open(destino, 'wb') as f:
                f.write(r.read())
            return
        except Exception as e:  # noqa: BLE001
            ultimo = e
            time.sleep(3 * (tent + 1))
    raise ultimo


def cortar(lang, blocos, voz, tomada, url, tmp):
    """Cuts one take of the given blocks for one voice; returns {sentence: clip file}."""
    pack = os.path.join(tmp, f'pack-{lang}-{voz}-{tomada}')
    out = os.path.join(tmp, f'split-{lang}-{voz}-{tomada}')
    rot = json.load(open(os.path.join(RAIZ, 'audio', f'roteiro-{lang}.json'), encoding='utf-8'))
    rot['blocos'] = [b for b in rot['blocos'] if b['id'] in blocos]
    rot['vozes'] = {voz: rot['vozes'][voz]}
    os.makedirs(os.path.join(pack, 'vozes', voz), exist_ok=True)
    for b in blocos:
        baixar(url, os.path.join(pack, 'vozes', voz, b + '.mp3'))
    rp = os.path.join(tmp, f'roteiro-{lang}-{voz}-{tomada}.json')
    json.dump(rot, open(rp, 'w', encoding='utf-8'), ensure_ascii=False)
    r = subprocess.run([sys.executable, os.path.join(RAIZ, 'tools', 'audio-alinhar.py'), pack, out, rp], capture_output=True, text=True)
    rel.append(f'  {lang}/{voz} tomada {tomada + 1}: ' + (r.stdout.strip().splitlines() or ['(sem saída)'])[0])
    if r.returncode:
        rel.append('   ' + r.stderr.strip()[-400:])
        return {}, out
    mapa = json.load(open(os.path.join(out, f'voz-{lang}.json'), encoding='utf-8')).get(voz, {})
    return mapa, out


def guardar_fontes(cfg):
    """Keeps every take in the repository (audio/fontes-voz/), since the links expire: the blocks
    can then be cut again later without asking ElevenLabs for new ones."""
    pasta = os.path.join(RAIZ, 'audio', 'fontes-voz')
    os.makedirs(pasta, exist_ok=True)
    for it in cfg['itens']:
        for k, url in enumerate(it['tomadas']):
            dest = os.path.join(pasta, f"{it['idioma']}-{it['voz']}-{it['bloco']}-t{k + 1}.mp3")
            if os.path.exists(dest):
                continue
            try:
                baixar(url, dest)
                rel.append(f'guardou {os.path.basename(dest)} ({os.path.getsize(dest) // 1024} KB)')
            except Exception as e:  # noqa: BLE001
                rel.append(f'não guardou {os.path.basename(dest)}: {e}')


def main():
    cfg = json.load(open(sys.argv[1], encoding='utf-8'))
    guardar_fontes(cfg)
    if cfg.get('so_guardar'):
        open(os.path.join(RAIZ, 'audio', 'vozes-novas-relatorio.txt'), 'w', encoding='utf-8').write('\n'.join(rel) + '\n')
        print('\n'.join(rel))
        return
    novos = {}
    with tempfile.TemporaryDirectory() as tmp:
        for it in cfg['itens']:
            lang, voz, bloco = it['idioma'], it['voz'], it['bloco']
            frases = next(b['frases'] for b in json.load(open(os.path.join(RAIZ, 'audio', f'roteiro-{lang}.json'), encoding='utf-8'))['blocos'] if b['id'] == bloco)
            achadas = {}
            for k, url in enumerate(it['tomadas']):
                falta = [f for f in frases if f not in achadas]
                if not falta:
                    break
                try:
                    mapa, out = cortar(lang, [bloco], voz, k, url, tmp)
                except Exception as e:  # noqa: BLE001
                    rel.append(f'  {lang}/{voz} tomada {k + 1}: FALHOU {e}')
                    continue
                for f in falta:
                    if f in mapa:
                        achadas[f] = os.path.join(out, 'voz', mapa[f])
            pasta = 'voz' if lang == 'pt' else f'voz-{lang}'
            dest = os.path.join(RAIZ, 'native', 'midia', pasta, voz)
            os.makedirs(dest, exist_ok=True)
            for f, arq in achadas.items():
                shutil.copy(arq, os.path.join(dest, os.path.basename(arq)))
                novos.setdefault(lang, {}).setdefault(voz, {})[f] = f'midia/{pasta}/{voz}/{os.path.basename(arq)}'
            faltaram = [f for f in frases if f not in achadas]
            rel.append(f'{lang}/{voz} {bloco}: {len(achadas)} de {len(frases)} frases' + (f'; faltaram {faltaram} (o app lê com a voz do celular)' if faltaram else ''))
    for lang, vozes in novos.items():
        caminho = os.path.join(RAIZ, 'web', 'src', f'voz-{lang}.json')
        mapa = json.load(open(caminho, encoding='utf-8'))
        for voz, m in vozes.items():
            mapa.setdefault(voz, {}).update(m)
        json.dump(mapa, open(caminho, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)
    open(os.path.join(RAIZ, 'audio', 'vozes-novas-relatorio.txt'), 'w', encoding='utf-8').write('\n'.join(rel) + '\n')
    print('\n'.join(rel))


if __name__ == '__main__':
    main()
