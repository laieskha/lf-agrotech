/* Pesquisa, favoritos e menu da LF AgroTech.
   O JavaScript roda depois que o HTML foi carregado (script defer). */
(function () {
  'use strict';

  // Configurações fixas do site.
  var ID_MECANISMO_GOOGLE = '54bdb979c687e49ab';
  var CHAVE_FAVORITOS = 'lf-agrotech-favoritos-v1';
  var NOMES_FONTES = {
    all: 'Todas as fontes',
    embrapa: 'Embrapa',
    mapa: 'MAPA',
    agrolink: 'AgroLink',
    scielo: 'SciELO'
  };
  var SITES_FONTES = {
    all: '',
    embrapa: 'site:embrapa.br',
    mapa: 'site:gov.br/agricultura',
    agrolink: 'site:agrolink.com.br',
    scielo: 'site:scielo.br'
  };

  // Busca elementos do HTML pelos seus IDs.
  var campoPesquisa = document.getElementById('searchInput');
  var painelResultados = document.getElementById('resultados');
  var statusPesquisa = document.getElementById('searchStatus');
  var resumoConsulta = document.getElementById('querySummary');

  // Estas variáveis mudam enquanto a pessoa usa o site.
  var consultaAtual = '';
  var fonteAtual = 'all';
  var numeroPesquisa = 0;
  var favoritosTemporarios = [];

  // Confere se o nome da fonte existe na lista acima.
  function fonteConhecida(fonte) {
    return Object.prototype.hasOwnProperty.call(NOMES_FONTES, fonte);
  }

  // Adiciona o filtro de site à consulta, quando uma fonte foi selecionada.
  function montarConsultaGoogle() {
    var filtroSite = SITES_FONTES[fonteAtual];

    if (filtroSite === '') {
      return consultaAtual;
    }

    return consultaAtual + ' ' + filtroSite;
  }

  // Atualiza os links que aparecem se a pesquisa incorporada falhar.
  function atualizarLinksAlternativos() {
    var consulta = montarConsultaGoogle();
    var todosOsSites = '(site:embrapa.br OR site:gov.br/agricultura OR ' +
      'site:agrolink.com.br OR site:scielo.br)';
    var consultaGoogle = consulta;

    if (fonteAtual === 'all') {
      consultaGoogle = consultaAtual + ' ' + todosOsSites;
    }

    document.getElementById('cseExternalLink').href =
      'https://cse.google.com/cse?cx=' + encodeURIComponent(ID_MECANISMO_GOOGLE) +
      '&q=' + encodeURIComponent(consulta);

    document.getElementById('googleExternalLink').href =
      'https://www.google.com/search?q=' + encodeURIComponent(consultaGoogle);
  }

  // Procura o painel de resultados criado pelo script do Google.
  function obterElementoResultadosGoogle() {
    var apiGoogle;

    if (
      !window.google ||
      !window.google.search ||
      !window.google.search.cse ||
      !window.google.search.cse.element
    ) {
      return null;
    }

    apiGoogle = window.google.search.cse.element;

    try {
      return apiGoogle.getElement('agroresults');
    } catch (erro) {
      // O Google ainda pode estar carregando; a pesquisa tentará novamente.
      return null;
    }
  }

  // Envia a consulta ao Google. Tenta novamente enquanto o Google carrega.
  function executarBuscaGoogle(numero, tentativa) {
    var elementoResultados;

    // Ignora tentativas antigas se uma pesquisa mais nova foi iniciada.
    if (numero !== numeroPesquisa) {
      return;
    }

    elementoResultados = obterElementoResultadosGoogle();

    if (elementoResultados && typeof elementoResultados.execute === 'function') {
      try {
        elementoResultados.execute(montarConsultaGoogle());
        statusPesquisa.textContent =
          'Consulta enviada. Os resultados aparecerão abaixo após o carregamento do Google.';
        return;
      } catch (erro) {
        // O componente ainda não está pronto; a próxima tentativa pode funcionar.
      }
    }

    if (tentativa < 40) {
      window.setTimeout(function () {
        executarBuscaGoogle(numero, tentativa + 1);
      }, 250);
      return;
    }

    statusPesquisa.textContent =
      'O componente de resultados não carregou. Utilize os links de pesquisa alternativa abaixo.';
  }

  // Guarda a pesquisa na barra de endereço para permitir compartilhar o link.
  function atualizarBarraEndereco() {
    var parametros = new URLSearchParams(window.location.search);
    var textoConsulta;
    var novoEndereco;

    if (consultaAtual !== '') {
      parametros.set('q', consultaAtual);
    } else {
      parametros.delete('q');
    }

    if (fonteAtual !== 'all') {
      parametros.set('fonte', fonteAtual);
    } else {
      parametros.delete('fonte');
    }

    textoConsulta = parametros.toString();
    novoEndereco = window.location.pathname;

    if (textoConsulta !== '') {
      novoEndereco += '?' + textoConsulta;
    }

    novoEndereco += window.location.hash;
    history.replaceState({}, '', novoEndereco);
  }

  // Rola a página até uma seção pelo ID.
  function rolarAteSecao(id) {
    var secao = document.getElementById(id);

    if (secao && !secao.hidden) {
      secao.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Executa uma pesquisa usando o texto e a fonte escolhidos.
  function pesquisar(atualizarEndereco) {
    consultaAtual = campoPesquisa.value.trim();

    if (consultaAtual === '') {
      campoPesquisa.focus();
      return;
    }

    painelResultados.hidden = false;
    resumoConsulta.textContent =
      'Pesquisa: ' + consultaAtual + ' · ' + NOMES_FONTES[fonteAtual];
    statusPesquisa.textContent = 'Buscando publicações nas fontes selecionadas...';

    atualizarLinksAlternativos();
    atualizarBotaoSalvar();

    if (atualizarEndereco !== false) {
      atualizarBarraEndereco();
    }

    numeroPesquisa += 1;
    executarBuscaGoogle(numeroPesquisa, 0);
    rolarAteSecao('resultados');
  }

  // Seleciona uma fonte e, se já existe uma pesquisa, repete a busca.
  function definirFonte(fonte, pesquisarNovamente) {
    var botoes = document.querySelectorAll('[data-source]');
    var i;

    if (fonteConhecida(fonte)) {
      fonteAtual = fonte;
    } else {
      fonteAtual = 'all';
    }

    for (i = 0; i < botoes.length; i += 1) {
      var estaSelecionado = botoes[i].getAttribute('data-source') === fonteAtual;
      botoes[i].classList.toggle('selecionado', estaSelecionado);
      botoes[i].setAttribute('aria-pressed', String(estaSelecionado));
    }

    if (consultaAtual !== '' && pesquisarNovamente !== false) {
      pesquisar();
    }
  }

  // Envia a pesquisa quando o formulário é usado.
  document.getElementById('searchForm').addEventListener('submit', function (evento) {
    evento.preventDefault();
    pesquisar(true);
  });

  // Os botões de fonte atualizam o filtro.
  var botoesFontes = document.querySelectorAll('[data-source]');
  var indiceBotaoFonte;

  for (indiceBotaoFonte = 0; indiceBotaoFonte < botoesFontes.length; indiceBotaoFonte += 1) {
    botoesFontes[indiceBotaoFonte].addEventListener('click', function () {
      definirFonte(this.getAttribute('data-source'), true);
    });
  }

  // O botão de cada cartão seleciona a fonte correspondente.
  var botoesExplorar = document.querySelectorAll('[data-explore]');
  var indiceBotaoExplorar;

  for (indiceBotaoExplorar = 0; indiceBotaoExplorar < botoesExplorar.length; indiceBotaoExplorar += 1) {
    botoesExplorar[indiceBotaoExplorar].addEventListener('click', function () {
      definirFonte(this.getAttribute('data-explore'), false);

      if (campoPesquisa.value.trim() !== '') {
        pesquisar(true);
      } else {
        rolarAteSecao('pesquisa');
        campoPesquisa.focus({ preventScroll: true });
      }
    });
  }

  // Lê os favoritos salvos no navegador.
  function obterFavoritos() {
    var favoritosSalvos;
    var favoritosValidos = [];
    var i;

    try {
      favoritosSalvos = JSON.parse(localStorage.getItem(CHAVE_FAVORITOS) || '[]');
    } catch (erro) {
      return favoritosTemporarios;
    }

    if (!Array.isArray(favoritosSalvos)) {
      return [];
    }

    // Ignora registros incompletos para que a lista não quebre.
    for (i = 0; i < favoritosSalvos.length; i += 1) {
      if (
        favoritosSalvos[i] &&
        typeof favoritosSalvos[i].q === 'string' &&
        fonteConhecida(favoritosSalvos[i].source)
      ) {
        favoritosValidos.push(favoritosSalvos[i]);
      }
    }

    return favoritosValidos;
  }

  // Salva favoritos. Se o navegador bloquear o armazenamento, usa a memória.
  function salvarFavoritos(favoritos) {
    favoritosTemporarios = favoritos;

    try {
      localStorage.setItem(CHAVE_FAVORITOS, JSON.stringify(favoritos));
    } catch (erro) {
      // A lista continua disponível até a página ser fechada.
    }
  }

  // Confere se a pesquisa atual já está salva e atualiza o botão.
  function atualizarBotaoSalvar() {
    var favoritos = obterFavoritos();
    var estaSalva = false;
    var i;
    var botaoSalvar = document.getElementById('saveQuery');

    for (i = 0; i < favoritos.length; i += 1) {
      if (
        favoritos[i].q === consultaAtual &&
        favoritos[i].source === fonteAtual
      ) {
        estaSalva = true;
        break;
      }
    }

    botaoSalvar.classList.toggle('salvo', estaSalva);
    botaoSalvar.querySelector('span').textContent =
      estaSalva ? 'Pesquisa salva' : 'Salvar pesquisa';
    botaoSalvar.setAttribute('aria-pressed', String(estaSalva));
  }

  // Mostra os favoritos na página.
  function exibirFavoritos() {
    var listaFavoritos = document.getElementById('favoritesList');
    var favoritos = obterFavoritos();
    var i;

    while (listaFavoritos.firstChild) {
      listaFavoritos.removeChild(listaFavoritos.firstChild);
    }

    if (favoritos.length === 0) {
      var mensagem = document.createElement('p');
      mensagem.className = 'favorito-vazio';
      mensagem.textContent =
        'Nenhuma pesquisa salva. Faça uma busca e clique em “Salvar pesquisa”.';
      listaFavoritos.appendChild(mensagem);
      return;
    }

    for (i = 0; i < favoritos.length; i += 1) {
      adicionarLinhaFavorito(listaFavoritos, favoritos[i]);
    }
  }

  // Cria os botões de uma linha da lista de favoritos.
  function adicionarLinhaFavorito(lista, favorito) {
    var linha = document.createElement('div');
    var botaoPesquisa = document.createElement('button');
    var botaoRemover = document.createElement('button');

    linha.className = 'linha-favorito';

    botaoPesquisa.type = 'button';
    botaoPesquisa.textContent =
      favorito.q + ' · ' + NOMES_FONTES[favorito.source];
    botaoPesquisa.addEventListener('click', function () {
      campoPesquisa.value = favorito.q;
      definirFonte(favorito.source, false);
      pesquisar(true);
    });

    botaoRemover.type = 'button';
    botaoRemover.className = 'remover-favorito';
    botaoRemover.textContent = 'Remover';
    botaoRemover.setAttribute(
      'aria-label',
      'Remover ' + favorito.q + ' dos favoritos'
    );
    botaoRemover.addEventListener('click', function () {
      removerFavorito(favorito);
    });

    linha.appendChild(botaoPesquisa);
    linha.appendChild(botaoRemover);
    lista.appendChild(linha);
  }

  // Remove um favorito comparando o texto e a fonte.
  function removerFavorito(favoritoParaRemover) {
    var favoritos = obterFavoritos();
    var favoritosRestantes = [];
    var i;

    for (i = 0; i < favoritos.length; i += 1) {
      if (
        favoritos[i].q !== favoritoParaRemover.q ||
        favoritos[i].source !== favoritoParaRemover.source
      ) {
        favoritosRestantes.push(favoritos[i]);
      }
    }

    salvarFavoritos(favoritosRestantes);
    exibirFavoritos();
    atualizarBotaoSalvar();
  }

  // Salva ou remove a pesquisa atual. O limite é de 30 itens.
  function alternarFavoritoAtual() {
    var favoritos;
    var jaSalva = false;
    var favoritosAtualizados = [];
    var i;

    if (consultaAtual === '') {
      return;
    }

    favoritos = obterFavoritos();

    for (i = 0; i < favoritos.length; i += 1) {
      if (
        favoritos[i].q === consultaAtual &&
        favoritos[i].source === fonteAtual
      ) {
        jaSalva = true;
      } else {
        favoritosAtualizados.push(favoritos[i]);
      }
    }

    if (!jaSalva) {
      favoritosAtualizados.unshift({
        q: consultaAtual,
        source: fonteAtual
      });
    }

    salvarFavoritos(favoritosAtualizados.slice(0, 30));
    atualizarBotaoSalvar();
    exibirFavoritos();
  }

  document.getElementById('saveQuery').addEventListener('click', alternarFavoritoAtual);

  // Navegação
  function definirNavegacaoAtiva(id) {
    var links = document.querySelectorAll('.link-navegacao');
    var i;

    for (i = 0; i < links.length; i += 1) {
      var estaAtivo = links[i].getAttribute('data-nav') === id;
      links[i].classList.toggle('ativo', estaAtivo);

      if (estaAtivo) {
        links[i].setAttribute('aria-current', 'page');
      } else {
        links[i].removeAttribute('aria-current');
      }
    }
  }

  // Fecha o menu lateral no celular.
  function fecharMenuCelular() {
    document.getElementById('barra-lateral').classList.remove('aberto');
    document.getElementById('sidebarBackdrop').hidden = true;
    document.getElementById('mobileMenuToggle').setAttribute('aria-expanded', 'false');
  }

  // Define o comportamento dos links do menu.
  var linksNavegacao = document.querySelectorAll('.link-navegacao');
  var indiceNavegacao;

  for (indiceNavegacao = 0; indiceNavegacao < linksNavegacao.length; indiceNavegacao += 1) {
    linksNavegacao[indiceNavegacao].addEventListener('click', function (evento) {
      var secao = this.getAttribute('data-nav');

      if (secao === 'favoritos') {
        evento.preventDefault();
        document.getElementById('favoritos').hidden = false;
        exibirFavoritos();
        rolarAteSecao('favoritos');
      } else if (secao === 'resultados' && painelResultados.hidden) {
        evento.preventDefault();
        rolarAteSecao('pesquisa');
        campoPesquisa.focus({ preventScroll: true });
      } else if (secao === 'pesquisa') {
        window.setTimeout(function () {
          campoPesquisa.focus({ preventScroll: true });
        }, 250);
      }

      definirNavegacaoAtiva(secao);
      fecharMenuCelular();
    });
  }

  // Abre e fecha o menu lateral no celular.
  document.getElementById('sidebarBackdrop').addEventListener('click', fecharMenuCelular);
  document.getElementById('mobileMenuToggle').addEventListener('click', function () {
    var barraLateral = document.getElementById('barra-lateral');
    var fundoEscuro = document.getElementById('sidebarBackdrop');
    var botaoMenu = document.getElementById('mobileMenuToggle');
    var estaAberto = !barraLateral.classList.contains('aberto');

    barraLateral.classList.toggle('aberto', estaAberto);
    fundoEscuro.hidden = !estaAberto;
    botaoMenu.setAttribute('aria-expanded', String(estaAberto));
  });

  // A tecla Escape também fecha o menu.
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape') {
      fecharMenuCelular();
    }
  });

  // Se o endereço tiver ?q= e ?fonte=, repete essa pesquisa ao abrir a página.
  var parametrosEndereco = new URLSearchParams(window.location.search);
  var consultaInicial = parametrosEndereco.get('q');
  var fonteInicial = parametrosEndereco.get('fonte');

  if (fonteInicial) {
    definirFonte(fonteInicial, false);
  }

  if (consultaInicial) {
    campoPesquisa.value = consultaInicial;
    pesquisar(false);
  }
})();
