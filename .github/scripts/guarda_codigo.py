"""Guarda do código: confere se os arquivos subidos à mão apagaram linhas feitas há pouco.
Escreve avisos em avisos-codigo.json (mantém os 30 últimos)."""
import json, os, subprocess, datetime

DIAS = 21          # olha o trabalho feito nos últimos 21 dias
MINIMO = 8         # só avisa se sumiram 8 linhas ou mais
ARQ = 'avisos-codigo.json'

def git(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True).stdout

antes = os.environ.get('ANTES', '')
if not antes or set(antes) == {'0'}:
    antes = 'HEAD~1'
commits = git('rev-list', '--reverse', f'{antes}..HEAD').split()
try:
    avisos = json.load(open(ARQ, encoding='utf-8'))
    if not isinstance(avisos, list): avisos = []
except Exception:
    avisos = []

limite = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=DIAS)).strftime('%Y-%m-%d')
novos = 0
for c in commits:
    if not git('log', '-1', '--format=%s', c).startswith('Add files via upload'):
        continue
    arquivos = [l.split('\t', 1)[1] for l in git('diff-tree', '--no-commit-id', '-r', '--name-status', c).splitlines() if l.startswith('M\t')]
    for f in arquivos:
        if not f.endswith(('.html', '.js', '.css', '.json', '.yml')) or f == ARQ:
            continue
        novo = set(git('show', f'{c}:{f}').splitlines())
        velho = set(git('show', f'{c}~1:{f}').splitlines())
        anteriores = git('log', f'--since={limite}', '--format=%H', f'{c}~1', '--', f).split()
        perdidas, de = set(), set()
        for p in anteriores:
            # só conta o que veio de OUTRO lugar (mudanças do Claude/robôs), não as suas próprias subidas
            if git('log', '-1', '--format=%s', p).startswith('Add files via upload'):
                continue
            for l in git('show', '--format=', p, '--', f).splitlines():
                if l.startswith('+') and not l.startswith('+++'):
                    s = l[1:]
                    if len(s.strip()) > 3 and s in velho and s not in novo and s not in perdidas:
                        perdidas.add(s)
                        de.add(git('log', '-1', '--format=%ad', '--date=format:%d/%m', p).strip())
        sumiu = len(perdidas)
        # (23/12/2026, v213) TROCA DE VERSÃO NÃO É PERDA: se a subida trouxe mais coisa nova do que tirou
        # (ex.: WFC 2.12, +1.251 / -171), é uma versão nova, não uma cópia velha. Só avisa quando
        # o arquivo subido é uma cópia VELHA: tirou mais do que trouxe, ou ficou igual a uma versão antiga.
        novas = set(l for l in novo if len(l.strip()) > 3) - velho
        def igual_a_antiga():
            for q in git('log', '-n', '15', '--format=%H', f'{c}~2', '--', f).split():
                ant = set(l for l in git('show', f'{q}:{f}').splitlines() if len(l.strip()) > 3)
                nv = set(l for l in novo if len(l.strip()) > 3)
                if ant and nv and len(ant & nv) / len(ant | nv) >= 0.95:
                    return True
            return False
        copia_velha = sumiu > len(novas) or (sumiu >= MINIMO and igual_a_antiga())
        if sumiu >= MINIMO and not copia_velha:
            print(f'OK: {f} é versão nova (+{len(novas)} linhas novas, -{sumiu} antigas) — sem aviso')
        if sumiu >= MINIMO and copia_velha:
            quando = git('log', '-1', '--format=%ad', '--date=format:%d/%m/%Y %H:%M', c).strip()
            avisos.append({'arquivo': f, 'quando': quando, 'linhas': sumiu,
                           'de': 'mudanças de ' + ', '.join(sorted(de)), 'antes': git('rev-parse', f'{c}~1').strip(),
                           'commit': c})
            novos += 1
            print(f'AVISO: {f} apagou {sumiu} linhas feitas antes')

# Tira os avisos que já foram resolvidos (o arquivo voltou a ter as linhas que tinham sumido).
resolvidos = 0
ficam = []
for a in avisos:
    try:
        f, c, ant = a['arquivo'], a['commit'], a['antes']
        velho = set(l for l in git('show', f'{ant}:{f}').splitlines() if len(l.strip()) > 3)
        sumidas = velho - set(git('show', f'{c}:{f}').splitlines())
        atual = set(git('show', f'HEAD:{f}').splitlines())
        trouxe = set(l for l in git('show', f'{c}:{f}').splitlines() if len(l.strip()) > 3) - velho
        if len(trouxe) >= a.get('linhas', 0):
            resolvidos += 1
            print(f'TIRADO: {f} era versão nova, não perda')
            continue
        if sumidas and len(sumidas - atual) < MINIMO:
            resolvidos += 1
            print(f'RESOLVIDO: {f} já tem de volta as linhas')
            continue
    except Exception:
        pass
    ficam.append(a)
avisos = ficam

if novos or resolvidos:
    json.dump(avisos[-30:], open(ARQ, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('avisos novos:', novos)
