import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import './estilo.css';
import * as THREE from 'three';
import { R, azar, crearTerreno, inventarNombre } from './terreno.js';
import { TIPOS, crearModelo, encender, crearNube } from './modelos.js';
import { nota, silenciar } from './sonido.js';

const $ = id => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0), MAXIMO = 300, CLAVE = 'mini-planeta';
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lienzo = $('escena');

// ---------- Escena ----------
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.NeutralToneMapping;
const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(32, 1, .1, 200);

const cielo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthWrite: false, depthTest: false,
  uniforms: { alto: { value: new THREE.Color() }, bajo: { value: new THREE.Color() } },
  vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `uniform vec3 alto, bajo; varying float h;
    void main(){ gl_FragColor = vec4(mix(bajo, alto, smoothstep(0., 1., h)), 1.);
    #include <colorspace_fragment>
    }`,
}));
cielo.frustumCulled = false;
cielo.renderOrder = -10;
escena.add(cielo);

const estrellas = (() => {
  const r = azar(3), p = [];
  for (let i = 0; i < 900; i++) p.push((r() - .5) * 150, (r() - .5) * 100, -50 - r() * 20);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff', size: 2.2, sizeAttenuation: false, transparent: true, depthWrite: false }));
})();
escena.add(estrellas);

const sol = new THREE.DirectionalLight('#fff', 3);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
sol.shadow.normalBias = .03;
const ambiente = new THREE.HemisphereLight('#dff3ff', '#c9b08a', 1);
const luna = new THREE.DirectionalLight('#8fb0ff', 0);
luna.position.set(6, 7, 9);
const discoSol = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 3), new THREE.MeshBasicMaterial({ color: '#ffe07a', toneMapped: false }));
const discoLuna = new THREE.Mesh(new THREE.IcosahedronGeometry(.95, 2), new THREE.MeshBasicMaterial({ color: '#f2efe0', transparent: true }));
escena.add(sol, ambiente, luna, discoSol, discoLuna);

