// Panel /admin — ingreso con segundo factor, edición de las reglas del catálogo e historial con restauración.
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
  const SECCIONES = [['resumen', 'Resumen'], ['subgrupos', 'Subgrupos'], ['tipos', 'Tipos y categorías'], ['reglas', 'Reglas'], ['portada', 'Portada'], ['contacto', 'Contacto'], ['historial', 'Historial']];
  let D = null;
  const actual = () => { const h = location.hash.slice(1); return SECCIONES.some(s => s[0] === h) ? h : 'resumen'; };
  function pintarNav() {
    const html = SECCIONES.map(([k, t]) => `<a href="#${k}" class="${k === actual() ? 'on' : ''}">${t}</a>`).join('');
    $('nav').innerHTML = html; $('nav-m').innerHTML = html;
  }
  async function refrescarHist() { const r = await sb.from('auditoria').select('*').order('id', { ascending: false }).limit(100); if (!r.error) D.hist = r.data || []; }
  window.addEventListener('hashchange', async () => { if (!D) return; if (actual() === 'historial') await refrescarHist(); dibujar(); });

  async function abrirPanel() {
    ver('v-app'); aviso('');
    pintarNav();
    $('contenido').innerHTML = '<div class="grid g3"><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div><div class="card card-p"><div class="sk" style="width:40%"></div><div class="sk" style="margin-top:14px;width:80%"></div></div></div>';
    $('recargar').firstElementChild.classList.add('giro');
    // Si no figura en `admins` (o no hay segundo factor), la base no devuelve filas.
    const { data: yo, error } = await sb.from('admins').select('email');
    if (error || !yo || !yo.length) { $('contenido').innerHTML = ''; ver('v-login'); await sb.auth.signOut(); aviso('Esta cuenta no tiene permiso para usar el panel.', 'error'); $('recargar').firstElementChild.classList.remove('giro'); return; }
    try { D = await cargarDatos(); if (actual() === 'historial') await refrescarHist(); dibujar(); }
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
    const vistas = { resumen: vResumen, subgrupos: vSubgrupos, tipos: vTipos, reglas: vReglas, portada: vPortada, contacto: vContacto, historial: vHistorial };
    $('contenido').innerHTML = vistas[actual()](D);
    if (actual() === 'resumen') $('auditar').addEventListener('click', () => auditar(D));
    if (actual() === 'subgrupos') filtrarSubgrupos();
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
      ${cabecera('', 'Resumen', 'Lo que filtra y agrupa la web hoy. Para cambiarlo, usá las demás pestañas.')}
      ${sinAsignar.length ? `<div class="alerta"><b>${sinAsignar.length}</b> subgrupo(s) de la API no están en la tabla. La web los clasifica con las reglas de respaldo: ${sinAsignar.map(s => `<b>${esc(s)}</b>`).join(', ')}.</div>` : ''}
      ${seccion('Reglas de visibilidad', `<div class="grid g3">${reglas.map(([t, v, n]) => `<div class="card card-p regla"><p class="muted" style="font-size:12px;font-weight:500">${t}</p><p class="v">${v}</p><p class="n">${n}</p></div>`).join('')}</div>`)}
      ${seccion('Auditoría del catálogo', `<div class="card card-p"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><button id="auditar" type="button" class="btn btn-primary">Auditar catálogo</button><span id="auditar-estado" class="muted"></span></div><div id="auditoria-res"></div></div>`, 'Recorre todos los productos de la API y cuenta qué reglas los ocultan. Tarda unos segundos.')}
    </div>`;
  }

  // ---- Edición ----
  const CLAVE_D = { subgrupos: 'subgrupos', categorias: 'categorias', tipos: 'tipos', banners: 'banners', marcas_cinta: 'marcas', stock_minimo: 'stockMin', config: 'config', tipo_subgrupos: 'tipoSub' };
  const PK = { subgrupos: ['nombre'], tipos: ['clave'], categorias: ['clave'], stock_minimo: ['clave'], config: ['clave'], marcas_cinta: ['marca'], banners: ['id'], tipo_subgrupos: ['tipo', 'subgrupo'] };
  const NOMBRE_T = { subgrupos: 'Subgrupo', tipos: 'Tipo', categorias: 'Categoría', stock_minimo: 'Stock mínimo', config: 'Regla', marcas_cinta: 'Marca', banners: 'Banner', tipo_subgrupos: 'Tipo ↔ subgrupo', admins: 'Administrador' };
  const pkDe = (t, fila) => Object.fromEntries(PK[t].map(k => [k, fila[k]]));
  const mismo = (fila, pk) => Object.keys(pk).every(k => fila[k] === pk[k]);
  const quien = () => $('sesion-email').textContent;
  let tostada;
  function toast(txt, error) {
    const t = $('toast'); t.textContent = txt; t.className = 'toast ' + (error ? 'error' : 'ok');
    clearTimeout(tostada); tostada = setTimeout(() => t.classList.add('hidden'), error ? 6000 : 2200);
  }
  // Escritura con comprobación: RLS no da error si no deja tocar filas, solo devuelve cero.
  async function escribir(t, op, valores, pk) {
    let q = sb.from(t);
    if (op === 'insert') q = q.insert(valores);
    else if (op === 'upsert') q = q.upsert(valores);
    else if (op === 'update') { q = q.update(valores); Object.entries(pk).forEach(([k, v]) => { q = q.eq(k, v); }); }
    else { q = q.delete(); Object.entries(pk).forEach(([k, v]) => { q = q.eq(k, v); }); }
    const r = await q.select();
    if (r.error) throw r.error;
    if (!r.data || !r.data.length) throw new Error('La base no aceptó el cambio (¿sesión vencida o sin permiso?).');
    return r.data;
  }
  const tipoDeValor = { bool: (el) => el.checked, int: (el) => (el.value === '' ? null : parseInt(el.value, 10)), text: (el) => el.value.trim(), date: (el) => el.value || null };
  const ed = (t, pk, campo, tipo) => `data-tabla="${t}" data-pk="${esc(JSON.stringify(pk))}" data-campo="${campo}" data-tipo="${tipo}"`;
  const sw = (attrs, on) => `<label class="sw"><input type="checkbox" ${attrs} ${on ? 'checked' : ''}><span></span></label>`;
  const entrada = (attrs, val, extra) => `<input class="input sm ${extra || ''}" ${attrs} value="${esc(val == null ? '' : val)}">`;
  const opciones = (lista, sel) => lista.map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('');

  // Cambio en un control con data-tabla: guarda esa celda.
  async function cambioCelda(el) {
    const t = el.dataset.tabla, pk = JSON.parse(el.dataset.pk), campo = el.dataset.campo;
    const valor = tipoDeValor[el.dataset.tipo](el);
    if (el.dataset.tipo === 'int' && (valor == null || isNaN(valor))) { toast('Escribí un número.', true); return dibujar(); }
    if (el.dataset.req && valor === '') { toast('Este campo no puede quedar vacío.', true); return dibujar(); }
    try {
      const [fila] = await escribir(t, 'update', { [campo]: valor }, pk);
      const i = D[CLAVE_D[t]].findIndex(f => mismo(f, pk)); if (i >= 0) D[CLAVE_D[t]][i] = fila;
      toast('Guardado.');
      if (el.dataset.redibujar) dibujar();
    } catch (e) { toast(msg(e), true); dibujar(); }
  }
  async function cambioTipoSub(el) {
    const fila = { tipo: el.dataset.tipo, subgrupo: el.dataset.sub };
    try {
      if (el.checked) { await escribir('tipo_subgrupos', 'insert', fila); D.tipoSub.push(fila); }
      else { await escribir('tipo_subgrupos', 'delete', null, fila); D.tipoSub = D.tipoSub.filter(f => !mismo(f, fila)); }
      toast('Guardado.');
    } catch (e) { toast(msg(e), true); dibujar(); }
  }
  async function guardarConfig(clave, valor) {
    const fila = { clave, valor, actualizado_en: new Date().toISOString(), actualizado_por: quien() };
    const [r] = await escribir('config', 'upsert', fila);
    const i = D.config.findIndex(c => c.clave === clave); if (i >= 0) D.config[i] = r; else D.config.push(r);
  }
  async function cambioRegla(el) {
    const a = el.dataset.accion;
    try {
      if (a === 'sin-foto') { await guardarConfig('ocultar_sin_foto', el.checked); }
      else if (a === 'wa') {
        const n = el.value.replace(/\D/g, ''); if (!/^\d{8,15}$/.test(n)) throw new Error('Escribí el número completo con código de país, solo dígitos (ej.: 595983715488).');
        await guardarConfig('whatsapp', { numero: n }); el.value = n;
      } else if (a === 'tel') {
        const t = el.value.trim(); if (t.length < 6) throw new Error('Escribí el teléfono.');
        await guardarConfig('telefono', { texto: t });
      }
      else if (a === 'nuevos') {
        const v = parseInt(el.value, 10); if (!(v >= 1 && v <= 100)) throw new Error('Escribí un número entre 1 y 100.');
        const cur = Object.assign({}, mapas(D).cfg.nuevos); cur[el.dataset.campo] = v; await guardarConfig('nuevos', cur);
      } else if (a === 'minimo') {
        const clave = el.dataset.clave;
        if (el.value.trim() === '') {
          if (clave === '*') throw new Error('El mínimo general no puede quedar vacío.');
          await escribir('stock_minimo', 'delete', null, { clave }); D.stockMin = D.stockMin.filter(s => s.clave !== clave);
        } else {
          const v = parseInt(el.value, 10); if (!(v >= 0 && v <= 999)) throw new Error('Escribí un número entre 0 y 999.');
          const [r] = await escribir('stock_minimo', 'upsert', { clave, minimo: v });
          const i = D.stockMin.findIndex(s => s.clave === clave); if (i >= 0) D.stockMin[i] = r; else D.stockMin.push(r);
        }
      }
      toast('Guardado.');
    } catch (e) { toast(msg(e), true); dibujar(); }
  }

  // Un solo manejador para todo el contenido del panel
  document.addEventListener('change', async e => {
    const el = e.target; if (!D || !el.closest('#contenido')) return;
    if (el.dataset.subir === 'cambiar') {
      const f = el.files[0]; if (!f) return; const id = Number(el.dataset.id);
      try {
        const url = await subirImagen(f); const viejo = D.banners.find(x => x.id === id);
        await escribir('banners', 'update', { imagen: url }, { id }); if (viejo) await delArchivo(viejo.imagen);
        toast('Imagen cambiada.'); D = await cargarDatos(); dibujar();
      } catch (err) { toast(msg(err), true); el.value = ''; }
      return;
    }
    if (el.dataset.tabla) cambioCelda(el);
    else if (el.dataset.accion === 'tipo-sub') cambioTipoSub(el);
    else if (el.dataset.accion) cambioRegla(el);
  });
  document.addEventListener('input', e => {
    const el = e.target; if (!el.closest('#contenido')) return;
    if (el.id === 'f-buscar' || el.id === 'f-cat') filtrarSubgrupos();
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('#contenido [data-acc]'); if (!b || !D) return;
    const acc = b.dataset.acc; b.disabled = true;
    try {
      if (acc === 'alta-sub') {
        const nombre = b.dataset.nombre, cat = document.querySelector(`[data-nueva="${CSS.escape(nombre)}"]`).value;
        await escribir('subgrupos', 'insert', { nombre, categoria: cat }); toast('Subgrupo agregado.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'alta-tipo') {
        const et = $('nt-nombre').value.trim(); if (!et) throw new Error('Escribí el nombre del tipo.');
        const clave = et.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (!clave || D.tipos.some(t => t.clave === clave)) throw new Error('Ya existe un tipo con ese nombre.');
        await escribir('tipos', 'insert', { clave, etiqueta: et, orden: Math.max(0, ...D.tipos.map(t => t.orden)) + 1, activo: true });
        toast('Tipo creado. Asignale subgrupos desde la pestaña Subgrupos.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'borrar-tipo') {
        const n = D.tipoSub.filter(x => x.tipo === b.dataset.clave).length;
        if (!confirm(`¿Eliminar el tipo «${b.dataset.nombre}»?${n ? ` Se quitan sus ${n} subgrupos asignados.` : ''} Se puede restaurar desde el Historial.`)) return;
        await escribir('tipos', 'delete', null, { clave: b.dataset.clave }); toast('Tipo eliminado.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'alta-marca') {
        const m = $('nm-nombre').value.trim(); if (!m) throw new Error('Escribí el nombre de la marca.');
        if (D.marcas.some(x => x.marca.toLowerCase() === m.toLowerCase())) throw new Error('Esa marca ya está en la cinta.');
        await escribir('marcas_cinta', 'insert', { marca: m, orden: Math.max(0, ...D.marcas.map(x => x.orden)) + 1, activo: true }); toast('Marca agregada.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'borrar-marca') {
        if (!confirm(`¿Quitar «${b.dataset.marca}» de la cinta? Se puede restaurar desde el Historial.`)) return;
        await escribir('marcas_cinta', 'delete', null, { marca: b.dataset.marca }); toast('Marca quitada.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'alta-banner') {
        const f = $('nb-archivo').files[0]; if (!f) throw new Error('Elegí una imagen.');
        const href = $('nb-href').value.trim() || 'catalogo.html', alt = $('nb-alt').value.trim();
        if (!alt) throw new Error('Escribí un texto alternativo (describe la imagen).');
        const url = await subirImagen(f);
        await escribir('banners', 'insert', { imagen: url, alt, href, orden: Math.max(0, ...D.banners.map(x => x.orden)) + 1, activo: true });
        toast('Banner subido y activo.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'borrar-banner') {
        if (!confirm('¿Eliminar este banner? La imagen subida se borra también; el historial conserva los datos pero no la imagen.')) return;
        const viejo = D.banners.find(x => x.id === Number(b.dataset.id));
        await escribir('banners', 'delete', null, { id: Number(b.dataset.id) }); if (viejo) await delArchivo(viejo.imagen); toast('Banner eliminado.'); D = await cargarDatos(); dibujar();
      } else if (acc === 'restaurar') {
        await restaurar(Number(b.dataset.id));
      }
    } catch (err) { toast(msg(err), true); }
    b.disabled = false;
  });

  // ---- Vistas ----
  const resumenFila = h => {
    const a = h.antes || {}, d = h.despues || {}, ref = h.despues || h.antes || {};
    const quePk = (PK[h.tabla] || []).map(k => ref[k]).filter(v => v != null).join(' · ');
    let det = '';
    if (h.accion === 'UPDATE') {
      det = Object.keys(d).filter(k => k !== 'actualizado_en' && k !== 'actualizado_por' && JSON.stringify(a[k]) !== JSON.stringify(d[k]))
        .map(k => `<span class="muted">${esc(k)}:</span> ${esc(JSON.stringify(a[k]))} → <b>${esc(JSON.stringify(d[k]))}</b>`).join('<br>');
    } else det = grisSi(h.accion === 'INSERT' ? 'Alta' : 'Baja');
    return { quePk, det };
  };

  // Deshace un cambio del historial. El propio cambio queda registrado como uno nuevo.
  async function restaurar(id) {
    const h = D.hist.find(x => x.id === id); if (!h || !PK[h.tabla]) return;
    const { quePk } = resumenFila(h);
    const accionTxt = h.accion === 'UPDATE' ? 'volver al valor anterior' : h.accion === 'INSERT' ? 'eliminar lo que se agregó' : 'volver a crear lo que se borró';
    // ¿Cambió después de este registro? Se compara con el valor actual.
    let aviso2 = '';
    if (h.accion === 'UPDATE' || h.accion === 'INSERT') {
      let q = sb.from(h.tabla).select('*'); Object.entries(pkDe(h.tabla, h.despues)).forEach(([k, v]) => { q = q.eq(k, v); });
      const { data: act } = await q;
      const orden = o => JSON.stringify(Object.entries(o).sort());
      if (!act || !act.length) aviso2 = ' Ojo: este elemento ya no existe.';
      else if (orden(act[0]) !== orden(h.despues)) aviso2 = ' Ojo: después de este cambio se modificó de nuevo; restaurar pisa el valor actual.';
    }
    if (!confirm(`${NOMBRE_T[h.tabla] || h.tabla} «${quePk}»: ${accionTxt}. ¿Restaurar?${aviso2}`)) return;
    if (h.accion === 'UPDATE') { const { antes } = h; const pk = pkDe(h.tabla, h.despues); const v = Object.assign({}, antes); await escribir(h.tabla, 'update', v, pk); }
    else if (h.accion === 'INSERT') await escribir(h.tabla, 'delete', null, pkDe(h.tabla, h.despues));
    else await escribir(h.tabla, 'upsert', h.antes);
    toast('Restaurado.'); D = await cargarDatos(); await refrescarHist(); dibujar();
  }

  function vSubgrupos(d) {
    const { catEt } = mapas(d);
    const nombresBase = new Set(d.subgrupos.map(s => s.nombre.trim().toUpperCase()));
    const sinAsignar = d.api.filter(s => !nombresBase.has(s.trim().toUpperCase()));
    const tiposAct = [...d.tipos].sort((a, b) => a.orden - b.orden);
    const optsCat = d.categorias.map(c => [c.clave, c.etiqueta]);
    const filas = [...d.subgrupos].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre)).map(s => {
      const pk = { nombre: s.nombre };
      const tipos = tiposAct.map(t => `<label class="chk"><input type="checkbox" data-accion="tipo-sub" data-tipo="${esc(t.clave)}" data-sub="${esc(s.nombre)}" ${d.tipoSub.some(x => x.tipo === t.clave && x.subgrupo === s.nombre) ? 'checked' : ''}>${esc(t.etiqueta)}</label>`).join('');
      return `<tr data-n="${esc(s.nombre.toLowerCase())}" data-c="${esc(s.categoria)}">
        <td><b>${esc(s.nombre)}</b></td>
        <td><select class="input sm" ${ed('subgrupos', pk, 'categoria', 'text')}>${opciones(optsCat, s.categoria)}</select></td>
        <td>${sw(ed('subgrupos', pk, 'oculto', 'bool'), s.oculto)}</td>
        <td><div class="chks">${tipos}</div></td>
        <td>${entrada(ed('subgrupos', pk, 'nota', 'text'), s.nota, 'nota')}</td></tr>`;
    }).join('');
    const alta = sinAsignar.length ? `<div class="alerta"><p style="font-weight:600">Subgrupos de la API sin asignar (${sinAsignar.length})</p><p class="muted" style="margin:2px 0 10px">La web los clasifica con las reglas de respaldo hasta que los agregues.</p>
      <div class="chips">${sinAsignar.map(s => `<span class="alta-sub"><b>${esc(s)}</b><select class="input sm" data-nueva="${esc(s)}">${opciones(optsCat, catDe(s))}</select><button class="btn btn-primary btn-sm" data-acc="alta-sub" data-nombre="${esc(s)}">Agregar</button></span>`).join('')}</div></div>` : '';
    return `<div class="stack">${cabecera('', 'Subgrupos', `${d.subgrupos.length} subgrupos. Los cambios se guardan al instante y se ven en la web en unos minutos.`)}
      ${alta}
      <div class="barra"><input id="f-buscar" class="input" placeholder="Buscar subgrupo…" style="max-width:280px"><select id="f-cat" class="input" style="max-width:200px"><option value="">Todas las categorías</option>${opciones(optsCat, '')}</select><span id="f-cuenta" class="muted"></span></div>
      <div class="tabla"><table><thead><tr><th>Subgrupo</th><th>Categoría</th><th>Oculto</th><th>Tipos</th><th>Nota</th></tr></thead><tbody id="cuerpo-sub">${filas}</tbody></table></div></div>`;
  }
  function filtrarSubgrupos() {
    const q = $('f-buscar').value.trim().toLowerCase(), c = $('f-cat').value; let n = 0;
    document.querySelectorAll('#cuerpo-sub tr').forEach(tr => { const ok = (!q || tr.dataset.n.includes(q)) && (!c || tr.dataset.c === c); tr.classList.toggle('hidden', !ok); if (ok) n++; });
    $('f-cuenta').textContent = `${n} de ${D.subgrupos.length}`;
  }

  function vTipos(d) {
    const porCat = {}; d.subgrupos.forEach(s => { const c = (porCat[s.categoria] = porCat[s.categoria] || { n: 0, ocultos: 0 }); c.n++; if (s.oculto) c.ocultos++; });
    const cats = tabla(['Categoría', 'Clave', 'Orden', 'En el filtro', { t: 'Subgrupos', d: 1 }, { t: 'Ocultos', d: 1 }],
      [...d.categorias].sort((a, b) => a.orden - b.orden).map(c => { const pk = { clave: c.clave }; return [entrada(ed('categorias', pk, 'etiqueta', 'text') + ' data-req="1"', c.etiqueta), esc(c.clave), entrada(ed('categorias', pk, 'orden', 'int'), c.orden, 'num'), sw(ed('categorias', pk, 'en_filtro', 'bool'), c.en_filtro), (porCat[c.clave] || { n: 0 }).n, (porCat[c.clave] || { ocultos: 0 }).ocultos]; }));
    const tipos = tabla(['Tipo', 'Orden', 'Activo', { t: 'Subgrupos', d: 1 }, 'Incluye', ''],
      [...d.tipos].sort((a, b) => a.orden - b.orden).map(t => { const pk = { clave: t.clave }; const subs = d.tipoSub.filter(x => x.tipo === t.clave).map(x => x.subgrupo); return [entrada(ed('tipos', pk, 'etiqueta', 'text') + ' data-req="1"', t.etiqueta), entrada(ed('tipos', pk, 'orden', 'int'), t.orden, 'num'), sw(ed('tipos', pk, 'activo', 'bool'), t.activo), subs.length, grisSi(subs.map(esc).join(', ')), `<button class="btn btn-ghost btn-sm" data-acc="borrar-tipo" data-clave="${esc(t.clave)}" data-nombre="${esc(t.etiqueta)}">Eliminar</button>`]; }));
    return `<div class="stack">${cabecera('', 'Tipos y categorías', 'Cómo se agrupan los subgrupos en el catálogo. Los cambios se guardan al instante.')}
      ${seccion('Categorías', cats, 'Se puede cambiar el nombre, el orden y si aparecen en el filtro. Las categorías en sí son fijas en la web.')}
      ${seccion('Tipos', tipos, 'Un tipo agrupa subgrupos de cualquier categoría. Los subgrupos de cada tipo se marcan en la pestaña Subgrupos.')}
      <div class="barra"><input id="nt-nombre" class="input" placeholder="Nuevo tipo (ej.: Playa)" style="max-width:280px"><button class="btn btn-primary" data-acc="alta-tipo">Crear tipo</button></div></div>`;
  }

  function vReglas(d) {
    const { cfg, catEt, minStock } = mapas(d);
    const nu = cfg.nuevos || {};
    const mins = [...d.categorias.filter(c => c.clave !== 'otros').sort((a, b) => a.orden - b.orden).map(c => [c.clave, c.etiqueta, 'Vacío = usa el general']), ['*', 'General (resto)', 'Se aplica a las que no tienen uno propio']]
      .map(([k, et, ayuda]) => `<label class="field"><span>${esc(et)}</span><input class="input sm num" type="number" min="0" max="999" data-accion="minimo" data-clave="${esc(k)}" value="${minStock[k] != null ? minStock[k] : ''}" placeholder="—"><small class="muted">${ayuda}</small></label>`).join('');
    return `<div class="stack">${cabecera('', 'Reglas de visibilidad', 'Qué productos y colores muestra la web. Los cambios se guardan al instante y se ven en unos minutos.')}
      ${seccion('Stock mínimo por color', `<div class="card card-p"><div class="grid g4">${mins}</div></div>`, 'Un color con menos unidades en total que el mínimo no se muestra.')}
      ${seccion('Colores sin foto', `<div class="card card-p"><label class="fila-sw">${sw('data-accion="sin-foto"', cfg.ocultar_sin_foto !== false)}<span>Ocultar los colores que no tienen foto</span></label></div>`, 'Cada tarjeta del catálogo es un color; sin foto queda vacía.')}
      ${seccion('Nuevos ingresos (portada)', `<div class="card card-p"><div class="grid g3">
        <label class="field"><span>Tarjetas a mostrar</span><input class="input sm num" type="number" min="1" max="100" data-accion="nuevos" data-campo="total" value="${nu.total != null ? nu.total : ''}"></label>
        <label class="field"><span>Máximo por marca</span><input class="input sm num" type="number" min="1" max="100" data-accion="nuevos" data-campo="por_marca" value="${nu.por_marca != null ? nu.por_marca : ''}"></label>
        <label class="field"><span>Últimos productos a revisar</span><input class="input sm num" type="number" min="1" max="100" data-accion="nuevos" data-campo="pool" value="${nu.pool != null ? nu.pool : ''}"></label></div></div>`, 'Toma los productos de id más alto y reparte con un tope por marca.')}</div>`;
  }

  function vContacto(d) {
    const { cfg } = mapas(d);
    const wa = (cfg.whatsapp && cfg.whatsapp.numero) || '', tel = (cfg.telefono && cfg.telefono.texto) || '';
    return `<div class="stack">${cabecera('', 'Contacto', 'Números que muestra la web. Los cambios se guardan al instante y se ven en unos minutos.')}
      <div class="card card-p"><div class="grid g2">
        <label class="field"><span>WhatsApp (con código de país, solo dígitos)</span><input class="input sm" data-accion="wa" inputmode="numeric" value="${esc(wa)}" placeholder="595983715488"><small class="muted">Se usa en los botones de WhatsApp, el pie, el carrito y el PDF. Se muestra como ${esc(wa ? fmtWa(wa) : '—')}.</small></label>
        <label class="field"><span>Teléfono fijo (como se muestra)</span><input class="input sm" data-accion="tel" value="${esc(tel)}" placeholder="+595 61 504 285"></label></div></div>
      <p class="muted" style="font-size:12px">Los textos de los mensajes de WhatsApp siguen definidos en la web.</p></div>`;
  }

  const MAX_IMG = 3 * 1024 * 1024;
  const urlImg = u => (/^https?:|^\//.test(u) ? u : '/' + u);
  const delArchivo = async url => { const m = /\/object\/public\/banners\/(.+)$/.exec(url || ''); if (m) await sb.storage.from('banners').remove([decodeURIComponent(m[1])]); };
  // Valida (tipo, peso, proporción) y sube al bucket público; devuelve la URL.
  async function subirImagen(file) {
    if (!/^image\/(webp|png|jpeg)$/.test(file.type)) throw new Error('Usá una imagen WebP, PNG o JPG.');
    if (file.size > MAX_IMG) throw new Error('La imagen pesa más de 3 MB. Comprimila (WebP) y probá de nuevo.');
    const dim = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok([i.naturalWidth, i.naturalHeight]); }; i.onerror = () => no(new Error('No se pudo leer la imagen.')); i.src = u; });
    if (dim[0] < 1200) throw new Error(`La imagen es muy chica (${dim[0]} px de ancho). Usá al menos 1200 px; ideal 1920×750.`);
    const ratio = dim[0] / dim[1]; if (ratio < 1.8 || ratio > 3.3) throw new Error(`La proporción no sirve (${dim[0]}×${dim[1]}). Tiene que ser apaisada, ideal 1920×750.`);
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp';
    const ruta = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const r = await sb.storage.from('banners').upload(ruta, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
    if (r.error) throw r.error;
    return sb.storage.from('banners').getPublicUrl(ruta).data.publicUrl;
  }

  function vPortada(d) {
    const banners = tabla(['Imagen', 'Texto alternativo', 'Enlace', 'Orden', 'Desde', 'Hasta', 'Activo', ''],
      [...d.banners].sort((a, b) => a.orden - b.orden).map(b => { const pk = { id: b.id }; return [`<div class="mini-banner"><img src="${esc(urlImg(b.imagen))}" alt="" loading="lazy"><label class="btn btn-outline btn-sm">Cambiar<input type="file" hidden accept="image/webp,image/png,image/jpeg" data-subir="cambiar" data-id="${b.id}"></label></div>`, entrada(ed('banners', pk, 'alt', 'text'), b.alt), entrada(ed('banners', pk, 'href', 'text') + ' data-req="1"', b.href), entrada(ed('banners', pk, 'orden', 'int'), b.orden, 'num'), `<input class="input sm" type="date" ${ed('banners', pk, 'desde', 'date')} value="${b.desde || ''}">`, `<input class="input sm" type="date" ${ed('banners', pk, 'hasta', 'date')} value="${b.hasta || ''}">`, sw(ed('banners', pk, 'activo', 'bool'), b.activo), `<button class="btn btn-ghost btn-sm" data-acc="borrar-banner" data-id="${b.id}">Eliminar</button>`]; }), 'Sin banners.')
      + `<div class="card card-p" style="margin-top:14px"><p style="font-weight:600">Subir un banner nuevo</p><p class="muted" style="margin:2px 0 12px;font-size:12px">Imagen apaisada, ideal 1920×750 px, WebP/PNG/JPG, hasta 3 MB.</p><div class="grid g3"><label class="field"><span>Imagen</span><input id="nb-archivo" type="file" class="input sm" style="padding-top:4px" accept="image/webp,image/png,image/jpeg"></label><label class="field"><span>Texto alternativo</span><input id="nb-alt" class="input sm" placeholder="Ej.: Nueva colección Ramarim"></label><label class="field"><span>Enlace al hacer clic</span><input id="nb-href" class="input sm" value="catalogo.html"></label></div><p style="margin-top:12px"><button class="btn btn-primary" data-acc="alta-banner">Subir banner</button></p></div>`;
    const marcas = [...d.marcas].sort((a, b) => a.orden - b.orden);
    const mt = tabla(['Marca', 'Orden', 'Activa', ''], marcas.map(m => { const pk = { marca: m.marca }; return [`<b>${esc(m.marca)}</b>`, entrada(ed('marcas_cinta', pk, 'orden', 'int'), m.orden, 'num'), sw(ed('marcas_cinta', pk, 'activo', 'bool'), m.activo), `<button class="btn btn-ghost btn-sm" data-acc="borrar-marca" data-marca="${esc(m.marca)}">Quitar</button>`]; }));
    return `<div class="stack">${cabecera('', 'Portada', 'Banners y marcas de la página de inicio. Los cambios se guardan al instante.')}
      ${seccion('Banners', banners, 'Fuera de las fechas «desde» y «hasta» el banner no se muestra. Para el cambio de la web alcanza con subir uno nuevo y desactivar el viejo.')}
      ${seccion(`Marcas de la cinta (${marcas.filter(m => m.activo).length} activas)`, mt)}
      <div class="barra"><input id="nm-nombre" class="input" placeholder="Nueva marca (como figura en el sistema)" style="max-width:320px"><button class="btn btn-primary" data-acc="alta-marca">Agregar marca</button></div></div>`;
  }

  function vHistorial(d) {
    const filas = d.hist.map(h => {
      const { quePk, det } = resumenFila(h);
      const puede = PK[h.tabla] && h.tabla !== 'admins';
      return [esc(new Date(h.fecha).toLocaleString('es-PY')), esc(h.usuario || ''), `${esc(NOMBRE_T[h.tabla] || h.tabla)}<br><b>${esc(quePk)}</b>`, insignia(h.accion === 'UPDATE' ? 'Cambio' : h.accion === 'INSERT' ? 'Alta' : 'Baja', h.accion === 'DELETE' ? 'rojo' : 'no'), det, puede ? `<button class="btn btn-outline btn-sm" data-acc="restaurar" data-id="${h.id}">Restaurar</button>` : ''];
    });
    return `<div class="stack">${cabecera('', 'Historial', 'Últimos 100 cambios. «Restaurar» deshace ese cambio y queda registrado como uno nuevo.')}
      ${tabla(['Fecha', 'Quién', 'Qué', 'Tipo', 'Detalle', ''], filas, 'Todavía no hay cambios registrados.')}</div>`;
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
