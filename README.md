# Mini planeta

Un planeta chiquito para ti solo. Gíralo, **llénalo de casas, árboles, faros y ballenas**, y mira cómo pasa del día a la noche.

Juguete 3D para el navegador, hecho con [Three.js](https://threejs.org). No se gana ni se pierde.

**[▶ Abrirlo ahora](https://iptonx.github.io/mini-planeta/)** (en computadora o celular, sin instalar nada)

![Un mini planeta de día, con casas, bosques y mar](docs/dia.jpg)

| Atardecer | Noche |
| --- | --- |
| ![El planeta al atardecer](docs/tarde.jpg) | ![El planeta de noche, con los faros encendidos](docs/noche.jpg) |

## Qué puedes hacer

- **Colocar** árboles, flores, casas, molinos, faros, barcos y ballenas, hasta 300 cosas. Cada una va en su lugar: los barcos, en el mar.
- **Mover la hora** con la barra, o dejar que el día corra solo. De noche se encienden los faros.
- **Crear otro planeta:** cada uno sale con su propio terreno y nombre, que puedes cambiar.
- **Sacar una foto** y guardarla como imagen.
- **Volver después:** tu planeta se guarda en el navegador.

## Controles

| Acción | Computadora | Celular |
| --- | --- | --- |
| Girar | Arrastrar o usar las flechas | Arrastrar con el dedo |
| Colocar | Clic, o `Enter` para ponerlo al centro | Tocar |
| Acercar o alejar | Rueda del mouse, o `+` y `-` | Pellizcar |
| Deshacer | `Ctrl` + `Z` | Botón Deshacer |

## Probarlo

Necesitas [Node.js](https://nodejs.org).

```bash
npm install
npm run dev     # http://localhost:5200
npm run build   # deja toda la web en dist/index.html
```

`dist/index.html` es un solo archivo: se abre con doble clic y funciona sin internet.

## Por dentro

El terreno, los modelos y los sonidos se generan con código: no hay archivos descargados.

| Archivo | Qué tiene |
| --- | --- |
| `src/main.js` | Escena, día y noche, controles y guardado |
| `src/terreno.js` | Montañas, playas y mares |
| `src/modelos.js` | Casas, árboles, faros, barcos y demás |
| `src/sonido.js` | Notas al colocar cosas |

## Otras webs de la serie

[Vuelo de papel](https://github.com/Iptonx/vuelo-de-papel) · [Sombra secreta](https://github.com/Iptonx/sombra-secreta) · [Bolaza](https://github.com/Iptonx/bolaza) · [Tumbatodo](https://github.com/Iptonx/tumbatodo)
