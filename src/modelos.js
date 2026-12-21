import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI } = Math;

// Una pieza = geometría + color + posición. Todas se funden en una sola malla por modelo.
function pieza(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz)));
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.computeVertexNormals();
  return g;
}
const caja = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const bola = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const cono = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const tubo = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const unir = l => mergeGeometries(l);
const vela = pts => {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: .015, bevelEnabled: false });
};

const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85 });
const ventanaDia = new THREE.MeshStandardMaterial({ color: '#5b7f95', roughness: .3 });
const ventanaNoche = new THREE.MeshBasicMaterial({ color: '#ffd76a' });
const haz = new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

const G = {
  frondoso: unir([
    pieza(tubo(.03, .05, .24), '#8a5a3c', 0, .1),
    pieza(bola(.17), '#4fae4a', 0, .33), pieza(bola(.12), '#6cc454', .09, .43, .04), pieza(bola(.1), '#3f9a48', -.1, .3, .06)]),
  pino: unir([
    pieza(tubo(.03, .04, .16), '#7a4f38', 0, .06),
    pieza(cono(.19, .26), '#2f8a5b', 0, .24), pieza(cono(.15, .23), '#38996a', 0, .37), pieza(cono(.1, .2), '#eaf7f4', 0, .5)]),
  palmera: unir([
    pieza(tubo(.022, .04, .3), '#b07b4c', .02, .13, 0, 0, 0, -.12), pieza(tubo(.018, .024, .22), '#b07b4c', .065, .36, 0, 0, 0, -.22),
    ...[0, 1, 2, 3, 4, 5].map(i => {
      const a = i / 6 * PI * 2;
      return pieza(cono(.045, .27, 4), i % 2 ? '#4db25a' : '#3f9f50', .09 + Math.cos(a) * .12, .44, Math.sin(a) * .12, 0, -a, -PI / 2 - .4, 1, 1, .5);
    }),
    pieza(bola(.03, 0), '#7a4b2b', .1, .42, .03)]),
  flores: unir([[0, 0, '#ff6b8b'], [.11, .05, '#ffd45c'], [-.08, .1, '#ffffff'], [.03, -.12, '#b98cff'], [-.12, -.05, '#ff8a5c']].flatMap(([x, z, c], i) => {
    const h = .1 + (i % 3) * .025;
    return [pieza(tubo(.008, .01, h, 4), '#4f9f52', x, h / 2, z), pieza(bola(.042, 0), c, x, h + .02, z, 0, i, 0, 1, .7, 1)];
  })),
  casaVent: unir([
    pieza(caja(.07, .07, .02), '#fff', -.105, .13, .143), pieza(caja(.07, .07, .02), '#fff', .105, .13, .143),
    pieza(caja(.02, .08, .09), '#fff', .172, .13, 0), pieza(caja(.02, .08, .09), '#fff', -.172, .13, 0),
    pieza(caja(.1, .07, .02), '#fff', 0, .13, -.143)]),
  molino: unir([
    pieza(tubo(.1, .17, .52, 8), '#fff6e6', 0, .22), pieza(cono(.14, .15, 8), '#3f7fb8', 0, .555),
    pieza(caja(.08, .13, .03), '#8a5a3c', 0, .06, .155), pieza(tubo(.018, .018, .1, 6), '#6b4a36', 0, .45, .13, PI / 2)]),
  molinoVent: pieza(caja(.055, .07, .03), '#fff', 0, .27, .125),
  aspas: unir([0, 1, 2, 3].flatMap(i => {
    const a = i * PI / 2;
    return [pieza(caja(.018, .32, .015), '#6b4a36', -Math.sin(a) * .16, Math.cos(a) * .16, 0, 0, 0, a),
      pieza(caja(.075, .22, .01), '#ffe2b0', -Math.sin(a) * .2 + Math.cos(a) * .04, Math.cos(a) * .2 + Math.sin(a) * .04, 0, 0, 0, a)];
  })),
  faro: unir([
    pieza(tubo(.19, .23, .12, 8), '#9b8f8a', 0, .02),
    ...[0, 1, 2, 3, 4].map(i => pieza(tubo(.125 - i * .012, .137 - i * .012, .13, 10), i % 2 ? '#fff' : '#e8483f', 0, .14 + i * .13)),
    pieza(tubo(.12, .12, .025, 10), '#34495e', 0, .74), pieza(cono(.1, .11, 10), '#e8483f', 0, .92)]),
  faroVent: pieza(tubo(.06, .06, .12, 8), '#fff', 0, .81),
  haz: unir([1, -1].map(s => pieza(new THREE.ConeGeometry(.24, 1.5, 12, 1, true), '#fff', s * .78, .81, 0, 0, 0, s * PI / 2))),
  barco: unir([
    pieza(tubo(.13, .07, .11, 6), '#c4543f', 0, .05, 0, 0, 0, 0, .85, 1, 2),
    pieza(tubo(.105, .105, .02, 6), '#f0c48a', 0, .108, 0, 0, 0, 0, .85, 1, 2),
    pieza(tubo(.011, .013, .55, 5), '#7a4f38', 0, .36, .02),
    pieza(vela([[0, 0], [.24, 0], [0, .42]]), '#fffaf0', .008, .18, 0, 0, PI / 2),
    pieza(vela([[0, 0], [.16, 0], [0, .33]]), '#ffc94d', .008, .18, .04, 0, -PI / 2),
    pieza(caja(.01, .05, .1), '#e8483f', 0, .61, -.03)]),
  ballena: unir([
    pieza(bola(.2, 2), '#3f6f9f', 0, 0, .05, 0, 0, 0, .85, .75, 1.35),
    pieza(bola(.18, 2), '#e8f3f8', 0, -.045, .07, 0, 0, 0, .8, .65, 1.35),
    pieza(cono(.12, .34, 8), '#3f6f9f', 0, .03, -.3, -PI / 2 + .2),
    pieza(bola(.1, 1), '#355f8c', .1, .09, -.47, 0, -.5, 0, 1.1, .22, .6), pieza(bola(.1, 1), '#355f8c', -.1, .09, -.47, 0, .5, 0, 1.1, .22, .6),
    pieza(bola(.08, 1), '#355f8c', .19, -.05, .08, 0, .5, -.5, 1.2, .2, .6), pieza(bola(.08, 1), '#355f8c', -.19, -.05, .08, 0, -.5, .5, 1.2, .2, .6),
    pieza(bola(.018, 1), '#10222f', .148, .02, .2), pieza(bola(.018, 1), '#10222f', -.148, .02, .2)]),
  avion: unir([
    pieza(tubo(.075, .035, .5, 8), '#e8483f', 0, 0, 0, PI / 2), pieza(caja(.72, .02, .14), '#fff6e6', 0, .05, .07), pieza(caja(.6, .02, .12), '#fff6e6', 0, -.06, .07),
    pieza(caja(.24, .015, .08), '#fff6e6', 0, .02, -.22), pieza(caja(.015, .11, .08), '#ffc94d', 0, .07, -.22), pieza(bola(.045), '#34495e', 0, .085, -.03)]),
  helice: pieza(caja(.26, .025, .012), '#6b4a36'),
};
const CASAS = ['#e8604c', '#3f8fc4', '#f0a63a', '#8e6bbf'].map(color => unir([
  pieza(caja(.34, .3, .28), '#fff3dc', 0, .1),
  pieza(cono(.3, .2, 4).rotateY(PI / 4), color, 0, .345, 0, 0, 0, 0, 1, 1, .87),
  pieza(caja(.06, .14, .06), '#b9695a', .1, .38, -.05),
  pieza(caja(.075, .14, .02), '#8a5a3c', 0, .08, .145)]));