const planeta = new THREE.Group(), cosas = new THREE.Group();
escena.add(planeta);
const suelo = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95 }));
suelo.receiveShadow = suelo.castShadow = true;
const olas = { value: 0 };
const matMar = new THREE.MeshStandardMaterial({ color: '#2fa9d8', flatShading: true, roughness: .35, transparent: true, opacity: .82 });
matMar.onBeforeCompile = s => {
  s.uniforms.t = olas;
  s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     transformed += normalize(position) * .022 * (sin(position.x*3.1+t) + sin(position.y*3.7+t*1.3) + sin(position.z*2.9-t*.9));`);
};
const mar = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 32), matMar);
mar.receiveShadow = true;
planeta.add(suelo, mar, cosas);

const aire = new THREE.Mesh(new THREE.SphereGeometry(R * 1.17, 64, 48), new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { color: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(p.xyz); gl_Position = projectionMatrix*p; }',
  fragmentShader: 'uniform vec3 color; varying vec3 n, v; void main(){ float b = clamp(dot(normalize(n), normalize(v)), 0., 1.); gl_FragColor = vec4(color, pow(b*1.75, 3.)*.5); }',
}));
escena.add(aire);

const nubes = Array.from({ length: 10 }, (_, i) => {
  const r = azar(i + 40), eje = new THREE.Group(), n = crearNube(i);
  eje.rotation.set((r() - .5) * 1.1, r() * 6.3, (r() - .5) * 1.1);
  const lat = (r() - .5) * 1.5;
  n.position.set(0, Math.sin(lat), Math.cos(lat)).multiplyScalar(R + 1.45);
  n.quaternion.setFromUnitVectors(Y, n.position.clone().normalize());
  n.scale.setScalar(.8 + r() * .7);
  eje.add(n);
  eje.userData.v = .02 + r() * .03;
  planeta.add(eje);
  return eje;
});

const orbitaAvion = new THREE.Group(), giroAvion = new THREE.Group(), avion = crearModelo('avion');
avion.position.y = R + 2;
avion.rotation.z = -.25;
orbitaAvion.rotation.z = .5;
giroAvion.add(avion);
orbitaAvion.add(giroAvion);
planeta.add(orbitaAvion);

const aro = new THREE.Mesh(new THREE.TorusGeometry(.24, .025, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff' }));
aro.visible = false;
planeta.add(aro);

// ---------- Mundo ----------
let terreno, semilla, nombre, hora = 14.5, corre = !quieto, objetos = [], historial = [], pieza = 'arbol', tiempo = 0;

function orientar(o) {
  const g = o.grupo, h = TIPOS[o.tipo].zona === 'mar' ? 0 : terreno.altura(o.dir) - .015;
  g.position.copy(o.dir).multiplyScalar(R + h);
  if (o.rumbo) {
    const x = V().crossVectors(o.dir, o.rumbo).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, o.dir, V().crossVectors(x, o.dir)));
  } else g.quaternion.setFromUnitVectors(Y, o.dir).multiply(new THREE.Quaternion().setFromAxisAngle(Y, o.giro));
}

function agregar(tipo, dir, giro, variante, nace = tiempo) {
  const interior = crearModelo(tipo, variante, terreno.clima(dir), terreno.altura(dir)), grupo = new THREE.Group();
  grupo.add(interior);
  const o = { tipo, dir: dir.clone().normalize(), giro, variante, interior, grupo, nace, base: interior.scale.x };
  if (tipo === 'barco') {
    const lado = Math.abs(o.dir.y) > .9 ? V(1, 0, 0) : Y;
    o.rumbo = V().crossVectors(lado, o.dir).normalize().applyAxisAngle(o.dir, giro);
  }
  orientar(o);
  cosas.add(grupo);
  objetos.push(o);
}

function impedimento(tipo, dir) {
  const c = terreno.crudo(dir), t = TIPOS[tipo];
  if (t.zona === 'tierra' && c < .012) return `${t.nombre}: va en tierra firme`;
  if (t.zona === 'mar' && c > -.05) return `${t.nombre}: va en el mar`;
  if (objetos.length >= MAXIMO) return 'El planeta está lleno. Borra algo para seguir';
  if (objetos.some(o => o.dir.distanceTo(dir) * R < (t.radio + TIPOS[o.tipo].radio) * .8)) return 'Ahí ya hay algo';
  return '';
}

function poblar() {
  const r = azar(semilla + 99);
  const punto = () => { const z = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - z * z); return V(s * Math.cos(a), z, s * Math.sin(a)); };
  const cerca = (d, k) => d.clone().addScaledVector(punto(), k).normalize();
  const varios = (n, tipo, gen, techo = .6) => {
    for (let i = 0, k = 0; k < n && i < 600; i++) {
      const d = gen();
      if (terreno.altura(d) > techo || impedimento(tipo, d)) continue;
      agregar(tipo, d, r() * 6.283, r(), -9);
      k++;
    }
  };
  // El pueblo va en el punto con más tierra alrededor.
  let centro = V(0, 0, 1), mejor = -Infinity;
  for (let i = 0; i < 60; i++) {
    const p = punto();
    if (Math.abs(p.y) > .6) continue;
    let n = terreno.crudo(p) > .03 ? 3 : -9;
    for (let k = 0; k < 24; k++) { const h = terreno.altura(cerca(p, .4)); n += h > .07 && h < .5; }
    if (n > mejor) { mejor = n; centro = p; }
  }
  varios(9, 'casa', () => cerca(centro, .34), .45);
  varios(2, 'molino', () => cerca(centro, .5), .5);
  varios(1, 'faro', () => cerca(centro, .9), .12);
  varios(12, 'flores', () => cerca(centro, .5), .45);
  varios(30, 'arbol', () => cerca(centro, .7), .75);
  varios(60, 'arbol', punto, .75);
  varios(5, 'barco', () => cerca(centro, 1.3));
  varios(4, 'ballena', () => cerca(centro, 1.3));
  planeta.quaternion.setFromUnitVectors(centro, V(-.05, .28, 1).normalize());
}

function vaciar() {
  for (const o of objetos) cosas.remove(o.grupo);
  objetos = [];
}
function generar(s) {
  semilla = s;
  terreno = crearTerreno(s);
  suelo.geometry.dispose();
  suelo.geometry = terreno.geo;
}

const instantanea = () => ({
  semilla, nombre, hora,
  vista: planeta.quaternion.toArray(),
  objetos: objetos.map(o => [o.tipo, ...o.dir.toArray().map(n => +n.toFixed(4)), +o.giro.toFixed(3), +o.variante.toFixed(3)]),
});
function restaurar(e) {
  vaciar();
  if (e.semilla !== semilla) generar(e.semilla);
  nombre = String(e.nombre ?? '');
  for (const [tipo, x, y, z, giro, variante] of e.objetos.slice(0, MAXIMO))
    if (TIPOS[tipo] && [x, y, z, giro, variante].every(Number.isFinite)) agregar(tipo, V(x, y, z), giro, variante, -9);
  if (e.vista?.length === 4 && e.vista.every(Number.isFinite)) planeta.quaternion.fromArray(e.vista).normalize();
}
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(instantanea())); } catch { /* sin almacenamiento */ } };
function recordar() {
  historial.push(instantanea());
  if (historial.length > 40) historial.shift();
}
function refrescar() {
  $('nombre').value = nombre;
  $('deshacer').disabled = !historial.length;
  $('censo').textContent = Object.keys(TIPOS).filter(t => TIPOS[t].plural).map(t => {
    const n = objetos.filter(o => o.tipo === t).length;
    return n && `${n} ${TIPOS[t].plural[+(n !== 1)]}`;
  }).filter(Boolean).join(', ') || 'Todavía deshabitado';
}
const cambio = () => { refrescar(); guardar(); };

function planetaNuevo() {
  vaciar();
  const s = Math.floor(Math.random() * 1e9);
  generar(s);
  nombre = inventarNombre(azar(s));
  poblar();
}

// ---------- Avisos ----------
let relojAviso;
function avisar(t) {
  $('aviso').textContent = t;
  $('aviso').classList.add('ver');
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => $('aviso').classList.remove('ver'), 2200);
}

// ---------- Colocar y girar ----------
const rayo = new THREE.Raycaster(), esfera = new THREE.Sphere();
function apuntar(x, y) { // punto del planeta bajo el cursor, en coordenadas del planeta
  rayo.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camara);
  let p = null;
  esfera.radius = R + .1;
  for (let i = 0; i < 4; i++) {
    const q = rayo.ray.intersectSphere(esfera, V());
    if (!q) break;
    p = planeta.worldToLocal(q).normalize();
    esfera.radius = R + Math.max(0, terreno.altura(p));
  }
  return p;
}
function masCercano(d) {
  let m = null, dist = .5;
  for (const o of objetos) { const x = o.dir.distanceTo(d) * R; if (x < dist) { dist = x; m = o; } }
  return m;
}
function usar(d) {
  if (!d) return;
  if (pieza === 'borrar') {
    const o = masCercano(d);
    if (!o) return avisar('Toca algo que quieras borrar');
    recordar();
    cosas.remove(o.grupo);
    objetos.splice(objetos.indexOf(o), 1);
    nota(0, 'sine');
  } else {
    const no = impedimento(pieza, d);
    if (no) return avisar(no);
    recordar();
    agregar(pieza, d, Math.random() * 6.283, Math.random());
    nota(Object.keys(TIPOS).indexOf(pieza));
  }
  cambio();
}

const punteros = new Map(), inercia = { x: 0, y: 0 };
let zoom = 1, zoomMeta = 1, recorrido = 0, pellizco = 0, ultimoToque = 0;
function girar(dx, dy) {
  planeta.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dy, dx, 0))).normalize();
}
const acotar = z => Math.min(1.25, Math.max(.52, z));
const separacion = () => { const [a, b] = [...punteros.values()]; return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)); };
lienzo.addEventListener('pointerdown', e => {
  lienzo.setPointerCapture(e.pointerId);
  punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (punteros.size === 1) recorrido = 0; else { recorrido = 99; pellizco = separacion(); }
  inercia.x = inercia.y = 0;
  ultimoToque = tiempo;
});
lienzo.addEventListener('pointermove', e => {
  const p = punteros.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') marcar(e.clientX, e.clientY); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  ultimoToque = tiempo;
  if (punteros.size > 1) {
    const s = separacion();
    zoomMeta = acotar(zoomMeta * pellizco / s);
    pellizco = s;
    return;
  }
  recorrido += Math.abs(dx) + Math.abs(dy);
  if (recorrido < 7) return;
  lienzo.classList.add('girando');
  aro.visible = false;
  const k = .0062 * zoom * Math.min(1.6, 800 / Math.min(innerWidth, innerHeight));
  girar(dx * k, dy * k);
  inercia.x = dx * k; inercia.y = dy * k;
});
function soltar(e) {
  if (!punteros.delete(e.pointerId)) return;
  lienzo.classList.remove('girando');
  if (e.type === 'pointerup' && recorrido < 7) usar(apuntar(e.clientX, e.clientY));
}
lienzo.addEventListener('pointerup', soltar);
lienzo.addEventListener('pointercancel', soltar);
lienzo.addEventListener('pointerleave', () => { aro.visible = false; });
lienzo.addEventListener('wheel', e => { e.preventDefault(); zoomMeta = acotar(zoomMeta * Math.exp(e.deltaY * .001)); ultimoToque = tiempo; }, { passive: false });

function marcar(x, y) {
  const d = apuntar(x, y);
  aro.visible = !!d;
  if (!d) return;
  ultimoToque = tiempo; // que no se mueva solo mientras apuntas
  const o = pieza === 'borrar' ? masCercano(d) : null, bien = pieza === 'borrar' ? !!o : !impedimento(pieza, d);
  const c = o ? o.dir : d;
  aro.position.copy(c).multiplyScalar(R + Math.max(0, terreno.altura(c)) + .05);
  aro.quaternion.setFromUnitVectors(Y, c);
  aro.material.color.set(bien ? '#ffffff' : '#ff5a45');
}

lienzo.addEventListener('keydown', e => {
  const g = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key];
  if (g) girar(...g);
  else if (e.key === 'Enter') { const p = V(0, 0, R).project(camara); usar(apuntar((p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight)); }
  else if (e.key === '+' || e.key === '-') zoomMeta = acotar(zoomMeta * (e.key === '+' ? .9 : 1.1));
  else return;
  ultimoToque = tiempo;
  e.preventDefault();
});
addEventListener('keydown', e => {
  if (e.target.id === 'nombre') return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); $('deshacer').click(); }
});

// ---------- Botones ----------
$('deshacer').onclick = () => {
  if (!historial.length) return;
  const e = historial.pop();
  restaurar(e.semilla === semilla ? { ...e, vista: planeta.quaternion.toArray(), nombre } : e);
  cambio();
};
$('nuevo').onclick = () => { recordar(); planetaNuevo(); cambio(); nota(5); avisar(`Bienvenido a ${nombre}. Con Deshacer vuelves al anterior`); };
$('foto').onclick = () => {
  const visible = aro.visible;
  aro.visible = false;
  renderer.render(escena, camara);
  lienzo.toBlob(b => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = `${nombre || 'planeta'}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    avisar('Foto guardada en tus descargas');
  });
  aro.visible = visible;
};
$('sonido').onclick = e => {
  const si = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', si);
  silenciar(!si);
  nota(4);
};
$('nombre').oninput = e => { nombre = e.target.value; guardar(); };
$('nombre').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
const verPausa = () => {
  $('pausa').classList.toggle('parado', !corre);
  $('pausa').setAttribute('aria-label', corre ? 'Pausar el día' : 'Dejar correr el día');
};
$('pausa').onclick = () => { corre = !corre; verPausa(); };
$('hora').oninput = e => { hora = +e.target.value; corre = false; verPausa(); };
verPausa();

