#!/usr/bin/env python3
"""Gera busca-indice.js: as palavras que aparecem DENTRO de cada página da Central.
A caixa "Procurar" da Central usa este arquivo para achar uma palavra (ex.: cdhu)
mesmo quando ela só está escrita lá dentro da página.
Rodar na pasta do repositório:  python3 .github/scripts/gerar-indice-busca.py
"""
import html.parser, json, os, re, unicodedata, glob

PULAR = {'index.html', '404.html'}
PASTAS_FORA = ('r17/', 'vitrine-r17/', 'supabase/', 'sobrancelhas/', 'cadeira-cheia/')
PARADAS = set('''que com para por uma uns umas dos das nos nas aos the and you seu sua seus suas
mais como tem ser sao esta este isso essa esse ate sem sob pelo pela pelos pelas ele ela eles elas
voce aqui ali onde quando qual quais nao sim ja tambem muito pouco cada todo toda todos todas
foi era sera vai pode deve entre sobre apos antes depois ainda so outro outra outros outras'''.split())

def limpo(s):
    s = unicodedata.normalize('NFD', s)
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()

class Leitor(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pula = 0; self.titulo = ''; self.no_titulo = False; self.textos = []
    def handle_starttag(self, tag, a):
        a = dict(a)
        if tag in ('script', 'style', 'noscript', 'svg', 'template'): self.pula += 1
        if tag == 'title': self.no_titulo = True
        for k in ('placeholder', 'title', 'aria-label', 'alt', 'value'):
            v = a.get(k)
            if v and not (k == 'value' and tag == 'input' and a.get('type') in (None, 'hidden', 'text')): self.textos.append(v)
        if tag == 'meta' and a.get('name') in ('description', 'keywords'): self.textos.append(a.get('content') or '')
    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'noscript', 'svg', 'template') and self.pula: self.pula -= 1
        if tag == 'title': self.no_titulo = False
    def handle_data(self, d):
        if self.no_titulo: self.titulo += d
        elif not self.pula: self.textos.append(d)

def main():
    arqs = sorted(set(glob.glob('*.html') + glob.glob('*/index.html') + glob.glob('*/*.html')))
    lista, chaves, prefixos, bancos = [], {}, {}, {}
    for f in arqs:
        f = f.replace(os.sep, '/')
        if f in PULAR or f.startswith(PASTAS_FORA) or re.match(r'v-[a-z0-9]+\.html$', f): continue
        try: txt = open(f, encoding='utf-8', errors='ignore').read()
        except OSError: continue
        if 'http-equiv="refresh"' in txt.lower(): continue  # página que só redireciona
        # chaves do localStorage que a página usa (para a busca nos DADOS dizer em qual ferramenta está)
        if 'localStorage' in txt or 'nuvem-sync' in txt:
            js = ' '.join(re.findall(r'<script[^>]*>(.*?)</script>', txt, re.S))
            for k in set(re.findall(r'''['"`]([a-z][a-z0-9]*(?:_[a-z0-9]+)+_?)['"`]''', js)):
                if len(k) <= 40: chaves.setdefault(k, []).append(f)
            for k in set(re.findall(r'''['"`]([a-z][a-z0-9]*_)['"`]\s*\+''', js)):
                prefixos.setdefault(k, []).append(f)
        for b in set(re.findall(r'''indexedDB\.open\(\s*['"]([^'"]+)['"]''', txt) + re.findall(r'''DB_N(?:AME|OME)\s*=\s*['"]([^'"]+)['"]''', txt)):
            bancos.setdefault(b, []).append(f)
        p = Leitor()
        try: p.feed(txt)
        except Exception: pass
        titulo = re.sub(r'\s+', ' ', p.titulo).strip() or f
        vistas, palavras = set(), []
        for w in re.findall(r'[a-z0-9]+', limpo(titulo + ' ' + ' '.join(p.textos))):
            if (len(w) < 3 and not w.isdigit()) or w in PARADAS or len(w) > 30 or w in vistas: continue
            if w.isdigit() and len(w) > 6: continue  # números longos (CPF, telefone) ficam fora
            vistas.add(w); palavras.append(w)
        lista.append({'h': f, 't': titulo[:90], 'w': ' '.join(palavras[:1500])})
    with open('busca-indice.js', 'w', encoding='utf-8') as o:
        o.write('/* GERADO AUTOMATICAMENTE por .github/scripts/gerar-indice-busca.py — não editar à mão.\n'
                '   Palavras de dentro de cada página, para a busca da Central. */\n')
        o.write('window.BUSCA_INDICE=' + json.dumps(lista, ensure_ascii=False, separators=(',', ':')) + ';\n')
        o.write('window.BUSCA_CHAVES=' + json.dumps(chaves, ensure_ascii=False, separators=(',', ':')) + ';\n')
        o.write('window.BUSCA_BANCOS=' + json.dumps(bancos, ensure_ascii=False, separators=(',', ':')) + ';\n')
        o.write('window.BUSCA_PREFIXOS=' + json.dumps(prefixos, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(len(lista), 'páginas,', os.path.getsize('busca-indice.js') // 1024, 'KB')

main()
