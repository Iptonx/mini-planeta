// Notas cortas de una escala pentatónica: suena bien coloques lo que coloques.
const ESCALA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
let ctx, activo = true;
export const silenciar = v => { activo = !v; };
export function nota(i, tipo = 'triangle') {
  if (!activo) return;
  try {
    ctx ??= new AudioContext();
    ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = tipo;
    o.frequency.setValueAtTime(ESCALA[i % 7], t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.16, t + .01);
    g.gain.exponentialRampToValueAtTime(.001, t + .5);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + .5);
  } catch { /* sin audio disponible */ }
}
