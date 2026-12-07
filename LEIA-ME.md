# Lise Cozinha: arquivos do site e do sistema

## O que é cada arquivo
- `index.html`: página inicial pública focada em venda (oferta, calculadora de economia, kits de 6/10/20/30, categorias, novidades, entrega e preços, dúvidas).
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
- Em `index.html`: `INSTAGRAM='lisecozinhafit'` — já preenchido (perfil confirmado: @lisecozinhafit). Ele alimenta o link do Instagram no rodapé.

## Pedidos do site no sistema
Menu ☰ > **Pedidos online**: chegam com aviso de novos. Abra o pedido para ver tudo, falar com o cliente pelo WhatsApp, **confirmar e levar para a Cozinha** (vira pedido normal, com baixa de estoque) ou cancelar.

## Como funciona o cadastro por telefone (privacidade)
- Quem digita o telefone vê o nome, a cidade e o bairro salvos e pode repetir o último pedido. A rua e o número NÃO são devolvidos: o cliente digita de novo (o navegador dele lembra sozinho).
- A busca é limitada (20 por hora por conexão) para ninguém varrer telefones. Os dados completos só aparecem para a equipe logada.
- Os preços e pratos do cardápio ficam dentro do próprio arquivo. Se mudar um preço no sistema, o cardápio online ainda não muda sozinho.

## Página de vendas e loja: o que vende
- **Kits e calculadora** na página inicial: o cliente escolhe quantas marmitas quer, vê o preço e a economia e cai na loja já no "modo kit" (`cardapio.html?kit=10`), com barra de progresso e o botão "Misturar para mim".
- **Na loja:** incentivo no carrinho ("adicione mais 2 e ganhe 5% OFF"), preço por marmita, aviso de pedido salvo para quem volta, repetir último pedido.
- **Próxima rota de entrega** calculada pela data (segundas e quartas).
- **Depoimentos:** em `index.html`, preencha `DEPOIMENTOS=[{nome:'Maria, Tubarão',texto:'...'}]` só com falas reais de clientes (com autorização). Sem isso, a seção não aparece.
- **Busca no Google:** a página inicial já tem os dados do negócio (endereço, horário, cidades) para o Google. Crie e preencha o Perfil da Empresa no Google com as mesmas informações e fotos.