// Las miniaturas son los propios modelos 3D, fotografiados una vez.
function miniaturas() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setSize(112, 112, false);
  const e = new THREE.Scene(), c = new THREE.PerspectiveCamera(25, 1, .1, 20), l = new THREE.DirectionalLight('#fff', 3);
  l.position.set(2, 4, 3);
  e.add(l, new THREE.HemisphereLight('#fff', '#d8c8a8', 1.8));
  const salida = {};
  for (const t of Object.keys(TIPOS)) {
    const m = crearModelo(t, 0, .4, .3);
    m.rotation.y = t === 'barco' || t === 'ballena' ? 1.1 : -.5;
    e.add(m);
    const s = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere());
    if (t === 'faro') { s.center.set(0, .47, 0); s.radius = .5; } // sin contar el haz de luz
    c.position.copy(s.center).add(V(0, .35, 1).normalize().multiplyScalar(s.radius * 4.7));
    c.lookAt(s.center);
    r.render(e, c);
    salida[t] = r.domElement.toDataURL();
    e.remove(m);
  }
  r.dispose();
  r.forceContextLoss();
  return salida;
}
const GOMA = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><g transform="rotate(-35 28 28)"><rect x="10" y="19" width="36" height="19" rx="5" fill="#ff8fa3"/><path d="M26 19h15a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5H26z" fill="#3f8fc4"/><path d="M10 32h36v1a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z" fill="#12304a" opacity=".18"/></g></svg>');
const imgs = miniaturas();
for (const [id, texto] of [...Object.entries(TIPOS).map(([k, t]) => [k, t.nombre]), ['borrar', 'Borrar']]) {
  const b = document.createElement('button'), i = new Image();
  i.src = imgs[id] || GOMA;
  i.alt = '';
  b.append(i, texto);
  b.setAttribute('aria-pressed', id === pieza);
  b.onclick = () => {
    pieza = id;
    for (const x of $('piezas').children) x.setAttribute('aria-pressed', x === b);
  };
  $('piezas').append(b);
}

