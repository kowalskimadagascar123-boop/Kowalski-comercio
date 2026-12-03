# Kowalski Prospect

Aplicação web para prospectar empresas que podem precisar de um site. Stack: React + TypeScript (client), Node.js + Express + TypeScript (server), SQLite.

**Status: Etapa 1** (estrutura, banco de dados e painel). Pesquisa com Google Places (Etapa 2), WhatsApp (Etapa 3) e negociações (Etapa 4) ainda não foram feitas.

## Requisitos
- Node.js 20 ou superior (https://nodejs.org)

## Instalação
```bash
npm run install:all
cp .env.example server/.env   # edite e preencha os valores
```

## Executar (desenvolvimento)
```bash
npm run dev
```
- Interface: http://localhost:5173
- API: http://localhost:3001

O banco SQLite é criado sozinho em `server/data/kowalski.db`.

## Produção local
```bash
npm run build
npm start      # abre tudo em http://localhost:3001
```

## Segurança
- A chave `GOOGLE_PLACES_API_KEY` fica só em `server/.env` (backend). Nunca coloque chaves no frontend.
- `.env` e o banco `.db` estão no `.gitignore`.

## Enviar para o GitHub
1. Crie um repositório vazio em https://github.com/new
2. No terminal, dentro da pasta do projeto:
```bash
git init            # pule se a pasta já tiver .git
git add .
git commit -m "Kowalski Prospect - Etapa 1"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/kowalski-prospect.git
git push -u origin main
```
