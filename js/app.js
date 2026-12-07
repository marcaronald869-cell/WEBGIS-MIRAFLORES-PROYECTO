/* ==========================================================
   WEBGIS MIRAFLORES
   Capas exportadas desde QGIS (GeoJSON, CRS84 / WGS 84)
   Puntos: CLINICA, COLEGIOS, COMERCIO, HOTEL, TRANSPORTES, TURISMO
   Polígonos: PARQUES
   ========================================================== */
'use strict';

// ----------------------------------------------------------
// 1. MAPA Y MAPAS BASE
// ----------------------------------------------------------
const VISTA_INICIAL = [-12.121393, -77.032077];
const ZOOM_INICIAL = 14;

const map = L.map('map', {
  center: VISTA_INICIAL,
  zoom: ZOOM_INICIAL,
  minZoom: 11,
  maxZoom: 20,
  zoomControl: false
});
L.control.zoom({ position: 'topright' }).addTo(map);
L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 140 }).addTo(map);

const mapasBase = {
  claro: {
    nombre: 'Claro',
    capa: L.layerGroup([
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 20, maxNativeZoom: 16,
        attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, OpenStreetMap contributors'
      }),
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 20, maxNativeZoom: 16
      })
    ])
  },
  calles: {
    nombre: 'Calles',
    capa: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    })
  },
  satelite: {
    nombre: 'Satélite',
    capa: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, attribution: 'Tiles &copy; Esri'
    })
  }
};
let baseActual = 'claro';
mapasBase[baseActual].capa.addTo(map);

// ----------------------------------------------------------
// 2. CONFIGURACIÓN DE CAPAS
// ----------------------------------------------------------
const configuracionCapas = {
  clinicas: {
    nombre: 'Clínicas', singular: 'Clínica', archivo: './data/CLINICA.geojson',
    icono: './svg/clinicas.svg', color: '#dc4545', geometria: 'punto',
    campos: ['name', 'amenity', 'healthcare', 'healthcare:speciality', 'operator', 'phone', 'email', 'website', 'opening_hours', 'addr:street', 'addr:housenumber', 'addr:city', 'wheelchair', 'emergency']
  },
  colegios: {
    nombre: 'Colegios', singular: 'Colegio', archivo: './data/COLEGIOS.geojson',
    icono: './svg/colegios.svg', color: '#2878c8', geometria: 'punto',
    campos: ['name', 'amenity', 'operator', 'education', 'isced:level', 'phone', 'email', 'website', 'opening_hours', 'addr:full', 'addr:street', 'addr:housenumber', 'addr:city', 'wheelchair']
  },
  comercio: {
    nombre: 'Comercio', singular: 'Comercio', archivo: './data/COMERCIO.geojson',
    icono: './svg/comercio.svg', color: '#e58a24', geometria: 'punto',
    campos: ['name', 'shop', 'amenity', 'brand', 'operator', 'cuisine', 'phone', 'contact:phone', 'email', 'website', 'opening_hours', 'addr:full', 'addr:street', 'addr:housenumber', 'wheelchair']
  },
  hoteles: {
    nombre: 'Hoteles', singular: 'Hotel', archivo: './data/HOTEL.geojson',
    icono: './svg/hoteles.svg', color: '#8555b6', geometria: 'punto',
    campos: ['name', 'tourism', 'stars', 'brand', 'operator', 'rooms', 'phone', 'contact:phone', 'email', 'website', 'contact:website', 'opening_hours', 'addr:street', 'addr:housenumber', 'wheelchair', 'wifi']
  },
  parques: {
    nombre: 'Parques', singular: 'Parque', archivo: './data/PARQUES.geojson',
    icono: null, color: '#28945e', geometria: 'poligono',
    campos: ['name', 'leisure', 'description', 'operator', 'access', 'opening_hours', 'addr:city', 'wikimedia_commons', 'wikipedia']
  },
  transporte: {
    nombre: 'Transporte', singular: 'Transporte', archivo: './data/TRANSPORTES.geojson',
    icono: './svg/transporte.svg', color: '#168c99', geometria: 'punto',
    campos: ['name', 'highway', 'public_tra', 'bus', 'network', 'network_wi', 'operator', 'ref', 'shelter', 'covered', 'bench', 'wheelchair', 'departures']
  },
  turismo: {
    nombre: 'Turismo', singular: 'Turismo', archivo: './data/TURISMO.geojson',
    icono: './svg/turismo.svg', color: '#bd8126', geometria: 'punto',
    campos: ['name', 'tourism', 'description', 'architect', 'operator', 'addr:street', 'addr:housenumber', 'website', 'contact:website', 'phone', 'opening_hours', 'fee', 'wheelchair', 'wikipedia']
  }
};
const TOTAL_CAPAS = Object.keys(configuracionCapas).length;

