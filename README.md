# Reinos de Éter — frontend Vercel

## Arquitetura
- Vercel hospeda os arquivos do jogo (site).
- O servidor multiplayer Node.js + Socket.IO permanece em uma hospedagem de backend que suporte conexões WebSocket persistentes.
- O cliente aponta para o backend pela variável `window.GAME_SERVER_URL` em `public/config.js`.

## Publicar o site na Vercel
1. Envie esta pasta para um repositório GitHub.
2. Entre em https://vercel.com e importe o repositório.
3. Framework Preset: Other.
4. Build Command: deixe vazio.
5. Output Directory: `public`.
6. Deploy.

## Conectar o servidor multiplayer
1. Hospede o servidor Node.js (arquivo `server.js` do pacote original) em um serviço que aceite conexões WebSocket persistentes.
2. Configure CORS no backend para aceitar o domínio do seu site Vercel.
3. Abra `public/config.js` e configure:
   `window.GAME_SERVER_URL = "https://URL-DO-SEU-SERVIDOR";`
4. Faça commit e push no GitHub. A Vercel publicará a nova versão automaticamente.

## Importante
A Vercel é usada aqui para hospedar o frontend. Não estamos colocando o servidor Socket.IO persistente em uma função serverless da Vercel. O backend continua separado para manter as sessões multiplayer e a conexão em tempo real.

## Arquivos
- `public/`: jogo no navegador
- `public/config.js`: URL do backend multiplayer
- `vercel.json`: configuração de publicação
