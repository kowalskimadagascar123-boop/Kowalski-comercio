# Kowalski Prospect

Aplicação web para prospectar empresas que podem precisar de um site.
React + TypeScript (client) · Node.js + Express + TypeScript (server) · SQLite (nativo do Node).

## O que tem
- **Painel** com os indicadores e alerta de clientes que aguardam você.
- **Pesquisar empresas** com a Google Places API (New): categoria, região, nota máxima (padrão 3,5), quantidade (padrão 20) e prioridade para quem não tem site. Histórico de pesquisas.
- **Empresas**: busca, seleção individual ou geral, salvar como cliente, excluir. Sem site aparece primeiro. A mesma empresa nunca é cadastrada duas vezes (ID do Google Places).
- **Atendimento (WhatsApp)**: mensagem preparada e editável, botão que abre o WhatsApp (você aprova e envia manualmente), registro de envios e respostas.
- **Qualificação**: site? → interesse? → orçamento? Depois do valor informado a sequência para e avisa você.
- **Negociações**: 8 estados, orçamento e observações.
- **Configurações**: nome na assinatura e padrões da pesquisa.

## Requisitos
- Node.js **22.13 ou superior** (o SQLite vem embutido, sem compilar nada)
- Uma chave da Google Places API (New) com faturamento ativado no Google Cloud

## Instalação
```bash
npm run install:all
cp .env.example server/.env    # coloque sua chave em GOOGLE_PLACES_API_KEY
```

## Executar
```bash
npm run dev
```
Interface: http://localhost:5173 · API: http://localhost:3001  
Banco criado sozinho em `server/data/kowalski.db`.

Produção local: `npm run build && npm start` (tudo em http://localhost:3001).

## Observações importantes
- **Sem site identificado** significa que o Google não lista site próprio (perfis só de Instagram/Facebook contam como sem site). Não é prova de que a empresa não tem site.
- Empresas sem nota no Google ficam de fora, pois o filtro é por nota máxima.
- O app não envia mensagens sozinho: cada contato é aberto no WhatsApp e enviado por você. Respeite as regras do WhatsApp e quem pedir para não ser contatado (o sistema bloqueia novos registros para essas empresas).
- A chave da API fica só no backend (`server/.env`, ignorado pelo Git). A busca consome créditos do Google conforme o uso.
- Não há login: use apenas localmente ou atrás de uma proteção sua.

## Enviar para o GitHub
1. Crie um repositório vazio em https://github.com/new
2. Dentro da pasta do projeto:
```bash
git add .
git commit -m "Kowalski Prospect"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/kowalski-prospect.git
git push -u origin main
```