// Atributos técnicos que no aportan al usuario final.
const CAMPOS_OCULTOS = new Set(['id', '@id', 'id_0', '@geometry', 'source', 'layer', 'path', 'building', 'name:etymology:wikidata', 'wikidata']);

// ----------------------------------------------------------
// 3. ICONOS Y POPUPS
// ----------------------------------------------------------
function crearIcono(ruta) {
  return L.icon({
    iconUrl: ruta, iconSize: [30, 30], iconAnchor: [15, 15],
    popupAnchor: [0, -16], className: 'webgis-marker'
  });
}

function escaparHTML(valor) {
  return String(valor)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}
const tieneValor = (v) => v !== null && v !== undefined && String(v).trim() !== '';

const ETIQUETAS = {
  name: 'Nombre', amenity: 'Tipo', healthcare: 'Servicio de salud', 'healthcare:speciality': 'Especialidad',
  operator: 'Operador', phone: 'Teléfono', 'contact:phone': 'Teléfono', email: 'Correo',
  website: 'Sitio web', 'contact:website': 'Sitio web', opening_hours: 'Horario',
  'addr:street': 'Calle', 'addr:housenumber': 'Número', 'addr:full': 'Dirección', 'addr:city': 'Ciudad',
  wheelchair: 'Accesible', emergency: 'Emergencias', education: 'Nivel', 'isced:level': 'Nivel ISCED',
  shop: 'Tipo de comercio', brand: 'Marca', cuisine: 'Cocina', tourism: 'Tipo', stars: 'Estrellas',
  rooms: 'Habitaciones', wifi: 'Wi-Fi', leisure: 'Tipo de área', description: 'Descripción', access: 'Acceso',
  highway: 'Infraestructura', public_tra: 'Transporte público', bus: 'Bus', network: 'Red', network_wi: 'Red',
  ref: 'Referencia', shelter: 'Refugio', covered: 'Techado', bench: 'Banca', departures: 'Salidas',
  architect: 'Arquitecto', fee: 'Tarifa', wikipedia: 'Wikipedia', wikimedia_commons: 'Wikimedia Commons',
  'addr:postcode': 'Código postal', 'addr:district': 'Distrito', 'addr:province': 'Provincia',
  'addr:subdistrict': 'Subdistrito', ele: 'Altitud (m)', note: 'Nota'
};
const VALORES = { yes: 'Sí', no: 'No', limited: 'Limitada' };

function etiquetaCampo(campo) {
  return ETIQUETAS[campo] || campo.replaceAll('_', ' ').replaceAll(':', ' ');
}

function crearValorPopup(campo, valor) {
  const texto = String(valor);
  if (['website', 'contact:website', 'brand:website'].includes(campo)) {
    const url = /^https?:\/\//i.test(texto) ? texto : `https://${texto}`;
    return `<a href="${escaparHTML(url)}" target="_blank" rel="noopener noreferrer">Abrir sitio web</a>`;
  }
  if (campo === 'email' || campo === 'contact:email') {
    return `<a href="mailto:${escaparHTML(texto)}">${escaparHTML(texto)}</a>`;
  }
  return escaparHTML(VALORES[texto.toLowerCase()] ?? texto);
}

const filaHTML = (campo, valor) =>
  `<tr><th>${escaparHTML(etiquetaCampo(campo))}</th><td>${crearValorPopup(campo, valor)}</td></tr>`;

function obtenerNombre(feature, config) {
  const p = feature.properties || {};
  return p.name || p.brand || p['name:es'] || p.official_name || `${config.singular} sin nombre`;
}

