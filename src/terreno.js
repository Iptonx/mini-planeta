import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';

export const R = 5;

export function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function crearTerreno(semilla) {
  const ruido = new SimplexNoise({ random: azar(semilla) });
  // Positivo = tierra, negativo = mar.
  const crudo = d => {
    let v = 0, amp = 1, f = 1.05;
    for (let i = 0; i < 4; i++, amp *= .48, f *= 2.05) v += amp * ruido.noise3d(d.x * f, d.y * f, d.z * f);
    return v / 1.85 + .03;
  };
  const altura = d => {
    const c = crudo(d);
    return c > 0 ? .07 + 2.1 * Math.pow(c, 1.65) : Math.max(-.7, c * 1.8 - .05);
  };
  const clima = d => Math.abs(d.y) + .12 * ruido.noise3d(d.x * 3, d.y * 3, d.z * 3); // 0 ecuador, 1 polo

  const geo = new THREE.IcosahedronGeometry(R, 44);
  const p = geo.attributes.position, colores = new Float32Array(p.count * 3);
  const v = new THREE.Vector3(), centro = new THREE.Vector3(), c = new THREE.Color();
  const r = azar(semilla + 7);
  for (let i = 0; i < p.count; i += 3) {
    centro.set(0, 0, 0);
    for (let k = i; k < i + 3; k++) {
      v.fromBufferAttribute(p, k).normalize();
      centro.add(v);
      v.multiplyScalar(R + altura(v));
      p.setXYZ(k, v.x, v.y, v.z);
    }
    centro.normalize();
    const h = altura(centro), frio = clima(centro);
    if (h < -.35) c.set('#2f7fa0');
    else if (h < 0) c.set('#e2cf97');
    else if (frio > .84) c.set('#f4fbff');
    else if (h < .13) c.set('#f6dc9d');
    else if (h > .95) c.set('#ffffff');
    else if (h > .68) c.set('#a08c80');
    else if (h > .42) c.set('#4f9f52');
    else c.set(frio > .62 ? '#6fb879' : '#84cf5c');
    c.offsetHSL(0, 0, (r() - .5) * .035);
    for (let k = 0; k < 3; k++) c.toArray(colores, (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  geo.computeVertexNormals();
  return { geo, crudo, altura, clima };
}

const SILABAS = ['lu', 'mo', 'ri', 'to', 'na', 'ze', 'vo', 'mi', 'ti', 'bu', 'ne', 'lo', 'ra', 'sel', 'dor', 'an'];
export function inventarNombre(r) {
  const n = 2 + (r() < .5);
  const quedan = [...SILABAS]; // sin repetir sílabas
  let s = '';
  for (let i = 0; i < n; i++) s += quedan.splice(Math.floor(r() * quedan.length), 1)[0];
  return s[0].toUpperCase() + s.slice(1);
}
