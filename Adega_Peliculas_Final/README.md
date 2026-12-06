# Adega Películas — Projeto de Extensão

Sistema web desenvolvido na disciplina de Programação Web da Univali para a Adega Películas, microempresa de películas automotivas. Permite simular orçamentos, agendar serviços e administrar preços, clientes, orçamentos e agendamentos. WhatsApp e e-mail abrem aplicativos externos, sem envio automático.

## Integrantes
- Jorge Alexsandro Espinoza de Oliveira
- Henrique de Queiroz Miranda
- Isaque Hidalgo Forte

## Tecnologias e arquitetura
- Frontend: HTML, CSS e JavaScript, na pasta `public/`.
- Backend: Node.js 22, Express, em `server.js`.
- Banco: SQLite, com better-sqlite3; estrutura em `banco.sql`.
- Frontend e API são servidos pelo mesmo processo Express.

## Instalação local (Windows PowerShell)
Instale Node.js 22 e abra o terminal na pasta que contém `package.json`.

```powershell
npm install
Copy-Item .env.example .env
node --env-file=.env server.js
```

Alternativamente, sem arquivo .env:

```powershell
$env:ADMIN_SENHA = "AdegaDemo2026"
npm start
```

Acesse http://localhost:3000 e http://localhost:3000/admin.html.

## Variáveis de ambiente
- `ADMIN_SENHA`: obrigatória; senha do painel.
- `PORT`: opcional; padrão 3000.
- `DB_PATH`: opcional; padrão `dados.db` na pasta do servidor.

O arquivo `.env.example` contém valores de exemplo. O comando `npm start` não carrega `.env` automaticamente; use o comando `node --env-file=.env server.js` ou configure as variáveis no terminal. Não publique `.env` nem bancos com dados pessoais.

## Credenciais de demonstração local
- Usuário HTTP Basic: `admin` (preenchido pelo frontend).
- Senha: `AdegaDemo2026`, quando usada a configuração de exemplo acima.
- O painel solicita apenas a senha. Use dados fictícios. A senha de produção é diferente e deve ser fornecida ao professor por canal privado, se necessário.

## Banco de dados
O servidor cria automaticamente as tabelas `precos`, `agendamentos`, `orcamentos` e `bloqueios` e insere 12 registros iniciais de preços quando a tabela está vazia. Para popular um banco novo, basta iniciar o servidor. O script `banco.sql` documenta a estrutura para banco novo; não execute sobre banco existente. Orçamentos e agendamentos de teste podem ser criados pela interface.

## Deploy (produção)
- Sistema: https://adega-peliculas.onrender.com/
- Repositório: https://github.com/jo0601-web/adega_peliculas
- Hospedagem: Render Web Service; branch main; Root Directory: `Adega_Peliculas_Final`; Build: `npm install`; Start: `npm start`.
- Configure `ADMIN_SENHA` no painel do Render com senha exclusiva. O Render fornece `PORT`.
- Frontend e backend utilizam o mesmo endereço; a API é acessada por caminhos relativos `/api/`.
- No plano gratuito, o banco local pode perder dados em reinícios ou novos deploys. Utilize dados fictícios para demonstração. Para uso real, configure armazenamento persistente e backups, revise segurança, privacidade, preços e dados de contato da empresa.

## Demonstração sem servidor
Live Server na porta 5500 em localhost utiliza dados fictícios no navegador. Não é o modo de produção.