function centroDe(layer) {
  if (layer.getLatLng) return layer.getLatLng();
  return layer.getBounds().getCenter();
}

function construirPopup(feature, config, layer) {
  const p = feature.properties || {};
  const usados = new Set(['name']);
  const filas = [];
  config.campos.forEach((campo) => {
    if (campo !== 'name' && tieneValor(p[campo]) && !usados.has(campo)) {
      usados.add(campo);
      filas.push(filaHTML(campo, p[campo]));
    }
  });
  const extra = Object.entries(p)
    .filter(([c, v]) => tieneValor(v) && !usados.has(c) && !CAMPOS_OCULTOS.has(c))
    .map(([c, v]) => filaHTML(c, v));

  const tabla = filas.length
    ? `<table class="popup-table"><tbody>${filas.join('')}</tbody></table>`
    : '<p class="popup-empty">Este lugar no tiene más datos registrados.</p>';
  const mas = extra.length
    ? `<details class="popup-more"><summary>Más datos (${extra.length})</summary><table class="popup-table"><tbody>${extra.join('')}</tbody></table></details>`
    : '';

  const c = centroDe(layer);
  const ruta = `https://www.google.com/maps/dir/?api=1&destination=${c.lat.toFixed(6)},${c.lng.toFixed(6)}`;

  return `
    <div class="popup-head" style="--pc:${config.color}">
      <span class="popup-category">${escaparHTML(config.singular)}</span>
      <h3 class="popup-title">${escaparHTML(obtenerNombre(feature, config))}</h3>
    </div>
    <div class="popup-body">
      ${tabla}${mas}
      <div class="popup-actions"><a class="popup-link" href="${ruta}" target="_blank" rel="noopener noreferrer">Cómo llegar</a></div>
    </div>`;
}

// ----------------------------------------------------------
// 4. CAPAS (con clústeres para puntos)
// ----------------------------------------------------------
const entradas = {};          // clave -> { clave, config, grupo, cantidad, visible, items }
let totalElementos = 0;
let capasDisponibles = 0;
let boundsGlobales = null;
const erroresCarga = [];

function crearClusterIcon(color) {
  return (cluster) => {
    const n = cluster.getChildCount();
    const tam = n < 10 ? 's' : n < 50 ? 'm' : 'l';
    const px = { s: 36, m: 44, l: 54 }[tam];
    return L.divIcon({
      html: `<div class="cluster ${tam}" style="--cc:${color}"><span>${n}</span></div>`,
      className: '', iconSize: [px, px]
    });
  };
}

function crearGrupo(config) {
  if (config.geometria === 'poligono') return L.featureGroup();
  return L.markerClusterGroup({
    iconCreateFunction: crearClusterIcon(config.color),
    maxClusterRadius: 55,
    disableClusteringAtZoom: 18,
    showCoverageOnHover: false,
    spiderfyOnMaxZoom: true,
    chunkedLoading: true
  });
}

function estiloParque(config, resaltado = false) {
  return {
    color: config.color, weight: resaltado ? 3 : 1.6, opacity: .95,
    fillColor: config.color, fillOpacity: resaltado ? .45 : .26
  };
}

function agregarEntidades(geojson, config, entrada) {
  const capaGeo = L.geoJSON(geojson, {
    pointToLayer: (f, latlng) => L.marker(latlng, {
      icon: crearIcono(config.icono), title: obtenerNombre(f, config), keyboard: true
    }),
    style: () => estiloParque(config),
    onEachFeature: (feature, layer) => {
      layer.bindPopup(() => construirPopup(feature, config, layer), { maxWidth: 330, autoPanPadding: [30, 30] });
      layer.feature = feature;
      entrada.items.push({
        layer,
        nombre: obtenerNombre(feature, config),
        indice: [feature.properties?.name, feature.properties?.brand, feature.properties?.['addr:street'], feature.properties?.operator]
          .filter(tieneValor).join(' ').toLocaleLowerCase('es'),
        tieneNombre: tieneValor(feature.properties?.name) || tieneValor(feature.properties?.brand)
      });
      if (config.geometria === 'poligono') {
        if (tieneValor(feature.properties?.name)) layer.bindTooltip(feature.properties.name, { sticky: true, direction: 'top' });
        layer.on('mouseover', () => layer.setStyle(estiloParque(config, true)));
        layer.on('mouseout', () => layer.setStyle(estiloParque(config)));
      }
    }
  });
  // Las capas internas pasan al grupo (clúster o featureGroup).
  entrada.grupo.addLayers ? entrada.grupo.addLayers(capaGeo.getLayers()) : capaGeo.eachLayer((l) => entrada.grupo.addLayer(l));
}

