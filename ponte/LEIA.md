# Ponte do Claude com o Painel ADM

Serve para o Claude atualizar o Painel ADM do site (Firebase) sem depender do PC do Sérgio.

- **Pedido:** um arquivo `.json` em `ponte/pedidos/` num branch `claude/...`. Ao enviar, o robô (GitHub Actions) aplica.
- **Formato:** `{"descricao":"...","teste":false,"ops":[{"tipo":"atualizar|gravar|apagar","caminho":"fcosta_imoveis/ID","valor":{...}}]}`
- **teste: true** só mostra como está e como ficaria, sem gravar.
- **Resultado:** `ponte/feitos/` (com o valor antigo, para desfazer).
- **Espelho:** `ponte/espelho/` tem a cópia dos dados públicos do Painel (imóveis, config, blog). Dados de clientes e endereço completo dos imóveis não entram.
- **Liberado só:** fcosta_imoveis, fcosta_imoveis_paginas, fcosta_config, fcosta_dicas, fcosta_curiosidades, fcosta_secundario.
- **Chave:** secret `FIREBASE_ROBO` (conta de serviço do Firebase). Nunca no código.
- Mudou imóvel? As páginas fixas `comprar-*` só se refazem ao tocar "Publicar" no painel.
