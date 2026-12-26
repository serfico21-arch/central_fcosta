#!/usr/bin/env python3
"""Gera icones-fcosta.css e icones-fcosta.woff2: só os ícones Tabler que a Central usa.
Antes cada página baixava os ~6.000 ícones (820 KB) de outro site; agora são poucos KB daqui mesmo.
Ícone que não estiver aqui continua funcionando: icones-fcosta.js busca o pacote completo.
Rodar na pasta do repositório ao usar um ícone novo:
  npm pack @tabler/icons-webfont@3.31.0 && tar xzf tabler-icons-webfont-3.31.0.tgz
  pip install fonttools brotli
  python3 .github/scripts/gerar-icones.py package/dist
"""
import glob, os, re, sys
from fontTools import subset

dist = sys.argv[1]
css = open(os.path.join(dist, 'tabler-icons.min.css'), encoding='utf-8').read()
codigo = dict(re.findall(r'\.ti-([a-z0-9-]+):before\{content:"\\([0-9a-f]+)"\}', css))

usados = set()
for f in glob.glob('*.html') + glob.glob('*.js') + glob.glob('*.json'):
    t = open(f, encoding='utf-8', errors='ignore').read()
    usados.update(re.findall(r'\bti-([a-z0-9-]+)', t))
    # nomes montados no código: 'ti-' + (aberto ? 'eye-off' : 'eye')
    if 'ti-' in t:
        usados.update(re.findall(r"""['"]([a-z0-9-]{2,40})['"]""", t))
usados |= {n + '-filled' for n in usados}
nomes = sorted(n for n in usados if n in codigo)

op = subset.Options(flavor='woff2', layout_features=[], notdef_outline=True)
fonte = subset.load_font(os.path.join(dist, 'fonts', 'tabler-icons.woff2'), op)
s = subset.Subsetter(op)
s.populate(unicodes=[int(codigo[n], 16) for n in nomes])
s.subset(fonte)
subset.save_font(fonte, 'icones-fcosta.woff2', op)

with open('icones-fcosta.css', 'w', encoding='utf-8') as o:
    o.write('/* GERADO por .github/scripts/gerar-icones.py, não editar à mão.\n'
            '   Tabler Icons 3.31.0 (https://tabler.io), licença MIT, só os ícones usados na Central. */\n'
            '@font-face{font-family:"tabler-icons";font-style:normal;font-weight:400;font-display:block;'
            'src:url("icones-fcosta.woff2?v=1") format("woff2")}\n'
            '.ti{font-family:"tabler-icons"!important;speak:none;font-style:normal;font-weight:normal;font-variant:normal;'
            'text-transform:none;line-height:1;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}\n')
    o.write(''.join('.ti-%s:before{content:"\\%s"}' % (n, codigo[n]) for n in nomes) + '\n')
print(len(nomes), 'ícones,', os.path.getsize('icones-fcosta.woff2') // 1024, 'KB de letra,', os.path.getsize('icones-fcosta.css') // 1024, 'KB de css')
