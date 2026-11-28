import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const dataDir = process.env.DATA_DIR || fileURLToPath(new URL('./data/', import.meta.url));
mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(join(dataDir, 'emprestimos.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS emprestimos (
    id INTEGER PRIMARY KEY,
    item TEXT NOT NULL,
    pessoa TEXT NOT NULL,
    data TEXT NOT NULL,
    devolvido_em TEXT
  ) STRICT
`);

const listar = db.prepare('SELECT * FROM emprestimos ORDER BY data DESC, id DESC');
const cadastrar = db.prepare('INSERT INTO emprestimos (item, pessoa, data) VALUES (?, ?, ?) RETURNING *');
const buscar = db.prepare('SELECT * FROM emprestimos WHERE id = ?');
const devolver = db.prepare(`
  UPDATE emprestimos
  SET devolvido_em = COALESCE(devolvido_em, ?)
  WHERE id = ?
  RETURNING *
`);
const arquivos = new Map([
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
]);

function json(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

async function lerJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= 8192) chunks.push(chunk);
  }
  if (size > 8192) throw new Error('Corpo muito grande');
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function dataValida(data) {
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const dia = new Date(data);
  return !Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 10) === data;
}

const server = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    const arquivo = arquivos.get(path);
    if (request.method === 'GET' && arquivo) {
      const [nome, tipo] = arquivo;
      const conteudo = await readFile(new URL('./public/' + nome, import.meta.url));
      response.writeHead(200, {
        'Content-Type': tipo + '; charset=utf-8',
        'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'",
        'X-Content-Type-Options': 'nosniff',
      });
      return response.end(conteudo);
    }

    if (path === '/api/emprestimos' && request.method === 'GET') {
      return json(response, 200, listar.all());
    }

    if (path === '/api/emprestimos' && request.method === 'POST') {
      if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
        return json(response, 415, { erro: 'Envie os dados como JSON.' });
      }

      let entrada;
      try {
        entrada = await lerJson(request);
      } catch {
        return json(response, 400, { erro: 'Envie um JSON válido de até 8 KB.' });
      }

      const item = typeof entrada?.item === 'string' ? entrada.item.trim() : '';
      const pessoa = typeof entrada?.pessoa === 'string' ? entrada.pessoa.trim() : '';
      const data = entrada?.data;
      if (!item || !pessoa || item.length > 100 || pessoa.length > 100 || !dataValida(data)) {
        return json(response, 400, { erro: 'Informe um item, uma pessoa e uma data válida.' });
      }

      return json(response, 201, cadastrar.get(item, pessoa, data));
    }

    const rota = /^\/api\/emprestimos\/([1-9]\d*)\/devolucao$/.exec(path);
    if (rota && request.method === 'PATCH') {
      const id = Number(rota[1]);
      const registro = Number.isSafeInteger(id) && buscar.get(id);
      if (!registro) return json(response, 404, { erro: 'Empréstimo não encontrado.' });
      return json(response, 200, devolver.get(new Date().toISOString(), id));
    }

    return json(response, 404, { erro: 'Página não encontrada.' });
  } catch (error) {
    console.error(error);
    if (!response.headersSent) return json(response, 500, { erro: 'Erro ao processar a solicitação.' });
    response.destroy();
  }
});

server.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => {
  console.log('Controle de empréstimos na porta ' + server.address().port);
});
