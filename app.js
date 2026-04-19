var objetivoAtual = 'manutencao';

function setObj(obj, btn) {
  objetivoAtual = obj;
  document.querySelectorAll('.obj-btn').forEach(function(b){ b.classList.remove('ativo'); });
  btn.classList.add('ativo');
  calcular();
}

function calcular() {
  var sexo = document.querySelector('input[name="sexo"]:checked').value;
  var idade = parseFloat(document.getElementById('idade').value);
  var peso = parseFloat(document.getElementById('peso').value);
  var altura = parseFloat(document.getElementById('altura').value);
  var fator = parseFloat(document.getElementById('atividade').value);

  if (!idade || !peso || !altura) {
    document.getElementById('resultados').style.display = 'none';
    document.getElementById('empty-state').style.display = 'block';
    return;
  }

  document.getElementById('resultados').style.display = 'block';
  document.getElementById('empty-state').style.display = 'none';

  var altM = altura / 100;

  // IMC
  var imc = peso / (altM * altM);
  var imcInfo = getIMCInfo(imc);

  // TMB Mifflin-St Jeor
  var tmb = sexo === 'M'
    ? (10 * peso) + (6.25 * altura) - (5 * idade) + 5
    : (10 * peso) + (6.25 * altura) - (5 * idade) - 161;

  // GET
  var get = tmb * fator;

  // Calorias por objetivo
  var calMeta = objetivoAtual === 'emagrecimento' ? get - 500
    : objetivoAtual === 'hipertrofia' ? get + 300
    : get;

  // Peso ideal (Devine)
  var pesoIdealDevine = sexo === 'M'
    ? 50 + 2.3 * ((altura - 152.4) / 2.54)
    : 45.5 + 2.3 * ((altura - 152.4) / 2.54);

  // Faixa de peso saudavel (IMC 18.5-24.9)
  var pesoMinSaudavel = 18.5 * altM * altM;
  var pesoMaxSaudavel = 24.9 * altM * altM;

  // Diferenca para peso ideal
  var diffPeso = peso - pesoIdealDevine;

  // Macros
  var prot = peso * (sexo === 'M' ? 1.8 : 1.6);
  var gord = calMeta * 0.25 / 9;
  var carb = (calMeta - (prot * 4) - (gord * 9)) / 4;
  var protPct = Math.round(prot * 4 / calMeta * 100);
  var carbPct = Math.round(carb * 4 / calMeta * 100);
  var gordPct = Math.round(gord * 9 / calMeta * 100);

  // Agua diaria (35ml/kg + ajuste atividade)
  var agua = (peso * 35 + (fator > 1.55 ? 500 : 0)) / 1000;

  // RCQ (sem dados de cintura/quadril — mostrar formula)
  // VO2max estimado (formula de Uth et al. baseada em FC repouso — sem FC, usar estimativa por idade)
  var vo2max = 15 * (220 - idade) / 70; // estimativa simplificada

  // Idade metabolica estimada (baseada no TMB vs media para idade)
  var tmbMedia = sexo === 'M' ? 1800 - (idade * 5) : 1500 - (idade * 4);
  var idadeMetab = Math.round(idade + (tmbMedia - tmb) / 10);

  // Calorias para emagrecer 1kg/semana
  var calParaEmagrecer = get - 1000;

  // Tempo estimado para peso ideal
  var diasParaIdeal = diffPeso > 0.5 ? Math.round((diffPeso * 7700) / 500) : 0;

  // ===== RENDER =====
  renderCards(imc, imcInfo, tmb, get, calMeta, pesoIdealDevine, diffPeso, sexo);
  renderIMCBarra(imc, imcInfo);
  renderMetabolismo(tmb, get, calMeta, calParaEmagrecer);
  renderMacros(prot, carb, gord, protPct, carbPct, gordPct, calMeta);
  renderPesoIdeal(pesoIdealDevine, pesoMinSaudavel, pesoMaxSaudavel, diffPeso, diasParaIdeal, peso);
  renderOutros(agua, vo2max, idadeMetab, peso, altura, sexo, idade);
  renderClassificacoes(imc, imcInfo, tmb, get, vo2max, sexo, idade);
}

// ===== IMC INFO =====
function getIMCInfo(imc) {
  if (imc < 18.5) return { label: 'Abaixo do peso', badge: 'badge-azul', cor: '#3b82f6' };
  if (imc < 25)   return { label: 'Peso normal', badge: 'badge-verde', cor: '#22c55e' };
  if (imc < 30)   return { label: 'Sobrepeso', badge: 'badge-amarelo', cor: '#f59e0b' };
  if (imc < 35)   return { label: 'Obesidade I', badge: 'badge-laranja', cor: '#f97316' };
  if (imc < 40)   return { label: 'Obesidade II', badge: 'badge-laranja', cor: '#ef4444' };
  return { label: 'Obesidade III', badge: 'badge-vermelho', cor: '#991b1b' };
}

