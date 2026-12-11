/* ═══════════════════════════════════════════════════════════════════
   CENTRAL DO CORRETOR — CONFIGURAÇÃO
   ───────────────────────────────────────────────────────────────────
   O jeito mais fácil: abra a Central, toque em "Meus dados" e preencha.
   Os dados ficam guardados no seu navegador.

   Se quiser que os dados já venham prontos em qualquer aparelho,
   preencha também aqui embaixo (entre as aspas) e salve o arquivo.
   Não apague vírgulas, aspas nem chaves { }.
   ═══════════════════════════════════════════════════════════════════ */
window.CC_CONFIG = {
  corretor: {
    nome: "",            // como você assina no dia a dia. Ex.: "Ana Souza"
    nomeCompleto: "",    // nome completo para contratos. Ex.: "Ana Maria de Souza"
    marca: "",           // nome da imobiliária ou marca. Ex.: "Souza Imóveis"
    creci: "",           // Ex.: "CRECI-SP 123456-F"
    cnai: "",            // Ex.: "12345" (deixe vazio se não tiver)
    whatsapp: "",        // Ex.: "(11) 91234-5678"
    email: "",           // Ex.: "contato@souzaimoveis.com.br"
    site: "",            // Ex.: "souzaimoveis.com.br"
    endereco: ""         // Ex.: "Rua das Flores, 100 - Centro - São Paulo/SP"
  },

  /* OPCIONAL (avançado): nuvem para ver os mesmos dados no celular e no computador.
     Crie um projeto grátis no Firebase (Realtime Database + login por e-mail)
     e cole aqui a configuração "firebaseConfig" do SEU projeto.
     Enquanto ficar null, tudo funciona só no aparelho (sem nuvem). */
  firebase: null
  /* Exemplo:
  firebase: {
    apiKey: "COLE-AQUI",
    authDomain: "seu-projeto.firebaseapp.com",
    databaseURL: "https://seu-projeto-default-rtdb.firebaseio.com",
    projectId: "seu-projeto",
    storageBucket: "seu-projeto.firebasestorage.app",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:0000000000000000"
  }
  */
};