// ---------- Día y noche ----------
const CIELO = [
  [0, '#0a0f2c', '#232c66'], [5, '#171b4d', '#5d4488'], [6.5, '#3f63a8', '#ffb08c'], [9, '#4fb8e8', '#c9f0ee'],
  [15, '#46ade6', '#c9f0ea'], [18, '#5257ab', '#ff9a76'], [20, '#191a4b', '#553b7d'], [24, '#0a0f2c', '#232c66'],
].map(([h, a, b]) => [h, new THREE.Color(a), new THREE.Color(b)]);
const calido = new THREE.Color('#ff9f63'), blanco = new THREE.Color('#fff6e4'), dirSol = V();
let luzDia = 1, minutoVisto = '';
function iluminar() {
  const i = Math.max(1, CIELO.findIndex(c => c[0] >= hora)), [h0, a0, b0] = CIELO[i - 1], [h1, a1, b1] = CIELO[i];
  const f = (hora - h0) / (h1 - h0), { alto, bajo } = cielo.material.uniforms;
  alto.value.lerpColors(a0, a1, f);
  bajo.value.lerpColors(b0, b1, f);
  // El sol da la vuelta: al mediodía ilumina de frente, a medianoche queda detrás del planeta.
  const a = (hora - 12) / 24 * Math.PI * 2;
  luzDia = THREE.MathUtils.smoothstep(Math.cos(a), -.25, .45);
  dirSol.set(Math.sin(a), .5, Math.cos(a)).normalize();
  sol.position.copy(dirSol).multiplyScalar(18);
  sol.color.lerpColors(calido, blanco, luzDia);
  sol.intensity = 1.6 + 1.6 * luzDia;
  ambiente.intensity = .8 + .53 * luzDia;
  ambiente.color.copy(alto.value).lerp(blanco, .25 + .5 * luzDia);
  luna.intensity = 2.3 * (1 - luzDia);
  const ancho = Math.min(1, camara.aspect);
  discoSol.position.set(Math.sin(a) * 13 * Math.max(.5, ancho), 3.2 - 14 * (1 - luzDia) ** 2, Math.cos(a) * 13);
  discoSol.visible = luzDia > 0 && discoSol.position.z < 3;
  discoLuna.position.set(11 * Math.max(.38, ancho), 1.5 + 2 * (1 - luzDia), -9);
  discoLuna.material.opacity = 1 - luzDia;
  discoLuna.visible = luzDia < .98;
  estrellas.material.opacity = (1 - luzDia) ** 2 * .9;
  aire.material.uniforms.color.value.copy(bajo.value).lerp(blanco, .15);
  document.body.classList.toggle('noche', hora < 7.5 || hora > 16.9);
  const m = Math.floor(hora * 12) * 5 % 1440, txt = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  if (txt !== minutoVisto) { $('reloj').textContent = minutoVisto = txt; $('hora').value = hora; }
}

