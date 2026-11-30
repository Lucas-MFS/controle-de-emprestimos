# Estante — Controle de empréstimos

![Cadastro de um empréstimo e registro da devolução na Estante](./docs/estante.gif)

A Estante é uma aplicação web para registrar empréstimos de livros e jogos, consultar o histórico e marcar devoluções. O projeto foi desenvolvido para a disciplina de Desenvolvimento de Software para a Web (ELC1090) da UFSM.

## Acesso

[Abrir a Estante](https://estante-lucas-mfs.grittybanjo9.chatgpt.site)

A versão publicada usa Cloudflare D1 para armazenar os empréstimos no servidor. Use dados fictícios ao testar a demonstração pública.

## Desenvolvedor

Lucas Medeiros Figueiredo dos Santos — Sistemas de Informação

## Proposta

Centralizar o registro de livros e jogos emprestados. A aplicação permite consultar com quem está cada item, filtrar os empréstimos por status e registrar a data de devolução.

## Cooperação

A professora dispensou os testes e o feedback de colegas para esta entrega.

## Desenvolvimento

### Processo

Na primeira vez que tentei abrir a Estante, acessei `localhost:3000` e a página não carregou. Eu fiquei em dúvida se tinha o Node.js instalado. Com ajuda do Codex, usei o Node.js disponível no ambiente para iniciar o servidor e consegui testar o aplicativo no navegador.

Durante os testes, apareceu uma mensagem vermelha logo depois que cadastrei um empréstimo. Achei que o cadastro tinha falhado, mas o item já estava salvo e aparecia no histórico. O problema acontecia depois da gravação, quando o JavaScript tentava voltar o cursor para o campo do item. A correção foi buscar o campo pelo nome com `namedItem('item')`.

A escolha da hospedagem foi outra dificuldade. Eu queria publicar o projeto gratuitamente e precisava que os empréstimos continuassem salvos mesmo se o servidor reiniciasse. O plano gratuito do Render perderia o arquivo SQLite local em um reinício, e o PostgreSQL gratuito expiraria após 30 dias. Por isso, a versão pública ficou hospedada no Sites, com um banco Cloudflare D1 separado do banco de testes local.

Para gravar a demonstração, cadastrei um empréstimo, conferi que ele apareceu como pendente no histórico e marquei a devolução. Depois, conferi na tela se o status e a data da devolução tinham sido atualizados. Esse foi o fluxo que mostrei no GIF.

### Trechos de código

#### 1. Cadastro de empréstimo

```sql
INSERT INTO emprestimos (item, pessoa, data)
VALUES (?, ?, ?)
RETURNING id, item, pessoa, data, devolvido_em
```

Escolhi esse trecho porque ele mostra o caminho dos dados entre o formulário e o banco. O item, a pessoa e a data são enviados como parâmetros da consulta. O `RETURNING` devolve à API os dados do empréstimo recém-criado. O JavaScript recebe esses dados e atualiza o histórico sem recarregar a página.

[Ver implementação em `worker.js`](./worker.js#L57-L60)

#### 2. Registro da devolução

```sql
UPDATE emprestimos
SET devolvido_em = COALESCE(devolvido_em, ?)
WHERE id = ?
RETURNING id, item, pessoa, data, devolvido_em
```

Escolhi esse trecho porque uma segunda solicitação de devolução poderia sobrescrever a data que já estava no histórico. O `COALESCE` usa a nova data quando `devolvido_em` está vazio e mantém o valor original quando a devolução já foi registrada.

[Ver implementação em `worker.js`](./worker.js#L64-L69)

#### 3. Foco no formulário depois do cadastro

```js
form.elements.namedItem('item').focus();
```

Escolhi esse trecho porque ele veio de um erro que apareceu durante os testes. `form.elements.item` acessava um método da coleção de campos. Com `namedItem('item')`, o código encontra o campo pelo nome e devolve o cursor para ele após o cadastro.

[Ver implementação em `public/app.js`](./public/app.js#L100-L108)

## Execução local

Com Node.js 24 ou superior, execute `node server.js` na pasta do projeto e abra [localhost:3000](http://localhost:3000). O app usa os módulos HTTP e SQLite do Node.js e não precisa de dependências adicionais.

O banco local é criado automaticamente em `data/emprestimos.sqlite`. A porta pode ser definida pela variável `PORT`.

## API

| Método | Caminho | Operação |
| --- | --- | --- |
| `GET` | `/api/emprestimos` | Lista os empréstimos |
| `POST` | `/api/emprestimos` | Cadastra um empréstimo com `item`, `pessoa` e `data` no formato `AAAA-MM-DD` |
| `PATCH` | `/api/emprestimos/:id/devolucao` | Registra a devolução |

## Tecnologias

- **Frontend** — HTML, CSS e JavaScript.
- **Backend local** — Node.js e SQLite.
- **Versão publicada** — Cloudflare Workers e D1, hospedados pelo Sites.
- **Ferramentas de desenvolvimento** — Codex, Git e GitHub.

## Referências e créditos

- [Enunciado do Projeto 2](https://github.com/AndreaInfUFSM/elc1090-2026b/blob/main/classes/09/README.md)
- [Modelo de README da disciplina](https://github.com/AndreaInfUFSM/elc1090-2026b/blob/main/classes/09/assets/README.template.md)
- [Limites da hospedagem gratuita no Render](https://render.com/docs/free)
- Usei o Codex como apoio na implementação, na correção do erro do formulário, na publicação e na preparação deste README.