async function cargarCapa(clave, config) {
  const entrada = { clave, config, grupo: crearGrupo(config), cantidad: 0, visible: true, items: [] };
  entradas[clave] = entrada;
  try {
    const respuesta = await fetch(config.archivo);
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} al leer ${config.archivo}`);
    const geojson = await respuesta.json();
    if (!geojson || geojson.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) {
      throw new Error('El archivo no es un FeatureCollection válido.');
    }
    agregarEntidades(geojson, config, entrada);
    entrada.cantidad = geojson.features.length;
    entrada.grupo.addTo(map);
    totalElementos += entrada.cantidad;
    capasDisponibles += 1;
    const limites = entrada.grupo.getBounds();
    if (limites.isValid()) boundsGlobales = boundsGlobales ? boundsGlobales.extend(limites) : limites;
  } catch (error) {
    console.error(`No se pudo cargar ${config.nombre}:`, error);
    entrada.visible = false;
    erroresCarga.push(`${config.nombre}: ${error.message}`);
  }
}

// ----------------------------------------------------------
// 5. PANEL: CAPAS, ESTADÍSTICAS, MAPAS BASE
// ----------------------------------------------------------
const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('es-PE');

function actualizarVisibles() {
  const visibles = Object.values(entradas).reduce((s, e) => s + (e.visible ? e.cantidad : 0), 0);
  $('visibleCount').textContent = fmt(visibles);
}

function fijarVisibilidad(entrada, visible) {
  entrada.visible = visible;
  if (visible) entrada.grupo.addTo(map); else map.removeLayer(entrada.grupo);
  const li = $(`capa-${entrada.clave}`);
  li.classList.toggle('on', visible);
  li.classList.toggle('off', !visible);
  li.querySelector('input').checked = visible;
  actualizarVisibles();
}

function construirListaCapas() {
  const ul = $('layerList');
  ul.replaceChildren();
  Object.values(entradas).forEach((entrada) => {
    const { clave, config, cantidad } = entrada;
    const li = document.createElement('li');
    li.id = `capa-${clave}`;
    li.className = 'layer-item on';
    li.style.setProperty('--c', config.color);

    const icono = document.createElement('div');
    icono.className = 'layer-icon';
    if (config.icono) {
      const img = document.createElement('img');
      img.src = config.icono; img.alt = ''; img.width = 34; img.height = 34;
      icono.appendChild(img);
    } else {
      const s = document.createElement('span'); s.className = 'poly'; icono.appendChild(s);
    }

    const nombre = document.createElement('div');
    nombre.className = 'layer-name';
    nombre.innerHTML = `${escaparHTML(config.nombre)}<small>${fmt(cantidad)} ${config.geometria === 'poligono' ? 'áreas' : 'lugares'}</small>`;

    const solo = document.createElement('button');
    solo.type = 'button'; solo.className = 'only-btn'; solo.textContent = 'Solo';
    solo.title = `Mostrar únicamente ${config.nombre}`;
    solo.addEventListener('click', () => {
      Object.values(entradas).forEach((e) => fijarVisibilidad(e, e === entrada));
      const l = entrada.grupo.getBounds();
      if (l.isValid()) map.fitBounds(l, { padding: [50, 50], maxZoom: 16 });
    });

    const sw = document.createElement('label');
    sw.className = 'switch';
    sw.innerHTML = `<input type="checkbox" checked aria-label="Mostrar ${escaparHTML(config.nombre)}" /><i></i>`;
    sw.querySelector('input').addEventListener('change', (ev) => fijarVisibilidad(entrada, ev.target.checked));

    li.append(icono, nombre, solo, sw);
    ul.appendChild(li);
  });
}

function construirMapasBase() {
  const cont = $('baseSwitch');
  cont.replaceChildren();
  Object.entries(mapasBase).forEach(([clave, base]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = base.nombre;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(clave === baseActual));
    b.addEventListener('click', () => {
      if (clave === baseActual) return;
      map.removeLayer(mapasBase[baseActual].capa);
      mapasBase[clave].capa.addTo(map);
      baseActual = clave;
      cont.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    });
    cont.appendChild(b);
  });
}

// Mostrar / ocultar el panel
const app = document.querySelector('.app');
function fijarPanel(abierto) {
  $('panel').classList.toggle('collapsed', !abierto);
  app.classList.toggle('panel-hidden', !abierto);
  $('panelToggle').setAttribute('aria-expanded', String(abierto));
  setTimeout(() => map.invalidateSize(), 280);
}
$('panelToggle').addEventListener('click', () => fijarPanel(true));
$('panelClose').addEventListener('click', () => fijarPanel(false));
if (window.matchMedia('(max-width: 760px)').matches) fijarPanel(false);

$('showAllBtn').addEventListener('click', () => Object.values(entradas).forEach((e) => e.cantidad && fijarVisibilidad(e, true)));
$('hideAllBtn').addEventListener('click', () => Object.values(entradas).forEach((e) => fijarVisibilidad(e, false)));

// ----------------------------------------------------------
// 6. BÚSQUEDA
// ----------------------------------------------------------
const searchForm = $('searchForm');
const searchInput = $('searchInput');
const searchResults = $('searchResults');
let resultadosActuales = [];
let indiceActivo = -1;

function sinTildes(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

function buscarElementos(texto) {
  const q = sinTildes(texto.trim().toLocaleLowerCase('es'));
  if (q.length < 2) return [];
  const res = [];
  Object.values(entradas).forEach((entrada) => {
    entrada.items.forEach((item) => {
      const idx = sinTildes(item.indice);
      const pos = idx.indexOf(q);
      if (pos === -1) return;
      const nom = sinTildes(item.nombre.toLocaleLowerCase('es'));
      let puntaje = nom.startsWith(q) ? 0 : nom.includes(q) ? 1 : 2;
      if (!item.tieneNombre) puntaje += 3;
      res.push({ entrada, item, puntaje });
    });
  });
  res.sort((a, b) => a.puntaje - b.puntaje || a.item.nombre.localeCompare(b.item.nombre, 'es'));
  return res.slice(0, 10);
}

function mostrarResultados(resultados, consulta) {
  resultadosActuales = resultados;
  indiceActivo = -1;
  searchResults.replaceChildren();
  searchResults.hidden = false;
  if (!resultados.length) {
    const v = document.createElement('div');
    v.className = 'search-empty';
    v.textContent = `Sin resultados para “${consulta}”. Prueba con otro nombre o con el nombre de la calle.`;
    searchResults.appendChild(v);
    return;
  }
  resultados.forEach(({ entrada, item }, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'search-result'; b.setAttribute('role', 'option');
    let marca;
    if (entrada.config.icono) {
      marca = document.createElement('img'); marca.src = entrada.config.icono; marca.alt = '';
    } else {
      marca = document.createElement('span'); marca.className = 'dot'; marca.style.background = entrada.config.color;
    }
    const txt = document.createElement('span');
    const s = document.createElement('strong'); s.textContent = item.nombre;
    const sm = document.createElement('small'); sm.textContent = entrada.config.singular;
    txt.append(s, sm);
    b.append(marca, txt);
    b.addEventListener('click', () => seleccionarResultado(i));
    searchResults.appendChild(b);
  });
}

function marcarActivo(nuevo) {
  const botones = searchResults.querySelectorAll('.search-result');
  if (!botones.length) return;
  indiceActivo = (nuevo + botones.length) % botones.length;
  botones.forEach((b, i) => b.classList.toggle('active', i === indiceActivo));
  botones[indiceActivo].scrollIntoView({ block: 'nearest' });
}

function seleccionarResultado(i) {
  const r = resultadosActuales[i];
  if (!r) return;
  const { entrada, item } = r;
  if (!entrada.visible) fijarVisibilidad(entrada, true);
  searchResults.hidden = true;
  if (window.matchMedia('(max-width: 760px)').matches) fijarPanel(false);

  const layer = item.layer;
  if (entrada.config.geometria === 'poligono') {
    map.fitBounds(layer.getBounds(), { padding: [60, 60], maxZoom: 17 });
    layer.openPopup(layer.getBounds().getCenter());
  } else {
    entrada.grupo.zoomToShowLayer(layer, () => {
      map.setView(layer.getLatLng(), Math.max(map.getZoom(), 17));
      layer.openPopup();
    });
  }
}

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = searchInput.value.trim();
  const res = buscarElementos(q);
  mostrarResultados(res, q);
  if (res.length) seleccionarResultado(indiceActivo >= 0 ? indiceActivo : 0);
});
searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim();
  if (q.length < 2) { searchResults.hidden = true; return; }
  mostrarResultados(buscarElementos(q), q);
});
searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') searchResults.hidden = true;
  if (e.key === 'ArrowDown') { e.preventDefault(); marcarActivo(indiceActivo + 1); }
  if (e.key === 'ArrowUp') { e.preventDefault(); marcarActivo(indiceActivo - 1); }
});
document.addEventListener('click', (e) => { if (!searchForm.contains(e.target)) searchResults.hidden = true; });
L.DomEvent.disableClickPropagation(searchForm);

// ----------------------------------------------------------
// 7. NAVEGACIÓN Y COORDENADAS
// ----------------------------------------------------------
function ajustarATodo() {
  if (boundsGlobales && boundsGlobales.isValid()) map.fitBounds(boundsGlobales, { padding: [30, 30], maxZoom: 16 });
  else map.setView(VISTA_INICIAL, ZOOM_INICIAL);
}
$('fitAllBtn').addEventListener('click', ajustarATodo);
$('resetBtn').addEventListener('click', () => {
  Object.values(entradas).forEach((e) => e.cantidad && fijarVisibilidad(e, true));
  searchInput.value = ''; searchResults.hidden = true;
  map.closePopup();
  ajustarATodo();
});
map.on('mousemove', (e) => {
  $('coords').textContent = `${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`;
});

// ----------------------------------------------------------
// 8. ARRANQUE
// ----------------------------------------------------------
async function iniciarWebGIS() {
  await Promise.all(Object.entries(configuracionCapas).map(([k, c]) => cargarCapa(k, c)));

  construirListaCapas();
  construirMapasBase();
  $('totalCount').textContent = fmt(totalElementos);
  actualizarVisibles();

  const estado = $('statusText');
  if (capasDisponibles === TOTAL_CAPAS && !erroresCarga.length) {
    estado.textContent = `${TOTAL_CAPAS} capas cargadas`;
    estado.classList.add('ready');
  } else {
    estado.textContent = `${capasDisponibles} de ${TOTAL_CAPAS} capas cargadas`;
  }

  if (erroresCarga.length) {
    const panel = $('errorPanel');
    panel.hidden = false;
    panel.innerHTML = `<strong>No se pudieron cargar algunas capas.</strong><br>${erroresCarga.map(escaparHTML).join('<br>')}<br>Abre el proyecto con Live Server (clic derecho en index.html) y revisa que los archivos estén en la carpeta <code>data</code>.`;
  }

  ajustarATodo();
  $('loader').classList.add('done');
}
iniciarWebGIS();

/* ---------------------------------------------------------
   NOTA PARA INTEGRACIÓN FUTURA CON GEOSERVER
   Cuando se conozcan la URL, el workspace y las capas publicadas:
   - WMS: L.tileLayer.wms('http://localhost:8080/geoserver/WORKSPACE/wms',
          { layers: 'WORKSPACE:CAPA', format: 'image/png', transparent: true });
   - WFS: http://localhost:8080/geoserver/WORKSPACE/ows?service=WFS&version=1.0.0
          &request=GetFeature&typeName=WORKSPACE:CAPA&outputFormat=application/json
   --------------------------------------------------------- */