// ---------- Bucle ----------
const elastico = x => x >= 1 ? 1 : 1 + 2 ** (-9 * x) * Math.sin((x * 8 - .75) * 2.094);
const mundo = V(), adelante = V(), eje = V();
function animar(o, dt) {
  const edad = tiempo - o.nace, g = o.interior, u = g.userData;
  if (edad < 1.2) g.scale.setScalar(o.base * Math.max(.01, elastico(edad / 1.1)));
  else if (g.scale.x !== o.base) g.scale.setScalar(o.base);
  if (u.luces) {
    mundo.copy(o.dir).applyQuaternion(planeta.quaternion);
    const oscuro = mundo.dot(dirSol) < .12 || luzDia < .3;
    if (oscuro !== o.oscuro) encender(g, o.oscuro = oscuro);
  }
  if (u.aspas) u.aspas.rotation.z = tiempo * 1.3 + o.giro;
  if (u.haz) u.haz.rotation.y = tiempo * .9;
  if (o.tipo === 'barco') {
    adelante.copy(o.dir).addScaledVector(o.rumbo, .11).normalize();
    if (terreno.crudo(adelante) > -.045) o.rumbo.applyAxisAngle(o.dir, dt * 1.4);
    else {
      eje.crossVectors(o.dir, o.rumbo).normalize();
      o.dir.applyAxisAngle(eje, dt * .028).normalize();
      o.rumbo.applyAxisAngle(eje, dt * .028).addScaledVector(o.dir, -o.rumbo.dot(o.dir)).normalize();
    }
    orientar(o);
    g.rotation.z = Math.sin(tiempo * 1.6 + o.giro) * .09;
    g.position.y = Math.sin(tiempo * 1.2 + o.giro) * .02;
  } else if (o.tipo === 'ballena') {
    // Salta cada pocos segundos; el resto del tiempo asoma el lomo.
    const f = ((edad + (o.nace < 0 ? o.giro * 1.5 : 0)) % 9) / 1.7;
    const s = f < 1 ? Math.sin(f * Math.PI) : 0;
    g.position.set(0, -.07 + s * .75 + (f < 1 ? 0 : Math.sin(tiempo + o.giro) * .025), f < 1 ? (f - .5) * .5 : .25 - Math.min(1, (f - 1) / 4) * .5);
    g.rotation.x = f < 1 ? -Math.cos(f * Math.PI) * .95 : 0;
  }
}