// ===== CARDS PRINCIPAIS =====
function renderCards(imc, imcInfo, tmb, get, calMeta, pesoIdeal, diffPeso, sexo) {
  var sinal = diffPeso > 0 ? '+' : '';
  var diffLabel = Math.abs(diffPeso) < 0.5 ? 'No peso ideal!' : (diffPeso > 0 ? diffPeso.toFixed(1) + 'kg acima' : Math.abs(diffPeso).toFixed(1) + 'kg abaixo');
  var diffBadge = Math.abs(diffPeso) < 0.5 ? 'badge-verde' : diffPeso > 0 ? 'badge-laranja' : 'badge-azul';

  document.getElementById('cards-grid').innerHTML = [
    { val: imc.toFixed(1), label: 'IMC', sub: '<span class="rc-badge ' + imcInfo.badge + '">' + imcInfo.label + '</span>', destaque: true },
    { val: Math.round(tmb), label: 'TMB (kcal)', sub: 'Taxa Metabolica Basal', destaque: true },
    { val: Math.round(get), label: 'GET (kcal)', sub: 'Gasto Energetico Total', destaque: true },
    { val: Math.round(calMeta), label: 'Meta Calorica', sub: objetivoAtual.charAt(0).toUpperCase() + objetivoAtual.slice(1), destaque: true },
    { val: pesoIdeal.toFixed(1) + 'kg', label: 'Peso Ideal', sub: '<span class="rc-badge ' + diffBadge + '">' + diffLabel + '</span>' },
  ].map(function(c) {
    return '<div class="res-card' + (c.destaque ? ' destaque' : '') + '">' +
      '<div class="rc-val" style="color:var(--accent)">' + c.val + '</div>' +
      '<div class="rc-label">' + c.label + '</div>' +
      '<div class="rc-sub">' + c.sub + '</div>' +
    '</div>';
  }).join('');
}

// ===== IMC BARRA =====
function renderIMCBarra(imc, imcInfo) {
  // Posicao na barra (0-100%)
  var pct = Math.min(Math.max((imc - 10) / 35 * 100, 0), 100);
  document.getElementById('imc-marker').style.left = pct + '%';
  document.getElementById('imc-valor-linha').innerHTML =
    'Seu IMC: <strong style="color:' + imcInfo.cor + '">' + imc.toFixed(1) + '</strong> — ' +
    '<span style="color:' + imcInfo.cor + ';font-weight:700">' + imcInfo.label + '</span>';
}

// ===== METABOLISMO =====
function renderMetabolismo(tmb, get, calMeta, calParaEmagrecer) {
  document.getElementById('metab-grid').innerHTML = [
    { val: Math.round(tmb), label: 'TMB', sub: 'Mifflin-St Jeor' },
    { val: Math.round(get), label: 'GET', sub: 'Com atividade' },
    { val: Math.round(calMeta), label: 'Meta', sub: objetivoAtual },
    { val: Math.round(Math.max(calParaEmagrecer, 1200)), label: '-1kg/semana', sub: 'Deficit 1000kcal' },
    { val: Math.round(get + 300), label: 'Hipertrofia', sub: 'Superavit 300kcal' },
    { val: Math.round(get * 7), label: 'Semanal', sub: 'Gasto total/semana' }
  ].map(function(c) {
    return '<div class="metab-card"><div class="mc-val">' + c.val + '</div><div class="mc-label">' + c.label + '</div><div class="mc-sub">' + c.sub + '</div></div>';
  }).join('');
}

// ===== MACROS =====
function renderMacros(prot, carb, gord, protPct, carbPct, gordPct, calMeta) {
  document.getElementById('macros-grid').innerHTML =
    '<div class="macro-card prot"><div class="mac-val">' + Math.round(prot) + 'g</div><div class="mac-label">Proteina</div><div class="mac-kcal">' + Math.round(prot*4) + ' kcal (' + protPct + '%)</div></div>' +
    '<div class="macro-card carb"><div class="mac-val">' + Math.round(carb) + 'g</div><div class="mac-label">Carboidrato</div><div class="mac-kcal">' + Math.round(carb*4) + ' kcal (' + carbPct + '%)</div></div>' +
    '<div class="macro-card gord"><div class="mac-val">' + Math.round(gord) + 'g</div><div class="mac-label">Gordura</div><div class="mac-kcal">' + Math.round(gord*9) + ' kcal (' + gordPct + '%)</div></div>';

  document.getElementById('macros-barras').innerHTML = [
    { nome: 'Proteina', pct: protPct, cor: '#2563eb' },
    { nome: 'Carboidrato', pct: carbPct, cor: '#d97706' },
    { nome: 'Gordura', pct: gordPct, cor: '#dc2626' }
  ].map(function(m) {
    return '<div class="mb-item"><span class="mb-nome">' + m.nome + '</span>' +
      '<div class="mb-track"><div class="mb-fill" style="width:' + m.pct + '%;background:' + m.cor + '"></div></div>' +
      '<span class="mb-pct" style="color:' + m.cor + '">' + m.pct + '%</span></div>';
  }).join('');
}