function malla(geo, mat = material) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export const TIPOS = {
  arbol: { nombre: 'Árbol', plural: ['árbol', 'árboles'], zona: 'tierra', radio: .17 },
  flores: { nombre: 'Flores', zona: 'tierra', radio: .15 },
  casa: { nombre: 'Casa', plural: ['casa', 'casas'], zona: 'tierra', radio: .27 },
  molino: { nombre: 'Molino', zona: 'tierra', radio: .3 },
  faro: { nombre: 'Faro', zona: 'tierra', radio: .27 },
  barco: { nombre: 'Barco', plural: ['barco', 'barcos'], zona: 'mar', radio: .3 },
  ballena: { nombre: 'Ballena', plural: ['ballena', 'ballenas'], zona: 'mar', radio: .4 },
};

// `variante` (0..1) elige color o tamaño; `frio` y `h` eligen la especie de árbol.
export function crearModelo(tipo, variante = 0, frio = .5, h = .3) {
  const g = new THREE.Group();
  let luces = null;
  if (tipo === 'arbol') {
    g.add(malla(h < .16 && frio < .55 ? G.palmera : frio > .62 || h > .5 ? G.pino : G.frondoso));
    g.scale.setScalar(.85 + variante * .5);
  } else if (tipo === 'casa') {
    g.add(malla(CASAS[Math.min(3, Math.max(0, Math.floor(variante * 4)))]));
    luces = malla(G.casaVent, ventanaDia);
  } else if (tipo === 'molino') {
    g.add(malla(G.molino));
    const a = malla(G.aspas);
    a.position.set(0, .45, .19);
    g.add(a);
    g.userData.aspas = a;
    luces = malla(G.molinoVent, ventanaDia);
  } else if (tipo === 'faro') {
    g.add(malla(G.faro));
    luces = malla(G.faroVent, ventanaDia);
    const b = new THREE.Mesh(G.haz, haz);
    b.visible = false;
    g.add(b);
    g.userData.haz = b;
  } else if (tipo === 'avion') {
    g.add(malla(G.avion));
    const x = malla(G.helice);
    x.position.z = .27;
    g.add(x);
    g.userData.helice = x;
  } else g.add(malla(G[tipo]));
  if (luces) { g.add(luces); g.userData.luces = luces; }
  return g;
}

export function encender(g, si) {
  if (g.userData.luces) g.userData.luces.material = si ? ventanaNoche : ventanaDia;
  if (g.userData.haz) g.userData.haz.visible = si;
}

const nubeGeo = [0, 1, 2].map(i => unir([
  pieza(bola(.3), '#fff', 0, 0, 0, 0, 0, 0, 1, .7, 1), pieza(bola(.22), '#fff', .3, -.03, .05, 0, 0, 0, 1, .7, 1),
  pieza(bola(.2), '#fff', -.3, -.04, 0, 0, 0, 0, 1, .7, 1), ...(i ? [pieza(bola(.18), '#fff', .1 * i, -.02, .25, 0, 0, 0, 1, .7, 1)] : [])]));
const nubeMat = new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true, roughness: 1, transparent: true, opacity: .93 });
export const crearNube = i => malla(nubeGeo[i % 3], nubeMat);
