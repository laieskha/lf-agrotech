/*
 * LF AgroTech — Central de Cálculos Agronômicos.
 *
 * Guia rápido:
 * calculadoras-comum.js: formatação, conversão e validação numérica.
 * calculadoras-calculos.js: fórmulas puras e fatores de conversão.
 * calculadoras-relatorios.js: montagem do relatório para impressão.
 * Este arquivo: interface, contexto, municípios e relatórios.
 *
 * Os cálculos são transparentes e não prescrevem doses automaticamente.
 */
(() => {
  "use strict";
  // IDs como "seedDensity" são iguais aos do HTML; não os renomeie isoladamente.
  const elemento = (seletor, raiz = document) => raiz.querySelector(seletor);
  const elementos = (seletor, raiz = document) => [
    ...raiz.querySelectorAll(seletor),
  ];
  const {
      formatarNumero,
      formatarDuasCasas,
      formatarInteiro,
      converterNumero,
      lerNumeroObrigatorio,
      normalizarEntradaNumerica,
    } = window.LFAgroComum,
    calculos = window.LFAgroCalculos;
  const fatores = calculos.FATORES;
  // Estes dois criadores devolvem HTML para os campos das calculadoras.
  const criarCampo = (
    id,
    rotulo,
    unidade = "",
    valorInicial = "",
    dica = "",
  ) =>
    `
      <div class="campo-calculo">
        <label for="${id}">${rotulo}</label>
        <div class="agrupador-campo agrupador-dinamico">
          <input id="${id}" type="text" inputmode="decimal" value="${valorInicial}" placeholder="Informe um valor" autocomplete="off">
          ${unidade ? `<span class="unidade-campo">${unidade}</span>` : ""}
        </div>
        ${dica ? `<small>${dica}</small>` : ""}
      </div>
    `;
  const criarCampoSelecao = (id, rotulo, opcoes, dica = "") =>
    `
      <div class="campo-calculo">
        <label for="${id}">${rotulo}</label>
        <select id="${id}">
          ${opcoes.map((opcao) => `<option value="${opcao[0]}">${opcao[1]}</option>`).join("")}
        </select>
        ${dica ? `<small>${dica}</small>` : ""}
      </div>
    `;
  // 2. Dados fixos para preencher os menus de estado e produto.
  const ESTADOS = [
    ["AC", "Acre"],
    ["AL", "Alagoas"],
    ["AP", "Amapá"],
    ["AM", "Amazonas"],
    ["BA", "Bahia"],
    ["CE", "Ceará"],
    ["DF", "Distrito Federal"],
    ["ES", "Espírito Santo"],
    ["GO", "Goiás"],
    ["MA", "Maranhão"],
    ["MT", "Mato Grosso"],
    ["MS", "Mato Grosso do Sul"],
    ["MG", "Minas Gerais"],
    ["PA", "Pará"],
    ["PB", "Paraíba"],
    ["PR", "Paraná"],
    ["PE", "Pernambuco"],
    ["PI", "Piauí"],
    ["RJ", "Rio de Janeiro"],
    ["RN", "Rio Grande do Norte"],
    ["RS", "Rio Grande do Sul"],
    ["RO", "Rondônia"],
    ["RR", "Roraima"],
    ["SC", "Santa Catarina"],
    ["SP", "São Paulo"],
    ["SE", "Sergipe"],
    ["TO", "Tocantins"],
  ];
  const PRODUTOS = {
    ureia: {
      name: "Ureia (45% N; exemplo)",
      n: 45,
      p: 0,
      k: 0,
      kind: "mineral",
    },
    sulfato: {
      name: "Sulfato de amônio (20% N; exemplo)",
      n: 20,
      p: 0,
      k: 0,
      kind: "mineral",
    },
    sfs: {
      name: "Superfosfato simples (18% P₂O₅; exemplo)",
      n: 0,
      p: 18,
      k: 0,
      kind: "mineral",
    },
    sft: {
      name: "Superfosfato triplo (41% P₂O₅; exemplo)",
      n: 0,
      p: 41,
      k: 0,
      kind: "mineral",
    },
    map: {
      name: "MAP (11-52-00; exemplo)",
      n: 11,
      p: 52,
      k: 0,
      kind: "mineral",
    },
    dap: {
      name: "DAP (18-46-00; exemplo)",
      n: 18,
      p: 46,
      k: 0,
      kind: "mineral",
    },
    kcl: {
      name: "Cloreto de potássio (60% K₂O; exemplo)",
      n: 0,
      p: 0,
      k: 60,
      kind: "mineral",
    },
    k2so4: {
      name: "Sulfato de potássio (50% K₂O; exemplo)",
      n: 0,
      p: 0,
      k: 50,
      kind: "mineral",
    },
    npk1: {
      name: "NPK 04-20-14 (exemplo)",
      n: 4,
      p: 20,
      k: 14,
      kind: "mineral",
    },
    npk2: {
      name: "NPK 05-15-20 (exemplo)",
      n: 5,
      p: 15,
      k: 20,
      kind: "mineral",
    },
    cama: {
      name: "Cama de frango — informar análise",
      n: null,
      p: null,
      k: null,
      kind: "organico",
    },
    esterco: {
      name: "Esterco bovino — informar análise",
      n: null,
      p: null,
      k: null,
      kind: "organico",
    },
    composto: {
      name: "Composto orgânico — informar análise",
      n: null,
      p: null,
      k: null,
      kind: "organico",
    },
    organomineral: {
      name: "Organomineral — informar rótulo",
      n: null,
      p: null,
      k: null,
      kind: "organomineral",
    },
    personalizado: {
      name: "Outro / composição personalizada",
      n: null,
      p: null,
      k: null,
      kind: "custom",
    },
  };
  // Título, ícone e descrição de cada calculadora.
  const FERRAMENTAS = {
    semeadura: {
      title: "Semeadura",
      icon: { href: "icones/semente.svg#semente" },
      description:
        "Estime quantas sementes distribuir por metro e por hectare para atingir a população-alvo.",
    },
    populacao: {
      title: "População de plantas",
      icon: { href: "icones/planta.svg#planta" },
      description:
        "Estime o número de plantas por hectare a partir dos espaçamentos.",
    },
    calagem: {
      title: "Necessidade de calagem",
      icon: { href: "icones/trator.svg#trator" },
      description:
        "Método da elevação da saturação por bases, com CTC, V atual, V desejado e PRNT.",
    },
    gessagem: {
      title: "Gessagem agrícola",
      icon: { href: "icones/gesso.svg#gesso" },
      description:
        "Estimativa didática por teor de argila. A indicação de gesso depende de análise em profundidade.",
    },
    fertilizante: {
      title: "Fertilizantes e adubação",
      icon: { href: "icones/fertilizante.svg#fertilizante" },
      description:
        "Converta uma dose conhecida de nutriente na quantidade de fertilizante comercial.",
    },
    pulverizacao: {
      title: "Regulagem de pulverizador",
      icon: { href: "icones/pulverizador.svg#pulverizador" },
      description:
        "Calcule exclusivamente volume de calda em L/ha a partir de vazão, velocidade e espaçamento.",
    },
    produtividade: {
      title: "Estimativa de produtividade",
      icon: { href: "icones/produtividade.svg#produtividade" },
      description:
        "Estime colheita por componentes de rendimento ou por massa coletada em área conhecida.",
    },
  };
  // 3. Faixas de conferência; não são recomendações técnicas de plantio.
  // Somente o milho começa com um valor demonstrativo.
  const FAIXA_DEMONSTRATIVA = { milho: { min: 0, max: 110000 } };
  const chaveDasFaixas = "lf-agrotech-populacao-faixas-v1";

  // Funções abaixo salvam e conferem limites de população neste navegador.
  function faixasSalvas() {
    try {
      const x = JSON.parse(localStorage.getItem(chaveDasFaixas) || "{}");
      return x && typeof x === "object" ? x : {};
    } catch (_) {
      return {};
    }
  }
  function obterFaixaDaCultura() {
    const crop = elemento("#crop").value,
      saved = faixasSalvas();
    return Object.hasOwn(saved, crop) ? saved[crop] : FAIXA_DEMONSTRATIVA[crop] || null;
  }
  function salvarFaixa() {
    const crop = elemento("#crop").value,
      min = converterNumero(elemento("#rangeMin").value),
      max = converterNumero(elemento("#rangeMax").value);
    if (
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      min <= 0 ||
      max <= min ||
      max > 1000000000
    ) {
      elemento("#rangeSaveStatus").textContent =
        "Informe limites positivos; o máximo deve ser maior que o mínimo.";
      return;
    }
    try {
      const stored = faixasSalvas();
      stored[crop] = { min, max };
      localStorage.setItem(chaveDasFaixas, JSON.stringify(stored));
      elemento("#rangeSaveStatus").textContent =
        "Faixa salva neste navegador para esta cultura.";
    } catch (_) {
      elemento("#rangeSaveStatus").textContent =
        "Não foi possível salvar no navegador. A faixa continua válida nesta sessão.";
    }
    atualizarPainelPopulacao();
  }
  function restaurarFaixa() {
    const crop = elemento("#crop").value;
    try {
      const stored = faixasSalvas();
      delete stored[crop];
      localStorage.setItem(chaveDasFaixas, JSON.stringify(stored));
    } catch (_) {}
    carregarFaixaNosCampos();
    elemento("#rangeSaveStatus").textContent = FAIXA_DEMONSTRATIVA[crop]
      ? "Faixa demonstrativa restaurada."
      : "Sem faixa inicial para esta cultura.";
    atualizarPainelPopulacao();
  }
  function carregarFaixaNosCampos() {
    if (!elemento("#rangeMin")) return;
    const r = obterFaixaDaCultura();
    elemento("#rangeMin").value = r ? formatarInteiro(r.min) : "";
    elemento("#rangeMax").value = r ? formatarInteiro(r.max) : "";
    const crop = elemento("#crop").selectedOptions[0]?.textContent || "a cultura";
    elemento("#rangeInfo").textContent = r
      ? `Cultura: ${crop}. Limites em uso: ${formatarInteiro(r.min)} a ${formatarInteiro(r.max)} plantas/ha. ${faixasSalvas()[elemento("#crop").value] ? "Faixa personalizada salva." : "Faixa apenas demonstrativa; revise antes de utilizar."} Não é recomendação de plantio.`
      : `Cultura: ${crop}. Não existe faixa inicial. Informe limites validados para sua cultivar, região e sistema de manejo.`;
    elemento("#rangeSaveStatus").textContent = "";
  }
  function verificarFaixaPopulacao(densityHa) {
    const rMin = converterNumero(elemento("#rangeMin")?.value),
      rMax = converterNumero(elemento("#rangeMax")?.value);
    if (
      !Number.isFinite(rMin) ||
      !Number.isFinite(rMax) ||
      rMin <= 0 ||
      rMax <= rMin
    )
      return "";
    if (densityHa < rMin)
      return `A população de ${formatarInteiro(densityHa)} plantas/ha está abaixo da faixa de conferência cadastrada (${formatarInteiro(rMin)}–${formatarInteiro(rMax)}). Confira o valor informado.`;
    if (densityHa > rMax)
      return `A população de ${formatarInteiro(densityHa)} plantas/ha está acima da faixa de conferência cadastrada (${formatarInteiro(rMin)}–${formatarInteiro(rMax)}). Confira o valor informado.`;
    return "";
  }
  function calcularPopulacaoPorHectare() {
    if (ferramentaAtual === "semeadura") {
      const input = converterNumero(elemento("#seedDensity")?.value);
      return Number.isFinite(input)
        ? input *
            (elemento("#seedUnit").value === "m2"
              ? fatores.metrosQuadradosPorHectare
              : 1)
        : NaN;
    }
    if (ferramentaAtual === "populacao") {
      const r = converterNumero(elemento("#rowSpace")?.value),
        p = converterNumero(elemento("#plantSpace")?.value),
        n = converterNumero(elemento("#plantsPerSpot")?.value);
      return r > 0 && p > 0 && n > 0
        ? calculos.populacao(r, p, n)
        : NaN;
    }
    return NaN;
  }
  const htmlDaFaixaPopulacao = () => `<div class="caixa-faixa-populacao">
    <details class="editor-faixa-populacao" open><summary>Configurar faixa de conferência da cultura <span class="rotulo-config-faixa">Limites editáveis · plantas/ha</span></summary>
      <p id="rangeInfo" class="dica-em-linha">Estes limites são apenas para alertas e devem ser revisados conforme cultivar e manejo. Não são recomendações universais.</p>
      <div class="campos-faixa">${criarCampo("rangeMin", "Limite mínimo", "plantas/ha")}${criarCampo("rangeMax", "Limite máximo", "plantas/ha")}</div>
      <p class="dica-em-linha">Os alertas usam os limites informados acima. Clique em <strong>Salvar faixa</strong> para conservar esses valores para a cultura selecionada neste navegador.</p>
      <div class="acoes-faixa"><button type="button" class="acao-secundaria botao-salvar-faixa" id="savePopulationRange">Salvar faixa da cultura</button><button type="button" class="acao-secundaria" id="resetPopulationRange">Restaurar padrão</button></div>
      <p id="rangeSaveStatus" class="dica-em-linha" role="status"></p>
    </details><p id="populationAlert" class="alerta-populacao" role="status" aria-live="polite"></p>
  </div>`;
  function atualizarPainelPopulacao() {
    if (ferramentaAtual !== "semeadura" && ferramentaAtual !== "populacao") return;
    const ha = calcularPopulacaoPorHectare(),
      alert = elemento("#populationAlert");
    if (Number.isFinite(ha) && ha > 0) {
      const warning = verificarFaixaPopulacao(ha);
      alert.textContent =
        warning ||
        `População: ${formatarDuasCasas(ha)} plantas/ha (${formatarDuasCasas(ha / fatores.metrosQuadradosPorHectare)} plantas/m²). ${elemento("#rangeMin").value && elemento("#rangeMax").value ? "Confira os limites locais e a cultivar." : "Cadastre uma faixa de referência para ativar alertas."}`;
      alert.classList.toggle("aviso", Boolean(warning));
    } else {
      alert.textContent =
        "Informe uma população válida para visualizar a conferência.";
      alert.classList.remove("aviso");
    }
    if (ferramentaAtual !== "semeadura") return;
    const showUnit = elemento("#seedUnit").value === "ha";
    elemento("#populationConversion").textContent =
      Number.isFinite(ha) && ha > 0
        ? showUnit
          ? `${formatarDuasCasas(ha)} plantas/ha = ${formatarDuasCasas(ha / fatores.metrosQuadradosPorHectare)} plantas/m²`
          : `${formatarDuasCasas(ha / fatores.metrosQuadradosPorHectare)} plantas/m² = ${formatarDuasCasas(ha)} plantas/ha`
        : "Informe um número válido para visualizar a conversão.";
    const spacing = converterNumero(elemento("#seedSpacing").value),
      g = converterNumero(elemento("#seedGerm").value),
      loss = converterNumero(elemento("#seedLoss").value);
    const good =
      Number.isFinite(ha) &&
      ha > 0 &&
      spacing > 0 &&
      g > 0 &&
      g <= 100 &&
      loss >= 0 &&
      loss < 100;
    elemento("#spacingValue").textContent = spacing > 0 ? formatarDuasCasas(spacing) + " m" : "—";
    elemento("#spacingSeedValue").textContent = good
      ? formatarDuasCasas(
          calculos.semeadura(
            ha / fatores.metrosQuadradosPorHectare,
            spacing,
            g,
            loss,
          ).sementesPorMetro,
        ) +
        " sementes/m"
      : "—";
  }
  function configurarEventosPopulacao() {
    carregarFaixaNosCampos();
    elemento("#rangeMin").addEventListener("input", atualizarPainelPopulacao);
    elemento("#rangeMax").addEventListener("input", atualizarPainelPopulacao);
    elemento("#savePopulationRange").addEventListener("click", salvarFaixa);
    elemento("#resetPopulationRange").addEventListener("click", restaurarFaixa);
    const ids =
      ferramentaAtual === "semeadura"
        ? ["seedDensity", "seedSpacing", "seedGerm", "seedLoss"]
        : ["rowSpace", "plantSpace", "plantsPerSpot"];
    ids.forEach((id) =>
      elemento("#" + id).addEventListener("input", atualizarPainelPopulacao),
    );
    if (ferramentaAtual === "semeadura") {
      elemento("#seedUnit").addEventListener("change", () => {
        const next = elemento("#seedUnit").value,
          raw = converterNumero(elemento("#seedDensity").value);
        if (Number.isFinite(raw)) {
          const valorConvertido =
            next === "m2"
              ? raw / fatores.metrosQuadradosPorHectare
              : raw * fatores.metrosQuadradosPorHectare;
          elemento("#seedDensity").value = valorConvertido.toLocaleString("pt-BR", {
            useGrouping: false,
            maximumFractionDigits: 10,
          });
        }
        atualizarPainelPopulacao();
      });
    }
    atualizarPainelPopulacao();
  }
  // 4. Estado e atualização da interface.
  let ferramentaAtual = "semeadura",
    textoDoResultado = "",
    numeroDaRequisicaoIbge = 0;
  function mostrarErro(msg) {
    elemento("#formError").textContent = msg;
    elemento("#formError").hidden = false;
    elemento("#resultState").textContent = "Confira os dados";
  }
  function limparResultado() {
    elemento("#outputTitle").textContent = "Aguardando dados";
    elemento("#mainMetric").textContent = "—";
    elemento("#mainUnit").textContent = "";
    elemento("#mainMetricLabel").textContent = "RESULTADO PRINCIPAL";
    elemento("#metricHint").textContent = "Preencha os campos e clique em Calcular.";
    elemento("#resultBreakdown").replaceChildren();
    elemento("#resultBreakdown").textContent =
      "As quantidades da área e os valores complementares serão exibidos aqui.";
    elemento("#formulaText").textContent =
      "A fórmula geral aparecerá após o cálculo.";
    elemento("#formulaCalculation").textContent =
      "Os valores informados aparecerão na substituição numérica.";
    elemento("#formulaDetail").textContent =
      "A explicação das unidades aparecerá aqui.";
    elemento("#resultWarning").textContent =
      "Esta calculadora não substitui recomendação agronômica regional nem análise profissional do solo.";
    elemento("#resultState").textContent = "Pronto para calcular";
    elemento("#copyStatus").textContent = "";
    textoDoResultado = "";
  }
  // Ícones usam os mesmos SVGs da página.
  function mostrarIconeFerramenta(container, icon) {
    container.replaceChildren();
    if (icon.href) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      svg.classList.add("icone");
      svg.setAttribute("aria-hidden", "true");
      use.setAttribute("href", icon.href);
      svg.append(use);
      container.append(svg);
    } else {
      container.textContent = icon.text;
    }
  }
  function selecionarFerramenta(nomeDaFerramenta) {
    if (!FERRAMENTAS[nomeDaFerramenta]) return;
    ferramentaAtual = nomeDaFerramenta;
    // Atualiza o botão selecionado e o título da área de cálculo.
    elementos(".botao-ferramenta").forEach((el) => {
      const active = el.dataset.tool === nomeDaFerramenta;
      el.classList.toggle("ativo", active);
      el.setAttribute("aria-pressed", String(active));
    });
    elemento("#operationTitle").textContent = FERRAMENTAS[ferramentaAtual].title;
    elemento("#operationSubtitle").textContent = FERRAMENTAS[ferramentaAtual].description;
    mostrarIconeFerramenta(elemento("#operationIcon"), FERRAMENTAS[ferramentaAtual].icon);
    const culturaEhCana = elemento("#crop").value === "cana";
    let html = "";
    // Cria os campos específicos da calculadora escolhida.
    switch (ferramentaAtual) {
      case "semeadura":
        html = `<div class="painel-semeadura">
      <div class="grade-campos-semeadura">${criarCampoSelecao(
        "seedUnit",
        "Unidade da população",
        [
          ["ha", "Plantas por hectare (plantas/ha)"],
          ["m2", "Plantas por metro quadrado (plantas/m²)"],
        ],
      )}
      ${criarCampo("seedDensity", "População desejada", "planta(s)", "70000", "Digite 70.000 ou 7, conforme a unidade selecionada.")}
      <p class="conversao-densidade" id="populationConversion" aria-live="polite"></p>
      ${criarCampo("seedSpacing", "Espaçamento entre linhas", "m", "0,50")}
      ${criarCampo("seedGerm", "Germinação", "%", "90")}
      ${criarCampo("seedLoss", "Perdas adicionais no campo", "%", "10", "Não contabilize novamente perdas incluídas na germinação.")}</div>
      ${htmlDaFaixaPopulacao()}
      <div class="explicacao-espacamento"><div class="titulo-espacamento">Como o espaçamento influencia?</div>
        <div class="metricas-espacamento"><div><small>Espaçamento entre linhas</small><strong id="spacingValue">—</strong></div><div><small>Sementes necessárias por metro</small><strong id="spacingSeedValue">—</strong></div></div>
        <div class="diagrama-sementes" role="img" aria-label="Esquema ilustrativo de três linhas de plantio paralelas, com pontos verdes representando sementes, sem escala.">
          <div class="linha-diagrama-sementes">${"<i></i>".repeat(10)}</div>
          <div class="linha-diagrama-sementes">${"<i></i>".repeat(10)}</div>
          <div class="linha-diagrama-sementes">${"<i></i>".repeat(10)}</div>
        </div>
        <p>Se o espaçamento entre linhas aumenta, são necessárias mais sementes por metro de linha para manter a <strong>mesma população por hectare</strong>. Esquema ilustrativo, sem escala.</p>
      </div></div>`;
        break;
      case "populacao":
        html =
          criarCampo("rowSpace", "Espaçamento entre linhas", "m", "0,50") +
          criarCampo("plantSpace", "Espaçamento entre plantas", "m", "0,20") +
          criarCampo(
            "plantsPerSpot",
            "Plantas por ponto/cova",
            "pl./ponto",
            "1",
            "Se usar uma planta por cova, mantenha 1.",
          ) +
          htmlDaFaixaPopulacao();
        break;
      case "calagem":
        html =
          criarCampo(
            "targetV",
            "Meta de saturação (V₂)",
            "%",
            "",
            "Informada no manual técnico aplicável; não é definida automaticamente.",
          ) +
          criarCampo(
            "prnt",
            "PRNT do calcário",
            "%",
            "80",
            "Conforme o rótulo do produto.",
          );
        break;
      case "gessagem":
        html =
          criarCampoSelecao(
            "gypMethod",
            "Critério de cálculo",
            [
              ["anual", "50 × argila (%) — culturas anuais"],
              ["perene", "75 × argila (%) — perenes"],
            ],
            "Método exemplificativo; depende do ambiente radicular e região.",
          ) +
          criarCampo(
            "clayDirect",
            "Argila do solo",
            "%",
            "",
            "Pode também preencher na seção Análise de solo.",
          );
        break;
      case "fertilizante":
        html =
          criarCampoSelecao(
            "product",
            "Categoria / produto",
            Object.entries(PRODUTOS).map(([id, p]) => [id, p.name]),
          ) +
          criarCampoSelecao("nutrient", "Nutriente a atender", [
            ["n", "Nitrogênio (N)"],
            ["p", "Fósforo (P₂O₅)"],
            ["k", "Potássio (K₂O)"],
          ]) +
          criarCampo(
            "nutrientTarget",
            "Dose-alvo do nutriente",
            "kg/ha",
            "",
            "Dose previamente recomendada, não calculada automaticamente.",
          ) +
          criarCampo("bagWeight", "Peso de uma embalagem", "kg", "50") +
          '<div class="composicao-fertilizante" id="fertComposition"><div class="titulo-fertilizante">Garantias do produto (% em massa)</div><div class="grade-campos tres-colunas">' +
          criarCampo("guaranteeN", "N", "%", "45") +
          criarCampo("guaranteeP", "P₂O₅", "%", "0") +
          criarCampo("guaranteeK", "K₂O", "%", "0") +
          '</div><p id="fertNote" class="dica-em-linha">Verifique a composição no rótulo. Para orgânicos, use análise do produto e a fração efetivamente disponível.</p></div>' +
          criarCampo(
            "availableFraction",
            "Nutriente disponível na etapa avaliada",
            "%",
            "100",
            "Para orgânicos, ajuste apenas com critério técnico específico.",
          );
        break;
      case "pulverizacao":
        html =
          criarCampo("nozzleFlow", "Vazão de 1 ponta", "L/min", "1") +
          criarCampo("tractorSpeed", "Velocidade do pulverizador", "km/h", "6") +
          criarCampo(
            "nozzleSpacing",
            "Distância entre pontas / faixa",
            "m",
            "0,50",
          ) +
          criarCampo("tankCapacity", "Capacidade do tanque", "L", "600");
        break;
      case "produtividade":
        html =
          criarCampoSelecao("yieldMethod", "Método", [
            ["componentes", "Componentes de rendimento (grãos)"],
            ["amostra", "Massa colhida em área amostrada"],
          ]) +
          `<div class="componentes-produtividade" id="yieldComponents">${criarCampo("harvestDensity", "Plantas estabelecidas", "plantas/m²", "7") + criarCampo("structures", "Espigas/panículas/vagens por planta", "un./planta", "1") + criarCampo("grains", "Grãos por estrutura", "un.", "450") + criarCampo("thousand", "Massa de mil grãos", "g", "300")}</div><div class="amostra-produtividade" id="yieldSample" hidden>${criarCampo("sampleKg", "Massa colhida na amostra", "kg", "15") + criarCampo("sampleArea", "Área efetivamente colhida", "m²", "10")}</div>`;
        break;
    }
    elemento("#operationFields").innerHTML = html;
    // Liga os eventos que só existem em algumas calculadoras.
    if (ferramentaAtual === "fertilizante") {
      elemento("#product").addEventListener("change", atualizarProduto);
      elemento("#nutrient").addEventListener("change", atualizarNotaFertilizante);
      atualizarProduto();
    }
    if (ferramentaAtual === "produtividade") {
      if (culturaEhCana) elemento("#yieldMethod").value = "amostra";
      elemento("#yieldMethod").addEventListener("change", () => alternarCamposProdutividade());
      alternarCamposProdutividade();
    }
    if (ferramentaAtual === "gessagem" && elemento("#soilClay").value)
      elemento("#clayDirect").value = elemento("#soilClay").value;
    if (ferramentaAtual === "semeadura" || ferramentaAtual === "populacao") configurarEventosPopulacao();
    limparResultado();
  }
  function atualizarProduto() {
    const p = PRODUTOS[elemento("#product").value];
    if (!p) return;
    elemento("#guaranteeN").value = p.n ?? "";
    elemento("#guaranteeP").value = p.p ?? "";
    elemento("#guaranteeK").value = p.k ?? "";
    elemento("#availableFraction").value = p.kind === "mineral" ? "100" : "";
    atualizarNotaFertilizante();
  }
  function atualizarNotaFertilizante() {
    const p = PRODUTOS[elemento("#product").value];
    const note = elemento("#fertNote");
    note.textContent =
      p.kind === "mineral"
        ? "Garantias ilustrativas: confirme os teores reais no rótulo do fabricante."
        : "Informe os teores medidos (base de massa consistente) e a fração disponível respaldada por análise/referência técnica. Não são usados valores padrão para adubos orgânicos.";
  }
  function alternarCamposProdutividade() {
    const component = elemento("#yieldMethod").value === "componentes";
    elemento("#yieldComponents").hidden = !component;
    elemento("#yieldSample").hidden = component;
  }
  function validarArea() {
    return lerNumeroObrigatorio("area", {
      positive: true,
      max: 1e9,
      label: "Área (ha)",
    });
  }
  const chaveCacheMunicipios = "lf-agrotech-municipios-ibge-v1";
  function lerCacheMunicipios(uf) {
    try {
      const cache = JSON.parse(
        localStorage.getItem(chaveCacheMunicipios) || "{}",
      );
      const registro = cache[uf];
      if (
        !registro ||
        !Array.isArray(registro.municipios) ||
        !registro.municipios.length ||
        !registro.municipios.every((nome) => typeof nome === "string") ||
        !Number.isFinite(registro.atualizadoEm)
      )
        return { municipios: null, atualizadoEm: null, erro: "" };
      return {
        municipios: registro.municipios,
        atualizadoEm: registro.atualizadoEm,
        erro: "",
      };
    } catch (erro) {
      return { municipios: null, atualizadoEm: null, erro: erro.message };
    }
  }
  function salvarCacheMunicipios(uf, municipios) {
    try {
      const cache = JSON.parse(
        localStorage.getItem(chaveCacheMunicipios) || "{}",
      );
      cache[uf] = { municipios, atualizadoEm: Date.now() };
      localStorage.setItem(chaveCacheMunicipios, JSON.stringify(cache));
      return "";
    } catch (erro) {
      return erro.message;
    }
  }
  function mostrarMunicipios(select, municipios, cidadePreferida = "") {
    select.replaceChildren(new Option("Selecione o município", ""));
    municipios.forEach((nome) => select.add(new Option(nome, nome)));
    if (cidadePreferida && municipios.includes(cidadePreferida))
      select.value = cidadePreferida;
  }
  function lerNumeroAnaliseSolo(id, params) {
    const campo = elemento("#" + id);
    const v = campo.value.trim();
    if (!v) {
      campo.setAttribute("aria-invalid", "true");
      campo.focus();
      throw Error(
        `Para este cálculo, preencha “${params.label}” em Análise de solo.`,
      );
    }
    return lerNumeroObrigatorio(id, params);
  }
  // 5. Cálculos: cada opção valida seus campos e monta uma resposta.
  function calcularResultado() {
    const area = validarArea();
    let resposta;
    // Cada "case" abaixo calcula uma ferramenta diferente.
    switch (ferramentaAtual) {
      case "semeadura": {
        if (elemento("#crop").value === "cana")
          throw Error(
            "A semeadura por sementes comerciais não é aplicável à implantação convencional de cana-de-açúcar. Utilize População ou Produtividade (amostra) e um método específico de mudas/rebolos.",
          );
        // Sementes/m = população/m² × espaçamento ÷ fração que germina e permanece.
        const populacaoInformada = lerNumeroObrigatorio("seedDensity", {
            positive: true,
            max: 1000000000,
            label: "População-alvo",
          }),
          populacaoPorMetroQuadrado =
            elemento("#seedUnit").value === "ha"
              ? populacaoInformada / fatores.metrosQuadradosPorHectare
              : populacaoInformada,
          espacamentoEntreLinhas = lerNumeroObrigatorio("seedSpacing", {
            positive: true,
            max: 20,
            label: "Espaçamento entre linhas",
          }),
          germinacaoPercentual = lerNumeroObrigatorio("seedGerm", {
            positive: true,
            max: 100,
            label: "Germinação",
          }),
          perdaPercentual = lerNumeroObrigatorio("seedLoss", {
            min: 0,
            max: 99.99,
            label: "Perdas adicionais",
          });
        const resultadoSemeadura = calculos.semeadura(
            populacaoPorMetroQuadrado,
            espacamentoEntreLinhas,
            germinacaoPercentual,
            perdaPercentual,
          ),
          sementesPorMetro = resultadoSemeadura.sementesPorMetro,
          sementesPorHectare = resultadoSemeadura.sementesPorHectare,
          avisoPopulacao = verificarFaixaPopulacao(
            populacaoPorMetroQuadrado * fatores.metrosQuadradosPorHectare,
          );
        resposta = {
          label: "SEMENTES POR METRO DE LINHA",
          main: sementesPorMetro,
          unit: "sementes/m",
          hint: "Distribuição teórica para atingir a população-alvo.",
          details: [
            [
              "População-alvo",
              formatarDuasCasas(
                populacaoPorMetroQuadrado * fatores.metrosQuadradosPorHectare,
              ) +
                " plantas/ha · " +
                formatarDuasCasas(populacaoPorMetroQuadrado) +
                " plantas/m²",
            ],
            [
              "Sementes por hectare",
              formatarDuasCasas(sementesPorHectare) + " sementes/ha",
            ],
            [
              "Plantas esperadas por metro",
              formatarDuasCasas(
                populacaoPorMetroQuadrado * espacamentoEntreLinhas,
              ) + " plantas/m",
            ],
            [
              "Total na área",
              formatarInteiro(sementesPorHectare * area) + " sementes",
            ],
          ],
          formula:
            "Sementes/m = (população desejada em plantas/m² × espaçamento entre linhas em m) ÷ [germinação (%) ÷ 100 × (1 − perdas adicionais (%) ÷ 100)]",
          calculo: `(${formatarNumero(populacaoPorMetroQuadrado, 6)} × ${formatarNumero(espacamentoEntreLinhas, 6)}) ÷ [(${formatarNumero(germinacaoPercentual, 4)} ÷ 100) × (1 − ${formatarNumero(perdaPercentual, 4)} ÷ 100)] = ${formatarDuasCasas(sementesPorMetro)} sementes/m`,
          method:
            "Germinação e perdas adicionais são fatores independentes. O cálculo interno mantém a precisão; valores exibidos são arredondados.",
          warning:
            (avisoPopulacao ? avisoPopulacao + " " : "") +
            "Faixas servem apenas para sinalizar possíveis erros de digitação. Confirme população recomendada para cultivar, região e sistema de cultivo.",
        };
        break;
      }
      case "populacao": {
        // Plantas/ha = 10.000 m² × plantas por ponto ÷ área de cada ponto.
        const espacamentoEntreLinhas = lerNumeroObrigatorio("rowSpace", {
            positive: true,
            max: 100,
            label: "Espaçamento entre linhas",
          }),
          espacamentoEntrePlantas = lerNumeroObrigatorio("plantSpace", {
            positive: true,
            max: 100,
            label: "Espaçamento entre plantas",
          }),
          plantasPorPonto = lerNumeroObrigatorio("plantsPerSpot", {
            positive: true,
            max: 1000,
            label: "Plantas por ponto",
          }),
          populacaoPorHectare = calculos.populacao(
            espacamentoEntreLinhas,
            espacamentoEntrePlantas,
            plantasPorPonto,
          );
        const avisoPopulacao = verificarFaixaPopulacao(populacaoPorHectare);
        resposta = {
          label: "POPULAÇÃO ESTIMADA",
          main: populacaoPorHectare,
          unit: "plantas/ha",
          hint: "População geométrica, desconsiderando falhas.",
          details: [
            [
              "Densidade",
              formatarDuasCasas(              populacaoPorHectare / fatores.metrosQuadradosPorHectare) +
                " plantas/m²",
            ],
            [
              "Total na área",
              formatarInteiro(populacaoPorHectare * area) + " plantas",
            ],
            [
              "Espaçamento utilizado",
              formatarNumero(espacamentoEntreLinhas, 3) +
                " m × " +
                formatarNumero(espacamentoEntrePlantas, 3) +
                " m",
            ],
          ],
          formula:
            "Plantas/ha = (10.000 × plantas por ponto) ÷ (espaçamento entre linhas em m × espaçamento entre plantas em m)",
          calculo: `10.000 × ${formatarNumero(plantasPorPonto)} ÷ (${formatarNumero(espacamentoEntreLinhas, 3)} × ${formatarNumero(espacamentoEntrePlantas, 3)}) = ${formatarDuasCasas(populacaoPorHectare)} plantas/ha`,
          method:
            "Aplica-se quando há pontos/covas uniformemente distribuídos; para cana e transplantio, considere o sistema real de implantação.",
          warning:
            (avisoPopulacao ? avisoPopulacao + " " : "") +
            "Esta estimativa geométrica não é uma recomendação de população por cultura. Ajuste a faixa de conferência conforme dados locais.",
        };
        break;
      }
      case "calagem": {
        // Dose = CTC × (V desejado − V atual) ÷ PRNT.
        const ctc = lerNumeroAnaliseSolo("soilCTC", {
            positive: true,
            max: 100,
            label: "CTC a pH 7",
          }),
          saturacaoAtual = lerNumeroAnaliseSolo("soilV", {
            min: 0,
            max: 100,
            label: "V atual",
          }),
          saturacaoDesejada = lerNumeroObrigatorio("targetV", {
            min: 0,
            max: 100,
            label: "V desejado",
          }),
          prnt = lerNumeroObrigatorio("prnt", {
            positive: true,
            max: 200,
            label: "PRNT",
          });
        const toneladasPorHectare = calculos.calagem(
          ctc,
          saturacaoAtual,
          saturacaoDesejada,
          prnt,
        );
        resposta = {
          label: "CALCÁRIO — ESTIMATIVA",
          main: toneladasPorHectare,
          unit: "t/ha",
          hint:
            saturacaoDesejada <= saturacaoAtual
              ? "Pelo método escolhido, não há incremento positivo de V a calcular."
              : "Estimativa para o método de saturação por bases.",
          details: [
            [
              "Total na área",
              formatarNumero(toneladasPorHectare * area, 3) + " t",
            ],
            [
              "Equivalente por hectare",
              formatarNumero(
                toneladasPorHectare * fatores.quilogramasPorTonelada,
                0,
              ) + " kg/ha",
            ],
            [
              "V atual → meta",
              `${formatarNumero(saturacaoAtual)}% → ${formatarNumero(saturacaoDesejada)}%`,
            ],
          ],
          formula:
            "Calcário (t/ha) = máximo entre 0 e [CTC × (V desejado − V atual) ÷ PRNT]",
          calculo: `Máx(0; ${formatarNumero(ctc)} × (${formatarNumero(saturacaoDesejada)} − ${formatarNumero(saturacaoAtual)}) ÷ ${formatarNumero(prnt)}) = ${formatarNumero(toneladasPorHectare, 3)} t/ha`,
          method:
            "CTC (capacidade de troca de cátions) em cmolc/dm³, V (saturação por bases) e PRNT (poder relativo de neutralização total) em %. Fórmula referida à camada de aproximadamente 0–20 cm, conforme método técnico.",
          warning:
            "A meta de V₂, a camada amostrada, o modo de aplicação e a adequação do método dependem da recomendação regional e do sistema de manejo. Não adote a dose sem validação.",
        };
        break;
      }
      case "gessagem": {
        // Dose ilustrativa = fator do método × teor de argila (%).
        const campoArgila =
          elemento("#clayDirect").value.trim()
            ? elemento("#clayDirect")
            : elemento("#soilClay");
        const argilaInformada = campoArgila.value.trim();
        if (!argilaInformada) {
          campoArgila.setAttribute("aria-invalid", "true");
          campoArgila.focus();
          throw Error(
            "Informe o teor de argila (%) no campo do cálculo ou na análise de solo.",
          );
        }
        const teorDeArgila = converterNumero(argilaInformada);
        if (
          !Number.isFinite(teorDeArgila) ||
          teorDeArgila < 0 ||
          teorDeArgila > 100
        ) {
          campoArgila.setAttribute("aria-invalid", "true");
          campoArgila.focus();
          throw Error("O teor de argila deve estar entre 0% e 100%.");
        }
        const fatorDoMetodo =
            elemento("#gypMethod").value === "perene"
              ? fatores.fatorGessagemPerenes
              : fatores.fatorGessagemAnual,
          quilogramasPorHectare = calculos.gessagem(
            fatorDoMetodo,
            teorDeArgila,
          );
        resposta = {
          label: "GESSO — ESTIMATIVA TEXTURAL",
          main: quilogramasPorHectare,
          unit: "kg/ha",
          hint: "Aplicação ilustrativa da fórmula por textura; não determina, por si, necessidade de gesso.",
          details: [
            [
              "Total na área",
              formatarNumero(quilogramasPorHectare * area, 0) + " kg",
            ],
            [
              "Equivalente",
              formatarNumero(
                quilogramasPorHectare / fatores.quilogramasPorTonelada,
                3,
              ) + " t/ha",
            ],
            ["Argila", formatarNumero(teorDeArgila) + "%"],
          ],
          formula:
            "Gesso (kg/ha) = fator do método × teor de argila (%) (50 para culturas anuais ou 75 para perenes)",
          calculo: `${formatarNumero(fatorDoMetodo, 0)} × ${formatarNumero(teorDeArgila)} = ${formatarNumero(quilogramasPorHectare, 0)} kg/ha`,
          method:
            "Critério textural descrito para culturas anuais (50×argila) e perenes (75×argila). Selecione o enquadramento conforme o manual; a cana-de-açúcar requer avaliação específica.",
          warning:
            "O gesso não substitui a calagem. A indicação de gessagem depende da análise química do subsolo (Ca, Al, saturação por Al), profundidade e condições locais.",
        };
        break;
      }
      case "fertilizante": {
        // Quantidade do produto = dose do nutriente ÷ fração disponível.
        const nutrienteSelecionado = elemento("#nutrient").value,
          doseDoNutriente = lerNumeroObrigatorio("nutrientTarget", {
            positive: true,
            max: 1e8,
            label: "Dose-alvo do nutriente",
          }),
          pesoDaEmbalagem = lerNumeroObrigatorio("bagWeight", {
            positive: true,
            max: 100000,
            label: "Peso de embalagem",
          }),
          percentualDisponivel = lerNumeroObrigatorio("availableFraction", {
            positive: true,
            max: 100,
            label: "Fração disponível",
          });
        const teoresDosNutrientes = {
          n: lerNumeroObrigatorio("guaranteeN", { min: 0, max: 100, label: "N (%)" }),
          p: lerNumeroObrigatorio("guaranteeP", {
            min: 0,
            max: 100,
            label: "P₂O₅ (%)",
          }),
          k: lerNumeroObrigatorio("guaranteeK", {
            min: 0,
            max: 100,
            label: "K₂O (%)",
          }),
        };
        const fracaoDoNutriente = calculos.fracaoNutriente(
          teoresDosNutrientes[nutrienteSelecionado],
          percentualDisponivel,
        );
        if (fracaoDoNutriente <= 0)
          throw Error(
            "O produto selecionado não contém teor positivo disponível do nutriente que deseja atender. Confira a composição e a seleção.",
          );
        const quantidadeDeFertilizante = calculos.fertilizante(
            doseDoNutriente,
            teoresDosNutrientes[nutrienteSelecionado],
            percentualDisponivel,
          ),
          totalNaArea = quantidadeDeFertilizante * area,
          produtoSelecionado = PRODUTOS[elemento("#product").value],
          nomesDosNutrientes = { n: "N", p: "P₂O₅", k: "K₂O" };
        const nutrientesFornecidos = Object.entries(teoresDosNutrientes)
          .map(
            ([chave, teor]) =>
              `${nomesDosNutrientes[chave]}: ${formatarNumero(quantidadeDeFertilizante * calculos.percentualParaFracao(teor), 2)} kg/ha`,
          )
          .join(" · ");
        resposta = {
          label: "FERTILIZANTE COMERCIAL",
          main: quantidadeDeFertilizante,
          unit: "kg/ha",
          hint: `Produto: ${produtoSelecionado.name}. Dose dimensionada exclusivamente para ${nomesDosNutrientes[nutrienteSelecionado]}.`,
          details: [
            ["Total na área", formatarNumero(totalNaArea, 2) + " kg"],
            [
              "Embalagens equivalentes",
              formatarNumero(totalNaArea / pesoDaEmbalagem, 2) + " unidades",
            ],
            ["Nutrientes totais fornecidos", nutrientesFornecidos],
          ],
          formula:
            "Fertilizante (kg/ha) = dose-alvo do nutriente (kg/ha) ÷ [(garantia (%) ÷ 100) × (fração disponível (%) ÷ 100)]",
          calculo: `${formatarNumero(doseDoNutriente, 2)} ÷ [(${formatarNumero(teoresDosNutrientes[nutrienteSelecionado], 2)} ÷ 100) × (${formatarNumero(percentualDisponivel, 2)} ÷ 100)] = ${formatarNumero(quantidadeDeFertilizante, 2)} kg/ha`,
          method:
            "A garantia é informada em porcentagem de massa; o fator de disponibilidade é informado pelo usuário. Nutrientes N, P₂O₅ e K₂O não são equivalentes a P e K elementares.",
          warning:
            "A dose-alvo não é determinada pela plataforma. Uma fórmula NPK pode atender a um nutriente e fornecer quantidades acima ou abaixo da necessidade dos outros. Orgânicos requerem análise do produto, disponibilidade e base de umidade coerente.",
        };
        break;
      }
      case "pulverizacao": {
        // Volume (L/ha) = vazão (L/min) × fator de conversão ÷ velocidade ÷ espaçamento.
        const vazaoPorPonta = lerNumeroObrigatorio("nozzleFlow", {
            positive: true,
            max: 1000,
            label: "Vazão do bico",
          }),
          velocidade = lerNumeroObrigatorio("tractorSpeed", {
            positive: true,
            max: 100,
            label: "Velocidade",
          }),
          distanciaEntrePontas = lerNumeroObrigatorio("nozzleSpacing", {
            positive: true,
            max: 100,
            label: "Espaçamento/ faixa",
          }),
          capacidadeDoTanque = lerNumeroObrigatorio("tankCapacity", {
            positive: true,
            max: 100000,
            label: "Tanque",
          }),
          volumePorHectare = calculos.pulverizacao(
            vazaoPorPonta,
            velocidade,
            distanciaEntrePontas,
          ),
          fatorPulverizacao = formatarInteiro(
            calculos.fatorConversaoPulverizacao,
          );
        resposta = {
          label: "VOLUME DE CALDA",
          main: volumePorHectare,
          unit: "L/ha",
          hint: "Cálculo geométrico de volume de aplicação; não calcula dose de defensivo.",
          details: [
            [
              "Volume para a área",
              formatarNumero(volumePorHectare * area, 2) + " L",
            ],
            [
              "Cobertura teórica por tanque",
              formatarNumero(capacidadeDoTanque / volumePorHectare, 2) +
                " ha",
            ],
            [
              "Tanques teóricos para a área",
              formatarNumero(
                (volumePorHectare * area) / capacidadeDoTanque,
                2,
              ),
            ],
          ],
          formula: `Volume de calda (L/ha) = [vazão por ponta (L/min) × ${fatorPulverizacao}] ÷ [velocidade (km/h) × distância entre pontas (m)]`,
          calculo: `(${formatarNumero(vazaoPorPonta, 3)} × ${fatorPulverizacao}) ÷ (${formatarNumero(velocidade, 2)} × ${formatarNumero(distanciaEntrePontas, 3)}) = ${formatarNumero(volumePorHectare, 2)} L/ha`,
          method:
            "Vazão em L/min por ponta, velocidade em km/h e distância em metros. O fator 600 converte as unidades.",
          warning:
            "Confira vazão real, pressão, condições ambientais e bula dos produtos. Volume de calda não corresponde à dose de ingrediente ativo ou de produto formulado.",
        };
        break;
      }
      case "produtividade": {
        if (elemento("#yieldMethod").value === "componentes") {
          if (elemento("#crop").value === "cana")
            throw Error(
              "Para cana-de-açúcar, use o método de massa amostrada em área conhecida.",
            );
          // Produção/ha = plantas/m² × estruturas/planta × grãos/estrutura × massa dos grãos.
          const plantasPorMetroQuadrado = lerNumeroObrigatorio("harvestDensity", {
              positive: true,
              max: 100000,
              label: "Plantas estabelecidas",
            }),
            estruturasPorPlanta = lerNumeroObrigatorio("structures", {
              positive: true,
              max: 100000,
              label: "Estruturas por planta",
            }),
            graosPorEstrutura = lerNumeroObrigatorio("grains", {
              positive: true,
              max: 1000000,
              label: "Grãos por estrutura",
            }),
            massaDeMilGraos = lerNumeroObrigatorio("thousand", {
              positive: true,
              max: 100000,
              label: "Massa de mil grãos",
            });
          const quilogramasPorHectare =
            calculos.produtividadePorComponentes(
              plantasPorMetroQuadrado,
              estruturasPorPlanta,
              graosPorEstrutura,
              massaDeMilGraos,
            );
          resposta = {
            label: "PRODUTIVIDADE ESTIMADA",
            main: quilogramasPorHectare,
            unit: "kg/ha",
            hint: "Modelo teórico para culturas de grãos; validar amostragem e perdas.",
            details: [
              [
                "Toneladas por hectare",
                formatarNumero(
                  quilogramasPorHectare / fatores.quilogramasPorTonelada,
                  2,
                ) + " t/ha",
              ],
              [
                "Sacas de 60 kg por hectare",
                formatarNumero(quilogramasPorHectare / 60, 2) +
                  " sc/ha (base 60 kg)",
              ],
              [
                "Total na área",
                formatarNumero(
                  (quilogramasPorHectare * area) /
                    fatores.quilogramasPorTonelada,
                  2,
                ) +
                  " t",
              ],
            ],
            formula:
              "Produtividade (kg/ha) = [plantas/m² × estruturas por planta × grãos por estrutura × massa de mil grãos (g) × 10.000] ÷ 1.000.000",
            calculo: `(${formatarNumero(plantasPorMetroQuadrado)} × ${formatarNumero(estruturasPorPlanta)} × ${formatarNumero(graosPorEstrutura)} × ${formatarNumero(massaDeMilGraos)} × 10.000) ÷ 1.000.000 = ${formatarNumero(quilogramasPorHectare, 1)} kg/ha`,
            method:
              "Plantas/m² × estruturas/planta × grãos/estrutura × massa de mil grãos (g), convertido para kg/ha.",
            warning:
              "Resultado sujeito a perdas de campo, impurezas, umidade de grãos e representatividade da amostra. A unidade de saca depende da cultura e da praça.",
          };
        } else {
          // Para amostra: massa colhida ÷ área amostrada × 10.000 m²/ha.
          const massaAmostradaKg = lerNumeroObrigatorio("sampleKg", {
              positive: true,
              max: 1e12,
              label: "Massa da amostra",
            }),
            areaAmostradaM2 = lerNumeroObrigatorio("sampleArea", {
              positive: true,
              max: 1e10,
              label: "Área amostrada",
            }),
            quilogramasPorHectare = calculos.produtividadePorAmostra(
              massaAmostradaKg,
              areaAmostradaM2,
            );
          resposta = {
            label: "PRODUTIVIDADE ESTIMADA",
            main: quilogramasPorHectare,
            unit: "kg/ha",
            hint: "Extrapolação simples da massa colhida na área medida.",
            details: [
              [
                "Toneladas por hectare",
                formatarNumero(
                  quilogramasPorHectare / fatores.quilogramasPorTonelada,
                  2,
                ) + " t/ha",
              ],
              [
                "Total na área",
                formatarNumero(
                  (quilogramasPorHectare * area) /
                    fatores.quilogramasPorTonelada,
                  2,
                ) +
                  " t",
              ],
              [
                "Amostragem",
                formatarNumero(massaAmostradaKg) +
                  " kg em " +
                  formatarNumero(areaAmostradaM2) +
                  " m²",
              ],
            ],
            formula:
              "Produtividade (kg/ha) = (massa colhida na amostra (kg) ÷ área amostrada (m²)) × 10.000",
            calculo: `(${formatarNumero(massaAmostradaKg)} kg ÷ ${formatarNumero(areaAmostradaM2)} m²) × 10.000 = ${formatarNumero(quilogramasPorHectare, 1)} kg/ha`,
            method:
              "Amostra deve ser representativa; massa e umidade devem ser padronizadas para comparações.",
            warning:
              "Uma única amostra pode superestimar ou subestimar a produtividade. Para cana, expresse resultado em toneladas de colmos/ha e documente método de amostragem.",
          };
        }
        break;
      }
    }
    if (!resposta || !Number.isFinite(resposta.main) || resposta.main > 1e25)
      throw Error(
        "Não foi possível calcular com esses valores. Revise os parâmetros.",
      );
    return { resposta, area };
  }
  // 6. Exibição do resultado e montagem dos dados para o relatório.
  function obterParametrosRelatorio() {
    const rows = [];
    elementos("#operationFields .campo-calculo").forEach((group) => {
      const ctrl = group.querySelector("input, select");
      if (!ctrl || ctrl.closest("[hidden]") || group.closest("[hidden]"))
        return;
      if (ctrl.id === "rangeMin" || ctrl.id === "rangeMax") return;
      const label =
        group.querySelector("label")?.textContent?.trim() || ctrl.id;
      const value =
        ctrl.tagName === "SELECT"
          ? ctrl.selectedOptions[0]?.textContent
          : ctrl.value.trim();
      if (!value) return;
      const unit = group.querySelector(".unidade-campo")?.textContent?.trim();
      rows.push([label, unit ? `${value} ${unit}` : value]);
    });
    if (ferramentaAtual === "semeadura" || ferramentaAtual === "populacao") {
      const min = converterNumero(elemento("#rangeMin").value),
        max = converterNumero(elemento("#rangeMax").value);
      rows.push([
        "Faixa de conferência — cultura",
        Number.isFinite(min) && Number.isFinite(max) && min > 0 && max > min
          ? `${formatarInteiro(min)} a ${formatarInteiro(max)} plantas/ha (configuração para alerta, não recomendação)`
          : "Não configurada",
      ]);
      const density = calcularPopulacaoPorHectare();
      if (Number.isFinite(density) && density > 0)
        rows.push([
          "População considerada",
          `${formatarDuasCasas(density)} plantas/ha · ${formatarDuasCasas(density / fatores.metrosQuadradosPorHectare)} plantas/m²`,
        ]);
    }
    if (ferramentaAtual === "calagem") {
      [
        ["soilCTC", "CTC pH 7 (cmolc/dm³)"],
        ["soilV", "V atual (%)"],
        ["soilDepth", "Camada amostrada"],
      ].forEach(([id, label]) => {
        const el = elemento("#" + id);
        if (el?.value)
          rows.push([
            label,
            el.tagName === "SELECT"
              ? el.selectedOptions[0].textContent
              : el.value,
          ]);
      });
    }
    if (
      ferramentaAtual === "gessagem" &&
      !elemento("#clayDirect")?.value.trim() &&
      elemento("#soilClay")?.value.trim()
    ) {
      rows.push(["Argila do solo (%)", elemento("#soilClay").value.trim()]);
    }
    return rows;
  }
  function preencherRelatorioImpressao(resposta, area) {
    const city = elemento("#cityManual").hidden
      ? elemento("#city").selectedOptions[0]?.textContent
      : elemento("#cityManual").value.trim();
    const validCity =
      city && !/carregando|selecione|nenhum munic[ií]pio/i.test(city);
    const uf = elemento("#uf").value;
    const contexto = [
      ["Cultura", elemento("#crop").selectedOptions[0].textContent],
      ["Estado e município", `${validCity ? city : "Não informado"} / ${uf}`],
      ["Sistema hídrico", elemento("#water").selectedOptions[0].textContent],
      ["Sistema de implantação", elemento("#planting").selectedOptions[0].textContent],
      ["Área do cálculo", `${formatarDuasCasas(area)} ha`],
    ];
    const resultadoPrincipal =
      ferramentaAtual === "semeadura" || ferramentaAtual === "populacao"
        ? formatarDuasCasas(resposta.main)
        : formatarNumero(resposta.main, resposta.main < 1 ? 4 : 2);
    window.LFAgroRelatorios.preencherImpressao({
      titulo: FERRAMENTAS[ferramentaAtual].title,
      contexto,
      parametros: obterParametrosRelatorio(),
      resposta,
      resultadoPrincipal: `${resultadoPrincipal} ${resposta.unit}`,
    });
  }
  function mostrarResultado({ resposta, area }) {
    elemento("#outputTitle").textContent = FERRAMENTAS[ferramentaAtual].title;
    elemento("#mainMetricLabel").textContent = resposta.label;
    elemento("#mainMetric").textContent =
      ferramentaAtual === "semeadura" || ferramentaAtual === "populacao"
        ? formatarDuasCasas(resposta.main)
        : formatarNumero(resposta.main, resposta.main < 1 ? 4 : 2);
    elemento("#mainUnit").textContent = resposta.unit;
    elemento("#metricHint").textContent = resposta.hint;
    elemento("#resultBreakdown").replaceChildren();
    resposta.details.forEach(([l, v]) => {
      let div = document.createElement("div");
      let t = document.createElement("span");
      t.textContent = l;
      let strong = document.createElement("strong");
      strong.textContent = v;
      div.append(t, strong);
      elemento("#resultBreakdown").append(div);
    });
    elemento("#formulaText").textContent = resposta.formula;
    elemento("#formulaCalculation").textContent =
      `Substituindo os valores: ${resposta.calculo}`;
    elemento("#formulaDetail").textContent = resposta.method;
    elemento("#resultWarning").textContent =
      resposta.warning ||
      "Resultado matemático para os dados informados. Não substitui recomendação técnica regional.";
    elemento("#resultState").textContent = "Cálculo concluído";
    preencherRelatorioImpressao(resposta, area);
    let city = elemento("#cityManual").hidden
      ? elemento("#city").selectedOptions[0]?.textContent
      : elemento("#cityManual").value.trim();
    const selectedCrop = elemento("#crop").selectedOptions[0].textContent;
    textoDoResultado = `LF AgroTech — ${FERRAMENTAS[ferramentaAtual].title}\nCultura: ${selectedCrop}\nLocal: ${city || "Não informado"} / ${elemento("#uf").value}\nSistema: ${elemento("#water").value} / ${elemento("#planting").selectedOptions[0].textContent}\nÁrea: ${formatarNumero(area)} ha\n${resposta.label}: ${formatarNumero(resposta.main, 3)} ${resposta.unit}\n${resposta.details.map(([k, v]) => k + ": " + v).join("\n")}\nFórmula geral: ${resposta.formula}\nCálculo com os valores informados: ${resposta.calculo}\nMétodo e unidades: ${resposta.method}\nAtenção: ${resposta.warning || "Estimativa de apoio. Confirmar referência técnica."}`;
    elemento("#resultado-calculo").scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }
  // 7. Atualiza municípios pelo IBGE, usando cache local se a rede falhar.
  async function carregarMunicipios() {
    const state = elemento("#uf").value,
      ticket = ++numeroDaRequisicaoIbge,
      select = elemento("#city");
    const cacheLido = lerCacheMunicipios(state);
    const cacheMunicipios = cacheLido.municipios;
    const cacheError = cacheLido.erro;
    const dataCache = cacheLido.atualizadoEm
      ? new Date(cacheLido.atualizadoEm).toLocaleDateString("pt-BR")
      : "";
    const mensagemCidade = elemento("#cityMessage");
    const cidadeAnterior = select.value;
    if (cacheMunicipios) {
      mostrarMunicipios(select, cacheMunicipios, cidadeAnterior);
      mensagemCidade.textContent =
        `Lista salva em ${dataCache}; conferindo atualizações no IBGE.`;
    } else {
      select.replaceChildren(new Option("Carregando municípios…", ""));
      mensagemCidade.textContent = cacheError
        ? "Cache local indisponível; consultando o IBGE."
        : "Municípios via API pública do IBGE.";
    }
    elemento("#cityManual").hidden = true;
    select.hidden = false;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      let response;
      try {
        response = await fetch(
          "https://servicodados.ibge.gov.br/api/v1/localidades/estados/" +
            encodeURIComponent(state) +
            "/municipios?orderBy=nome",
          { signal: controller.signal },
        );
      } finally {
        clearTimeout(timeout);
      }
      if (!response.ok)
        throw Error(`O serviço do IBGE respondeu com status ${response.status}.`);
      const list = await response.json();
      if (ticket !== numeroDaRequisicaoIbge) return;
      if (
        !Array.isArray(list) ||
        !list.length ||
        !list.every(
          (municipio) =>
            municipio && typeof municipio.nome === "string",
        )
      )
        throw Error("A resposta do IBGE não contém municípios válidos.");
      const municipios = list
        .map((municipio) => municipio.nome)
        .sort((a, b) => a.localeCompare(b, "pt-BR"));
      const preferred = state === "DF" ? "Brasília" : "";
      mostrarMunicipios(select, municipios, cidadeAnterior || preferred);
      const erroCacheAoSalvar = salvarCacheMunicipios(state, municipios);
      mensagemCidade.textContent = erroCacheAoSalvar
        ? "Municípios atualizados do IBGE; não foi possível salvar o cache local."
        : "Municípios atualizados e salvos localmente.";
    } catch (erro) {
      if (ticket !== numeroDaRequisicaoIbge) return;
      if (cacheMunicipios) {
        mensagemCidade.textContent =
          `Não foi possível atualizar no IBGE (${erro.message}). Mantida a lista salva em ${dataCache}.`;
      } else {
        select.hidden = true;
        elemento("#cityManual").hidden = false;
        mensagemCidade.textContent =
          `Não foi possível carregar municípios do IBGE (${erro.message}); digite o município manualmente.`;
      }
    }
  }
  // Inicia a página e conecta os controles aos seus eventos.
  const sidebar = elemento(".barra-lateral"),
    backdrop = elemento("#sidebarBackdrop"),
    toggle = elemento("#mobileMenuToggle");
  function fecharMenu() {
    sidebar.classList.remove("aberto");
    backdrop.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  }
  toggle.addEventListener("click", () => {
    const v = !sidebar.classList.contains("aberto");
    sidebar.classList.toggle("aberto", v);
    backdrop.hidden = !v;
    toggle.setAttribute("aria-expanded", String(v));
  });
  backdrop.addEventListener("click", fecharMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fecharMenu();
  });
  elementos(".link-navegacao").forEach((a) =>
    a.addEventListener("click", fecharMenu),
  );
  const formularioCalculo = elemento("#agroForm");
  formularioCalculo.addEventListener("input", (evento) => {
    const campo = evento.target;
    if (!(campo instanceof HTMLInputElement)) return;
    campo.removeAttribute("aria-invalid");
    elemento("#formError").hidden = true;
  });
  formularioCalculo.addEventListener("focusout", (evento) => {
    const campo = evento.target;
    if (campo instanceof HTMLInputElement && campo.inputMode === "decimal")
      normalizarEntradaNumerica(campo);
  });
  ESTADOS.forEach(([id, name]) =>
    elemento("#uf").add(new Option(name + " (" + id + ")", id)),
  );
  elemento("#uf").value = "GO";
  carregarMunicipios();
  elemento("#uf").addEventListener("change", carregarMunicipios);
  elemento("#water").addEventListener("change", () => {
    elemento("#waterDetail").hidden = elemento("#water").value !== "irrigado";
  });
  elemento("#crop").addEventListener("change", () => {
    if (ferramentaAtual === "produtividade") selecionarFerramenta("produtividade");
    if (ferramentaAtual === "semeadura" && elemento("#crop").value === "cana") {
      elemento("#operationSubtitle").textContent =
        "Para cana-de-açúcar, utilize População (covas/mudas) ou Produtividade por massa amostrada. A semeadura por sementes não é apropriada.";
    } else if (ferramentaAtual === "semeadura") {
      elemento("#operationSubtitle").textContent = FERRAMENTAS.semeadura.description;
    }
    if (ferramentaAtual === "semeadura" || ferramentaAtual === "populacao") {
      carregarFaixaNosCampos();
      atualizarPainelPopulacao();
    }
  });
  elementos(".botao-ferramenta").forEach((b) =>
    b.addEventListener("click", () => selecionarFerramenta(b.dataset.tool)),
  );
  formularioCalculo.addEventListener("submit", (e) => {
    e.preventDefault();
    elemento("#formError").hidden = true;
    elementos('[aria-invalid="true"]').forEach((el) =>
      el.removeAttribute("aria-invalid"),
    );
    try {
      const out = calcularResultado();
      mostrarResultado(out);
    } catch (err) {
      mostrarErro(err.message || "Revise os dados informados.");
    }
  });
  elemento("#clearResult").addEventListener("click", () => {
    limparResultado();
    elemento("#formError").hidden = true;
  });
  elemento("#copyResult").addEventListener("click", async () => {
    if (!textoDoResultado) {
      elemento("#copyStatus").textContent = "Calcule primeiro.";
      return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(textoDoResultado);
          elemento("#copyStatus").textContent = "Resultado copiado.";
          return;
        } catch (_) {
          // Tenta a cópia tradicional se a API moderna estiver bloqueada.
        }
      }
      const campoTemporario = document.createElement("textarea");
      campoTemporario.value = textoDoResultado;
      campoTemporario.setAttribute("readonly", "");
      campoTemporario.style.position = "fixed";
      campoTemporario.style.opacity = "0";
      document.body.append(campoTemporario);
      let copiou = false;
      try {
        campoTemporario.select();
        copiou = document.execCommand("copy");
      } finally {
        campoTemporario.remove();
      }
      if (!copiou) throw Error("O navegador recusou a cópia.");
      elemento("#copyStatus").textContent = "Resultado copiado.";
    } catch (erro) {
      elemento("#copyStatus").textContent =
        `Não foi possível copiar o resultado: ${erro.message}`;
    }
  });
  elemento("#printResult").addEventListener("click", () => {
    if (!textoDoResultado) {
      elemento("#copyStatus").textContent =
        "Calcule primeiro para imprimir o relatório.";
      return;
    }
    window.print();
  });
  selecionarFerramenta("semeadura");
})();
