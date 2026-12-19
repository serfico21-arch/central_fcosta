/* WFC — ao clicar no ícone da extensão, abre o WhatsApp Web.
   Se já houver uma aba do WhatsApp Web aberta, só leva você até ela. */
var WHATS = 'https://web.whatsapp.com/';

chrome.action.onClicked.addListener(function () {
  chrome.tabs.query({ url: WHATS + '*' }, function (abas) {
    if (abas && abas.length) {
      var aba = abas[0];
      chrome.tabs.update(aba.id, { active: true });
      chrome.windows.update(aba.windowId, { focused: true });
    } else {
      chrome.tabs.create({ url: WHATS });
    }
  });
});
