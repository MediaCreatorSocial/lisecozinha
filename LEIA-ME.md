# Lise Cozinha: arquivos do site e do sistema

## O que é cada arquivo
- `index.html`: página inicial pública (a Lise Cozinha, novidades, categorias, como pedir, entregas, dúvidas).
- `cardapio.html`: loja. O cliente monta o pedido, se identifica pelo telefone (busca o cadastro e repete o pedido anterior) e o pedido fica salvo no banco antes de abrir o WhatsApp.
- `questionario.html`: questionário de preferências alimentares (marmitas personalizadas).
- `sistema.html`: o sistema da equipe (login). ATENÇÃO: ele mudou de `index.html` para `sistema.html`.
- `config.js`: dados públicos do Supabase.
- `schema.sql`: tabelas e funções do banco.
- pasta `img`, `logo.png`, ícones, `manifest.webmanifest`, `sw.js`.

## Passo a passo para publicar
1. **Supabase:** abra o SQL Editor, apague o que estiver lá, cole TODO o `schema.sql` e clique em Run. Pode rodar de novo quantas vezes quiser (não apaga nada). Ele cria as tabelas de clientes e pedidos do site e as funções que o site usa.
2. **GitHub:** envie TODOS os arquivos e a pasta `img` (Add file > Upload files). Se já existia um `index.html` antigo (o sistema), ele será substituído pela página inicial, e o sistema passa a ficar em `sistema.html`.
3. **Cloudflare:** espera cerca de um minuto e abra o site. Ctrl + F5 para ignorar a versão guardada.
4. **Equipe:** o sistema agora abre em `seusite.pages.dev/sistema.html`. Quem tinha instalado o ícone na tela inicial deve remover e instalar de novo a partir desse endereço.

## Preencha dois dados
- Em `index.html` e `cardapio.html`, no começo do script: `const WHATS=''` com o WhatsApp da Lise (55 + DDD + número, só números). Sem isso, o cliente escolhe para quem enviar a mensagem.
- Em `index.html`: `INSTAGRAM=''` com o @ da Lise (sem o @). Ele ativa o botão "Seguir no Instagram".

## Pedidos do site no sistema
Menu ☰ > **Pedidos online**: chegam com aviso de novos. Abra o pedido para ver tudo, falar com o cliente pelo WhatsApp, **confirmar e levar para a Cozinha** (vira pedido normal, com baixa de estoque) ou cancelar.

## Como funciona o cadastro por telefone (privacidade)
- Quem digita o telefone vê o nome, a cidade e o bairro salvos e pode repetir o último pedido. A rua e o número NÃO são devolvidos: o cliente digita de novo (o navegador dele lembra sozinho).
- A busca é limitada (20 por hora por conexão) para ninguém varrer telefones. Os dados completos só aparecem para a equipe logada.
- Os preços e pratos do cardápio ficam dentro do próprio arquivo. Se mudar um preço no sistema, o cardápio online ainda não muda sozinho.
