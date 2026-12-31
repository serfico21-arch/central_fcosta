/* O robô se chamava Lara até 22/12/2026 e hoje é FCosta Virtual (masculino).
   Troca só o nome nos textos que o Sérgio já tinha salvos, e só quando o texto fala do robô:
   "Lara" também pode ser o nome de um cliente. A extensão WFC tem uma cópia desta função. */
function nomeRobo(t) {
  t = String(t == null ? '' : t);
  if (!/(^|[^A-Za-zÀ-ú])Lara(?![A-Za-zÀ-ú])/.test(t) || !/92761-?4331|assistente|rob[oôó]|virtual/i.test(t)) return t;
  var M = { a: 'o', A: 'O', da: 'do', na: 'no', pela: 'pelo', 'à': 'ao' };
  return t.replace(/(^|[^A-Za-zÀ-ú])Lara(\*?), (?:(?:a|minha|nossa) )?assistente virtual(?: do (?:Pastor )?Sérgio(?: Costa)?)?(?![A-Za-zÀ-ú])/g, '$1Lara$2')
    .replace(/(^|[^A-Za-zÀ-ú])(a|A|da|na|pela|à) (\*?)Lara(?![A-Za-zÀ-ú])/g, function (m, x, art, n) { return x + M[art] + ' ' + n + 'FCosta Virtual'; })
    .replace(/(^|[^A-Za-zÀ-ú])Lara(?![A-Za-zÀ-ú])/g, '$1FCosta Virtual')
    .replace(/(FCosta Virtual\*?: )ela /g, '$1ele ').replace(/(FCosta Virtual[^.!?]*(?:https?:\S+)?[^.!?]*[.!?] )Ela (responde|anota|atende|filtra)/g, '$1Ele $2');
}
/* respostas e fluxos salvos; devolve true se mudou alguma coisa */
function nomeRoboLista(l) {
  var mudou = false;
  (l || []).forEach(function (x) {
    if (!x || typeof x !== 'object') return;
    ['texto', 'titulo', 'nome'].forEach(function (k) { if (typeof x[k] === 'string') { var n = nomeRobo(x[k]); if (n !== x[k]) { x[k] = n; mudou = true; } } });
    if (Array.isArray(x.passos) && nomeRoboLista(x.passos)) mudou = true;
    if (/^\/?lara$/i.test(x.atalho || '') && !l.some(function (y) { return y !== x && /^\/?virtual$/.test(y.atalho || ''); })) { x.atalho = x.atalho.charAt(0) === '/' ? '/virtual' : 'virtual'; mudou = true; }
  });
  return mudou;
}
