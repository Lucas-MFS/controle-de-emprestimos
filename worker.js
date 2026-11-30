import { assets } from './worker-assets.js';

const api = '/api/emprestimos';
const columns = 'id, item, pessoa, data, devolvido_em';

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function dataValida(data) {
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const dia = new Date(data);
  return !Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 10) === data;
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const { method } = request;
    const asset = assets.get(pathname);
    if (asset && method === 'GET') {
      const [type, body] = asset;
      return new Response(body, { headers: {
        'Content-Type': type + '; charset=utf-8',
        'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'",
        'X-Content-Type-Options': 'nosniff',
      } });
    }

    try {
      if (pathname === api && method === 'GET') {
        const { results } = await env.DB.prepare(
          'SELECT ' + columns + ' FROM emprestimos ORDER BY data DESC, id DESC',
        ).all();
        return json(results);
      }

      if (pathname === api && method === 'POST') {
        if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
          return json({ erro: 'Envie os dados como JSON.' }, 415);
        }
        let entrada;
        try {
          const body = await request.arrayBuffer();
          if (body.byteLength > 8192) throw new Error('Corpo muito grande');
          entrada = JSON.parse(new TextDecoder().decode(body));
        } catch {
          return json({ erro: 'Envie um JSON válido de até 8 KB.' }, 400);
        }

        const item = typeof entrada?.item === 'string' ? entrada.item.trim() : '';
        const pessoa = typeof entrada?.pessoa === 'string' ? entrada.pessoa.trim() : '';
        const data = entrada?.data;
        if (!item || !pessoa || item.length > 100 || pessoa.length > 100 || !dataValida(data)) {
          return json({ erro: 'Informe um item, uma pessoa e uma data válida.' }, 400);
        }
        const registro = await env.DB.prepare(
          'INSERT INTO emprestimos (item, pessoa, data) VALUES (?, ?, ?) RETURNING ' + columns,
        ).bind(item, pessoa, data).first();
        return json(registro, 201);
      }

      const rota = /^\/api\/emprestimos\/([1-9]\d*)\/devolucao$/.exec(pathname);
      if (rota && method === 'PATCH') {
        const id = Number(rota[1]);
        const registro = Number.isSafeInteger(id) && await env.DB.prepare(
          'UPDATE emprestimos SET devolvido_em = COALESCE(devolvido_em, ?) WHERE id = ? RETURNING ' + columns,
        ).bind(new Date().toISOString(), id).first();
        return registro ? json(registro) : json({ erro: 'Empréstimo não encontrado.' }, 404);
      }
      return json({ erro: 'Página não encontrada.' }, 404);
    } catch (error) {
      console.error(error);
      return json({ erro: 'Erro ao processar a solicitação.' }, 500);
    }
  },
};
