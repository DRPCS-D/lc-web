// Panel /admin — ingreso con segundo factor y vistas de solo lectura de las reglas del catálogo.
// Usa la clave publishable de Supabase (pública): lo que se puede leer o escribir lo decide RLS en la base (es_admin = en `admins` + aal2).
(function () {
  const SB_URL = 'https://gfpjwvnblglbgiszcwzn.supabase.co';
  const SB_KEY = 'sb_publishable_0LIc_7obEVolt_6lvpVLiw_deAt05Vq';
  const sb = window.supabase.createClient(SB_URL, SB_KEY);
  const $ = id => document.getElementById(id);
  const num = n => Number(n).toLocaleString('es-PY');
  const msg = e => (e && e.message) || 'Ocurrió un error. Probá de nuevo.';

  // ---- Iconos (trazo, estilo lucide) ----
  const ico = d => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    sol: ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    luna: ico('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>'),
    salir: ico('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    recargar: ico('<path d="M21 12a9 9 0 0 0-15-6.7L3 8M3 3v5h5M3 12a9 9 0 0 0 15 6.7L21 16M21 21v-5h-5"/>'),
  };
  $('salir').innerHTML = ICO.salir; $('recargar').innerHTML = ICO.recargar;

  // ---- Tema claro / oscuro ----
  function pintarTema() {
    const osc = document.documentElement.classList.contains('dark');
    document.querySelectorAll('.tema').forEach(b => { b.innerHTML = osc ? ICO.sol : ICO.luna; b.title = osc ? 'Tema claro' : 'Tema oscuro'; });
  }
  document.querySelectorAll('.tema').forEach(b => b.addEventListener('click', () => {
    const osc = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('lc-admin-tema', osc ? 'oscuro' : 'claro'); } catch {}
    pintarTema();
  }));
  pintarTema();

  // ---- Vistas ----
  function ver(id) {
    const acceso = id !== 'v-app';
    $('v-acceso').classList.toggle('hidden', !acceso);
    $('v-app').classList.toggle('hidden', acceso);
    if (acceso) ['v-login', 'v-mfa-alta', 'v-mfa'].forEach(v => $(v).classList.toggle('hidden', v !== id));
    $('volver-login').classList.toggle('hidden', !(id === 'v-mfa' || id === 'v-mfa-alta'));
  }
  function aviso(txt, tipo) {
    for (const id of ['aviso', 'aviso-login']) {
      const a = $(id); a.textContent = txt || ''; a.className = 'aviso' + (tipo === 'error' ? ' error' : '') + (txt ? '' : ' hidden');
    }
  }

  // ---- Ingreso ----
  async function entrar() {
    aviso('');
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return ver('v-login');
    $('sesion-email').textContent = session.user.email;
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.currentLevel === 'aal2') return abrirPanel();
    const { data: f } = await sb.auth.mfa.listFactors();
    const verificado = ((f && f.totp) || []).find(x => x.status === 'verified');
    if (verificado) { $('v-mfa').dataset.factor = verificado.id; ver('v-mfa'); $('codigo').focus(); return; }
    // Sin segundo factor: se obliga a activarlo. Antes se descartan intentos a medias.
    for (const x of ((f && f.all) || []).filter(x => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: x.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'La Costa panel' });
    if (error) { ver('v-login'); return aviso(msg(error), 'error'); }
    $('v-mfa-alta').dataset.factor = data.id;
    const img = new Image();
    img.alt = 'Código QR para la app de autenticación';
    img.src = data.totp.qr_code;
    $('qr').replaceChildren(img);
    $('secreto').textContent = data.totp.secret;
    ver('v-mfa-alta'); $('codigo-alta').focus();
  }

  async function verificar(factorId, codigo) {
    const ch = await sb.auth.mfa.challenge({ factorId });
    if (ch.error) throw ch.error;
    const v = await sb.auth.mfa.verify({ factorId, challengeId: ch.data.id, code: codigo.trim() });
    if (v.error) throw v.error;
  }

  $('f-login').addEventListener('submit', async e => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('clave').value });
    if (error) return aviso('Correo o clave incorrectos.', 'error');
    $('clave').value = ''; entrar();
  });
  $('f-mfa-alta').addEventListener('submit', async e => {
    e.preventDefault();
    try { await verificar($('v-mfa-alta').dataset.factor, $('codigo-alta').value); $('codigo-alta').value = ''; entrar(); }
    catch (err) { aviso('Código incorrecto. Revisá la hora de tu teléfono y probá de nuevo.', 'error'); }
  });
  $('f-mfa').addEventListener('submit', async e => {
    e.preventDefault();
    try { await verificar($('v-mfa').dataset.factor, $('codigo').value); $('codigo').value = ''; entrar(); }
    catch (err) { aviso('Código incorrecto.', 'error'); }
  });
  $('volver-login').addEventListener('click', async e => { e.preventDefault(); await sb.auth.signOut(); aviso(''); ver('v-login'); });
  $('salir').addEventListener('click', async () => { await sb.auth.signOut(); D = null; aviso(''); ver('v-login'); });
  $('recargar').addEventListener('click', () => abrirPanel());

  // ---- Panel: secciones ----
  const SECCIONES = [['resumen', 'Resumen'], ['subgrupos', 'Subgrupos'], ['tipos', 'Tipos y categorías'], ['portada', 'Portada'], ['historial', 'Historial']];
  let D = null;
  const actual = () => { const h = location.hash.slice(1); return SECCIONES.some(s => s[0] === h) ? h : 'resumen'; };
  function pintarNav() {
    const html = SECCIONES.map(([k, t]) => `<a href="#${k}" class="${k === actual() ? 'on' : ''}">${t}</a>`).join('');
    $('nav').innerHTML = html; $('nav-m').innerHTML = html;
  }
  window.addEventListener('hashchange', () => { if (D) dibujar(); });

  async function abrirPanel() {
    ver('v-app'); aviso('');
    pintarNav();
    $('contenido').innerHTML = '<div class="grid g3"><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div></div>';
    $('recargar').firstElementChild.classList.add('giro');
    // Si no figura en `admins` (o no hay segundo factor), la base no devuelve filas.
    const { data: yo, error } = await sb.from('admins').select('email');
    if (error || !yo || !yo.length) { $('contenido').innerHTML = ''; ver('v-login'); await sb.auth.signOut(); aviso('Esta cuenta no tiene permiso para usar el panel.', 'error'); $('recargar').firstElementChild.classList.remove('giro'); return; }
    try { D = await cargarDatos(); dibujar(); }
    catch (e) { $('contenido').innerHTML = ''; aviso('No se pudo cargar el panel: ' + msg(e), 'error'); }
    $('recargar').firstElementChild.classList.remove('giro');
  }

  async function cargarDatos() {
    const t = n => sb.from(n).select('*').then(r => { if (r.error) throw r.error; return r.data; });
    const [categorias, subgrupos, tipos, tipoSub, stockMin, config, banners, marcas, hist] = await Promise.all([
      t('categorias'), t('subgrupos'), t('tipos'), t('tipo_subgrupos'), t('stock_minimo'), t('config'), t('banners'), t('marcas_cinta'),
      sb.from('auditoria').select('*').order('id', { ascending: false }).limit(100).then(r => r.data || []),
    ]);
    let api = []; try { api = (await filtrosApi()).subgrupos || []; } catch {}
    return { categorias, subgrupos, tipos, tipoSub, stockMin, config, banners, marcas, hist, api };
  }

  // ---- Piezas de dibujo ----
  const seccion = (titulo, cuerpo, nota) => `<section><div class="sec-head"><h2>${titulo}</h2>${nota ? `<p>${nota}</p>` : ''}</div>${cuerpo}</section>`;
  const insignia = (txt, tono) => `<span class="badge ${tono || 'ok'}">${esc(txt)}</span>`;
  const tabla = (cols, filas, vacio) => filas.length
    ? `<div class="tabla"><table><thead><tr>${cols.map(c => `<th class="${c.d ? 'r' : ''}">${esc(c.t || c)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map((v, i) => `<td class="${cols[i].d ? 'r' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<p class="vacio">${vacio || 'Sin datos.'}</p>`;
  const cabecera = (kicker, titulo, texto) => `<div class="page-head"><div><h1>${titulo}</h1><p>${texto}</p></div></div>`;
  const grisSi = (txt) => `<span class="muted">${txt}</span>`;

  function dibujar() {
    pintarNav();
    const vistas = { resumen: vResumen, subgrupos: vSubgrupos, tipos: vTipos, portada: vPortada, historial: vHistorial };
    $('contenido').innerHTML = vistas[actual()](D);
    if (actual() === 'resumen') $('auditar').addEventListener('click', () => auditar(D));
    window.scrollTo(0, 0);
  }

  const mapas = d => ({
    cfg: Object.fromEntries(d.config.map(c => [c.clave, c.valor])),
    catEt: Object.fromEntries(d.categorias.map(c => [c.clave, c.etiqueta])),
    minStock: Object.fromEntries(d.stockMin.map(s => [s.clave, s.minimo])),
  });

  // ---- Vistas ----
  function vResumen(d) {
    const { cfg, catEt } = mapas(d);
    const nombresBase = new Set(d.subgrupos.map(s => s.nombre.trim().toUpperCase()));
    const sinAsignar = d.api.filter(s => !nombresBase.has(s.trim().toUpperCase()));
    const reglas = [
      ['Stock mínimo por color', [...d.stockMin].sort((a, b) => (a.clave === '*') - (b.clave === '*')).map(s => `${s.clave === '*' ? 'Resto' : esc(catEt[s.clave] || s.clave)}: <b>${s.minimo}</b>`).join(' · '), 'Un color con menos unidades en total no se muestra.'],
      ['Colores sin foto', cfg.ocultar_sin_foto === false ? 'Se muestran' : '<b>Se ocultan</b>', 'Cada tarjeta es un color con foto.'],
      ['Nuevos ingresos', cfg.nuevos ? `<b>${cfg.nuevos.total}</b> tarjetas, máx. <b>${cfg.nuevos.por_marca}</b> por marca, de los últimos <b>${cfg.nuevos.pool}</b> productos` : '—', 'Los de id más alto de la base.'],
    ];
    return `<div class="stack">
      ${cabecera('', 'Resumen', 'Lo que filtra y agrupa la web hoy. Vista de solo lectura: la edición llega en la próxima fase.')}
      ${sinAsignar.length ? `<div class="alerta"><b>${sinAsignar.length}</b> subgrupo(s) de la API no están en la tabla. La web los clasifica con las reglas de respaldo: ${sinAsignar.map(s => `<b>${esc(s)}</b>`).join(', ')}.</div>` : ''}
      ${seccion('Reglas de visibilidad', `<div class="grid g3">${reglas.map(([t, v, n]) => `<div class="card card-p regla"><p class="muted" style="font-size:12px;font-weight:500">${t}</p><p class="v">${v}</p><p class="n">${n}</p></div>`).join('')}</div>`)}
      ${seccion('Auditoría del catálogo', `<div class="card card-p"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><button id="auditar" type="button" class="btn btn-primary">Auditar catálogo</button><span id="auditar-estado" class="muted"></span></div><div id="auditoria-res"></div></div>`, 'Recorre todos los productos de la API y cuenta qué reglas los ocultan. Tarda unos segundos.')}
    </div>`;
  }

  function vSubgrupos(d) {
    const { catEt } = mapas(d);
    const tiposDe = {}; d.tipoSub.forEach(x => (tiposDe[x.subgrupo] = tiposDe[x.subgrupo] || []).push((d.tipos.find(t => t.clave === x.tipo) || {}).etiqueta || x.tipo));
    const filas = [...d.subgrupos].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre))
      .map(s => [`<b>${esc(s.nombre)}</b>`, esc(catEt[s.categoria] || s.categoria), s.oculto ? insignia('Oculto', 'rojo') : insignia('Visible'), (tiposDe[s.nombre] || []).map(esc).join(', ') || grisSi('—'), grisSi(esc(s.nota || ''))]);
    return `<div class="stack">${cabecera('', 'Subgrupos', `${d.subgrupos.length} subgrupos cargados desde el sistema, con su categoría, tipos y estado.`)}
      ${tabla(['Subgrupo', 'Categoría', 'Estado', 'Tipos', 'Nota'], filas)}</div>`;
  }

  function vTipos(d) {
    const porCat = {}; d.subgrupos.forEach(s => { const c = (porCat[s.categoria] = porCat[s.categoria] || { n: 0, ocultos: 0 }); c.n++; if (s.oculto) c.ocultos++; });
    const cats = tabla(['Categoría', 'Clave', 'En el filtro', { t: 'Subgrupos', d: 1 }, { t: 'Ocultos', d: 1 }],
      d.categorias.map(c => [`<b>${esc(c.etiqueta)}</b>`, esc(c.clave), c.en_filtro ? insignia('Sí') : insignia('No: solo por Tipo o sin filtro', 'no'), (porCat[c.clave] || { n: 0 }).n, (porCat[c.clave] || { ocultos: 0 }).ocultos]));
    const tipos = tabla(['Tipo', 'Activo', { t: 'Subgrupos', d: 1 }, 'Incluye'],
      [...d.tipos].sort((a, b) => a.orden - b.orden).map(t => { const subs = d.tipoSub.filter(x => x.tipo === t.clave).map(x => x.subgrupo); return [`<b>${esc(t.etiqueta)}</b>`, t.activo ? insignia('Sí') : insignia('No', 'no'), subs.length, grisSi(subs.map(esc).join(', '))]; }));
    return `<div class="stack">${cabecera('', 'Tipos y categorías', 'Cómo se agrupan los subgrupos en el catálogo.')}
      ${seccion('Categorías', cats, 'Las que no están en el filtro no aparecen en la lista de categorías del catálogo.')}
      ${seccion('Tipos', tipos, 'Un tipo agrupa subgrupos de cualquier categoría.')}</div>`;
  }

  function vPortada(d) {
    const banners = tabla(['Banner', 'Enlace', 'Vigencia', 'Estado'], [...d.banners].sort((a, b) => a.orden - b.orden).map(b => [esc(b.alt || b.imagen), grisSi(esc(b.href)), `${b.desde ? esc(b.desde) : '—'} a ${b.hasta ? esc(b.hasta) : '—'}`, b.activo ? insignia('Activo') : insignia('Inactivo', 'no')]), 'Sin banners.');
    const marcas = [...d.marcas].sort((a, b) => a.orden - b.orden);
    return `<div class="stack">${cabecera('', 'Portada', 'Banners y marcas que se muestran en la página de inicio.')}
      ${seccion('Banners', banners)}
      ${seccion(`Marcas de la cinta (${marcas.filter(m => m.activo).length} activas)`, `<div class="card card-p"><div class="chips">${marcas.map(m => `<span class="badge ${m.activo ? 'pri' : 'no'}">${m.activo ? esc(m.marca) : `<s>${esc(m.marca)}</s>`}</span>`).join('')}</div></div>`)}</div>`;
  }

  function vHistorial(d) {
    return `<div class="stack">${cabecera('', 'Historial', 'Últimos cambios registrados en la configuración.')}
      ${tabla(['Fecha', 'Quién', 'Tabla', 'Acción'], d.hist.map(h => [esc(new Date(h.fecha).toLocaleString('es-PY')), esc(h.usuario || ''), esc(h.tabla), insignia(h.accion, h.accion === 'DELETE' ? 'rojo' : 'no')]), 'Todavía no hay cambios registrados.')}</div>`;
  }

  // ---- Auditoría: cuenta productos y colores según las reglas vigentes ----
  async function auditar(d) {
    const { cfg, minStock } = (m => ({ cfg: m.cfg, minStock: m.minStock }))(mapas(d));
    const btn = $('auditar'), est = $('auditar-estado'), res = $('auditoria-res');
    btn.disabled = true; res.innerHTML = '';
    const ocultos = new Set(d.subgrupos.filter(s => s.oculto).map(s => s.nombre.trim().toUpperCase()));
    const catDeSub = Object.fromEntries(d.subgrupos.map(s => [s.nombre.trim().toUpperCase(), s.categoria]));
    const minDe = cat => minStock[cat] != null ? minStock[cat] : (minStock['*'] != null ? minStock['*'] : 4);
    const sinFoto = cfg.ocultar_sin_foto !== false;
    const filas = {}, tot = { prod: 0, col: 0, vis: 0, stock: 0, foto: 0, sub: 0 };
    try {
      let pagina = 1, total = 1;
      while (pagina <= total) {
        est.textContent = `Leyendo productos… página ${pagina} de ${total === 1 && pagina === 1 ? '?' : total}`;
        const r = await rpc('page', { p_page: pagina, p_size: 100 });
        total = r.total_pages || 1;
        for (const it of r.items) {
          const sub = (it.subgrupo || '').trim().toUpperCase();
          const cat = catDeSub[sub] || catDe(sub);
          const f = filas[sub] = filas[sub] || { sub: it.subgrupo, cat, prod: 0, col: 0, vis: 0, stock: 0, foto: 0, sub_oculto: ocultos.has(sub) };
          f.prod++; tot.prod++;
          for (const c of it.colores || []) {
            if (!(c.totalStock > 0)) continue;
            f.col++; tot.col++;
            if (f.sub_oculto) { tot.sub++; continue; }
            if (c.totalStock < minDe(cat)) { f.stock++; tot.stock++; continue; }
            if (sinFoto && !c.imgId) { f.foto++; tot.foto++; continue; }
            f.vis++; tot.vis++;
          }
        }
        pagina++;
      }
    } catch (e) { est.textContent = ''; btn.disabled = false; return aviso('No se pudo recorrer el catálogo: ' + msg(e), 'error'); }
    est.textContent = ''; btn.disabled = false;
    const lista = Object.values(filas).sort((a, b) => b.col - a.col);
    const caja = (t, v, sub) => `<div class="card card-p stat"><p class="t">${t}</p><p class="v">${num(v)}</p><p class="n">${sub}</p></div>`;
    res.innerHTML = `<div class="grid g5" style="margin-top:16px">
      ${caja('Productos', tot.prod, 'en la API')}${caja('Colores con stock', tot.col, 'tarjetas posibles')}${caja('Se muestran', tot.vis, 'visibles en la web')}
      ${caja('Ocultos por stock', tot.stock, 'menos del mínimo')}${caja('Ocultos sin foto', tot.foto, 'por subgrupo oculto: ' + num(tot.sub))}</div>
      <div style="margin-top:16px">${tabla(['Subgrupo', 'Categoría', { t: 'Productos', d: 1 }, { t: 'Colores', d: 1 }, { t: 'Se muestran', d: 1 }, { t: 'Stock bajo', d: 1 }, { t: 'Sin foto', d: 1 }],
        lista.map(f => [`<b>${esc(f.sub || '(sin subgrupo)')}</b>${f.sub_oculto ? ' ' + insignia('Oculto', 'rojo') : ''}`, esc(f.cat), f.prod, f.col, f.vis, f.stock, f.foto]))}</div>
      <p class="tabla-pie">Un color cuenta como «con stock» si tiene al menos 1 unidad. «Stock bajo» y «Sin foto» son los colores que esas reglas dejan fuera.</p>`;
  }

  // Cambios de sesión (por ejemplo, otra pestaña cerró sesión)
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { D = null; ver('v-login'); } });
  entrar();
})();
