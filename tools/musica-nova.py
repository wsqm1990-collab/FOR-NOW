#!/usr/bin/env python3
"""
New songs made on ElevenLabs, into the app: downloads each link in a list (links are valid for some
hours), then makes it like the app's other songs (tools/midia-real.py): silence cut at the ends, peaks
rounded, a short fade in and out (songs pass into each other in the app), leveled to -23 LUFS, and an 8D
version. Writes native/midia/musicas/<id>.ogg and native/midia/8d/musicas/<id>.ogg.
With "destino": "web" (in the list) they go with the page instead: web/sons/musicas/<id>.ogg (96 kbps) and
web/sons/8d/musicas/<id>.ogg (64 kbps), so they reach the phone through the automatic update, with no new APK
(the app lists them in MUSICA_WEB). A song can also come from a file ("arquivo") instead of a link.
Usage: python3 tools/musica-nova.py audio/musicas-novas.json
"""
import json, os, subprocess, sys, tempfile, time, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import midia_lib as M  # noqa: E402
from som8d import oito_d  # noqa: E402

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
MIDIA = os.path.join(RAIZ, 'native', 'midia')


def baixar(url, destino):
    ultimo = None
    for tent in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'ForNowApp/1.0'})
            with urllib.request.urlopen(req, timeout=180) as r, open(destino, 'wb') as f:
                f.write(r.read())
            return
        except Exception as e:  # noqa: BLE001
            ultimo = e
            time.sleep(3 * (tent + 1))
    raise ultimo


def duracao(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def main():
    lista = json.load(open(sys.argv[1], encoding='utf-8'))
    web = lista.get('destino') == 'web'
    falhas = 0
    with tempfile.TemporaryDirectory() as pasta:
        for it in lista['faixas']:
            print(f"{it['id']} {it['nome']}")
            origem = os.path.join(pasta, it['id'] + '.mp3')
            try:
                if it.get('arquivo'):
                    origem = it['arquivo'] if os.path.isabs(it['arquivo']) else os.path.join(RAIZ, it['arquivo'])
                else:
                    baixar(it['url'], origem)
                d = duracao(origem)
                if d < 60:
                    raise RuntimeError(f'not a full song ({d:.0f} s)')
                x = M.ler(origem)
                antes = M.bandas(x)
                x = M.cortar_silencio(x)
                x = M.suavizar_picos(x)
                x = M.fades(x, 1.5, 4.0)
                y, g = M.nivelar(x, -23.0)
                if web:
                    nome = os.path.join(RAIZ, 'web', 'sons', 'musicas', it['id'] + '.ogg')
                    M.gravar(y, nome, 96)
                    M.gravar(oito_d(y, 15.0, False), os.path.join(RAIZ, 'web', 'sons', '8d', 'musicas', it['id'] + '.ogg'), 64)
                else:
                    nome = os.path.join(MIDIA, 'musicas', it['id'] + '.ogg')
                    M.gravar(y, nome, 128)
                    M.gravar(oito_d(y, 15.0, False), os.path.join(MIDIA, '8d', 'musicas', it['id'] + '.ogg'), 96)
                i, tp = M.medir(y)
                print(f'   pronto: {len(y) / M.SR:.0f} s, ganho {g:+.1f} dB, {i:.1f} LUFS, pico {tp:.1f} dBFS, bandas antes {antes} depois {M.bandas(y)}, {os.path.getsize(nome) // 1024} KB')
            except Exception as e:  # noqa: BLE001
                falhas += 1
                print(f'   FALHOU: {e}')
    sys.exit(1 if falhas else 0)


if __name__ == '__main__':
    main()
