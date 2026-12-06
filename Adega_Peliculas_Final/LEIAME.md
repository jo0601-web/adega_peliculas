# Películas automotivas — versão corrigida

Requisitos: Node.js 20 ou 22 e npm. Abra a pasta que contém package.json no terminal.

Windows PowerShell:

    npm install
    $env:ADMIN_SENHA = "MinhaSenhaForte123"
    npm start

Linux/macOS:

    npm install
    ADMIN_SENHA=MinhaSenhaForte123 npm start

Site: http://localhost:3000
Painel: http://localhost:3000/admin.html (senha definida acima).

O banco dados.db é criado automaticamente. Não abra o HTML diretamente pelo explorador.
Configure nome, endereço, horário e WhatsApp (WA) em public/index.html. Ajuste os preços pelo painel e substitua os espaços de fotos por imagens reais.

O simulador consulta os preços do SQLite; os orçamentos são registrados ao clicar em agendar este serviço ou enviar por WhatsApp. Agendamentos e bloqueios usam o mesmo banco. Horários são validados no fuso de Brasília. O painel usa autenticação básica; para publicação, configure HTTPS e revise privacidade/LGPD.

Teste manual: simule um orçamento, clique em agendar este serviço, escolha horário futuro e confirme. Abra o painel e confira as abas Agenda e Orçamentos. Tente reservar o mesmo horário em outra janela. Altere um preço no painel e volte ao simulador. Reinicie o servidor e confira a persistência.

Validação realizada: sintaxe JavaScript. Execução completa não verificada porque as dependências npm não estavam disponíveis no ambiente de edição.

## Live Server (demonstração)
Abra a pasta do projeto no VS Code, clique com o botão direito em public/index.html e escolha Open with Live Server. Use a porta padrão 5500. O painel de demonstração abre sem senha. Não publique este modo nem utilize dados reais. Os dados ficam no localStorage do navegador, não no SQLite. Use dados fictícios. Para o modo real, execute o Node na porta 3000 conforme as instruções anteriores. Não use outra porta para o Node sem ajustar demo.js.

## Adega Películas
Agenda mostra apenas serviços ativos; Histórico mostra concluídos e cancelados. Orçamentos novos são vinculados ao agendamento. O modo Live Server usa uma nova chave de armazenamento e não importa registros antigos. O modo Node mantém a senha e não vincula retroativamente registros antigos.

## Compartilhamento
Informe nome e WhatsApp com DDD ou e-mail. Salve o orçamento para exibir os links de envio; após agendar, os links aparecem na confirmação. WhatsApp e mailto abrem aplicativos externos com texto preenchido; não enviam automaticamente. Use dados fictícios no Live Server.
