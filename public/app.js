const form = document.querySelector('#form');
const filtro = document.querySelector('#filtro');
const lista = document.querySelector('#lista');
const vazio = document.querySelector('#vazio');
const mensagem = document.querySelector('#mensagem');
const formatador = new Intl.DateTimeFormat('pt-BR');
let emprestimos = [];

function definirDataPadrao() {
  const agora = new Date();
  agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
  form.elements.data.value = agora.toISOString().slice(0, 10);
}

function informar(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.classList.toggle('erro', erro);
}

async function api(caminho = '', opcoes) {
  const response = await fetch('/api/emprestimos' + caminho, opcoes);
  const body = await response.json();
  if (!response.ok) throw new Error(body.erro);
  return body;
}

function mostrar() {
  const registros = emprestimos.filter((registro) => {
    if (filtro.value === 'pendentes') return !registro.devolvido_em;
    if (filtro.value === 'devolvidos') return Boolean(registro.devolvido_em);
    return true;
  });

  lista.replaceChildren();
  vazio.hidden = registros.length > 0;
  vazio.textContent = filtro.value === 'todos'
    ? 'Os empréstimos registrados aparecem aqui.'
    : 'Nenhum empréstimo neste filtro.';

  for (const registro of registros) {
    const linha = document.createElement('li');
    const detalhes = document.createElement('div');
    detalhes.className = 'detalhes';
    const titulo = document.createElement('strong');
    titulo.textContent = registro.item;
    const info = document.createElement('p');
    const data = formatador.format(new Date(registro.data + 'T12:00:00'));
    info.textContent = registro.pessoa + ' · ' + data;
    detalhes.append(titulo, info);
    linha.append(detalhes);

    if (registro.devolvido_em) {
      const status = document.createElement('span');
      status.className = 'devolvido';
      status.textContent = 'Devolvido em ' + formatador.format(new Date(registro.devolvido_em));
      linha.append(status);
    } else {
      const acoes = document.createElement('div');
      acoes.className = 'acoes';
      const status = document.createElement('span');
      status.className = 'pendente';
      status.textContent = 'Pendente';
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'botao-devolver';
      botao.textContent = 'Marcar devolução';
      botao.setAttribute('aria-label', 'Marcar devolução de ' + registro.item);
      botao.addEventListener('click', () => registrarDevolucao(registro.id, botao));
      acoes.append(status, botao);
      linha.append(acoes);
    }
    lista.append(linha);
  }
}

async function registrarDevolucao(id, botao) {
  botao.disabled = true;
  try {
    const atualizado = await api('/' + id + '/devolucao', { method: 'PATCH' });
    emprestimos = emprestimos.map((registro) => registro.id === id ? atualizado : registro);
    mostrar();
    informar('Devolução registrada.');
  } catch (error) {
    informar(error.message, true);
    botao.disabled = false;
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const botao = form.querySelector('button');
  botao.disabled = true;
  try {
    const registro = await api('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    emprestimos.push(registro);
    emprestimos.sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
    form.reset();
    definirDataPadrao();
    filtro.value = 'todos';
    mostrar();
    informar('Empréstimo registrado.');
    form.elements.namedItem('item').focus();
  } catch (error) {
    informar(error.message, true);
  } finally {
    botao.disabled = false;
  }
});

filtro.addEventListener('change', mostrar);
definirDataPadrao();
try {
  emprestimos = await api();
  mostrar();
} catch (error) {
  informar('Não foi possível carregar os empréstimos. Recarregue a página para tentar novamente.', true);
}