// ===== PESO IDEAL =====
function renderPesoIdeal(ideal, min, max, diff, dias, pesoAtual) {
  var items = [
    { val: ideal.toFixed(1) + 'kg', label: 'Peso Ideal (Devine)', sub: 'Formula de Devine' },
    { val: min.toFixed(1) + '–' + max.toFixed(1) + 'kg', label: 'Faixa Saudavel', sub: 'IMC 18.5–24.9' },
    { val: Math.abs(diff).toFixed(1) + 'kg', label: diff > 0.5 ? 'A Perder' : diff < -0.5 ? 'A Ganhar' : 'No Ideal!', sub: diff > 0.5 ? 'Para atingir peso ideal' : diff < -0.5 ? 'Para atingir peso ideal' : 'Parabens!' },
  ];
  if (dias > 0) {
    items.push({ val: dias + ' dias', label: 'Tempo Estimado', sub: 'Deficit de 500kcal/dia' });
    items.push({ val: Math.round(dias / 30) + ' meses', label: 'Em Meses', sub: 'Ritmo saudavel' });
  }
  document.getElementById('peso-grid').innerHTML = items.map(function(c) {
    return '<div class="peso-card"><div class="pc-val">' + c.val + '</div><div class="pc-label">' + c.label + '</div><div class="pc-sub">' + c.sub + '</div></div>';
  }).join('');
}

// ===== OUTROS =====
function renderOutros(agua, vo2max, idadeMetab, peso, altura, sexo, idade) {
  var altM = altura / 100;
  var bsa = Math.sqrt((peso * altura) / 3600); // Superficie corporal (Mosteller)
  var rcqRef = sexo === 'M' ? '< 0.95' : '< 0.85';
  var circAbdRef = sexo === 'M' ? '< 94cm' : '< 80cm';

  document.getElementById('outros-grid').innerHTML = [
    { val: agua.toFixed(1) + 'L', label: 'Agua Diaria', sub: '35ml/kg + atividade' },
    { val: vo2max.toFixed(0) + ' ml/kg/min', label: 'VO2max Est.', sub: 'Estimativa por idade' },
    { val: idadeMetab + ' anos', label: 'Idade Metabolica', sub: 'Baseada no TMB' },
    { val: bsa.toFixed(2) + ' m²', label: 'Sup. Corporal', sub: 'Formula de Mosteller' },
    { val: rcqRef, label: 'RCQ Ideal', sub: sexo === 'M' ? 'Masculino' : 'Feminino' },
    { val: circAbdRef, label: 'Circ. Abdominal', sub: 'Risco cardiovascular' }
  ].map(function(c) {
    return '<div class="outro-card"><div class="oc-val">' + c.val + '</div><div class="oc-label">' + c.label + '</div><div class="oc-sub">' + c.sub + '</div></div>';
  }).join('');
}

// ===== CLASSIFICACOES =====
function renderClassificacoes(imc, imcInfo, tmb, get, vo2max, sexo, idade) {
  var rows = [
    ['IMC', imc.toFixed(1) + ' kg/m²', imcInfo.label, 'OMS 2000'],
    ['TMB', Math.round(tmb) + ' kcal/dia', tmb > 1500 ? 'Metabolismo ativo' : 'Metabolismo lento', 'Mifflin-St Jeor'],
    ['GET', Math.round(get) + ' kcal/dia', 'Gasto com atividade', 'TMB x Fator'],
    ['VO2max', vo2max.toFixed(0) + ' ml/kg/min', vo2max > 40 ? 'Bom' : vo2max > 30 ? 'Regular' : 'Baixo', 'Estimativa'],
  ];
  document.getElementById('class-table').innerHTML =
    '<thead><tr><th>Indicador</th><th>Valor</th><th>Classificacao</th><th>Referencia</th></tr></thead>' +
    '<tbody>' + rows.map(function(r) {
      return '<tr><td>' + r[0] + '</td><td><strong>' + r[1] + '</strong></td><td>' + r[2] + '</td><td style="color:#94a3b8">' + r[3] + '</td></tr>';
    }).join('') + '</tbody>';
}