function encuadrar() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camara.aspect = innerWidth / innerHeight;
  // El planeta se centra en el hueco que deja el panel de abajo.
  const movil = innerWidth <= 760;
  const abajo = document.querySelector('footer').offsetHeight + (movil ? 70 : 20), arriba = movil ? 90 : 10;
  const libre = Math.max(160, innerHeight - abajo - arriba);
  const t = Math.tan(camara.fov * Math.PI / 360);
  camara.userData.lejos = (R + 1.25) / t / Math.min(libre / innerHeight, camara.aspect * .97);
  camara.setViewOffset(innerWidth, innerHeight, 0, (abajo - arriba) / 2, innerWidth, innerHeight);
}
addEventListener('resize', encuadrar);

function paso(dt) {
  tiempo += dt;
  olas.value = tiempo * 1.2;
  if (corre) hora = (hora + dt * .16) % 24;
  zoom += (zoomMeta - zoom) * Math.min(1, dt * 8);
  camara.position.z = camara.userData.lejos * zoom;
  if (!punteros.size) {
    if (Math.abs(inercia.x) + Math.abs(inercia.y) > .0002) {
      girar(inercia.x, inercia.y);
      const k = Math.exp(-dt * 3.5);
      inercia.x *= k; inercia.y *= k;
    } else if (!quieto && tiempo - ultimoToque > 4) girar(dt * .05, 0);
  }
  for (const n of nubes) n.rotation.y += n.userData.v * dt;
  giroAvion.rotation.x += dt * .22;
  avion.userData.helice.rotation.z += dt * 25;
  iluminar();
  for (const o of objetos) animar(o, dt);
  renderer.render(escena, camara);
}

// ---------- Inicio ----------
try {
  const e = JSON.parse(localStorage.getItem(CLAVE));
  if (!Number.isFinite(e?.semilla) || !Array.isArray(e.objetos)) throw 0;
  restaurar(e);
  if (e.hora >= 0 && e.hora <= 24) hora = e.hora;
} catch {
  vaciar();
  planetaNuevo();
}
encuadrar();
cambio();
document.fonts.ready.then(encuadrar);
addEventListener('pagehide', guardar);

let antes = performance.now();
renderer.setAnimationLoop(ahora => {
  const dt = Math.min(.05, Math.max(0, (ahora - antes) / 1000));
  antes = ahora;
  paso(dt);
});
