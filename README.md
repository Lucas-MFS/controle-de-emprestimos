# Controle de empréstimos

Aplicação para registrar empréstimos de livros e jogos, consultar o histórico e marcar devoluções. Projeto 2 de Desenvolvimento de Software para a Web (ELC1090) da UFSM.

## Demonstração

![Cadastro de um empréstimo e registro da devolução na Estante](./docs/estante.gif)

## Acesso

[Abrir a Estante](https://estante-lucas-mfs.grittybanjo9.chatgpt.site). A versão pública usa um banco SQLite gerenciado (Cloudflare D1). Use dados fictícios ao testar a demonstração pública.

## Execução local

Com Node.js 24 ou superior, execute `node server.js` e abra [localhost:3000](http://localhost:3000). O app usa os módulos HTTP e SQLite do Node.js e não requer instalação de dependências.

O banco local é criado automaticamente em `data/emprestimos.sqlite`. A porta pode ser definida por `PORT`. O ambiente publicado tem um banco separado.

## Desenvolvedor

Lucas Medeiros Figueiredo dos Santos

## Proposta

Centralizar o registro de livros e jogos emprestados, com a identificação de quem recebeu o item e o histórico de devoluções.

## Cooperação

A professora dispensou os testes e o feedback de colegas para esta entrega.

## API

| Método | Caminho | Operação |
| --- | --- | --- |
| GET | `/api/emprestimos` | Lista o histórico |
| POST | `/api/emprestimos` | Cadastra um empréstimo com `item`, `pessoa` e `data` no formato AAAA-MM-DD |
| PATCH | `/api/emprestimos/:id/devolucao` | Marca a devolução |

## Tecnologias e créditos

- HTML, CSS e JavaScript no frontend.
- Node.js e SQLite no backend.
- Cloudflare Workers e D1 na versão hospedada pelo Sites.
- Desenvolvimento inicial com auxílio do Codex.
- [Enunciado e instruções do Projeto 2](https://github.com/AndreaInfUFSM/elc1090-2026b/blob/main/classes/09/README.md)
