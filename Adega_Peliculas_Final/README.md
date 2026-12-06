# Adega Películas — entrega III

Sistema monolítico: HTML, CSS, JavaScript, Node.js, Express e SQLite.

## Instalação local (PowerShell)
```powershell
npm install
$env:ADMIN_SENHA = "TroquePorUmaSenhaForte"
npm start
```
Abra http://localhost:3000 e http://localhost:3000/admin.html. O banco é criado automaticamente. `banco.sql` documenta a estrutura para um banco novo; não execute sobre banco existente. Os preços iniciais são inseridos pelo servidor.

## Publicação no Render
1. Envie os arquivos desta pasta ao GitHub, sem banco real ou senhas.
2. Crie um Web Service conectado ao repositório. Build: `npm install`; Start: `npm start`.
3. Defina `ADMIN_SENHA` com senha forte e exclusiva.
4. Para uso real, configure um disco persistente (pode exigir plano pago), montado em `/var/data`, e variável `DB_PATH=/var/data/dados.db`. Sem disco persistente, use apenas dados fictícios: os registros podem desaparecer.
5. Acesse a URL HTTPS fornecida e teste orçamento, agenda, painel e persistência após reinício.

## Antes da publicação real
Edite LOJA, ENDERECO, HORARIO e WA em public/index.html com dados autorizados pela empresa. Revise preços, horários, privacidade, controle de acesso e backups. WhatsApp e e-mail abrem aplicativos externos, sem envio automático.

## Demonstração local
Live Server na porta 5500 em localhost usa dados fictícios no navegador. Não é o modo de produção.
