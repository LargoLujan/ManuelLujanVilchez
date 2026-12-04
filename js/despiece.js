/* Despiece: detrás de cada sección, un pequeño mundo isométrico pixel art de máquinas steampunk (engranajes, calderas,
   tuberías de cristal con los datos corriendo) que cuenta un flujo de datos en Fabric. Al empezar la sección se ve
   cerrado; conforme se baja por ella, la cámara lo recorre y cada máquina se abre como una vista explosionada y enseña
   sus piezas. Al llegar a la siguiente sección se apaga y empieza la suya: cada sección tiene su propia escena.
   Es decorativo: aria-hidden, sin clics y detrás del texto. Con «reducir movimiento» se ve abierto y quieto. */
(function () {
  "use strict";
  const secciones = document.querySelectorAll("main > section.seccion[id]");
  if (!secciones.length || !window.requestAnimationFrame) return;
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Iconos de 7×7: # claro, o brillo, - medio, . vacío
  const GLIFOS = {
    api: ["..#.#..", ".#...#.", ".#...#.", "#..o..#", ".#...#.", ".#...#.", "..#.#.."],
    bd: [".#####.", "#ooooo#", "#######", "#-----#", "#######", "#-----#", ".#####."],
    doc: ["####...", "#--##..", "#---##.", "#-ooo-#", "#-----#", "#-ooo-#", "#######"],
    copia: ["####...", "#--#...", "#-#####", "#-#ooo#", "###ooo#", "..#ooo#", "..#####"],
    cuaderno: ["o######", "#-----#", "o-ooo-#", "#-----#", "o-ooo-#", "#-----#", "o######"],
    correo: ["#######", "##---##", "#-#-#-#", "#--o--#", "#-----#", "#-----#", "#######"],
    tabla: ["#######", "#ooooo#", "#######", "#--#--#", "#######", "#--#--#", "#######"],
    delta: ["...#...", "..#-#..", "..#-#..", ".#---#.", ".#---#.", "#-----#", "#######"],
    reloj: ["..###..", ".#---#.", "#--o--#", "#--oo-#", "#-----#", ".#---#.", "..###.."],
    dag: ["##...##", "##...##", ".#...#.", "..#.#..", "...#...", "..ooo..", "..ooo.."],
    chispa: ["...#...", ".#.#.#.", "..#o#..", "##ooo##", "..#o#..", ".#.#.#.", "...#..."],
    rayo: ["....##.", "...##..", "..##...", ".#####.", "...##..", "..##...", ".##...."],
    modelo: ["..###..", "..#o#..", "..###..", "...#...", ".#####.", ".#...#.", "###.###"],
    barras: ["#......", "#....o.", "#..o.o.", "#..o.o.", "#o.o.o.", "#o.o.o.", "#######"],
    engranaje: ["#.###.#", ".#####.", "##---##", "##-o-##", "##---##", ".#####.", "#.###.#"],
    flujo: ["#..#...", ".#..#..", "..#..#.", "...#..#", "..#..#.", ".#..#..", "#..#..."],
    lago: ["...#...", "..###..", ".#####.", "#-----#", "#o-o-o#", "#-o-o-#", "#######"],
    almacen: ["...#...", ".#####.", "#######", ".#.#.#.", ".#.#.#.", ".#.#.#.", "#######"],
    rama: ["o....o.", "#....#.", "#...#..", "#..#...", "#.#....", "##.....", "o......"],
    pr: ["o....o.", "#...##.", "#..#.#.", "#....#.", "#....#.", "#....#.", "o....o."],
    carpeta: ["###....", "#######", "#-----#", "#-----#", "#-----#", "#-----#", "#######"],
    fx: ["..##...", ".#.....", "###.#.#", ".#...#.", ".#..#.#", ".#.....", "#......"],
    check: [".......", "......#", ".....##", "#...##.", "##.##..", ".###...", "..#...."],
    persona: ["..###..", "..#o#..", "..###..", "...#...", ".#####.", "#.###.#", "..#.#.."],
    ondas: [".##..##", "#..##..", ".......", ".oo..oo", "o..oo..", ".......", ".##..##"],
    lupa: [".###...", "#ooo#..", "#ooo#..", "#ooo#..", ".####..", "....##.", ".....##"],
    campana: ["...#...", "..###..", ".#ooo#.", ".#ooo#.", ".#ooo#.", "#######", "...#..."],
    escudo: ["#######", "#-----#", "#----o#", "#o--o-#", ".#oo-#.", "..#-#..", "...#..."],
    lista: ["o.#####", ".......", "o.#####", ".......", "o.#####", ".......", "o.###.."],
    cuarentena: ["#######", "#o---o#", "#-o-o-#", "#--o--#", "#-o-o-#", "#o---o#", "#######"],
    alerta: ["...#...", "..#o#..", "..#o#..", ".#-o-#.", ".#---#.", "#--o--#", "#######"],
  };

  // ---- Utilidades
  const lerp = (a, b, t) => a + (b - a) * t;
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const suave = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const sale = (t) => 1 - Math.pow(1 - t, 3);

  // ======== Motor isométrico pixel art (2:1) ========
  // Cada escena es un pequeño mundo de máquinas en perspectiva isométrica. Se pinta en un búfer de esc.ancho píxeles de
  // arte (solo rellenos enteros) y se amplía sin suavizado. Si el mundo es más alto que el lienzo, la cámara baja por él
  // con el scroll y cada máquina se abre (despiece) cuando le toca estar en el centro. Las piezas se mueven con un único
  // desplazamiento redondeado (así no se deforman) y se pintan en un orden fijo, de atrás adelante.
  const COLI = {
    maquina: { sup: "#4b5b94", izq: "#3a4778", der: "#2d385f", borde: "#a9b6e6", luz: "#e1e7fb" },
    metal: { sup: "#5d6680", izq: "#474f66", der: "#363c4f", borde: "#9aa3bd", luz: "#d5dbea" },
    oscuro: { sup: "#26304f", izq: "#1d2540", der: "#151b30", borde: "#6f7fb3", luz: "#b8c3dc" },
    azul: { sup: "#2f5f99", izq: "#234a7a", der: "#17345a", borde: "#7cb8ff", luz: "#d6e9ff" },
    verde: { sup: "#3ddc97", izq: "#1f9e69", der: "#157a51", borde: "#b4f7d6", luz: "#e6fff3" },
    ambar: { sup: "#b88a1c", izq: "#8a6713", der: "#5c450d", borde: "#ffcc4d", luz: "#fff1c4" },
    laton: { sup: "#9a762c", izq: "#7a5c20", der: "#574116", borde: "#d4ad5a", luz: "#ecd391" },
    cobre: { sup: "#9c5733", izq: "#7a4227", der: "#582f1c", borde: "#dd8e5c", luz: "#f5c9a8" },
    hierro: { sup: "#474c59", izq: "#363a45", der: "#272a32", borde: "#868c9b", luz: "#c6cbd6" },
    bronce: { sup: "#9a6236", izq: "#7a4c29", der: "#5c391e", borde: "#e3a574", luz: "#f6d5b8" },
    plata: { sup: "#7d8aa3", izq: "#646f86", der: "#4c5568", borde: "#cbd5e8", luz: "#eef2fa" },
    rojo: { sup: "#a8434f", izq: "#86333e", der: "#64262e", borde: "#ff8a95", luz: "#ffd3d8" },
    tubo: { sup: "#3b6aa8", izq: "#2a4f80", der: "#1d3a60", borde: "#8fb6ea", luz: "#dcebff" },
    cristal: { sup: "rgba(124,184,255,.10)", izq: "rgba(124,184,255,.07)", der: "rgba(124,184,255,.04)", borde: "#7cb8ff", luz: "#d6e9ff" },
    humo: { borde: "#b8c3dc" },
  };
  const I = { b: null, ox: 0, oy: 0, dx: 0, dy: 0, zb: 0 }; // zb: altura del suelo de la máquina que se está pintando

  // Proyección: x hacia abajo a la derecha, y hacia abajo a la izquierda, z hacia arriba
  const pr = (x, y, z) => [I.ox + I.dx + Math.round(2 * (x - y)), I.oy + I.dy + Math.round(x + y - 2 * (z + I.zb))];
  const suelo = (z) => { I.zb = z; };
  const quieto = () => { I.dx = I.dy = 0; };
  function mueve(dx, dy) { I.dx = Math.round(dx); I.dy = Math.round(dy); }
  const sube = (dz) => mueve(0, -2 * dz);
  function alfa(a) { I.b.globalAlpha = a; }
  function rect(x, y, w, h, c) { if (w > 0 && h > 0) { I.b.fillStyle = c; I.b.fillRect(x, y, w, h); } }

  // Polígono convexo: un píxel es del polígono si su centro cae dentro
  function poligono(pts, c) {
    let y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    I.b.fillStyle = c;
    for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
      const yc = y + 0.5;
      let a = Infinity, z = -Infinity;
      for (let i = 0; i < pts.length; i++) {
        const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % pts.length];
        if ((ya <= yc && yb > yc) || (yb <= yc && ya > yc)) {
          const x = xa + ((yc - ya) * (xb - xa)) / (yb - ya);
          a = Math.min(a, x); z = Math.max(z, x);
        }
      }
      const xi = Math.ceil(a - 0.5), xf = Math.floor(z - 0.5);
      if (xf >= xi) I.b.fillRect(xi, y, xf - xi + 1, 1);
    }
  }

  function puntosLinea(x0, y0, x1, y1) {
    const pts = [], dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      pts.push([x0, y0]);
      if (x0 === x1 && y0 === y1) return pts;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function linea(A, B, c, salto) {
    I.b.fillStyle = c;
    puntosLinea(A[0], A[1], B[0], B[1]).forEach((p, i) => { if (!salto || i % salto === 0) I.b.fillRect(p[0], p[1], 1, 1); });
  }

  function elipse(cx, cy, a, bb, c) {
    I.b.fillStyle = c;
    for (let y = -bb; y < bb; y++) {
      const t = (y + 0.5) / bb, hw = Math.round(a * Math.sqrt(Math.max(0, 1 - t * t)));
      if (hw > 0) I.b.fillRect(cx - hw, cy + y, hw * 2, 1);
    }
  }
  function aro(cx, cy, a, bb, c, soloDelante) {
    I.b.fillStyle = c;
    const n = Math.max(24, Math.round(a * 8));
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2, sy = Math.sin(ang);
      if (soloDelante && sy < 0) continue;
      I.b.fillRect(Math.round(cx + Math.cos(ang) * (a - 0.5) - 0.5), Math.round(cy + sy * (bb - 0.5) - 0.5), 1, 1);
    }
  }
  function disco(cx, cy, r, c) {
    I.b.fillStyle = c;
    for (let y = -r; y <= r; y++) { const hw = Math.floor(Math.sqrt(r * r - y * y)); I.b.fillRect(cx - hw, cy + y, hw * 2 + 1, 1); }
  }

  // Caja: tapa, cara izquierda (+y) y cara derecha (+x). vidrio: caras casi transparentes, el contorno se queda.
  function caja(x, y, z, w, d, h, pal, vidrio) {
    const A = pr(x, y, z + h), B = pr(x + w, y, z + h), C = pr(x + w, y + d, z + h), D = pr(x, y + d, z + h);
    const E = pr(x + w, y + d, z), F = pr(x, y + d, z), G = pr(x + w, y, z);
    const a0 = I.b.globalAlpha;
    if (vidrio != null) alfa(a0 * vidrio);
    poligono([D, C, E, F], pal.izq);
    poligono([C, B, G, E], pal.der);
    poligono([A, B, C, D], pal.sup);
    alfa(a0);
    for (const [P, Q] of [[A, B], [B, C], [C, D], [D, A], [D, F], [C, E], [B, G], [F, E], [E, G]]) linea(P, Q, pal.borde);
    linea([C[0], C[1] + 1], [C[0], E[1] - 1], pal.luz, 2); // arista delantera con brillo
  }
  // Remaches en las esquinas de las dos caras visibles
  function remaches(x, y, z, w, d, h, c) {
    for (const [u, v] of [[0.8, 0.8], [w - 0.8, 0.8], [0.8, h - 0.8], [w - 0.8, h - 0.8]]) { const [px, py] = pr(x + u, y + d, z + v); rect(px, py, 1, 1, c); }
    for (const [u, v] of [[0.8, 0.8], [d - 0.8, 0.8], [0.8, h - 0.8], [d - 0.8, h - 0.8]]) { const [px, py] = pr(x + w, y + u, z + v); rect(px, py, 1, 1, c); }
  }
  // Sombra en el suelo, hacia delante a la derecha (la luz viene de atrás a la izquierda)
  function sombra(x, y, z, w, d, ext) {
    const a0 = I.b.globalAlpha;
    alfa(a0 * 0.45);
    poligono([pr(x, y, z), pr(x + w + ext, y, z), pr(x + w + ext, y + d + ext, z), pr(x, y + d + ext, z)], "#04060d");
    alfa(a0);
  }
  // Caras de una caja para dibujar detalles encima: f(u, v) da el píxel del punto (u, v) de la cara
  const caraY = (x, y, z) => (u, v) => pr(x + u, y, z + v); // cara izquierda (mira a +y): u a lo largo de x, v hacia arriba
  const caraX = (x, y, z) => (u, v) => pr(x, y + u, z + v); // cara derecha (mira a +x): u a lo largo de y
  const caraZ = (x, y, z) => (u, v) => pr(x + u, y + v, z); // tapa
  const rectC = (f, u, v, w, h, c) => poligono([f(u, v), f(u + w, v), f(u + w, v + h), f(u, v + h)], c);
  function marcoC(f, u, v, w, h, c) {
    const A = f(u, v), B = f(u + w, v), C = f(u + w, v + h), D = f(u, v + h);
    linea(A, B, c); linea(B, C, c); linea(C, D, c); linea(D, A, c);
  }
  const lineaC = (f, u0, v0, u1, v1, c, salto) => linea(f(u0, v0), f(u1, v1), c, salto);
  function circuloC(f, cu, cv, r, c) {
    const pts = [], n = 20;
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; pts.push(f(cu + Math.cos(a) * r, cv + Math.sin(a) * r)); }
    poligono(pts, c);
  }
  function aroC(f, cu, cv, r, c) {
    const n = Math.max(16, Math.round(r * 9));
    let ant = null;
    for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI, P = f(cu + Math.cos(a) * r, cv + Math.sin(a) * r); if (ant) linea(ant, P, c); ant = P; }
  }
  // Aguja o aspa desde el centro de un círculo de una cara
  const radioC = (f, cu, cv, r, ang, c) => lineaC(f, cu, cv, cu + Math.cos(ang) * r, cv + Math.sin(ang) * r, c);

  // Losa: caja baja con rejilla en la tapa (una tabla)
  function losa(x, y, z, w, d, pal) {
    caja(x, y, z, w, d, 1, pal);
    for (let i = 2; i < w; i += 2) linea(pr(x + i, y, z + 1), pr(x + i, y + d, z + 1), pal.borde, 2);
    for (let j = 2; j < d; j += 2) linea(pr(x, y + j, z + 1), pr(x + w, y + j, z + 1), pal.borde, 2);
  }
  function cilindro(x, y, z, r, h, pal, aros) {
    const [cx, cy] = pr(x, y, z), a = 2 * r, bb = r, top = cy - 2 * h;
    rect(cx - a, top, a, cy - top, pal.izq);
    rect(cx, top, a, cy - top, pal.der);
    for (let yy = 0; yy < bb; yy++) {
      const t = (yy + 0.5) / bb, hw = Math.round(a * Math.sqrt(1 - t * t));
      rect(cx - hw, cy + yy, hw, 1, pal.izq);
      rect(cx, cy + yy, hw, 1, pal.der);
    }
    for (let k = 1; k < (aros || 0) + 1; k++) aro(cx, cy - Math.round((2 * h * k) / ((aros || 0) + 1)), a, bb, pal.borde, true);
    elipse(cx, top, a, bb, pal.sup);
    rect(cx - a, top, 1, cy - top, pal.borde);
    rect(cx + a - 1, top, 1, cy - top, pal.borde);
    aro(cx, cy, a, bb, pal.borde, true);
    aro(cx, top, a, bb, pal.borde);
  }
  // Cubo de datos de 4×4
  function cubito(sx, sy, pal) {
    rect(sx + 1, sy, 2, 1, pal.luz);
    rect(sx, sy + 1, 4, 1, pal.sup);
    rect(sx, sy + 2, 2, 1, pal.izq); rect(sx + 2, sy + 2, 2, 1, pal.der);
    rect(sx + 1, sy + 3, 1, 1, pal.izq); rect(sx + 2, sy + 3, 1, 1, pal.der);
  }
  // Ficha con icono (de pie, como las que flotan en un despiece)
  function fichaIso(sx, sy, gl, pal) {
    rect(sx - 3, sy - 3, 9, 9, "rgba(0,0,0,.4)");
    rect(sx - 4, sy - 4, 9, 9, pal.borde);
    rect(sx - 3, sy - 3, 7, 7, pal.der);
    const g = GLIFOS[gl];
    if (!g) return;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const ch = g[r][c];
      if (ch !== ".") rect(sx - 3 + c, sy - 3 + r, 1, 1, ch === "o" ? pal.luz : ch === "-" ? pal.izq : pal.borde);
    }
  }
  function humoIso(sx, sy, t, sem) {
    const a0 = I.b.globalAlpha;
    for (let i = 0; i < 3; i++) {
      const f = (t / 2600 + i / 3 + sem) % 1;
      alfa(a0 * (1 - f) * 0.6);
      disco(sx + Math.round(Math.sin((f + i) * 4)), sy - Math.round(f * 14), 1 + Math.floor(f * 3), COLI.humo.borde);
    }
    alfa(a0);
  }
  // Línea guía de despiece (punteada) del sitio de origen a donde está la pieza
  function guia(A, B, pal, a) {
    if (a < 0.03) return;
    const a0 = I.b.globalAlpha;
    alfa(a0 * a);
    linea(A, B, pal.borde, 3);
    alfa(a0);
  }

  // Tubería de cristal por un recorrido de tramos rectos (puntos del mundo, uno de x, y o z cambia en cada tramo).
  // Los datos viajan por todo el recorrido de seguido; en los codos y los extremos lleva bridas de latón. Con op.pal es
  // una tubería de servicio opaca (de cobre, por ejemplo) y sin datos.
  function tuberia(pts, t, op) {
    op = op || {};
    const r = op.r || 2, pal = op.pal || COLI.tubo, a0 = I.b.globalAlpha, L = [0];
    if (op.pal) op.datos = false;
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]) + Math.abs(pts[i][2] - pts[i - 1][2]));
    const tramos = [];
    for (let i = 1; i < pts.length; i++) {
      const A = pr(...pts[i - 1]), B = pr(...pts[i]), vertical = pts[i][2] !== pts[i - 1][2];
      tramos.push({ A, B, vertical, px: vertical ? null : puntosLinea(A[0], A[1], B[0], B[1]) });
    }
    // cuerpo translúcido (opaco si es de servicio)
    alfa(a0 * (op.pal ? 1 : 0.55));
    for (const tr of tramos) {
      if (tr.vertical) rect(tr.A[0] - r, Math.min(tr.A[1], tr.B[1]), 2 * r + 1, Math.abs(tr.A[1] - tr.B[1]) + 1, pal.izq);
      else for (const [px, py] of tr.px) rect(px, py - r, 1, 2 * r + 1, pal.izq);
    }
    alfa(a0);
    // datos
    if (op.datos !== false) {
      const total = L[L.length - 1], sep = op.sep || 8, vel = op.vel || 6, off = ((t / 1000) * vel) % sep, cols = op.colores || [COLI.verde];
      let n = Math.floor(((t / 1000) * vel) / sep);
      for (let d = off; d < total; d += sep, n--) {
        let i = 1;
        while (i < L.length - 1 && L[i] < d) i++;
        const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), P = pts[i - 1].map((c, j) => lerp(c, pts[i][j], f)), [sx, sy] = pr(...P);
        cubito(sx - 2, sy - 2, cols[((n % cols.length) + cols.length) % cols.length]);
      }
    }
    // bordes y brillo
    for (const tr of tramos) {
      if (tr.vertical) {
        const y0 = Math.min(tr.A[1], tr.B[1]), h = Math.abs(tr.A[1] - tr.B[1]) + 1;
        rect(tr.A[0] - r - 1, y0, 1, h, pal.borde); rect(tr.A[0] + r + 1, y0, 1, h, pal.borde);
        for (let y = y0; y < y0 + h; y++) if (y % 3) rect(tr.A[0] - r + 1, y, 1, 1, pal.luz);
      } else {
        for (const [px, py] of tr.px) { rect(px, py - r - 1, 1, 1, pal.borde); rect(px, py + r + 1, 1, 1, pal.borde); }
        tr.px.forEach(([px, py], i) => { if (i % 3) rect(px, py - r + 1, 1, 1, pal.luz); });
      }
    }
    // bridas: en cada codo y en los extremos, un collar de metal
    for (let i = 0; i < pts.length; i++) {
      const [cx, cy] = pr(...pts[i]);
      disco(cx, cy, r + 1, COLI.laton.der);
      aro(cx, cy, r + 1.5, r + 1.5, COLI.laton.borde);
      rect(cx - 1, cy - r, 1, 1, COLI.laton.luz);
    }
  }
  // Válvula con volante que gira, sobre un punto de una tubería
  function valvula(x, y, z, t) {
    const [cx, cy] = pr(x, y, z);
    rect(cx, cy - 6, 1, 4, COLI.metal.borde);
    aro(cx, cy - 7, 3, 1.5, COLI.rojo.borde);
    const a = t / 900;
    rect(cx + Math.round(Math.cos(a) * 2), cy - 7 + Math.round(Math.sin(a)), 1, 1, COLI.laton.luz);
    rect(cx - Math.round(Math.cos(a) * 2), cy - 7 - Math.round(Math.sin(a)), 1, 1, COLI.laton.luz);
    rect(cx, cy - 7, 1, 1, COLI.laton.borde);
  }
  const parpadea = (t, periodo, fase) => Math.sin(t / periodo + (fase || 0)) > 0;

  // ---- Piezas steampunk: engranajes que encajan, volantes con correa, pistones, calderas con fuego y vapor, bombillas
  // de filamento, manómetros y chispas. Las que van sobre una cara reciben f = caraX(...) o caraY(...).
  function engranajeC(f, cu, cv, r, n, ang, pal) {
    const p = (rr, a) => f(cu + Math.cos(a) * rr, cv + Math.sin(a) * rr), da = Math.PI / n;
    for (let i = 0; i < n; i++) {
      const a = ang + i * 2 * da;
      poligono([p(r - 0.3, a - da * 0.6), p(r + 0.8, a - da * 0.38), p(r + 0.8, a + da * 0.38), p(r - 0.3, a + da * 0.6)], pal.izq);
    }
    circuloC(f, cu, cv, r, pal.sup);
    aroC(f, cu, cv, r, pal.borde);
    if (r >= 2.2) {
      circuloC(f, cu, cv, r * 0.64, pal.der);
      for (let i = 0; i < 4; i++) { const a = ang + (i * Math.PI) / 2; poligono([p(r * 0.2, a - 0.3), p(r * 0.66, a - 0.14), p(r * 0.66, a + 0.14), p(r * 0.2, a + 0.3)], pal.sup); }
    }
    circuloC(f, cu, cv, Math.max(0.5, r * 0.22), pal.luz);
  }
  // Ángulo de un engranaje que encaja con otro (gira al revés y más rápido cuanto menos dientes tiene)
  const encaja = (ang, n1, n2) => (-ang * n1) / n2 + Math.PI / n2;
  function volanteC(f, cu, cv, r, ang, pal) {
    for (let i = 0; i < 6; i++) radioC(f, cu, cv, r - 0.4, ang + (i * Math.PI) / 3, pal.izq);
    aroC(f, cu, cv, r, pal.borde);
    aroC(f, cu, cv, r - 0.5, pal.sup);
    aroC(f, cu, cv, r - 0.9, pal.izq);
    circuloC(f, cu, cv, 1, pal.sup);
    circuloC(f, cu, cv, 0.45, pal.luz);
    const [mx, my] = f(cu + Math.cos(ang) * (r - 0.5), cv + Math.sin(ang) * (r - 0.5));
    rect(mx - 1, my - 1, 2, 2, pal.luz);
  }
  // Correa entre dos poleas de una cara, con marcas que avanzan
  function correaC(f, ua, va, ra, ub, vb, rb, t, pal) {
    const dx = ub - ua, dy = vb - va, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (const s of [1, -1]) {
      const a = [ua + nx * ra * s, va + ny * ra * s], b = [ub + nx * rb * s, vb + ny * rb * s];
      lineaC(f, a[0], a[1], b[0], b[1], pal.der);
      for (let d = ((((t / 1000) * 5 * s) % 1.6) + 1.6) % 1.6; d < L; d += 1.6) { const P = f(lerp(a[0], b[0], d / L), lerp(a[1], b[1], d / L)); rect(P[0], P[1], 1, 1, pal.borde); }
    }
  }
  function manometroC(f, cu, cv, r, t, fase) {
    circuloC(f, cu, cv, r + 0.5, COLI.laton.izq);
    circuloC(f, cu, cv, r, "#c9bfa3");
    aroC(f, cu, cv, r + 0.5, COLI.laton.borde);
    radioC(f, cu, cv, r * 0.9, -0.5, COLI.rojo.izq);
    radioC(f, cu, cv, r * 0.85, Math.PI * (0.75 + 0.5 * Math.sin(t / 900 + (fase || 0))), COLI.hierro.der);
  }
  // Pistón: camisa de latón y vástago que sube y baja
  function piston(x, y, z, h, t, fase) {
    const carrera = 1.2 + 1.2 * Math.sin(t / 240 + (fase || 0));
    cilindro(x, y, z, 1.3, h, COLI.laton, 1);
    const [cx, cy] = pr(x, y, z + h), largo = Math.round(2 * carrera) + 3;
    rect(cx, cy - largo, 1, largo, COLI.hierro.luz);
    rect(cx - 2, cy - largo - 1, 5, 2, COLI.hierro.borde);
    rect(cx - 2, cy - largo - 1, 5, 1, COLI.hierro.luz);
  }
  // Caldera de cobre con aros remachados, mirilla con fuego, cúpula y válvula que suelta vapor
  function caldera(x, y, z, r, h, t, fase) {
    cilindro(x, y, z, r, h, COLI.cobre, 2);
    const [cx, cy] = pr(x, y, z), a = 2 * r, bb = r;
    for (let k = 1; k <= 2; k++) {
      const yy = cy - Math.round((2 * h * k) / 3);
      for (let i = -3; i <= 3; i++) { const xx = (i * a) / 4; rect(Math.round(cx + xx), yy + Math.round(bb * Math.sqrt(1 - (xx / a) ** 2)) - 1, 1, 1, COLI.cobre.luz); }
    }
    const my = cy - Math.round(h * 0.6) + bb - 1;
    disco(cx, my, 2, COLI.hierro.der);
    aro(cx, my, 2.6, 2.6, COLI.laton.borde);
    const fuego = Math.sin(t / 90 + (fase || 0) * 3) > 0.2;
    disco(cx, my, 1, fuego ? COLI.ambar.borde : COLI.rojo.borde);
    if (fuego) rect(cx, my, 1, 1, COLI.ambar.luz);
    const top = cy - 2 * h;
    elipse(cx, top - 1, Math.round(a * 0.55), Math.max(1, Math.round(bb * 0.55)), COLI.cobre.sup);
    aro(cx, top - 1, Math.round(a * 0.55), Math.max(1, Math.round(bb * 0.55)), COLI.cobre.borde);
    rect(cx, top - 5, 1, 4, COLI.laton.borde);
    rect(cx - 1, top - 6, 3, 1, COLI.laton.luz);
    humoIso(cx, top - 7, t, fase || 0);
  }
  // Bombilla de filamento: brilla cuando está encendida
  function bombilla(sx, sy, on) {
    rect(sx - 1, sy + 2, 3, 2, COLI.laton.izq);
    rect(sx - 1, sy + 2, 3, 1, COLI.laton.borde);
    const a0 = I.b.globalAlpha;
    alfa(a0 * (on ? 0.55 : 0.3));
    disco(sx, sy, 2, on ? COLI.ambar.izq : COLI.oscuro.borde);
    alfa(a0);
    if (on) { rect(sx - 1, sy, 1, 1, COLI.ambar.luz); rect(sx, sy - 1, 1, 1, COLI.ambar.luz); rect(sx + 1, sy, 1, 1, COLI.ambar.luz); }
    rect(sx - 1, sy - 2, 1, 1, COLI.cristal.luz);
  }
  // Chispas de una bobina: rayos cortos que cambian unas siete veces por segundo
  function chispas(sx, sy, t, largo, pal) {
    let s = Math.floor(t / 140) * 9301 + 49297;
    const rnd = () => { s = (s * 233280 + 49297) % 233280; return s / 233280; };
    for (let r = 0; r < 2; r++) {
      let x = sx, y = sy, a = rnd() * Math.PI * 2;
      for (let i = 0; i < largo; i++) {
        const nx = x + Math.round(Math.cos(a) * 2), ny = y + Math.round(Math.sin(a) * 1.5);
        linea([x, y], [nx, ny], i ? pal.borde : pal.luz);
        x = nx; y = ny; a += (rnd() - 0.5) * 1.6;
      }
    }
  }
  // Remate de latón en las aristas visibles de una caja (lo que le da aire de máquina antigua)
  function ribete(x, y, z, w, d, h) {
    const c = COLI.laton.borde;
    linea(pr(x, y + d, z + h), pr(x + w, y + d, z + h), c);
    linea(pr(x + w, y + d, z + h), pr(x + w, y, z + h), c);
    linea(pr(x + w, y + d, z), pr(x + w, y + d, z + h), c);
    linea(pr(x, y + d, z + 0.6), pr(x + w, y + d, z + 0.6), COLI.laton.izq);
    linea(pr(x + w, y + d, z + 0.6), pr(x + w, y, z + 0.6), COLI.laton.izq);
  }

  // ---- Máquinas. Cada una recibe su posición (esquina del mundo), su apertura e (0 cerrada, 1 despiece completo), el
  // tiempo y la función de nombres; deja el desplazamiento y la opacidad como los encontró.

  // Pipeline de Fabric: armario de actividades con tres cajones (Copy, Notebook y Email, que se encienden en orden),
  // reloj de programación, bombillas de estado, volante con correa y engranajes, caldera, pistones y chimenea. Al
  // abrirse se levanta el techo con su maquinaria y la cabina de control, y los cajones salen escalonados.
  function maqPipeline(X, Y, e, t, nom) {
    const k = suave(0, 0.45, e), W = 28, D = 18, H = 15, activo = Math.floor(t / 900) % 3, giro = t / 600;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 5);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1, COLI.laton.borde);
    caja(X, Y, 1, W, D, H, COLI.maquina, 1 - 0.4 * k);
    const fy = caraY(X, Y + D, 1), fx = caraX(X + W, Y, 1);

    // Frente: hueco del armario, costura con remaches, reloj de programación y bombillas de cada actividad
    rectC(fy, 0.8, 0.6, 12, 13.8, COLI.oscuro.der);
    marcoC(fy, 0.8, 0.6, 12, 13.8, COLI.laton.izq);
    lineaC(fy, 13.8, 0.4, 13.8, H - 0.4, COLI.maquina.der);
    for (let v = 1.5; v < H; v += 2.6) { const [a, b] = fy(13.8, v); rect(a, b, 1, 1, COLI.laton.borde); }
    const R = 4.2, cu = 20.8, cv = 9.4;
    engranajeC(fy, cu, cv, R + 0.4, 16, giro / 6, COLI.laton);
    circuloC(fy, cu, cv, R - 0.4, "#c9bfa3");
    for (let i = 0; i < 12; i++) radioC(fy, cu + Math.cos((i * Math.PI) / 6) * (R - 1.1), cv + Math.sin((i * Math.PI) / 6) * (R - 1.1), i % 3 ? 0.3 : 0.7, (i * Math.PI) / 6, COLI.hierro.der);
    radioC(fy, cu, cv, R - 1, -t / 700, COLI.hierro.der);
    radioC(fy, cu, cv, R - 2, -t / 8400, COLI.rojo.izq);
    for (let i = 0; i < 3; i++) { const [bx, by] = fy(16.6 + i * 3.6, 2.6); bombilla(bx, by, i === activo); }
    // Palanca que se mueve cuando cambia de actividad
    { const [px, py] = fy(26.4, 2.2), ang = activo * 0.5 - 0.5; rect(px - 1, py, 3, 2, COLI.hierro.borde); linea([px, py], [px + Math.round(Math.sin(ang) * 4), py - 5], COLI.laton.borde); rect(px + Math.round(Math.sin(ang) * 4) - 1, py - 6, 2, 2, COLI.rojo.borde); }

    // Lado: volante grande movido por correa desde un piñón, par de engranajes y manómetro
    volanteC(fx, 6.4, 8.6, 5.6, giro, COLI.laton);
    engranajeC(fx, 14.2, 3.6, 2.2, 10, -giro * 2.6, COLI.cobre);
    engranajeC(fx, 10.6, 2.4, 1.4, 7, encaja(-giro * 2.6, 10, 7), COLI.laton);
    correaC(fx, 6.4, 8.6, 1, 14.2, 3.6, 0.9, t, COLI.hierro);
    manometroC(fx, 14.4, 11.6, 2.1, t, 0);
    for (let i = 0; i < 3; i++) lineaC(fx, 11.6, 7.4 + i * 0.8, 16.8, 7.4 + i * 0.8, COLI.maquina.der);
    remaches(X, Y, 1, W, D, H, COLI.laton.borde);
    ribete(X, Y, 1, W, D, H);
    tuberia([[X + W, Y + 17, 2], [X + W, Y + 17, 9], [X + W, Y + 17, 13.6]], t, { r: 1, pal: COLI.cobre });
    valvula(X + W, Y + 17, 9, t);

    // Cajones
    const cajones = [["copia", "COPY", "COPY", 9.8, 8], ["cuaderno", "NOTEBOOK", "NOTEBOOK", 5.4, 13], ["correo", "EMAIL", "EMAIL", 1, 18]];
    for (let i = 2; i >= 0; i--) {
      const [gl, es, en, v0, lejos] = cajones[i], q = sat((e - 0.12 - (2 - i) * 0.1) / 0.45), s = lejos * sale(q), z0 = 1 + v0, y0 = Y + D - 12 + s;
      if (s > 0.3) {
        caja(X + 1.3, y0, z0, 11.4, 12, 3.8, COLI.hierro);
        rectC(caraZ(X + 1.3, y0, z0 + 3.8), 0.8, 0.8, 9.8, 10.4, COLI.oscuro.der);
        for (let j = 0; j < 3; j++) lineaC(caraZ(X + 1.3, y0, z0 + 3.8), 1.6, 2 + j * 3, 10, 2 + j * 3, COLI.oscuro.izq);
        engranajeC(caraZ(X + 1.3, y0, z0 + 3.8), 3, 4, 1.4, 7, giro * (i + 1), COLI.laton);
        const [ix, iy] = pr(X + 7, y0 + 9.6, z0 + 3.8);
        fichaIso(ix, iy - 2, gl, i === activo ? COLI.verde : COLI.azul);
        const [lx, ly] = pr(X + 1.3, Y + D + s, z0 + 2);
        nom(es, en, lx - 3, ly, "right", COLI.verde, suave(0.6, 1, q));
      }
      const fc = caraY(X + 1.3, Y + D + s, z0);
      rectC(fc, 0, 0, 11.4, 3.8, COLI.hierro.izq);
      marcoC(fc, 0, 0, 11.4, 3.8, COLI.laton.izq);
      lineaC(fc, 4, 2, 7.4, 2, COLI.laton.luz);
      lineaC(fc, 4, 1.6, 4, 2, COLI.laton.borde); lineaC(fc, 7.4, 1.6, 7.4, 2, COLI.laton.borde);
      rectC(fc, 9.4, 1.4, 1, 1, i === activo ? COLI.verde.borde : COLI.oscuro.borde);
      for (const u of [0.6, 10.8]) for (const v of [0.6, 3.2]) { const [a, b] = fc(u, v); rect(a, b, 1, 1, COLI.laton.borde); }
    }

    // Techo con su maquinaria: tolva de entrada, caldera, chimenea y dos pistones; encima, la cabina de control
    sube(6 * k);
    caja(X, Y, 16, W, D, 1, COLI.hierro);
    remaches(X, Y, 16, W, D, 1, COLI.laton.borde);
    cilindro(X + 7, Y + 7, 17, 3.5, 1.5, COLI.laton, 1);
    caldera(X + 5, Y + 13.5, 17, 2.6, 5, t, 0.1);
    tuberia([[X + 7.6, Y + 13.5, 20], [X + 13, Y + 13.5, 20]], t, { r: 0.8, pal: COLI.cobre });
    cilindro(X + 25, Y + 3, 17, 1.6, 7, COLI.hierro, 3);
    { const [hx, hy] = pr(X + 25, Y + 3, 24); rect(hx - 4, hy - 1, 8, 2, COLI.laton.borde); humoIso(hx, hy - 3, t, 0.3); humoIso(hx + 1, hy - 4, t + 1300, 0.6); }
    sube(14 * k);
    caja(X + 13, Y + 6, 17, 10, 10, 5, COLI.oscuro);
    remaches(X + 13, Y + 6, 17, 10, 10, 5, COLI.laton.borde);
    ribete(X + 13, Y + 6, 17, 10, 10, 5);
    const fp = caraY(X + 13, Y + 16, 17);
    rectC(fp, 0.8, 1, 8.4, 3.2, COLI.oscuro.der);
    for (let i = 0; i < 3; i++) lineaC(fp, 1.4, 1.6 + i, 1.4 + ((t / 300 + i * 2.7) % 6.5), 1.6 + i, i === activo ? COLI.verde.borde : COLI.azul.izq);
    const fq = caraX(X + 23, Y + 6, 17);
    engranajeC(fq, 3, 2.6, 1.7, 8, giro * 1.5, COLI.laton);
    engranajeC(fq, 6.4, 2.6, 1.5, 7, encaja(giro * 1.5, 8, 7), COLI.cobre);
    // Pararrayos con bola de latón y chispa
    const [ax, ay] = pr(X + 20, Y + 8, 22);
    rect(ax, ay - 8, 1, 8, COLI.laton.borde);
    disco(ax, ay - 9, 1, COLI.laton.luz);
    if (parpadea(t, 520)) chispas(ax, ay - 9, t, 3, COLI.azul);
    sube(6 * k);
    piston(X + 10.5, Y + 16.6, 17, 3, t, 0);
    piston(X + 13.2, Y + 16.6, 17, 3, t, Math.PI);
    quieto(); alfa(1);
    { const [nx, ny] = pr(X + W + 1, Y + D + 1, 0); nom("PIPELINE", "PIPELINE", nx, ny + 7, "center", COLI.laton, 0.9); }
    return { entrada: [X + 7, Y + 7, 18.5 + 6 * k], salida: [X + W, Y + 12, 4] };
  }

  // Origen API: caseta con bobina de cobre y bola de latón que echa chispas; al abrirse (qv) la bobina se estira
  function bobinaApi(x, y, Z, qv, k, t, nom) {
    const alto = 4 + 4 * sale(qv);
    caja(x, y, Z, 5.5, 5.5, 3.5, COLI.maquina);
    ribete(x, y, Z, 5.5, 5.5, 3.5);
    rectC(caraY(x, y + 5.5, Z), 1.2, 0.6, 2, 2.4, COLI.maquina.der);
    cilindro(x + 2.75, y + 2.75, Z + 3.5, 1.3, alto, COLI.cobre, Math.round(alto * 1.2));
    const [mx, my] = pr(x + 2.75, y + 2.75, Z + 3.5 + alto);
    rect(mx, my - 3, 1, 3, COLI.laton.borde);
    disco(mx, my - 5, 2, COLI.laton.sup);
    aro(mx, my - 5, 2.5, 2.5, COLI.laton.borde);
    rect(mx - 1, my - 6, 1, 1, COLI.laton.luz);
    chispas(mx, my - 5, t, 3 + Math.round(2 * k), COLI.verde);
    const a0 = I.b.globalAlpha;
    for (let i = 0; i < 2; i++) {
      const f = (t / 1400 + i / 2) % 1;
      alfa(a0 * (1 - f));
      aro(mx, my - 5, 4 + Math.round(f * 6), 3 + Math.round(f * 4), COLI.verde.izq, false);
    }
    alfa(a0);
    nom("API REST", "REST API", mx - 6, my - 13, "center", COLI.verde, 0.35 + 0.65 * suave(0.5, 1, qv));
  }
  // Origen CSV: prensa de latón con volante; al abrirse (qv) las hojas suben en abanico
  function prensaCsv(x, y, Z, qv, t, nom, dl) {
    const giro = t / 600;
    caja(x, y, Z, 5.5, 5.5, 1, COLI.hierro);
    for (const [px, py] of [[x + 0.4, y + 0.4], [x + 5.1, y + 0.4], [x + 5.1, y + 5.1]]) { const [a, b] = pr(px, py, Z + 1); rect(a, b - 14, 1, 14, COLI.laton.borde); }
    linea(pr(x + 0.4, y + 0.4, Z + 8), pr(x + 5.1, y + 0.4, Z + 8), COLI.laton.borde);
    linea(pr(x + 5.1, y + 0.4, Z + 8), pr(x + 5.1, y + 5.1, Z + 8), COLI.laton.borde);
    volanteC(caraX(x + 5.6, y, Z), 2.75, 5.2, 2.2, giro, COLI.laton);
    for (let i = 0; i < 5; i++) {
      const f = sale(qv), z = Z + 1 + i * 0.6 + i * 2.2 * f, d = i * 0.8 * f;
      losa(x + 0.5 + d, y + 0.5 - d, z, 4.5, 4.5, i === 4 ? COLI.verde : COLI.metal);
    }
    const [lx, ly] = pr(x + 5.5, y + 5.5, Z);
    nom("FICHEROS CSV", "CSV FILES", lx + (dl || 8), ly + 1, "left", COLI.metal, 0.35 + 0.65 * suave(0.5, 1, qv));
  }

  // Orígenes de datos sobre una plataforma elevada: armario de SQL Server con válvulas, tambor de PostgreSQL con
  // manivela, bobina de una API que echa chispas y prensa de ficheros CSV, cada uno con su tubería hasta el colector
  // del centro, que baja por la columna al pipeline. Al abrirse: el armario saca sus bandejas, los discos del tambor se
  // separan, la bobina se estira y las hojas suben por la prensa.
  function maqOrigenes(X, Y, Z, e, t, nom) {
    const k = suave(0, 0.5, e), q = (i) => sat((e - 0.08 - i * 0.08) / 0.45), giro = t / 600;
    quieto(); alfa(1);
    // Plataforma de rejilla con barandilla de latón
    caja(X, Y, Z - 1, 22, 22, 1, COLI.hierro);
    remaches(X, Y, Z - 1, 22, 22, 1, COLI.laton.borde);
    const fz = caraZ(X, Y, Z);
    for (let i = 2; i < 22; i += 2) { lineaC(fz, i, 0.5, i, 21.5, COLI.hierro.izq); lineaC(fz, 0.5, i, 21.5, i, COLI.hierro.izq); }
    for (let i = 0; i <= 22; i += 5.5) { const [a, b] = pr(X + i, Y, Z); rect(a, b - 6, 1, 6, COLI.laton.izq); }
    linea(pr(X, Y, Z + 3), pr(X + 22, Y, Z + 3), COLI.laton.borde);
    for (let i = 0; i <= 22; i += 5.5) { const [a, b] = pr(X, Y + i, Z); rect(a, b - 6, 1, 6, COLI.laton.izq); }
    linea(pr(X, Y, Z + 3), pr(X, Y + 22, Z + 3), COLI.laton.borde);

    // Tuberías cortas de cada origen al colector
    const C = [X + 11, Y + 11, Z + 1.5], cols = [COLI.ambar, COLI.azul, COLI.verde, COLI.metal];
    [[X + 4, Y + 7], [X + 15, Y + 4], [X + 7, Y + 18], [X + 18, Y + 15]].forEach(([px, py], i) => {
      const ruta = Math.abs(px - C[0]) > Math.abs(py - C[1]) ? [[px, py, C[2]], [C[0], py, C[2]], C] : [[px, py, C[2]], [px, C[1], C[2]], C];
      tuberia(ruta, t + i * 500, { r: 1, colores: [cols[i]], sep: 7, vel: 4 });
    });

    // 1. SQL Server: armario con bahías que parpadean, válvulas de vacío encima y engranaje al lado
    {
      const x = X + 1.5, y = Y + 1.5, w = 6, d = 5.5, h = 12;
      caja(x, y, Z, w, d, h, COLI.oscuro);
      const f = caraY(x, y + d, Z), g = caraX(x + w, y, Z);
      for (let i = 0; i < 4; i++) {
        rectC(f, 0.7, 0.8 + i * 2.7, 4.6, 2, COLI.oscuro.der);
        marcoC(f, 0.7, 0.8 + i * 2.7, 4.6, 2, COLI.laton.izq);
        rectC(f, 4.2, 1.5 + i * 2.7, 0.7, 0.7, parpadea(t, 140 + i * 60, i) ? COLI.ambar.borde : COLI.oscuro.izq);
      }
      engranajeC(g, 2.8, 8.4, 1.8, 9, giro, COLI.laton);
      engranajeC(g, 2.4, 4.6, 1.2, 6, encaja(giro, 9, 6), COLI.cobre);
      ribete(x, y, Z, w, d, h);
      for (let i = 1; i >= 0; i--) {
        const s = 5 * sale(q(i));
        if (s < 0.3) continue;
        caja(x + 0.7, y + d - 4 + s, Z + 0.8 + (2 - i) * 2.7, 4.6, 4, 2, COLI.hierro);
        rectC(caraZ(x + 0.7, y + d - 4 + s, Z + 2.8 + (2 - i) * 2.7), 0.6, 0.6, 3.4, 2.8, COLI.verde.der);
      }
      sube(4 * k);
      caja(x - 0.4, y - 0.4, Z + h, w + 0.8, d + 0.8, 1, COLI.laton);
      for (let i = 0; i < 3; i++) { const [bx, by] = pr(x + 1.5 + i * 1.6, y + 2.7, Z + h + 1); bombilla(bx, by - 3, parpadea(t, 300 + i * 110, i)); }
      quieto();
      const [lx, ly] = pr(x + 3, y + 3, Z + h + 1 + 4 * k);
      nom("SQL SERVER", "SQL SERVER", lx, ly - 10, "center", COLI.ambar, 0.35 + 0.65 * suave(0.5, 1, q(0)));
    }
    // 2. PostgreSQL: tambor de tres discos con aros de latón que se separan; manivela con engranaje
    {
      const x = X + 15.5, y = Y + 4;
      engranajeC(caraX(x + 3.4, y - 3, Z), 2.2, 4.2, 1.8, 9, -giro, COLI.laton);
      for (let i = 0; i < 3; i++) {
        const z = Z + i * 3.4 + i * 4 * sale(q(1));
        cilindro(x, y, z, 3, 3, COLI.azul);
        const [cx, cy] = pr(x, y, z + 3);
        aro(cx, cy, 6, 3, COLI.laton.borde);
        for (let j = -1; j <= 1; j++) rect(cx - 3 + j * 2, cy - 1 + Math.abs(j), 2, 1, COLI.azul.borde);
        if (i < 2 && k > 0.05) guia(pr(x, y, z + 3), pr(x, y, z + 3.4 + 4 * sale(q(1))), COLI.azul, k);
      }
      const [lx, ly] = pr(X + 22, Y, Z);
      nom("POSTGRESQL", "POSTGRESQL", lx - 2, ly + 7, "center", COLI.azul, 0.35 + 0.65 * suave(0.5, 1, q(1)));
    }
    // 3. API y 4. ficheros CSV
    bobinaApi(X + 1.5, Y + 15.5, Z, q(2), k, t, nom);
    prensaCsv(X + 15.5, Y + 15.5, Z, q(3), t, nom);
    // Colector central de latón con manómetro; la tapa se levanta
    caja(C[0] - 2, C[1] - 2, Z, 4, 4, 3, COLI.laton);
    manometroC(caraY(C[0] - 2, C[1] + 2, Z), 2, 1.5, 1.1, t, 2);
    sube(3 * k);
    caja(C[0] - 2.4, C[1] - 2.4, Z + 3, 4.8, 4.8, 0.8, COLI.cobre);
    { const [vx, vy] = pr(C[0], C[1], Z + 3.8); rect(vx, vy - 3, 1, 3, COLI.laton.borde); humoIso(vx, vy - 4, t, 0.8); }
    quieto();
    return { salida: [C[0], C[1], Z - 1] };
  }

  // Control de esquema: anillo de latón con corona dentada que gira alrededor de la tubería, lupa en un brazo que va
  // y viene revisando cada dato, y válvula que desvía lo que no cumple el contrato a un cofre de cuarentena. Al
  // abrirse, el cabezal se levanta y enseña el contrato, y el cofre abre la tapa.
  function estacionEsquema(x, y0, z, e, t, nom) {
    const k = suave(0, 0.5, e), yA = y0 + 4, yV = y0 + 12;
    quieto(); alfa(1);
    tuberia([[x, yV, z], [x + 9, yV, z], [x + 9, yV, z - 1.5]], t, { r: 1.5, colores: [COLI.rojo], sep: 22, vel: 3 });
    // Cofre de cuarentena: hierro con flejes de latón, franjas de aviso y candado
    caja(x + 6, yV - 3, z - 8, 6, 6, 6.5, COLI.hierro);
    const f = caraY(x + 6, yV + 3, z - 8), g = caraX(x + 12, yV - 3, z - 8);
    for (let i = 0; i < 5; i++) lineaC(f, 0.3 + i * 1.2, 0.4, 1.1 + i * 1.2, 1.3, COLI.ambar.borde);
    for (const u of [1.2, 4.8]) { lineaC(f, u, 0, u, 6.5, COLI.laton.borde); lineaC(g, u, 0, u, 6.5, COLI.laton.borde); }
    { const [cx, cy] = f(3, 4.4); rect(cx - 1, cy - 1, 3, 3, COLI.laton.sup); aro(cx, cy - 2, 1.5, 1.5, COLI.laton.borde); }
    sube(4 * k);
    caja(x + 5.6, yV - 3.4, z - 1.5, 6.8, 6.8, 0.8, COLI.hierro);
    ribete(x + 5.6, yV - 3.4, z - 1.5, 6.8, 6.8, 0.8);
    quieto();
    if (k > 0.05) { alfa(k); const [cx, cy] = pr(x + 9, yV, z + 2 + 4 * k); fichaIso(cx, cy - 6, "cuarentena", COLI.rojo); alfa(1); }
    { const [lx, ly] = pr(x + 12, yV + 3, z - 8); nom("CUARENTENA", "QUARANTINE", lx - 6, ly + 6, "center", COLI.rojo, 0.35 + 0.65 * k); }
    valvula(x, yV, z, t);
    // Anillo de inspección con corona dentada
    const [ax, ay] = pr(x, yA, z);
    for (const dyy of [-2, 2]) {
      const [rx, ry] = pr(x, yA + dyy, z);
      elipse(rx, ry, 3, 5, COLI.laton.der);
      aro(rx, ry, 3, 5, COLI.laton.borde);
      for (let i = 0; i < 10; i++) { const a = t / 700 * (dyy > 0 ? 1 : -1) + (i * Math.PI) / 5; rect(rx + Math.round(Math.cos(a) * 3.6), ry + Math.round(Math.sin(a) * 5.6), 1, 1, COLI.laton.luz); }
    }
    const barrido = ((t / 600) % 1) * 4 - 2;
    { const [bx, by] = pr(x, yA + barrido, z); alfa(0.8); rect(bx - 2, by - 4, 1, 8, COLI.verde.borde); rect(bx + 1, by - 4, 1, 8, COLI.verde.borde); alfa(1); }
    // Brazo articulado con lupa que recorre el tramo
    {
      const vaiven = Math.sin(t / 800) * 3, [b0x, b0y] = pr(x - 3, yA + 6, z + 4), [lx, ly] = pr(x, yA + 6 + vaiven, z + 2.5);
      linea([b0x, b0y], [Math.round((b0x + lx) / 2), b0y - 4], COLI.laton.borde);
      linea([Math.round((b0x + lx) / 2), b0y - 4], [lx, ly - 3], COLI.laton.borde);
      disco(Math.round((b0x + lx) / 2), b0y - 4, 1, COLI.cobre.luz);
      alfa(0.4); disco(lx, ly, 2, COLI.cristal.luz); alfa(1);
      aro(lx, ly, 2.6, 2.6, COLI.laton.borde);
    }
    // Cabezal con luz de estado; se levanta y deja ver el contrato
    sube(6 * k);
    caja(x - 2, yA - 2.5, z + 2.5, 4, 5, 2.5, COLI.laton);
    remaches(x - 2, yA - 2.5, z + 2.5, 4, 5, 2.5, COLI.laton.luz);
    const ok = Math.floor(t / 2200) % 4 !== 3;
    { const [lx, ly] = pr(x, yA, z + 5); bombilla(lx, ly - 3, true); rect(lx - 1, ly - 3, 3, 1, ok ? COLI.verde.borde : COLI.rojo.borde); }
    quieto();
    if (k > 0.05) {
      alfa(k);
      const [cx, cy] = pr(x, yA, z + 4 + 3 * k);
      fichaIso(cx, cy, "lista", COLI.verde);
      alfa(1);
    }
    nom("CONTROL DE ESQUEMA", "SCHEMA CHECK", ax - 9, ay - 2 - 8 * k, "right", COLI.verde, 0.35 + 0.65 * k);
  }

  // Depósito de cristal de una capa del lakehouse (bronze, silver o gold): bastidor de latón, líquido que se mueve,
  // burbujas, tapa con manómetro y válvula de vapor. Al abrirse se levanta la tapa y sube su tabla Delta.
  function tanque(X, Y, e, t, liq, es, en, tablas, nom) {
    const k = suave(0, 0.5, e), W = 9, D = 9, H = 12, nivel = 7.5 + Math.sin(t / 1200 + X) * 0.6;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 3);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.5, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.5, COLI.laton.borde);
    const sal = (i) => sale(sat((e - 0.15 - i * 0.12) / 0.45));
    const pinta = (fuera) => tablas.forEach((tb, i) => {
      const f = sal(i), z = 2 + i * 1.6 + f * (H + 4 + i * 4.5);
      if ((z > H + 1) !== fuera) return;
      losa(X + 1.5, Y + 1.5, z, 6, 6, tb.pal);
      if (fuera && tb.es) { const [lx, ly] = pr(X + 7.5, Y + 4.5, z + 0.5); nom(tb.es, tb.en, lx + 7, ly, "left", tb.pal, suave(0.6, 1, f)); }
    });
    pinta(false);
    caja(X + 0.6, Y + 0.6, 1.5, W - 1.2, D - 1.2, nivel, liq, 0.6);
    const fz = caraZ(X + 0.6, Y + 0.6, 1.5 + nivel);
    for (let i = 0; i < 3; i++) { const u = ((t / 900 + i * 2.7) % (W - 1.6)) + 0.2; lineaC(fz, u, 0.3, u, D - 1.5, liq.luz, 2); }
    for (let i = 0; i < 4; i++) {
      const f = (t / 1700 + i / 4 + X / 10) % 1, [bx, by] = pr(X + 2 + i * 1.6, Y + D - 0.8, 1.5 + f * nivel);
      rect(bx, by, 1, 1, liq.luz);
    }
    caja(X, Y, 1.5, W, D, H, COLI.cristal, 1 - 0.5 * k);
    // Bastidor de latón: postes en las aristas visibles y dos aros
    for (const [px, py] of [[X, Y + D], [X + W, Y + D], [X + W, Y]]) linea(pr(px, py, 1.5), pr(px, py, 1.5 + H), COLI.laton.borde);
    for (const zz of [1.5 + H * 0.33, 1.5 + H * 0.66]) { linea(pr(X, Y + D, zz), pr(X + W, Y + D, zz), COLI.laton.izq); linea(pr(X + W, Y + D, zz), pr(X + W, Y, zz), COLI.laton.izq); }
    sube(5 * k);
    caja(X - 0.4, Y - 0.4, 1.5 + H, W + 0.8, D + 0.8, 1, COLI.hierro);
    ribete(X - 0.4, Y - 0.4, 1.5 + H, W + 0.8, D + 0.8, 1);
    remaches(X - 0.4, Y - 0.4, 1.5 + H, W + 0.8, D + 0.8, 1, COLI.laton.borde);
    cilindro(X + 4.5, Y + 4.5, 2.5 + H, 1.6, 1, COLI.cobre);
    { const [mx, my] = pr(X + 7.5, Y + 2, 2.5 + H); disco(mx, my - 2, 2, "#c9bfa3"); aro(mx, my - 2, 2.5, 2.5, COLI.laton.borde); linea([mx, my - 2], [mx + Math.round(Math.cos(t / 700 + X) * 2), my - 2 + Math.round(Math.sin(t / 700 + X))], COLI.hierro.der); }
    { const [vx, vy] = pr(X + 2, Y + 7.5, 2.5 + H); rect(vx, vy - 3, 1, 3, COLI.laton.borde); humoIso(vx, vy - 4, t, X / 7); }
    quieto();
    pinta(true);
    { const [lx, ly] = pr(X + W / 2, Y + D, 1.5 + H * 0.45); nom(es, en, lx, ly, "center", { borde: liq.luz }, 1, true); }
    return { entrada: [X + 4.5, Y + 4.5, 3.5 + H + 5 * k], lado: [X + W, Y + 4.5, 3], frente: [X + 4.5, Y + D, 3] };
  }

  // Modelo semántico como un planetario de latón: en el pedestal giran engranajes y, encima, las dimensiones dan vueltas
  // en sus órbitas alrededor de los hechos. Al abrirse las órbitas se ensanchan, los hechos suben y sale una medida DAX.
  function maqModelo(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = sale(sat((e - 0.1) / 0.5)), W = 14, D = 14, giro = t / 600;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 4);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1, COLI.laton.borde);
    caja(X, Y, 1, W, D, 5, COLI.maquina);
    remaches(X, Y, 1, W, D, 5, COLI.laton.borde);
    ribete(X, Y, 1, W, D, 5);
    const fy = caraY(X, Y + D, 1), fx = caraX(X + W, Y, 1);
    for (let i = 0; i < 3; i++) manometroC(fy, 2.6 + i * 4.4, 2.6, 1.5, t, i * 1.7);
    engranajeC(fx, 4, 2.6, 2.2, 11, giro, COLI.laton);
    engranajeC(fx, 7.9, 2.9, 1.6, 8, encaja(giro, 11, 8), COLI.cobre);
    engranajeC(fx, 10.9, 2.3, 1.2, 6, encaja(encaja(giro, 11, 8), 8, 6), COLI.laton);
    // Columna y anillos de las órbitas
    const cx = X + W / 2, cy = Y + D / 2, rad = 5.5 + 5 * q, zc = 14 + 3 * k, ang = t / 4000;
    cilindro(cx, cy, 6, 4.5, 1, COLI.laton, 0);
    cilindro(cx, cy, 7, 0.8, zc - 8.5, COLI.laton, 0);
    const orbita = (r, z, c) => { let ant = null; for (let i = 0; i <= 32; i++) { const a = (i / 32) * 2 * Math.PI, P = pr(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z); if (ant) linea(ant, P, c); ant = P; } };
    orbita(rad, zc - 1, COLI.laton.izq);
    const nodos = [];
    for (let i = 0; i < 4; i++) { const a = ang * (i % 2 ? 1.4 : 1) + (i * Math.PI) / 2; nodos.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, zc - 1]); }
    nodos.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
    const dim = (n) => {
      linea(pr(cx, cy, zc), pr(n[0], n[1], n[2] + 1), COLI.laton.borde);
      caja(n[0] - 1.2, n[1] - 1.2, n[2], 2.4, 2.4, 2.4, COLI.azul);
    };
    nodos.filter((n) => n[0] + n[1] < cx + cy).forEach(dim);
    caja(cx - 1.8, cy - 1.8, zc - 1.5, 3.6, 3.6, 3.6, COLI.ambar);
    ribete(cx - 1.8, cy - 1.8, zc - 1.5, 3.6, 3.6, 3.6);
    nodos.filter((n) => n[0] + n[1] >= cx + cy).forEach(dim);
    orbita(rad * 0.55, zc + 3, COLI.cobre.izq);
    if (q > 0.05) { alfa(q); const [mx, my] = pr(cx, cy, zc + 4 + 6 * q); fichaIso(mx, my, "fx", COLI.verde); alfa(1); nom("MEDIDAS DAX", "DAX MEASURES", mx + 7, my, "left", COLI.verde, suave(0.6, 1, q)); }
    { const [hx, hy] = pr(cx, cy, zc + 2); nom("HECHOS", "FACTS", hx + 6, hy + 2, "left", COLI.ambar, 0.35 + 0.65 * q); }
    { const [dx, dy] = pr(cx, cy + rad, zc); nom("DIMENSIONES", "DIMENSIONS", dx - 6, dy + 3, "right", COLI.azul, 0.35 + 0.65 * q); }
    { const [lx, ly] = pr(X + W + 1, Y + D + 1, 0); nom("MODELO SEMÁNTICO", "SEMANTIC MODEL", lx, ly + 6, "center", COLI.laton, 0.9); }
    return { entrada: [X, Y + D / 2, 3], salida: [X + W, Y + D / 2, 3] };
  }

  // Informe de Power BI: pantalla con marco de latón, engranajes en las esquinas y una tira de papel que sale con los
  // datos; barras y línea que se mueven. Al abrirse sus capas (barras, tendencia e indicador) se separan hacia delante.
  function maqInforme(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), W = 18, D = 3, H = 14, giro = t / 600;
    quieto(); alfa(1);
    sombra(X - 2, Y - 2, 0, W + 4, D + 6, 4);
    caja(X - 2, Y - 2, 0, W + 4, D + 6, 1.5, COLI.hierro);
    remaches(X - 2, Y - 2, 0, W + 4, D + 6, 1.5, COLI.laton.borde);
    // Tira de papel que sale de la base con marcas que avanzan
    {
      const f = caraZ(X + 2, Y + D + 1, 1.5);
      rectC(f, 0, 0, 3, 3.6, "#b9b19c");
      for (let i = 0; i < 4; i++) { const v = (((t / 400 + i * 0.9) % 3.6) + 3.6) % 3.6; lineaC(f, 0.5, v, 2.4, v, COLI.hierro.der); }
    }
    caja(X + 7, Y, 1.5, 4, D, 3, COLI.laton);
    caja(X, Y, 4.5, W, D, H, COLI.oscuro);
    remaches(X, Y, 4.5, W, D, H, COLI.laton.borde);
    const f = caraY(X, Y + D, 4.5);
    rectC(f, 0.8, 0.8, W - 1.6, H - 1.6, COLI.oscuro.der);
    marcoC(f, 0.5, 0.5, W - 1, H - 1, COLI.laton.borde);
    marcoC(f, 0.9, 0.9, W - 1.8, H - 1.8, COLI.laton.izq);
    engranajeC(f, 1.2, H - 1.2, 1.8, 9, giro, COLI.laton);
    engranajeC(f, W - 1.2, H - 1.2, 1.8, 9, -giro, COLI.laton);
    engranajeC(caraX(X + W, Y, 4.5), 1.5, 7, 1.3, 7, giro * 1.3, COLI.cobre);
    const capas = [
      ["GRÁFICO", "CHART", COLI.verde, (g) => { for (let i = 0; i < 5; i++) { const h = 2 + 3.5 * (0.5 + 0.5 * Math.sin(t / 700 + i * 1.3)); rectC(g, 1.6 + i * 1.6, 1.6, 1, h, COLI.verde.izq); } }],
      ["TENDENCIA", "TREND", COLI.azul, (g) => { let ant = null; for (let i = 0; i <= 6; i++) { const P = g(9.8 + i, 3 + 2.2 * Math.sin(t / 900 + i * 0.9) + i * 0.6); if (ant) linea(ant, P, COLI.azul.borde); ant = P; } }],
      ["KPI", "KPI", COLI.ambar, (g) => { rectC(g, 1.6, 8.6, 6, 3, COLI.ambar.der); marcoC(g, 1.6, 8.6, 6, 3, COLI.ambar.borde); rectC(g, 2.4, 9.6, 1 + 3.4 * (0.5 + 0.5 * Math.sin(t / 1300)), 0.9, COLI.ambar.borde); }],
    ];
    capas.forEach(([es, en, pal, dib], i) => {
      const q = sale(sat((e - 0.12 - i * 0.12) / 0.45)), s = q * (6 + i * 6);
      if (s < 0.3) { dib(f); return; }
      const g = caraY(X, Y + D + s, 4.5);
      alfa(0.5);
      rectC(g, 0.8, 0.8, W - 1.6, H - 1.6, COLI.oscuro.izq);
      alfa(1);
      marcoC(g, 0.8, 0.8, W - 1.6, H - 1.6, pal.borde);
      dib(g);
      const [lx, ly] = pr(X, Y + D + s, 4.5 + H - 1.5);
      nom(es, en, lx - 3, ly, "right", pal, suave(0.6, 1, q));
    });
    { const [lx, ly] = pr(X + W + 2, Y + D + 4, 0); nom("INFORME POWER BI", "POWER BI REPORT", lx - 6, ly + 6, "center", COLI.laton, 0.9); }
    return { entrada: [X + 9, Y, 3] };
  }

  // ---- CI/CD como un ferrocarril: la rama de la funcionalidad entra en la vía principal por un cambio de agujas con su
  // señal (la pull request); la prensa de integración continua estampa tests, build y revisión en cada vagón, y el
  // ascensor lo sube de desarrollo a producción. El vagón hace el viaje entero cada ocho segundos.
  function via(A, B, z) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (let d = 0.8; d < L; d += 1.6) {
      const cx = A[0] + (dx * d) / L, cy = A[1] + (dy * d) / L;
      linea(pr(cx - nx * 1.9, cy - ny * 1.9, z), pr(cx + nx * 1.9, cy + ny * 1.9, z), COLI.bronce.der);
    }
    for (const s of [-1, 1]) linea(pr(A[0] + nx * s, A[1] + ny * s, z), pr(B[0] + nx * s, B[1] + ny * s, z), COLI.plata.izq);
  }
  // Vagón de hierro con su cubo de datos encima
  function vagon(wx, wy, z, pal) {
    caja(wx - 2, wy - 1.3, z + 0.5, 4, 2.6, 1.4, COLI.hierro);
    ribete(wx - 2, wy - 1.3, z + 0.5, 4, 2.6, 1.4);
    const f = caraY(wx - 2, wy + 1.3, z);
    for (const u of [0.9, 3.1]) { circuloC(f, u, 0.5, 0.6, COLI.hierro.der); const [a, b] = f(u, 0.5); rect(a, b, 1, 1, COLI.laton.luz); }
    const [cx, cy] = pr(wx, wy, z + 1.9);
    cubito(cx - 2, cy - 3, pal);
  }
  // Recorrido del vagón: posición sobre una lista de puntos según la fracción f (0 a 1) de su longitud
  function sobreRuta(pts, f) {
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const d = sat(f) * L[L.length - 1];
    let i = 1;
    while (i < L.length - 1 && L[i] < d) i++;
    const g = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
    return [lerp(pts[i - 1][0], pts[i][0], g), lerp(pts[i - 1][1], pts[i][1], g)];
  }

  function escenaCiCd(e, t, nom) {
    const kg = suave(0, 0.5, e[0]), kp = suave(0.25, 0.8, e[0]), kl = suave(0, 0.6, e[1]), giro = t / 600;
    const f = (t % 8000) / 8000, Y = 31, ZY = 10, ZP = 24, golpes = [34, 37, 40];
    // Dónde va el vagón: rama → agujas → rampa → prensa (para bajo cada estampa) → ascensor → sube a producción
    let w = null, zc = 0, enAscensor = false;
    if (f < 0.24) {
      const ruta = [[2.5, 24.5, ZY], [7, 24.5, ZY], [15, Y, ZY], [19, Y, ZY], [30, Y, 0], [golpes[0], Y, 0]], d = suave(0, 0.24, f);
      const L = [0];
      for (let i = 1; i < ruta.length; i++) L.push(L[i - 1] + Math.hypot(ruta[i][0] - ruta[i - 1][0], ruta[i][1] - ruta[i - 1][1], ruta[i][2] - ruta[i - 1][2]));
      let i = 1;
      const dd = d * L[L.length - 1];
      while (i < L.length - 1 && L[i] < dd) i++;
      const g = (dd - L[i - 1]) / (L[i] - L[i - 1] || 1);
      w = ruta[i - 1].map((c, j) => lerp(c, ruta[i][j], g));
    } else if (f < 0.48) { const s = (f - 0.24) / 0.08, i = Math.min(2, Math.floor(s)); w = [i < 2 && s - i > 0.6 ? lerp(golpes[i], golpes[i + 1], suave(0.6, 1, s - i)) : golpes[i], Y, 0]; }
    else if (f < 0.6) w = [lerp(golpes[2], 56, suave(0.48, 0.6, f)), Y, 0];
    else { enAscensor = true; zc = f < 0.8 ? ZP * suave(0.6, 0.8, f) : f < 0.9 ? ZP : ZP * (1 - suave(0.9, 1, f)); }
    const entregado = f >= 0.8 && f < 0.9;
    const golpe = (i) => { const a = 0.24 + i * 0.08 + 0.01, s = (f - a) / 0.05; return s > 0 && s < 1 ? Math.sin(s * Math.PI) : 0; };
    const sellado = (i) => f > 0.24 + i * 0.08 + 0.035 && f < 0.9;
    const paso = f > 0.02 && f < 0.12;
    quieto(); alfa(1);

    // Patio de vías (git) sobre caballetes de latón con cruces
    sombra(0, 21, -1.2, 19, 14, 6);
    for (const [px, py] of [[0.6, 21.6], [18.4, 21.6], [0.6, 34.4], [18.4, 34.4]]) caja(px - 0.5, py - 0.5, -1.2, 1, 1, ZY + 0.2, COLI.laton);
    linea(pr(0.6, 34.9, 0), pr(18.4, 34.9, ZY - 1.5), COLI.laton.izq);
    linea(pr(0.6, 34.9, ZY - 1.5), pr(18.4, 34.9, 0), COLI.laton.izq);
    linea(pr(18.9, 21.6, 0), pr(18.9, 34.4, ZY - 1.5), COLI.laton.izq);
    linea(pr(18.9, 21.6, ZY - 1.5), pr(18.9, 34.4, 0), COLI.laton.izq);
    caja(0, 21, ZY - 1, 19, 14, 1, COLI.hierro);
    remaches(0, 21, ZY - 1, 19, 14, 1, COLI.laton.borde);
    // Rampa de bajada sobre postes de latón (un puente de caballetes) y terraplén de la vía principal
    for (let x = 21.5; x < 30; x += 2.7) {
      const z = ZY * (30 - x) / 11 - 0.6;
      for (const yy of [Y - 2.8, Y + 2.8]) linea(pr(x, yy, -1.2), pr(x, yy, z), yy > Y ? COLI.laton.borde : COLI.laton.izq);
    }
    poligono([pr(19, Y - 3, ZY), pr(30, Y - 3, 0), pr(30, Y + 3, 0), pr(19, Y + 3, ZY)], COLI.hierro.sup);
    poligono([pr(19, Y + 3, ZY), pr(30, Y + 3, 0), pr(30, Y + 3, -0.8), pr(19, Y + 3, ZY - 0.8)], COLI.hierro.izq);
    linea(pr(19, Y + 3, ZY), pr(30, Y + 3, 0), COLI.hierro.borde);
    caja(30, Y - 3.5, -1.2, 22, 7, 1.2, COLI.hierro);
    remaches(30, Y - 3.5, -1.2, 22, 7, 1.2, COLI.laton.borde);
    // Prensa de CI: cuerpo de atrás con volante, correa, engranajes y manómetro
    caja(30.5, 21.5, -1.2, 13, 6, 1.2, COLI.hierro);
    caja(31, 22, 0, 12, 5.5, 14, COLI.maquina);
    remaches(31, 22, 0, 12, 5.5, 14, COLI.laton.borde);
    ribete(31, 22, 0, 12, 5.5, 14);
    {
      const fy = caraY(31, 27.5, 0), fx = caraX(43, 22, 0);
      volanteC(fy, 3.4, 9.4, 2.9, giro, COLI.laton);
      engranajeC(fy, 8.8, 11.2, 1.5, 8, -giro * 1.8, COLI.cobre);
      correaC(fy, 3.4, 9.4, 0.8, 8.8, 11.2, 0.6, t, COLI.hierro);
      manometroC(fy, 9, 7, 1.4, t, 1);
      engranajeC(fx, 2.8, 10.4, 1.8, 9, giro, COLI.laton);
      engranajeC(fx, 2.6, 6.4, 1.3, 7, encaja(giro, 9, 7), COLI.cobre);
      const fz = caraZ(31, 22, 14);
      engranajeC(fz, 3.2, 2.8, 2, 10, giro, COLI.laton);
      engranajeC(fz, 6.9, 2.8, 1.5, 8, encaja(giro, 10, 8), COLI.cobre);
      engranajeC(fz, 9.8, 2.8, 1.2, 6, encaja(encaja(giro, 10, 8), 8, 6), COLI.laton);
    }
    // Ascensor: base, poste trasero y contrapeso
    caja(51, 26, -1.2, 10, 10, 1.2, COLI.hierro);
    remaches(51, 26, -1.2, 10, 10, 1.2, COLI.laton.borde);
    linea(pr(52, 27, 0), pr(52, 27, ZP), COLI.laton.borde);
    caja(52.3, 27.3, ZP - zc + 0.5, 1.6, 1.6, 2.6, COLI.laton);

    // Vías: rama de la funcionalidad, cambio de agujas, rampa y principal
    via([2.5, 24.5], [7, 24.5], ZY);
    via([7, 24.5], [15, Y], ZY);
    via([1, Y], [19, Y], ZY);
    {
      for (let d = 0.8; d < 11; d += 1.6) { const x = 19 + d, z = ZY * (1 - d / 11); linea(pr(x, Y - 1.9, z), pr(x, Y + 1.9, z), COLI.bronce.der); }
      for (const s of [-1, 1]) linea(pr(19, Y + s, ZY), pr(30, Y + s, 0), COLI.plata.izq);
    }
    via([30, Y], [53, Y], 0);
    caja(1.6, 23.2, ZY, 1.2, 2.6, 1.2, COLI.hierro); // tope
    rectC(caraY(1.6, 25.8, ZY), 0.2, 0.3, 0.8, 0.6, COLI.rojo.borde);
    if (w) vagon(w[0], w[1], w[2], COLI.verde);

    // Señal de la pull request: el brazo se levanta y la luz se pone verde cuando el vagón puede pasar
    {
      const [sx, sy] = pr(15.6, 34.3, ZY), ang = paso ? -0.75 : 0;
      rect(sx, sy - 15, 1, 15, COLI.hierro.luz);
      rect(sx - 1, sy - 1, 3, 1, COLI.hierro.borde);
      linea([sx, sy - 13], [sx + Math.round(Math.cos(ang) * 6), sy - 13 + Math.round(Math.sin(ang) * 6)], COLI.rojo.borde);
      disco(sx, sy - 16, 1, paso ? COLI.verde.borde : COLI.rojo.borde);
      // Caseta de las agujas: su palanca se mueve con la señal; al abrirse se levanta la tapa y se ven los engranajes
      caja(7.5, 31.6, ZY, 4, 2.8, 2.8, COLI.maquina);
      ribete(7.5, 31.6, ZY, 4, 2.8, 2.8);
      engranajeC(caraZ(7.5, 31.6, ZY + 2.8), 1.3, 1.4, 1, 6, giro * 2, COLI.laton);
      engranajeC(caraZ(7.5, 31.6, ZY + 2.8), 2.8, 1.4, 0.7, 5, encaja(giro * 2, 6, 5), COLI.cobre);
      sube(4 * kg);
      caja(7.3, 31.4, ZY + 2.8, 4.4, 3.2, 0.6, COLI.hierro);
      quieto();
      const [lx, ly] = pr(9.5, 34.4, ZY + 1.4);
      linea([lx, ly], [lx + (paso ? 3 : -3), ly - 6], COLI.laton.borde);
      disco(lx + (paso ? 3 : -3), ly - 6, 1, COLI.rojo.borde);
      const [px, py] = pr(9.5, 35, 0);
      nom("PULL REQUEST", "PULL REQUEST", px, py + 2, "center", COLI.verde, 0.35 + 0.65 * kg, true);
      const [fx2, fy2] = pr(4.5, 24.5, ZY);
      nom("RAMA FEATURE", "FEATURE BRANCH", fx2 + 2, fy2 - 8, "center", COLI.azul, 0.35 + 0.65 * kg);
    }

    // Estampas de la prensa: bajan sobre el vagón una tras otra y su luz se pone verde
    const nombres = [["TESTS", "TESTS"], ["BUILD", "BUILD"], ["REVISIÓN", "REVIEW"]];
    golpes.forEach((gx, i) => {
      const zh = 8.5 - 4.9 * golpe(i), arriba = 14 + 7 * kp, [rx, ry] = pr(gx, Y, zh + 1.8), [, ty] = pr(gx, Y, arriba);
      rect(rx, ty, 1, ry - ty, COLI.hierro.luz);
      caja(gx - 1.4, Y - 1.4, zh, 2.8, 2.8, 1.8, COLI.laton);
      ribete(gx - 1.4, Y - 1.4, zh, 2.8, 2.8, 1.8);
      rectC(caraY(gx - 1.4, Y + 1.4, zh), 0.4, 0, 2, 0.5, sellado(i) ? COLI.verde.borde : COLI.rojo.izq);
      if (golpe(i) > 0.8) { const [cx, cy] = pr(gx, Y, 3.4); chispas(cx, cy, t, 2, COLI.verde); }
      const [lx, ly] = pr(gx, Y + 3.5, 0);
      if (kp > 0.05) guia([lx - 1, ly + 3 + i * 7], pr(gx, Y + 1.4, 0), COLI.verde, kp);
      nom(nombres[i][0], nombres[i][1], lx - 3, ly + 4 + i * 7, "right", sellado(i) ? COLI.verde : COLI.plata, 0.35 + 0.65 * kp);
    });
    // Columnas delanteras y viga con las luces; la viga se levanta al abrirse y deja ver el tren de engranajes
    for (const cx of [31, 42.6]) caja(cx, 33.4, 0, 1.2, 1.2, 14, COLI.laton);
    sube(7 * kp);
    caja(31, 22, 14, 12.8, 12.8, 2.6, COLI.maquina);
    remaches(31, 22, 14, 12.8, 12.8, 2.6, COLI.laton.borde);
    ribete(31, 22, 14, 12.8, 12.8, 2.6);
    golpes.forEach((gx, i) => { const [bx, by] = pr(gx, 34.8, 15.3); bombilla(bx, by + 1, sellado(i)); });
    caldera(34, 25, 16.6, 1.8, 3, t, 0.4);
    piston(39, 25.5, 16.6, 2.2, t, 0);
    piston(41.4, 25.5, 16.6, 2.2, t, Math.PI);
    quieto();
    { const [lx, ly] = pr(golpes[0], Y + 3.5, 0); nom("INTEGRACIÓN CONTINUA", "CONTINUOUS INTEGRATION", lx - 3, ly + 31, "right", COLI.laton, 0.9); }

    // Ascensor: la jaula sube el vagón por un hueco de cristal hasta la caseta de producción
    {
      const [ax, ay] = pr(56, Y, zc + 0.6);
      caja(53, 28.2, zc, 6, 5.6, 0.6, COLI.hierro);
      if (enAscensor) vagon(56, Y, zc + 0.6, COLI.verde);
      for (const [px, py] of [[53, 33.8], [59, 33.8], [59, 28.2]]) linea(pr(px, py, zc + 0.6), pr(px, py, zc + 5), COLI.laton.izq);
      linea(pr(53, 33.8, zc + 5), pr(59, 33.8, zc + 5), COLI.laton.izq);
      linea(pr(59, 33.8, zc + 5), pr(59, 28.2, zc + 5), COLI.laton.izq);
      const [, ty] = pr(56, Y, ZP + 6);
      rect(ax, ty, 1, Math.max(0, ay - ty - 10), COLI.hierro.borde);
      caja(52, 27, 0, 8, 8, ZP, COLI.cristal, 1 - 0.7 * kl);
      for (const [px, py] of [[60, 27], [60, 35], [52, 35]]) linea(pr(px, py, 0), pr(px, py, ZP), COLI.laton.borde);
      for (const zz of [8, 16]) { linea(pr(52, 35, zz), pr(60, 35, zz), COLI.laton.izq); linea(pr(60, 35, zz), pr(60, 27, zz), COLI.laton.izq); }
      // Caseta de producción: se levanta y deja ver el suelo de PRO
      caja(51.5, 26.5, ZP, 9, 9, 0.8, COLI.hierro);
      remaches(51.5, 26.5, ZP, 9, 9, 0.8, COLI.laton.borde);
      sube(8 * kl);
      caja(51.5, 26.5, ZP + 0.8, 9, 9, 5.5, COLI.maquina, 1 - 0.5 * kl);
      ribete(51.5, 26.5, ZP + 0.8, 9, 9, 5.5);
      remaches(51.5, 26.5, ZP + 0.8, 9, 9, 5.5, COLI.laton.borde);
      {
        const fy = caraY(51.5, 35.5, ZP + 0.8);
        rectC(fy, 1.2, 1.2, 4.4, 3.2, COLI.oscuro.der);
        marcoC(fy, 1.2, 1.2, 4.4, 3.2, COLI.laton.izq);
        const [bx, by] = fy(7.3, 3.6);
        bombilla(bx, by, entregado);
      }
      volanteC(caraY(51.5, 31, ZP + 6.3), 4.5, 2.6, 2.4, -t / 260, COLI.laton);
      quieto();
      const [dx, dy] = pr(56, 35, 4), [px2, py2] = pr(56, 35.5, ZP + 2 + 8 * kl);
      nom("DEV", "DEV", dx, dy, "center", COLI.azul, 0.35 + 0.65 * kl, true);
      nom("PRO", "PROD", px2, py2, "center", entregado ? COLI.verde : COLI.ambar, 0.35 + 0.65 * kl, true);
      const [nx, ny] = pr(61, 36, -1.2);
      nom("DESPLIEGUE", "DEPLOYMENT", nx - 10, ny + 7, "center", COLI.laton, 0.9);
    }
  }

  // Modelo en estrella como un regulador de Watt: los hechos son el collar que sube por el eje y las cuatro dimensiones
  // son las bolas que giran colgadas de sus brazos. Al abrirse gira más deprisa, las bolas se separan y el collar sube.
  function maqEstrella(Xg, Yg, e, t, nom) {
    const k = suave(0, 0.6, e), giro = t / 600, L = 11, th = 0.32 + 0.8 * k + 0.04 * Math.sin(t / 300), piv = 24.5;
    quieto(); alfa(1);
    sombra(Xg - 6, Yg - 6, 0, 12, 12, 4);
    caja(Xg - 6, Yg - 6, 0, 12, 12, 1.2, COLI.hierro);
    remaches(Xg - 6, Yg - 6, 0, 12, 12, 1.2, COLI.laton.borde);
    caja(Xg - 5, Yg - 5, 1.2, 10, 10, 5, COLI.maquina);
    remaches(Xg - 5, Yg - 5, 1.2, 10, 10, 5, COLI.laton.borde);
    ribete(Xg - 5, Yg - 5, 1.2, 10, 10, 5);
    {
      const fy = caraY(Xg - 5, Yg + 5, 1.2), fx = caraX(Xg + 5, Yg - 5, 1.2);
      engranajeC(fy, 2.6, 2.6, 1.8, 9, giro, COLI.laton);
      engranajeC(fy, 5.7, 2.4, 1.3, 7, encaja(giro, 9, 7), COLI.cobre);
      manometroC(fy, 8.4, 2.6, 1.1, t, 0.5);
      volanteC(fx, 3.4, 2.5, 2.1, giro * 1.5, COLI.laton);
      engranajeC(fx, 7.6, 3, 1.2, 6, -giro * 2.6, COLI.cobre);
      correaC(fx, 3.4, 2.5, 0.7, 7.6, 3, 0.6, t, COLI.hierro);
      // Engranajes cónicos que mueven el eje, sobre la tapa
      engranajeC(caraZ(Xg - 5, Yg - 5, 6.2), 5, 5, 2.8, 12, giro, COLI.laton);
    }
    cilindro(Xg, Yg, 6.2, 1.6, 1.6, COLI.cobre, 1);
    piston(Xg + 3.6, Yg - 3.4, 6.2, 2.2, t, 0);
    // Eje con su remate
    { const [ex, ey] = pr(Xg, Yg, 7.8), [, ty] = pr(Xg, Yg, piv); rect(ex, ty, 1, ey - ty, COLI.laton.luz); disco(ex, ty - 1, 1, COLI.laton.borde); rect(ex, ty - 4, 1, 3, COLI.laton.borde); }
    const zc = piv - L * Math.cos(th), ang = t / 2600, r = L * Math.sin(th);
    const dims = [["FECHA", "DATE"], ["PRODUCTO", "PRODUCT"], ["ZONA", "REGION"], ["CANAL", "CHANNEL"]].map((n, i) => {
      const a = ang + (i * Math.PI) / 2;
      return { n, x: Xg + Math.cos(a) * r, y: Yg + Math.sin(a) * r, z: piv - L * Math.cos(th) * 0.5 - L * 0.5 * Math.cos(th) };
    });
    dims.forEach((d) => { d.z = piv - L * Math.cos(th); });
    const brazo = (d) => {
      linea(pr(Xg, Yg, piv), pr(d.x, d.y, d.z + 1.3), COLI.laton.borde);
      linea(pr(Xg, Yg, zc - 1.5), pr((Xg + d.x) / 2, (Yg + d.y) / 2, (piv + d.z) / 2), COLI.laton.izq);
      caja(d.x - 1.5, d.y - 1.5, d.z, 3, 3, 3, COLI.azul);
      ribete(d.x - 1.5, d.y - 1.5, d.z, 3, 3, 3);
    };
    const atras = dims.filter((d) => d.x + d.y < Xg + Yg).sort((a, b) => a.x + a.y - (b.x + b.y));
    const delante = dims.filter((d) => d.x + d.y >= Xg + Yg).sort((a, b) => a.x + a.y - (b.x + b.y));
    atras.forEach(brazo);
    // Collar de los hechos: sube por el eje cuando el regulador gira más deprisa
    caja(Xg - 2, Yg - 2, zc - 3, 4, 4, 3, COLI.ambar);
    ribete(Xg - 2, Yg - 2, zc - 3, 4, 4, 3);
    delante.forEach(brazo);
    const [cx] = pr(Xg, Yg, 0);
    dims.forEach((d) => {
      const [bx, by] = pr(d.x, d.y, d.z + 1.5), izq = bx < cx;
      nom(d.n[0], d.n[1], bx + (izq ? -7 : 7), by, izq ? "right" : "left", COLI.azul, suave(0.35, 1, k));
    });
    { const [hx, hy] = pr(Xg, Yg, zc - 3); nom("HECHOS", "FACTS", hx, hy + 6, "center", COLI.ambar, 0.35 + 0.65 * k, true); }
    { const [lx, ly] = pr(Xg - 6, Yg + 6, 0); nom("MODELO EN ESTRELLA", "STAR SCHEMA", lx - 3, ly - 2, "right", COLI.laton, 0.9); }
  }

  // Caja de herramientas de bandejas en voladizo: al abrirse se levanta la tapa y las bandejas suben sobre brazos de
  // latón, cada una a un lado, con sus herramientas (las tecnologías) dentro. La manivela gira mientras se abre.
  function cofreHerramientas(X, Y, e, t, nom, c) {
    const W = c.W || 18, D = c.D || 11, H = c.H || 8, n = c.bandejas.length, gap = 9.5, giro = t / 600;
    const ks = (i) => sale(sat((e - 0.06 - i * 0.12) / 0.5)), kt = suave(0, 0.35, e);
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 5);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, D, H, c.cuerpo);
    remaches(X, Y, 1.2, W, D, H, COLI.laton.borde);
    ribete(X, Y, 1.2, W, D, H);
    const fy = caraY(X, Y + D, 1.2), fx = caraX(X + W, Y, 1.2);
    // Frente: flejes de latón, cerradura y asas
    for (const u of [2.2, W - 2.2]) lineaC(fy, u, 0, u, H, COLI.laton.izq);
    rectC(fy, W / 2 - 1.2, H - 3.2, 2.4, 2.4, COLI.laton.der);
    marcoC(fy, W / 2 - 1.2, H - 3.2, 2.4, 2.4, COLI.laton.borde);
    { const [a, b] = fy(W / 2, H - 2.2); rect(a, b, 1, 1, COLI.oscuro.der); }
    // Lado: manivela que gira al abrir, engranajes y manómetro
    const vuelta = giro * 0.3 + e * 9;
    volanteC(fx, D / 2, H / 2, Math.min(3.2, H / 2 - 0.6), vuelta, COLI.laton);
    engranajeC(fx, D - 1.6, H - 1.8, 1.2, 7, -vuelta * 2.4, COLI.cobre);
    if (c.lado) c.lado(fx, fy, t, e);
    // Bandejas: de la de abajo a la de arriba
    let prev = { xl: X + 0.5, z: H + 1.2 };
    c.bandejas.forEach((items, i) => {
      const k = ks(i), lado = i % 2 ? 1 : -1, dx = lado * (2 + i * 1.5) * k, z = H + 1.2 - (n - i) * 2.5 + kt * 2.5 + (i + 1) * gap * k, x = X + 0.5 + dx, y = Y + 0.5;
      if (e < 0.02) return;
      // Columnas telescópicas de detrás que la levantan
      for (const u of [1.2, W - 2.2]) { const [a, b] = pr(x + u, y + 1.2, prev.z), [, c2] = pr(x + u, y + 1.2, z); rect(a, c2, 1, b - c2, COLI.hierro.luz); rect(a - 1, c2 + 1, 3, 1, COLI.laton.borde); }
      caja(x, y, z, W - 1, D - 1, 2.5, COLI.hierro);
      rectC(caraZ(x, y, z + 2.5), 0.7, 0.7, W - 2.4, D - 2.4, COLI.oscuro.der);
      marcoC(caraZ(x, y, z + 2.5), 0.7, 0.7, W - 2.4, D - 2.4, COLI.hierro.der);
      ribete(x, y, z, W - 1, D - 1, 2.5);
      { const [a, b] = pr(x + (W - 1) / 2, y + D - 1, z + 1.6); rect(a - 2, b, 5, 1, COLI.laton.luz); }
      prev = { xl: x, z: z + 2.5 };
      const pos = items.length === 1 ? [0.5] : [0.28, 0.72];
      items.forEach((it, j) => {
        const [ix, iy] = pr(x + (W - 1) * pos[j], y + (D - 1) / 2, z + 2.5);
        fichaIso(ix, iy - 4, it[0], c.pal);
        const aLado = items.length === 1 ? 1 : j ? 1 : -1;
        const [lx, ly] = aLado < 0 ? pr(x, y + D - 1, z + 1.2) : pr(x + W - 1, y, z + 1.2);
        nom(it[1], it[2], lx + aLado * 4, ly, aLado < 0 ? "right" : "left", c.pal, suave(0.5, 1, k));
      });
    });
    // Tapa: se levanta por encima de todas las bandejas
    sube(((n + 1) * gap + 1) * ks(n - 1) + 3 * kt);
    mueve(I.dx + 6 * ks(n - 1), I.dy - 3 * ks(n - 1));
    caja(X - 0.3, Y - 0.3, H + 1.2, W + 0.6, D + 0.6, 1.2, c.cuerpo);
    ribete(X - 0.3, Y - 0.3, H + 1.2, W + 0.6, D + 0.6, 1.2);
    remaches(X - 0.3, Y - 0.3, H + 1.2, W + 0.6, D + 0.6, 1.2, COLI.laton.borde);
    { const fz = caraZ(X, Y, H + 2.4); lineaC(fz, W / 2 - 3, D / 2, W / 2 + 3, D / 2, COLI.laton.borde); lineaC(fz, W / 2 - 3, D / 2 - 0.6, W / 2 - 3, D / 2, COLI.laton.borde); lineaC(fz, W / 2 + 3, D / 2 - 0.6, W / 2 + 3, D / 2, COLI.laton.borde); }
    if (c.tapa) c.tapa(X, Y, H + 2.4, t);
    quieto();
    const [nx, ny] = pr(X + W + 1, Y + D + 1, 0);
    nom(c.nombre[0], c.nombre[1], nx, ny + 7, "center", COLI.laton, 0.9);
    return { lado: [X + W, Y + D / 2, 3] };
  }

  // Cilindro tumbado a lo largo de x (una caldera de locomotora): discos de atrás adelante, brillo a lo largo y tapa
  function cilindroX(x, y, z, r, L, pal, aros) {
    for (let u = 0; u <= L; u += 0.5) circuloC(caraX(x + u, y, z), 0, 0, r, pal.izq);
    const largo = (a, c, salto) => linea(pr(x, y + Math.cos(a) * r, z + Math.sin(a) * r), pr(x + L, y + Math.cos(a) * r, z + Math.sin(a) * r), c, salto);
    largo(Math.PI * 0.62, pal.sup); largo(Math.PI * 0.5, pal.sup); largo(Math.PI * 0.4, pal.sup); largo(Math.PI * 0.3, pal.luz, 2);
    largo(-Math.PI * 0.15, pal.der); largo(-Math.PI * 0.3, pal.der);
    for (let k = 1; k <= (aros || 0); k++) {
      const u = (L * k) / ((aros || 0) + 1), f = caraX(x + u, y, z);
      for (let a = -Math.PI / 4; a < (3 * Math.PI) / 4; a += 0.15) { const [px, py] = f(Math.cos(a) * r, Math.sin(a) * r); rect(px, py, 1, 1, pal.borde); }
    }
    const tapa = caraX(x + L, y, z);
    circuloC(tapa, 0, 0, r, pal.sup);
    aroC(tapa, 0, 0, r, pal.borde);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, [px, py] = tapa(Math.cos(a) * (r - 0.7), Math.sin(a) * (r - 0.7)); rect(px, py, 1, 1, pal.luz); }
  }

  // Programación: torre de reloj con péndulo, campana y una cadena de dependencias (tres luces que se encienden en
  // orden). Al abrirse se levanta el tejado con la campana y la esfera sale hacia delante y deja ver los engranajes.
  function torreReloj(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), W = 7, H = 15, giro = t / 600, dia = (t / 6000) % 1, paso = Math.floor(t / 700) % 4;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, W + 2, 3);
    caja(X - 1, Y - 1, 0, W + 2, W + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, W + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, W, H, COLI.maquina);
    remaches(X, Y, 1.2, W, W, H, COLI.laton.borde);
    ribete(X, Y, 1.2, W, W, H);
    const fy = caraY(X, Y + W, 1.2), fx = caraX(X + W, Y, 1.2);
    // Ventana del péndulo
    rectC(fy, 1.6, 1, 3.8, 6, COLI.oscuro.der);
    marcoC(fy, 1.6, 1, 3.8, 6, COLI.laton.izq);
    { const a = Math.sin(t / 420) * 0.5, [px, py] = fy(3.5, 6.6), [qx, qy] = fy(3.5 + Math.sin(a) * 4, 6.6 - Math.cos(a) * 4); linea([px, py], [qx, qy], COLI.laton.borde); disco(qx, qy, 1, COLI.laton.luz); }
    // Engranajes detrás de la esfera (se ven cuando sale)
    engranajeC(fy, 2.4, 10.8, 1.6, 9, giro, COLI.laton);
    engranajeC(fy, 5, 11.6, 1.3, 7, encaja(giro, 9, 7), COLI.cobre);
    engranajeC(fy, 4, 9.2, 1, 6, encaja(encaja(giro, 9, 7), 7, 6), COLI.laton);
    // Esfera: un día por vuelta de la aguja corta
    const s = 4 * sale(k), fe = caraY(X, Y + W + s, 1.2), cu = 3.5, cv = 10.6;
    if (s > 0.3) guia(fy(cu, cv), fe(cu, cv), COLI.laton, k);
    circuloC(fe, cu, cv, 2.9, COLI.laton.izq);
    circuloC(fe, cu, cv, 2.5, "#c9bfa3");
    aroC(fe, cu, cv, 2.9, COLI.laton.borde);
    for (let i = 0; i < 12; i++) radioC(fe, cu + Math.cos((i * Math.PI) / 6) * 2.1, cv + Math.sin((i * Math.PI) / 6) * 2.1, 0.3, (i * Math.PI) / 6, COLI.hierro.der);
    radioC(fe, cu, cv, 2.1, Math.PI / 2 - dia * 2 * Math.PI * 12, COLI.hierro.der);
    radioC(fe, cu, cv, 1.4, Math.PI / 2 - dia * 2 * Math.PI, COLI.rojo.izq);
    { const [lx, ly] = fe(0, cv); nom("DIARIO", "DAILY", lx - 4, ly, "right", COLI.ambar, 0.35 + 0.65 * k); }
    // Cadena de dependencias en el lado: A → B → C, cada luz espera a la anterior
    for (let i = 0; i < 3; i++) {
      const v = 12 - i * 4.2, [bx, by] = fx(3.5, v);
      if (i < 2) { const [cx, cy] = fx(3.5, v - 4.2); linea([bx, by + 2], [cx, cy - 2], i < paso ? COLI.verde.borde : COLI.hierro.borde); }
      bombilla(bx, by - 1, i < paso);
    }
    { const [lx, ly] = fx(W, 8); nom("DEPENDENCIAS", "DEPENDENCIES", lx + 4, ly, "left", COLI.verde, 0.35 + 0.65 * k); }
    // Tejado a cuatro aguas con la campana; se levanta
    sube(7 * k);
    const zt = 1.2 + H, A = pr(X - 0.6, Y - 0.6, zt), B = pr(X + W + 0.6, Y - 0.6, zt), C = pr(X + W + 0.6, Y + W + 0.6, zt), D = pr(X - 0.6, Y + W + 0.6, zt), P = pr(X + W / 2, Y + W / 2, zt + 6);
    poligono([D, C, P], COLI.cobre.izq);
    poligono([C, B, P], COLI.cobre.der);
    for (const Q of [B, C, D]) linea(Q, P, COLI.cobre.borde);
    linea(D, C, COLI.cobre.borde); linea(C, B, COLI.cobre.borde);
    { const toque = Math.floor(t / 6000) !== Math.floor((t - 400) / 6000), [bx, by] = P; rect(bx, by - 4, 1, 4, COLI.laton.borde); disco(bx + (toque ? Math.round(Math.sin(t / 40)) : 0), by - 6, 2, COLI.laton.sup); rect(bx - 1, by - 7, 1, 1, COLI.laton.luz); }
    quieto();
    { const [lx, ly] = pr(X - 1, Y + W + 1, 0); nom("PROGRAMACIÓN", "SCHEDULE", lx - 3, ly + 2, "right", COLI.laton, 0.9); }
    return { salida: [X + W / 2, Y + W / 2, 0] };
  }

  // Notebook optimizado como una locomotora de vapor: la caldera es la sesión de Spark (una para todo), la campana de
  // cristal guarda la caché y por delante salen a la vez tres cajones (tablas materializadas en paralelo). Al abrirse
  // la caldera sube con sus pistones, la campana se levanta y los tres cajones salen juntos.
  function maqSpark(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = sale(sat((e - 0.15) / 0.5)), W = 22, D = 13, H = 10, giro = t / 500, latido = Math.floor(t / 1600) % 2;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 5);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, D, H, COLI.maquina, 1 - 0.3 * k);
    const fy = caraY(X, Y + D, 1.2), fx = caraX(X + W, Y, 1.2);
    // Frente: hogar con fuego y bobina de chispas (Spark), y los tres huecos de los cajones con sus luces
    rectC(fy, 0.8, 0.8, 6.4, 6.4, COLI.hierro.der);
    marcoC(fy, 0.8, 0.8, 6.4, 6.4, COLI.laton.borde);
    { const fuego = (i) => 1.2 + 1.4 * (0.5 + 0.5 * Math.sin(t / 110 + i * 1.7)); for (let i = 0; i < 4; i++) rectC(fy, 1.6 + i * 1.3, 1.4, 1, fuego(i), i % 2 ? COLI.ambar.borde : COLI.rojo.borde); }
    for (let i = 0; i < 3; i++) lineaC(fy, 1.4, 4.6 + i * 0.7, 6.6, 4.6 + i * 0.7, COLI.hierro.izq);
    { const [cx, cy] = fy(4, 8.4); chispas(cx, cy, t, 2, COLI.azul); }
    for (let i = 0; i < 3; i++) {
      rectC(fy, 9, 0.8 + i * 3, 11.6, 2.4, COLI.oscuro.der);
      marcoC(fy, 9, 0.8 + i * 3, 11.6, 2.4, COLI.laton.izq);
      const [bx, by] = fy(21, 2 + i * 3);
      rect(bx, by, 1, 1, latido ? COLI.verde.borde : COLI.oscuro.borde);
    }
    // Lado: biela y volante movidos por los pistones
    volanteC(fx, 6.5, 5.2, 4, giro, COLI.laton);
    { const [ax, ay] = fx(6.5 + Math.cos(giro) * 2.6, 5.2 + Math.sin(giro) * 2.6), [bx, by] = fx(12, 8.6); linea([ax, ay], [bx, by], COLI.hierro.luz); }
    engranajeC(fx, 11, 2.4, 1.4, 8, -giro * 1.4, COLI.cobre);
    remaches(X, Y, 1.2, W, D, H, COLI.laton.borde);
    ribete(X, Y, 1.2, W, D, H);
    // Cajones: salen los tres a la vez
    const nombres = [["TABLA 1", "TABLE 1"], ["TABLA 2", "TABLE 2"], ["TABLA 3", "TABLE 3"]], cols = [COLI.verde, COLI.azul, COLI.ambar];
    for (let i = 2; i >= 0; i--) {
      const sl = 9 * q, z0 = 1.2 + 0.8 + i * 3 + i * 3.5 * q, y0 = Y + D - 9 + sl;
      if (sl > 0.3) {
        caja(X + 9, y0, z0, 11.6, 9, 2.4, COLI.hierro);
        const fz = caraZ(X + 9, y0, z0 + 2.4);
        rectC(fz, 0.6, 0.6, 10.4, 7.8, COLI.oscuro.der);
        losa(X + 10.5, y0 + 1.5, z0 + 2.4, 4.5, 4.5, cols[i]);
        const [ix, iy] = pr(X + 17.5, y0 + 4.5, z0 + 2.4);
        fichaIso(ix, iy - 4, "tabla", cols[i]);
        const [lx, ly] = pr(X + 9, Y + D + sl, z0 + 1.2);
        nom(nombres[i][0], nombres[i][1], lx - 3, ly, "right", cols[i], suave(0.5, 1, q));
      }
      const fc = caraY(X + 9, Y + D + sl, z0);
      rectC(fc, 0, 0, 11.6, 2.4, COLI.hierro.izq);
      marcoC(fc, 0, 0, 11.6, 2.4, COLI.laton.izq);
      lineaC(fc, 4.4, 1.2, 7.2, 1.2, COLI.laton.luz);
    }
    // Encima: la caldera tumbada con su cúpula, chimenea y tres pistones (uno por tabla); sube al abrirse
    sube(6 * k);
    caja(X + 1, Y + 2, 11.2, 2, 9, 1, COLI.hierro);
    caja(X + 13, Y + 2, 11.2, 2, 9, 1, COLI.hierro);
    cilindroX(X + 0.5, Y + 6.5, 16, 4.2, 15, COLI.cobre, 3);
    cilindro(X + 6, Y + 6.5, 20, 1.6, 1.6, COLI.laton, 0);
    cilindro(X + 2.5, Y + 6.5, 20, 1.3, 5, COLI.hierro, 2);
    { const [hx, hy] = pr(X + 2.5, Y + 6.5, 25); rect(hx - 3, hy - 1, 7, 2, COLI.laton.borde); humoIso(hx, hy - 3, t, 0.2); humoIso(hx + 1, hy - 4, t + 1100, 0.7); }
    for (let i = 0; i < 3; i++) piston(X + 18 + (i % 2) * 1.6, Y + 2.5 + i * 3.6, 11.2, 2.4, t, i * 0.4);
    { const [lx, ly] = pr(X + 8, Y + 10.7, 16); nom("SESIÓN SPARK", "SPARK SESSION", lx, ly, "center", COLI.cobre, 0.35 + 0.65 * k, true); }
    // Campana de cristal de la caché: los mismos datos dan vueltas y los tres pistones beben de ella
    sube(6 * k + 9 * q);
    {
      const cx = X + 19.5, cy = Y + 10.2, zc = 11.2;
      cilindro(cx, cy, zc, 2.4, 0.8, COLI.laton, 0);
      for (let i = 0; i < 3; i++) { const a = t / 700 + (i * 2 * Math.PI) / 3, [px, py] = pr(cx + Math.cos(a) * 1.2, cy + Math.sin(a) * 1.2, zc + 2.4); cubito(px - 2, py - 2, cols[i]); }
      const [bx, by] = pr(cx, cy, zc + 0.8), top = by - 10;
      alfa(0.25); rect(bx - 4, top, 9, by - top, COLI.cristal.luz); alfa(1);
      rect(bx - 5, top, 1, by - top, COLI.cristal.borde); rect(bx + 5, top, 1, by - top, COLI.cristal.borde);
      elipse(bx, top, 5, 2, "rgba(214,233,255,.25)"); aro(bx, top, 5, 2, COLI.cristal.borde);
      rect(bx, top - 3, 1, 2, COLI.laton.borde); disco(bx, top - 4, 1, COLI.laton.luz);
      nom("CACHÉ", "CACHE", bx + 7, top + 3, "left", COLI.azul, 0.35 + 0.65 * k);
    }
    quieto();
    { const [nx, ny] = pr(X + W + 1, Y - 1, 0); nom("NOTEBOOK", "NOTEBOOK", nx + 2, ny + 4, "left", COLI.laton, 0.9); }
  }

  // Campana de cristal sobre una base de latón (lo de dentro lo pinta quien la llama, antes)
  function campanaCristal(x, y, z, r, h) {
    const [bx, by] = pr(x, y, z), top = by - 2 * h, a = 2 * r;
    alfa(0.22); rect(bx - a + 1, top, 2 * a - 1, by - top, COLI.cristal.luz); alfa(1);
    rect(bx - a, top, 1, by - top, COLI.cristal.borde); rect(bx + a - 1, top, 1, by - top, COLI.cristal.borde);
    elipse(bx, top, a, r, "rgba(214,233,255,.22)"); aro(bx, top, a, r, COLI.cristal.borde);
    rect(bx, top - 3, 1, 2, COLI.laton.borde); disco(bx, top - 4, 1, COLI.laton.luz);
    return top;
  }

  // Eventstream como un telégrafo: el manipulador da golpes, el teletipo de la campana imprime cada evento en una cinta
  // que corre por la mesa y un peine de latón aparta los que no pasan el filtro. Al abrirse la campana sube, el peine se
  // levanta y la cinta sale más larga.
  function maqTelegrafo(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), W = 18, D = 10, H = 6, giro = t / 500, Z = 1.2 + H;
    const cols = [COLI.verde, COLI.azul, COLI.ambar, COLI.rojo];
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 4);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, D, H, COLI.maquina);
    remaches(X, Y, 1.2, W, D, H, COLI.laton.borde);
    ribete(X, Y, 1.2, W, D, H);
    const fy = caraY(X, Y + D, 1.2), fx = caraX(X + W, Y, 1.2);
    for (let i = 0; i < 3; i++) { rectC(fy, 1 + i * 5.6, 1, 4.6, 3.6, COLI.oscuro.der); marcoC(fy, 1 + i * 5.6, 1, 4.6, 3.6, COLI.laton.izq); const [a, b] = fy(3.3 + i * 5.6, 2.8); rect(a - 1, b, 3, 1, COLI.laton.luz); }
    volanteC(fx, 3, 3, 2.2, giro, COLI.laton);
    engranajeC(fx, 7.2, 3.6, 1.4, 8, encaja(giro, 12, 8), COLI.cobre);
    // Cinta de papel con los eventos, del teletipo al borde derecho (y al peine)
    const L = W - 5.5 + 3 * k, fz = caraZ(X + 5.5, Y + 3, Z);
    rectC(fz, 0, 0, L, 2.2, "#b9b19c");
    lineaC(fz, 0, 2.2, L, 2.2, "#8f8877");
    for (let i = 0; i < 9; i++) {
      const u = ((t / 260 + i * 1.9) % L), c = cols[i % 4], fuera = c === COLI.rojo && u > 8.6;
      if (!fuera) rectC(fz, u, 0.5, 1.1, 1.2, c.izq);
    }
    // Teletipo dentro de su campana: rueda de tipos que gira
    {
      const cx = X + 4, cy = Y + 4;
      cilindro(cx, cy, Z, 3, 1, COLI.laton, 1);
      sube(6 * k);
      cilindro(cx, cy, Z + 1, 0.7, 2.6, COLI.laton, 0);
      engranajeC(caraY(cx - 2, cy, Z + 4), 2, 0, 1.6, 10, giro * 2, COLI.cobre);
      engranajeC(caraY(cx - 2, cy, Z + 4), 4.4, 0.6, 1, 6, encaja(giro * 2, 10, 6), COLI.laton);
      const top = campanaCristal(cx, cy, Z + 1, 3.2, 7);
      quieto();
      nom("EVENTOS", "EVENTS", pr(cx, cy, Z)[0] - 7, top + 4 - 12 * k, "right", COLI.verde, 0.35 + 0.65 * k);
    }
    // Manipulador: palanca que golpea en ráfagas y saca chispa al tocar
    {
      const [mx, my] = pr(X + 3.5, Y + 8.2, Z), toca = Math.sin(t / 70) > 0.2 && Math.sin(t / 900) > -0.3;
      caja(X + 1.5, Y + 7.2, Z, 4, 2, 0.6, COLI.hierro);
      linea([mx - 3, my - 2], [mx + 3, my - 2 + (toca ? 1 : -1)], COLI.laton.borde);
      disco(mx + 3, my - 2 + (toca ? 1 : -1), 1, COLI.hierro.luz);
      if (toca) rect(mx + 4, my - 1, 1, 1, COLI.azul.luz);
    }
    // Peine del filtro sobre la cinta, con su cubo de descartes; se levanta al abrirse
    {
      const gx = X + 14, [dx, dy] = pr(gx, Y + 7.6, Z);
      caja(gx - 1.2, Y + 6.6, Z, 2.4, 2.4, 1.6, COLI.hierro);
      if (Math.floor(t / 520) % 4 === 0) cubito(dx - 2, dy - 6, COLI.rojo);
      sube(4 * k);
      for (const yy of [Y + 2.6, Y + 5.6]) { const [a, b] = pr(gx, yy, Z), [, c] = pr(gx, yy, Z + 3.2); rect(a, c, 1, b - c, COLI.laton.borde); }
      linea(pr(gx, Y + 2.6, Z + 3.2), pr(gx, Y + 5.6, Z + 3.2), COLI.laton.borde);
      for (let i = 0; i < 5; i++) { const yy = Y + 3 + i * 0.6, [a, b] = pr(gx, yy, Z + 3.2); rect(a, b, 1, 3, COLI.laton.izq); }
      const [lx, ly] = pr(gx, Y + 2.6, Z + 3.2);
      quieto();
      nom("FILTRO", "FILTER", lx + 4, ly - 2 - 8 * k, "left", COLI.ambar, 0.35 + 0.65 * k);
    }
    { const [nx, ny] = pr(X - 1, Y + D + 1, 0); nom("EVENTSTREAM", "EVENTSTREAM", nx - 3, ny + 1, "right", COLI.laton, 0.9); }
  }

  // Eventhouse como un archivo giratorio: un tambor de tres pisos con rollos de cinta que gira, una lupa en un brazo
  // que lo recorre (la consulta KQL) y una bandeja por la que sale la tabla. Al abrirse los pisos se separan.
  function maqArchivo(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = sale(sat((e - 0.15) / 0.5)), giro = t / 600, cx = X + 6, cy = Y + 6;
    quieto(); alfa(1);
    sombra(X, Y, 0, 12, 12, 4);
    caja(X, Y, 0, 12, 12, 1.2, COLI.hierro);
    remaches(X, Y, 0, 12, 12, 1.2, COLI.laton.borde);
    caja(X + 1, Y + 1, 1.2, 10, 10, 2.4, COLI.maquina);
    ribete(X + 1, Y + 1, 1.2, 10, 10, 2.4);
    engranajeC(caraY(X + 1, Y + 11, 1.2), 2.4, 1.2, 1, 7, giro, COLI.laton);
    engranajeC(caraX(X + 11, Y + 1, 1.2), 7.6, 1.2, 1, 7, -giro, COLI.laton);
    // Brazo de la consulta (detrás del tambor la columna, delante la lupa)
    const [px, py] = pr(X + 11, Y + 1.5, 3.6), [, pt] = pr(X + 11, Y + 1.5, 20);
    rect(px, pt, 1, py - pt, COLI.laton.borde);
    // Tambor: tres pisos con rollos que pasan por delante
    for (let i = 0; i < 3; i++) {
      const z = 3.6 + i * 4.6 + i * 3 * q;
      cilindro(cx, cy, z, 4.6, 4, COLI.oscuro);
      const [bx, by] = pr(cx, cy, z + 2);
      for (let j = 0; j < 6; j++) {
        const a = giro * (i % 2 ? -0.5 : 0.5) + (j * Math.PI) / 3, c = Math.cos(a), sn = Math.sin(a);
        if (sn < 0.1) continue;
        const rx = bx + Math.round(c * 7.4), ry = by + Math.round(sn * 3);
        disco(rx, ry, 1, "#b9b19c"); rect(rx, ry, 1, 1, COLI.hierro.der);
      }
      const [tx, ty] = pr(cx, cy, z + 4);
      aro(tx, ty, 9.2, 4.6, COLI.laton.borde);
      if (i < 2 && q > 0.05) guia(pr(cx, cy, z + 4), pr(cx, cy, z + 4 + 3 * q), COLI.azul, q);
    }
    { const zt = 3.6 + 3 * 4.6 + 6 * q; cilindro(cx, cy, zt, 3, 1, COLI.laton, 0); engranajeC(caraZ(cx - 3, cy - 3, zt + 1), 3, 3, 2.2, 12, giro, COLI.cobre); }
    // Lupa de la consulta KQL: sube y baja leyendo los rollos
    {
      const zl = 6 + 8 * (0.5 + 0.5 * Math.sin(t / 1300)) + 4 * q, [lx, ly] = pr(cx + 3, cy + 5.4 + 3 * k, zl), [ax, ay] = pr(X + 11, Y + 1.5, zl + 1);
      linea([ax, ay], [lx, ly - 2], COLI.laton.borde);
      alfa(0.45); disco(lx, ly, 2, COLI.cristal.luz); alfa(1);
      aro(lx, ly, 2.6, 2.6, COLI.laton.borde);
      const [qx, qy] = pr(cx - 3.3, cy + 3.3, 3.6 + 2 * 4.6 + 6 * q + 2);
      nom("CONSULTA KQL", "KQL QUERY", qx - 6, qy, "right", COLI.azul, 0.35 + 0.65 * k);
    }
    // Bandeja de salida con la tabla
    {
      const s = 6 * q, [lx, ly] = pr(X + 1, Y + 12 + s, 2.4);
      caja(X + 2, Y + 9 + s, 1.2, 6, 4, 1.2, COLI.hierro);
      losa(X + 2.8, Y + 9.6 + s, 2.4, 4.4, 2.8, COLI.verde);
      nom("TABLA", "TABLE", lx - 3, ly, "right", COLI.verde, 0.35 + 0.65 * q);
    }
    { const [nx, ny] = pr(X + 12, Y + 12, 0); nom("EVENTHOUSE", "EVENTHOUSE", nx, ny + 7, "center", COLI.laton, 0.9); }
  }

  // Activator: una balanza (la regla) que se inclina cuando el valor que llega pasa del umbral; entonces suena la
  // campana (el aviso) y se encienden las luces del panel. Al abrirse se levantan la balanza y la campana.
  function maqActivador(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), W = 16, D = 10, H = 6, Z = 1.2 + H, giro = t / 600;
    const v = 0.5 + 0.5 * Math.sin(t / 1500) * Math.sin(t / 530 + 1), salta = v > 0.62, ang = (v - 0.5) * 0.9;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 4);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, D, H, COLI.oscuro);
    remaches(X, Y, 1.2, W, D, H, COLI.laton.borde);
    ribete(X, Y, 1.2, W, D, H);
    // Panel del frente: tres luces que se encienden con el aviso y un manómetro con el valor
    {
      const fy = caraY(X, Y + D, 1.2);
      rectC(fy, 0.8, 0.8, 9.4, 4.4, COLI.oscuro.der);
      marcoC(fy, 0.8, 0.8, 9.4, 4.4, COLI.laton.borde);
      for (let i = 0; i < 3; i++) { const [bx, by] = fy(2.4 + i * 3, 2.8); bombilla(bx, by, salta && Math.floor(t / 160 + i) % 2 === 0); }
      manometroC(fy, 12.8, 3, 2, t, 1);
      const [lx, ly] = fy(0, 3);
      nom("PANEL", "PANEL", lx - 4, ly, "right", COLI.azul, 0.35 + 0.65 * k);
      engranajeC(caraX(X + W, Y, 1.2), 3, 3, 1.8, 9, giro, COLI.laton);
      engranajeC(caraX(X + W, Y, 1.2), 6.8, 3.4, 1.3, 7, encaja(giro, 9, 7), COLI.cobre);
    }
    // Balanza de la regla: el brazo se inclina con el valor; al pasar del umbral toca el contacto
    sube(5 * k);
    {
      const cx = X + 6, cy = Y + 5;
      caja(cx - 2, cy - 2, Z, 4, 4, 1, COLI.laton);
      const [px, py] = pr(cx, cy, Z + 7), [bx, by] = pr(cx, cy, Z + 1);
      rect(px, py, 1, by - py, COLI.laton.borde);
      const brazo = 7.5, A = pr(cx - Math.cos(ang) * brazo, cy, Z + 7 + Math.sin(ang) * brazo), B = pr(cx + Math.cos(ang) * brazo, cy, Z + 7 - Math.sin(ang) * brazo);
      linea(A, B, COLI.laton.borde);
      disco(px, py, 1, COLI.laton.luz);
      // Platillos: a la izquierda llegan los datos (cubitos), a la derecha la pesa del umbral
      for (const [P, pal] of [[A, COLI.verde], [B, COLI.hierro]]) {
        linea([P[0] - 3, P[1] + 5], P, COLI.laton.izq); linea([P[0] + 3, P[1] + 5], P, COLI.laton.izq);
        elipse(P[0], P[1] + 6, 4, 1, COLI.laton.der); rect(P[0] - 4, P[1] + 5, 9, 1, COLI.laton.borde);
        if (pal === COLI.verde) { cubito(P[0] - 3, P[1] + 1, COLI.verde); cubito(P[0], P[1] + 1, COLI.azul); } else { rect(P[0] - 2, P[1] + 1, 5, 4, COLI.hierro.izq); rect(P[0] - 2, P[1] + 1, 5, 1, COLI.hierro.luz); }
      }
      const [cx2, cy2] = pr(cx + brazo + 0.5, cy, Z + 2.2);
      rect(cx2 - 1, cy2, 3, 1, salta ? COLI.ambar.borde : COLI.hierro.borde);
      if (salta) chispas(cx2, cy2 - 1, t, 2, COLI.ambar);
      nom("REGLA", "RULE", A[0] - 4, A[1] + 3, "right", COLI.verde, 0.35 + 0.65 * k);
    }
    // Campana del aviso, con su martillo
    sube(9 * k);
    {
      const [bx, by] = pr(X + 13, Y + 3, Z + 4);
      rect(bx, by - 2, 1, 2 + 2 * 4 - 0, COLI.hierro.luz);
      const tiembla = salta ? Math.round(Math.sin(t / 30)) : 0;
      elipse(bx + tiembla, by - 5, 4, 4, COLI.laton.sup);
      rect(bx - 4 + tiembla, by - 5, 9, 4, COLI.laton.sup);
      rect(bx + 1 + tiembla, by - 8, 3, 7, COLI.laton.izq);
      rect(bx - 5 + tiembla, by - 1, 11, 2, COLI.laton.borde);
      rect(bx - 2 + tiembla, by - 7, 1, 3, COLI.laton.luz);
      disco(bx + tiembla, by + 2, 1, COLI.hierro.borde);
      linea([bx + 7, by + 4], [bx + (salta ? 5 : 9), by - 3], COLI.hierro.luz);
      if (salta) for (const s of [-1, 1]) { rect(bx + s * 8, by - 6, 1, 1, COLI.ambar.luz); rect(bx + s * 9, by - 3, 1, 1, COLI.ambar.luz); rect(bx + s * 8, by, 1, 1, COLI.ambar.luz); }
      nom("AVISO", "ALERT", bx + 11, by - 3, "left", COLI.ambar, 0.35 + 0.65 * k);
    }
    quieto();
    { const [nx, ny] = pr(X + W + 1, Y + D + 1, 0); nom("ACTIVATOR", "ACTIVATOR", nx, ny + 7, "center", COLI.laton, 0.9); }
  }

  // Entrada de datos: andén con la bobina de una API y la prensa de ficheros CSV, cada uno con su tubería al colector
  function maqEntrada(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = (i) => sat((e - 0.08 - i * 0.12) / 0.45), W = 20, D = 9;
    quieto(); alfa(1);
    sombra(X, Y, -1, W, D, 4);
    caja(X, Y, -1, W, D, 1, COLI.hierro);
    remaches(X, Y, -1, W, D, 1, COLI.laton.borde);
    const fz = caraZ(X, Y, 0);
    for (let i = 2; i < W; i += 2) lineaC(fz, i, 0.5, i, D - 0.5, COLI.hierro.izq);
    for (let i = 0; i <= W; i += 5) { const [a, b] = pr(X + i, Y, 0); rect(a, b - 6, 1, 6, COLI.laton.izq); }
    linea(pr(X, Y, 3), pr(X + W, Y, 3), COLI.laton.borde);
    tuberia([[X + 4.2, Y + 7.6, 1.2], [X + 4.2, Y + 8.4, 1.2], [X - 1, Y + 8.4, 1.2]], t, { r: 1, colores: [COLI.verde], sep: 6, vel: 4 });
    tuberia([[X + 15.2, Y + 7.6, 1.2], [X + 15.2, Y + 8.4, 1.2], [X - 1, Y + 8.4, 1.2]], t + 300, { r: 1, colores: [COLI.metal], sep: 7, vel: 4 });
    bobinaApi(X + 1.5, Y + 1.5, 0, q(0), k, t, nom);
    prensaCsv(X + 12.5, Y + 1.5, 0, q(1), t, nom, 12);
    const [nx, ny] = pr(X + W, Y, 3);
    nom("ENTRADA", "INPUT", nx + 4, ny - 4, "left", COLI.laton, 0.9);
  }

  // Validación: banco de pruebas por el que pasa la tubería. Tres estaciones: un anillo que revisa el esquema, un calibre
  // que mide cada dato contra las reglas y una gradilla de tubos de ensayo (los tests). Al abrirse suben una tras otra.
  function maqValidacion(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = (i) => sale(sat((e - 0.1 - i * 0.12) / 0.45)), W = 26, D = 8, H = 5, Z = 1.2 + H, zp = Z + 2.2, yp = Y + 4, giro = t / 600;
    const malo = Math.floor(t / 1800) % 3 === 2, cols = [COLI.verde, COLI.azul, COLI.verde, COLI.rojo];
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 4);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, D, H, COLI.maquina);
    remaches(X, Y, 1.2, W, D, H, COLI.laton.borde);
    ribete(X, Y, 1.2, W, D, H);
    const fy = caraY(X, Y + D, 1.2);
    for (let i = 0; i < 3; i++) { rectC(fy, 1.4 + i * 8.4, 1, 6.6, 3, COLI.oscuro.der); marcoC(fy, 1.4 + i * 8.4, 1, 6.6, 3, COLI.laton.izq); }
    engranajeC(fy, 5, 2.5, 1.2, 7, giro, COLI.laton);
    engranajeC(fy, 13.4, 2.5, 1.2, 7, -giro, COLI.cobre);
    engranajeC(fy, 21.8, 2.5, 1.2, 7, giro, COLI.laton);
    volanteC(caraX(X + W, Y, 1.2), 4, 2.6, 2, giro, COLI.laton);
    // Soportes de la tubería
    for (const u of [2, 10, 18, 25]) { const [a, b] = pr(X + u, yp, Z), [, c] = pr(X + u, yp, zp); rect(a, c, 1, b - c, COLI.laton.izq); }
    // Estación 3 (detrás de la tubería): gradilla de tubos de ensayo que burbujean
    sube(9 * q(2));
    {
      const x0 = X + 19.5, y0 = Y + 1.2;
      caja(x0, y0, Z, 6, 1.6, 0.8, COLI.laton);
      for (let i = 0; i < 4; i++) {
        const [tx, ty] = pr(x0 + 0.8 + i * 1.5, y0 + 0.8, Z + 0.8), alto = 9, nivel = 4 + ((i * 3) % 4), c = [COLI.verde, COLI.azul, COLI.ambar, COLI.verde][i];
        alfa(0.3); rect(tx - 1, ty - alto, 3, alto, COLI.cristal.luz); alfa(1);
        rect(tx - 1, ty - nivel, 3, nivel, c.izq);
        rect(tx - 1, ty - alto, 1, alto, COLI.cristal.borde); rect(tx + 1, ty - alto, 1, alto, COLI.cristal.borde);
        const f = (t / 900 + i * 0.37) % 1;
        rect(tx, ty - Math.round(f * nivel), 1, 1, c.luz);
      }
      const [lx, ly] = pr(x0 + 6, y0, Z + 4);
      nom("TESTS", "TESTS", lx + 3, ly, "left", COLI.verde, 0.35 + 0.65 * q(2));
    }
    quieto();
    // La tubería de cristal con los datos
    tuberia([[X - 1, yp, zp], [X + W + 1, yp, zp]], t, { r: 1.5, colores: cols, sep: 6, vel: 5 });
    // Estación 1: anillo de esquema con corona dentada que gira y barrido verde
    sube(7 * q(0));
    {
      const gx = X + 5;
      for (const du of [-1.2, 1.2]) {
        const f = caraX(gx + du, yp, zp);
        aroC(f, 0, 0, 2.8, COLI.laton.borde);
        aroC(f, 0, 0, 2.3, COLI.laton.izq);
        for (let i = 0; i < 8; i++) { const a = (t / 700) * (du > 0 ? 1 : -1) + (i * Math.PI) / 4, [px, py] = f(Math.cos(a) * 3.1, Math.sin(a) * 3.1); rect(px, py, 1, 1, COLI.laton.luz); }
      }
      const barrido = ((t / 500) % 1) * 2.4 - 1.2, [bx, by] = pr(gx + barrido, yp, zp);
      alfa(0.8); rect(bx, by - 5, 1, 10, COLI.verde.borde); alfa(1);
      const [lx, ly] = pr(gx, yp, zp + 3), [ux, uy] = pr(gx, yp, zp + 3.5);
      bombilla(ux, uy - 3, true);
      rect(ux - 1, uy - 3, 3, 1, malo ? COLI.rojo.borde : COLI.verde.borde);
      nom("ESQUEMA", "SCHEMA", lx - 5, ly - 4, "right", COLI.verde, 0.35 + 0.65 * q(0));
    }
    quieto();
    // Estación 2: calibre en C que baja y mide cada dato, con su reloj comparador
    sube(8 * q(1));
    {
      const gx = X + 13, mide = 0.5 + 0.5 * Math.sin(t / 260), [cx, cy] = pr(gx, yp, zp + 2.2 + mide);
      const [ax, ay] = pr(gx, yp - 2.6, zp - 2), [bx, by] = pr(gx, yp - 2.6, zp + 5.5);
      rect(ax, by, 1, ay - by, COLI.laton.borde);
      linea([bx, by], [cx, by + 3], COLI.laton.borde);
      rect(cx, by + 3, 1, cy - by - 3, COLI.hierro.luz);
      rect(cx - 2, cy, 5, 2, COLI.hierro.borde);
      manometroC(caraY(gx - 1.6, yp - 2.6, zp + 4.4), 1.6, 1.2, 1.2, t, 3);
      const [lx, ly] = pr(gx, yp - 2.6, zp + 6);
      nom("REGLAS", "RULES", lx + 5, ly - 2, "left", COLI.azul, 0.35 + 0.65 * q(1));
    }
    quieto();
    const [nx, ny] = pr(X - 1, Y + D + 1, 0);
    nom("VALIDACIÓN", "VALIDATION", nx - 3, ny + 1, "right", COLI.laton, 0.9);
  }

  // Cofre de cuarentena: hierro con flejes, franjas de aviso y candado; dentro, los datos que no pasaron. Encima, una
  // baliza que gira (el aviso). Al abrirse la tapa sube y la baliza con ella.
  function cofreCuarentena(X, Y, e, t, nom, aviso) {
    const k = suave(0, 0.5, e), W = 8, H = 7;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, W + 2, 3);
    caja(X - 1, Y - 1, 0, W + 2, W + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, W + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, W, H, COLI.hierro);
    const f = caraY(X, Y + W, 1.2), g = caraX(X + W, Y, 1.2);
    for (let i = 0; i < 7; i++) lineaC(f, 0.3 + i * 1.1, 0.4, 1.1 + i * 1.1, 1.3, COLI.ambar.borde);
    for (const u of [1.5, 6.5]) { lineaC(f, u, 0, u, H, COLI.laton.borde); lineaC(g, u, 0, u, H, COLI.laton.borde); }
    { const [cx, cy] = f(4, 4.8); rect(cx - 1, cy - 1, 3, 3, COLI.laton.sup); aro(cx, cy - 2, 1.5, 1.5, COLI.laton.borde); }
    ribete(X, Y, 1.2, W, W, H);
    // Dentro: datos rechazados
    for (let i = 0; i < 3; i++) { const [px, py] = pr(X + 2 + i * 1.6, Y + 2 + (i % 2) * 2, 1.2 + H); cubito(px - 2, py - 3, COLI.rojo); }
    sube(5 * k);
    caja(X - 0.4, Y - 0.4, 1.2 + H, W + 0.8, W + 0.8, 0.9, COLI.hierro);
    ribete(X - 0.4, Y - 0.4, 1.2 + H, W + 0.8, W + 0.8, 0.9);
    // Baliza de aviso que gira
    {
      const [bx, by] = pr(X + 1.8, Y + 1.8, 2.1 + H), on = aviso;
      rect(bx - 2, by - 2, 5, 2, COLI.laton.borde);
      alfa(on ? 0.8 : 0.6); elipse(bx, by - 4, 3, 3, on ? COLI.ambar.izq : COLI.ambar.der); rect(bx - 3, by - 4, 6, 2, on ? COLI.ambar.izq : COLI.ambar.der); alfa(1);
      aro(bx, by - 4, 3.4, 3.4, COLI.laton.borde, false);
      if (on) {
        const a = t / 160, dx = Math.round(Math.cos(a) * 7), dy = Math.round(Math.sin(a) * 2);
        alfa(0.5); linea([bx, by - 4], [bx + dx, by - 4 + dy], COLI.ambar.luz); linea([bx, by - 4], [bx + dx + (dx > 0 ? -1 : 1), by - 3 + dy], COLI.ambar.borde); alfa(1);
        rect(bx - 1, by - 5, 2, 1, COLI.ambar.luz);
      }
      nom("AVISO", "ALERT", bx + 8, by - 6, "left", COLI.ambar, 0.35 + 0.65 * k);
    }
    quieto();
    const [lx, ly] = pr(X + W + 1, Y + W + 1, 0);
    nom("CUARENTENA", "QUARANTINE", lx - 4, ly + 7, "center", COLI.rojo, 0.35 + 0.65 * k);
    return { entrada: [X + W / 2, Y + W / 2, 3 + H + 5 * k] };
  }

  // Arquitectura medallion como un filtro por goteo de tres cuerpos de cristal: arriba entra lo crudo (bronze), gotea a
  // silver y acaba refinado en gold. Cada cuerpo tiene su agitador, burbujas y su bandeja de tablas Delta. Al abrirse
  // los cuerpos se separan y las bandejas salen hacia un lado.
  function torreMedallion(cx, cy, z0, e, t, nom) {
    const k = suave(0, 0.5, e), q = (i) => sale(sat((e - 0.12 - i * 0.12) / 0.45)), r = 5, h = 7, giro = t / 600;
    const capas = [["BRONZE", COLI.bronce], ["SILVER", COLI.plata], ["GOLD", COLI.ambar]];
    const zs = capas.map((_, i) => z0 - 10 - i * (13 + 4.5 * k));
    quieto(); alfa(1);
    // Bastidor: postes de detrás
    const zb = zs[2] - 2.5, zt = z0 - 0.5;
    linea(pr(cx - 6.5, cy - 6.5, zb), pr(cx - 6.5, cy - 6.5, zt), COLI.laton.izq);
    // Goteo entre cuerpos
    for (let i = 0; i < 2; i++) tuberia([[cx, cy, zs[i] - 0.8], [cx, cy, zs[i + 1] + h + 0.8]], t + i * 400, { r: 1, colores: [capas[i + 1][1]], sep: 5, vel: 4 });
    capas.forEach(([n, pal], i) => {
      const z = zs[i];
      cilindro(cx, cy, z - 0.8, r + 0.6, 0.8, COLI.laton, 0);
      // Líquido con su nivel, agitador y burbujas
      const nivel = 4.6 + Math.sin(t / 1100 + i) * 0.4;
      cilindro(cx, cy, z, r - 0.6, nivel, pal);
      const [ax, ay] = pr(cx, cy, z + 0.6), [, at] = pr(cx, cy, z + h);
      rect(ax, at, 1, ay - at, COLI.hierro.luz);
      const a = giro * (i % 2 ? -1.3 : 1.3), [p1x, p1y] = pr(cx + Math.cos(a) * 3.6, cy + Math.sin(a) * 3.6, z + 1.6), [p2x, p2y] = pr(cx - Math.cos(a) * 3.6, cy - Math.sin(a) * 3.6, z + 1.6);
      linea([p1x, p1y], [p2x, p2y], COLI.hierro.luz);
      for (let j = 0; j < 4; j++) { const f = (t / 1500 + j / 4 + i * 0.3) % 1, [bx, by] = pr(cx + Math.cos(j * 1.7) * 2.4, cy + Math.sin(j * 1.7) * 2.4, z + f * nivel); rect(bx, by, 1, 1, pal.luz); }
      cilindro(cx, cy, z, r, h, COLI.cristal, 2);
      cilindro(cx, cy, z + h, r + 0.6, 0.8, COLI.laton, 0);
      { const [vx, vy] = pr(cx + r * 0.7, cy - r * 0.7, z + h + 0.8); rect(vx, vy - 3, 1, 3, COLI.laton.borde); humoIso(vx, vy - 4, t, i * 0.3); }
      // Bandeja de tablas Delta que sale hacia la derecha
      const s = 9 * q(i);
      if (s > 0.3) {
        const [g0, g1] = [pr(cx + r, cy, z + 2), pr(cx + r + s, cy, z + 2)];
        guia(g0, g1, pal, q(i));
        caja(cx + r - 1 + s, cy - 2.5, z + 1.2, 5.5, 5, 1, COLI.hierro);
        losa(cx + r - 0.4 + s, cy - 2, z + 2.2, 4.3, 4, pal);
        if (i === 0) { const [lx, ly] = pr(cx + r + 4.5 + s, cy - 2.5, z + 2.6); nom("DELTA", "DELTA", lx + 4, ly, "left", pal, suave(0.6, 1, q(i))); }
      }
      const [lx, ly] = pr(cx, cy + r, z + h * 0.5);
      nom(n, n, lx - 6, ly, "center", { borde: pal.luz }, 1, true);
    });
    // Bastidor: postes de delante
    for (const [px, py] of [[cx + 6.5, cy - 6.5], [cx + 6.5, cy + 6.5], [cx - 6.5, cy + 6.5]]) linea(pr(px, py, zb), pr(px, py, zt), COLI.laton.borde);
    for (const zz of [zb, zt]) { linea(pr(cx - 6.5, cy + 6.5, zz), pr(cx + 6.5, cy + 6.5, zz), COLI.laton.izq); linea(pr(cx + 6.5, cy + 6.5, zz), pr(cx + 6.5, cy - 6.5, zz), COLI.laton.izq); }
    const [nx, ny] = pr(cx - 6.5, cy + 6.5, zs[1] + 2);
    nom("LAKEHOUSE", "LAKEHOUSE", nx - 4, ny, "right", COLI.laton, 0.9);
    return { salida: [cx, cy, zs[2] - 0.8] };
  }

  // Power BI como un pupitre: una pantalla con el informe y, al lado, un modelo de latón (hechos y dimensiones unidos por
  // varillas). Al abrirse la pantalla sube y el modelo se levanta y se separa.
  function maqPupitreBI(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = sale(sat((e - 0.15) / 0.5)), W = 18, D = 9, H = 5, Z = 1.2 + H, giro = t / 600;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 4);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, D, H, COLI.maquina);
    remaches(X, Y, 1.2, W, D, H, COLI.laton.borde);
    ribete(X, Y, 1.2, W, D, H);
    { const fy = caraY(X, Y + D, 1.2); for (let i = 0; i < 3; i++) manometroC(fy, 3 + i * 4.2, 2.6, 1.4, t, i); engranajeC(fy, 15.4, 2.6, 1.5, 8, giro, COLI.laton); volanteC(caraX(X + W, Y, 1.2), 4.5, 2.6, 2, giro, COLI.laton); }
    // Pantalla del informe
    sube(5 * k);
    {
      const x0 = X + 1, y0 = Y + 1.5;
      caja(x0 + 3.5, y0 + 1, Z, 2, 1.5, 1.5, COLI.laton);
      caja(x0, y0, Z + 1.5, 9, 2, 7, COLI.oscuro);
      ribete(x0, y0, Z + 1.5, 9, 2, 7);
      const f = caraY(x0, y0 + 2, Z + 1.5);
      rectC(f, 0.6, 0.6, 7.8, 5.8, COLI.oscuro.der);
      marcoC(f, 0.4, 0.4, 8.2, 6.2, COLI.laton.borde);
      for (let i = 0; i < 4; i++) { const hh = 1.2 + 2.6 * (0.5 + 0.5 * Math.sin(t / 700 + i * 1.3)); rectC(f, 1.2 + i * 1.3, 1.2, 0.8, hh, COLI.verde.izq); }
      let ant = null;
      for (let i = 0; i <= 3; i++) { const P = f(6.2 + i * 0.6, 2 + 1.6 * Math.sin(t / 900 + i) + i * 0.5); if (ant) linea(ant, P, COLI.azul.borde); ant = P; }
      const [lx, ly] = pr(x0, y0 + 2, Z + 6);
      nom("INFORME", "REPORT", lx - 4, ly, "right", COLI.verde, 0.35 + 0.65 * k);
    }
    quieto();
    // Modelo: hechos en el centro y tres dimensiones con varillas; se levanta y se separa
    sube(4 * q);
    {
      const cx = X + 14.5, cy = Y + 4.5, sep = 2.6 + 2.4 * q, zc = Z + 1.5;
      const dims = [[cx - sep, cy - sep * 0.4], [cx + sep * 0.3, cy - sep], [cx + sep, cy + sep * 0.5]];
      for (const [dx, dy] of dims) linea(pr(cx, cy, zc + 1.2), pr(dx, dy, zc + 1), COLI.laton.borde);
      for (const [dx, dy] of dims.slice(0, 2)) caja(dx - 1, dy - 1, zc, 2, 2, 2, COLI.azul);
      caja(cx - 1.4, cy - 1.4, zc, 2.8, 2.8, 2.6, COLI.ambar);
      ribete(cx - 1.4, cy - 1.4, zc, 2.8, 2.8, 2.6);
      { const [dx, dy] = dims[2]; caja(dx - 1, dy - 1, zc, 2, 2, 2, COLI.azul); }
      const [lx, ly] = pr(cx + sep + 1, cy, zc + 2);
      nom("MODELO", "MODEL", lx + 4, ly, "left", COLI.azul, 0.35 + 0.65 * q);
    }
    quieto();
    const [nx, ny] = pr(X + W + 1, Y + D + 1, 0);
    nom("POWER BI", "POWER BI", nx, ny + 7, "center", COLI.laton, 0.9);
    return { entrada: [X + 9, Y + 4.5, Z] };
  }

  // ---- Análisis de linaje como una máquina analítica de tarjetas perforadas
  const PAPEL = { sup: "#b9b19c", izq: "#8f8877", der: "#6f6a5c", borde: "#d9d2bd", luz: "#ece6d4" };
  // Tarjeta perforada tumbada (4 × 3) con su patrón de agujeros
  function tarjeta(x, y, z, semilla) {
    const f = caraZ(x, y, z);
    poligono([pr(x, y + 3, z - 0.3), pr(x + 4, y + 3, z - 0.3), pr(x + 4, y + 3, z), pr(x, y + 3, z)], PAPEL.izq);
    poligono([pr(x + 4, y, z - 0.3), pr(x + 4, y + 3, z - 0.3), pr(x + 4, y + 3, z), pr(x + 4, y, z)], PAPEL.der);
    rectC(f, 0, 0, 4, 3, PAPEL.sup);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if (((i * 7 + j * 3 + semilla * 5) % 4) === 0) { const [a, b] = f(0.5 + i * 0.6, 0.6 + j * 0.8); rect(a, b, 1, 1, PAPEL.der); }
  }

  // Código: dos montones de tarjetas (notebooks y SQL) que entran una a una en el lector. Al abrirse los montones se
  // abren en abanico y el lector levanta la tapa: se ven las agujas que leen los agujeros.
  function maqTarjetas(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = (i) => sale(sat((e - 0.1 - i * 0.12) / 0.45)), W = 20, D = 10, giro = t / 500;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 4);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.laton.borde);
    // Lector: cuerpo con rodillos y ranura
    const RX = X + 10, RW = 9, RH = 7;
    caja(RX, Y + 1, 1.2, RW, 8, RH, COLI.maquina);
    remaches(RX, Y + 1, 1.2, RW, 8, RH, COLI.laton.borde);
    ribete(RX, Y + 1, 1.2, RW, 8, RH);
    {
      const fy = caraY(RX, Y + 9, 1.2), fx = caraX(RX + RW, Y + 1, 1.2);
      for (const u of [2.2, 6.8]) { circuloC(fy, u, 4.4, 1.6, COLI.hierro.izq); aroC(fy, u, 4.4, 1.6, COLI.laton.borde); radioC(fy, u, 4.4, 1.4, giro * (u > 4 ? -1 : 1), COLI.laton.luz); }
      rectC(fy, 0.6, 1.2, 7.8, 0.8, COLI.oscuro.der);
      volanteC(fx, 4, 3.6, 2.8, giro, COLI.laton);
      engranajeC(fx, 7.2, 6, 1.1, 6, encaja(giro, 12, 6), COLI.cobre);
    }
    // Montones de tarjetas: NOTEBOOK detrás, SQL delante; la de arriba viaja al lector cada 1,6 s
    const montones = [["NOTEBOOK", "NOTEBOOK", Y + 0.6, COLI.verde], ["SQL", "SQL", Y + 6, COLI.azul]];
    montones.forEach(([es, en, yy, pal], m) => {
      const x0 = X + 1;
      caja(x0 - 0.3, yy - 0.3, 1.2, 4.6, 3.6, 0.8, COLI.laton);
      const abre = q(m);
      for (let i = 0; i < 6; i++) tarjeta(x0, yy, 2.3 + i * 0.4 + i * 1.6 * abre, i + m * 3);
      const f = ((t / 1600) + m * 0.5) % 1;
      if (f < 0.6) { const g = suave(0, 0.6, f), zz = 2.3 + 6 * 0.4 + 6 * 1.6 * abre; tarjeta(lerp(x0, RX - 0.5, g), yy + 2 * g * (1 - m), lerp(zz, 6, g), 9 + m); }
      const [lx, ly] = pr(x0, yy + 3, 3);
      nom(es, en, lx - 4, ly - (m ? -2 : 3), "right", pal, 0.35 + 0.65 * abre);
    });
    // Tapa del lector: se levanta y deja ver las agujas que suben y bajan
    {
      const fz = caraZ(RX, Y + 1, 1.2 + RH);
      for (let i = 0; i < 7; i++) {
        const [a, b] = fz(1.2 + i * 1.1, 4), alto = 2 + Math.round(2 * (0.5 + 0.5 * Math.sin(t / 120 + i * 1.9)));
        rect(a, b - alto, 1, alto, COLI.hierro.luz);
      }
    }
    sube(7 * k);
    caja(RX - 0.3, Y + 0.7, 1.2 + RH, RW + 0.6, 8.6, 1, COLI.hierro);
    ribete(RX - 0.3, Y + 0.7, 1.2 + RH, RW + 0.6, 8.6, 1);
    cilindroX(RX + 0.5, Y + 5, 1.2 + RH + 2.2, 1.2, RW - 1, COLI.cobre, 2);
    quieto();
    { const [nx, ny] = pr(X + W + 1, Y + D + 1, 0); nom("CÓDIGO", "CODE", nx, ny + 7, "center", COLI.laton, 0.9); }
  }

  // Analizador: el motor de ruedas de cifras (cuatro columnas que giran a su ritmo) que convierte el código en un grafo:
  // a la derecha, una jaula donde los nodos giran unidos por varillas. Al abrirse se levanta el bastidor de arriba, las
  // ruedas se separan y la jaula del grafo sube y se ensancha.
  function maqAnalitico(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = sale(sat((e - 0.15) / 0.5)), W = 24, D = 12, Z = 5.2, giro = t / 600;
    quieto(); alfa(1);
    sombra(X - 1, Y - 1, 0, W + 2, D + 2, 5);
    caja(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.hierro);
    remaches(X - 1, Y - 1, 0, W + 2, D + 2, 1.2, COLI.laton.borde);
    caja(X, Y, 1.2, W, D, 4, COLI.maquina);
    remaches(X, Y, 1.2, W, D, 4, COLI.laton.borde);
    ribete(X, Y, 1.2, W, D, 4);
    { const fy = caraY(X, Y + D, 1.2); for (let i = 0; i < 5; i++) engranajeC(fy, 2.4 + i * 4.6, 2, 1.5, 8, giro * (i % 2 ? -1 : 1), i % 2 ? COLI.cobre : COLI.laton); }
    volanteC(caraX(X + W, Y, 1.2), 6, 2, 1.7, giro, COLI.laton);
    // Columnas de ruedas de cifras
    const cols = [X + 3, X + 7.5, X + 12];
    for (const cx of cols) {
      const cy = Y + 6;
      for (let j = 0; j < 5; j++) {
        const z = Z + j * 1.5 + j * 1.2 * q, pal = j % 2 ? COLI.bronce : COLI.laton;
        cilindro(cx, cy, z, 1.9, 1.1, pal, 0);
        const [bx, by] = pr(cx, cy, z + 0.5), giroR = (t / (300 + j * 170)) * (j % 2 ? -1 : 1);
        for (let d = 0; d < 3; d++) { const a = giroR + d * 2.1, c = Math.cos(a); if (Math.sin(a) > 0) rect(bx + Math.round(c * 3), by + 1, 1, 1, COLI.hierro.der); }
      }
      const [sx, sy] = pr(cx, cy, Z), [, st] = pr(cx, cy, Z + 9 + 6 * q);
      rect(sx, st, 1, sy - st - 2, COLI.hierro.luz);
    }
    { const [lx, ly] = pr(cols[0], Y + 6 + 1.9, Z + 4 + 3 * q); nom("LECTOR", "READER", lx - 6, ly, "right", COLI.ambar, 0.35 + 0.65 * q); }
    // Jaula del grafo
    {
      const cx = X + 19, cy = Y + 6, zc = Z + 4 + 5 * q, rad = 2.6 + 1.8 * q, ang = t / 1800;
      cilindro(cx, cy, Z, 2.4, 0.8, COLI.laton, 0);
      const [px, py] = pr(cx, cy, Z + 0.8), [, pt] = pr(cx, cy, zc + 4);
      rect(px, pt, 1, py - pt, COLI.laton.borde);
      const nodos = [0, 1, 2, 3].map((i) => { const a = ang + (i * Math.PI) / 2; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, zc + (i % 2 ? 2.4 : 0)]; });
      for (let i = 0; i < 4; i++) linea(pr(...nodos[i]), pr(...nodos[(i + 1) % 4]), COLI.laton.izq);
      linea(pr(...nodos[0]), pr(...nodos[2]), COLI.laton.izq);
      nodos.sort((a, b) => a[0] + a[1] - (b[0] + b[1])).forEach((n, i) => caja(n[0] - 1, n[1] - 1, n[2] - 1, 2, 2, 2, [COLI.verde, COLI.azul, COLI.ambar, COLI.bronce][i]));
      const [lx, ly] = pr(cx + rad + 1, cy, zc + 1);
      nom("GRAFO", "GRAPH", lx + 5, ly, "left", COLI.verde, 0.35 + 0.65 * q);
    }
    // Bastidor de arriba con su manivela; se levanta
    sube(9 * k);
    caja(X + 0.5, Y + 3.5, Z + 9, 15, 5, 1, COLI.hierro);
    ribete(X + 0.5, Y + 3.5, Z + 9, 15, 5, 1);
    remaches(X + 0.5, Y + 3.5, Z + 9, 15, 5, 1, COLI.laton.borde);
    engranajeC(caraY(X + 0.5, Y + 8.5, Z + 10), 4, 1.6, 1.6, 10, giro, COLI.laton);
    engranajeC(caraY(X + 0.5, Y + 8.5, Z + 10), 7.6, 1.4, 1.2, 7, encaja(giro, 10, 7), COLI.cobre);
    caldera(X + 13.5, Y + 6, Z + 10, 1.4, 2.4, t, 0.6);
    quieto();
    { const [nx, ny] = pr(X + W + 1, Y + D + 1, 0); nom("ANALIZADOR", "ANALYSER", nx, ny + 7, "center", COLI.laton, 0.9); }
  }

  // Linaje: una mesa de planos donde un trazador dibuja el grafo (tabla → modelo → informe). Al abrirse, los nodos se
  // levantan del plano como piezas reales, unidos por tuberías con los datos fluyendo.
  function mesaLinaje(X, Y, e, t, nom) {
    const k = suave(0, 0.5, e), q = (i) => sale(sat((e - 0.1 - i * 0.12) / 0.45)), W = 26, D = 14, Z = 7;
    quieto(); alfa(1);
    sombra(X, Y, 0, W, D, 6);
    for (const [px, py] of [[X + 1, Y + 1], [X + W - 1, Y + 1], [X + W - 1, Y + D - 1], [X + 1, Y + D - 1]]) caja(px - 0.6, py - 0.6, 0, 1.2, 1.2, Z, COLI.laton);
    linea(pr(X + 1, Y + D - 1, 2), pr(X + W - 1, Y + D - 1, 2), COLI.laton.izq);
    linea(pr(X + W - 1, Y + 1, 2), pr(X + W - 1, Y + D - 1, 2), COLI.laton.izq);
    caja(X, Y, Z, W, D, 1, COLI.hierro);
    ribete(X, Y, Z, W, D, 1);
    // Plano azul con su cuadrícula
    const fz = caraZ(X + 1, Y + 1, Z + 1), PW = W - 2, PD = D - 2;
    rectC(fz, 0, 0, PW, PD, COLI.azul.der);
    for (let i = 2; i < PW; i += 2) lineaC(fz, i, 0.3, i, PD - 0.3, COLI.azul.izq, 2);
    for (let j = 2; j < PD; j += 2) lineaC(fz, 0.3, j, PW - 0.3, j, COLI.azul.izq, 2);
    // El trazador dibuja las dos aristas del grafo en bucle
    const nodos = [[3, 10], [12, 6], [21, 2]], ciclo = (t / 5000) % 1;
    for (let i = 0; i < 2; i++) {
      const f = sat((ciclo - i * 0.35) / 0.3), [a, b] = [nodos[i], nodos[i + 1]];
      if (f > 0) lineaC(fz, a[0], a[1], lerp(a[0], b[0], f), lerp(a[1], b[1], f), COLI.azul.luz);
    }
    nodos.forEach(([u, v], i) => { circuloC(fz, u, v, 1.4, ciclo > i * 0.35 ? COLI.azul.borde : COLI.azul.izq); });
    { // carro del trazador sobre su raíl
      const i = ciclo < 0.35 ? 0 : 1, f = sat((ciclo - i * 0.35) / 0.3), [a, b] = [nodos[i], nodos[i + 1]], u = lerp(a[0], b[0], f), v = lerp(a[1], b[1], f);
      linea(pr(X + 1, Y + 1, Z + 4), pr(X + W - 1, Y + 1, Z + 4), COLI.laton.borde);
      for (const u of [1, W - 1]) { const [a, b] = pr(X + u, Y + 1, Z + 1), [, c] = pr(X + u, Y + 1, Z + 4); rect(a, c, 1, b - c, COLI.laton.izq); }
      const [cx, cy] = pr(X + 1 + u, Y + 1, Z + 4), [px, py] = pr(X + 1 + u, Y + 1 + v, Z + 1.2);
      rect(cx - 1, cy - 1, 3, 2, COLI.laton.sup);
      linea([cx, cy], [px, py - 3], COLI.hierro.luz);
      rect(px, py - 3, 1, 3, COLI.rojo.borde);
    }
    // Las piezas del linaje se levantan del plano
    const piezas = [["TABLA", "TABLE", COLI.bronce], ["MODELO", "MODEL", COLI.ambar], ["INFORME", "REPORT", COLI.verde]];
    const pos = nodos.map(([u, v], i) => [X + 1 + u, Y + 1 + v, Z + 1.2 + (7 + 3 * i) * q(i)]);
    if (q(1) > 0.05) tuberia([pos[0].map((c, j) => (j === 2 ? c + 1.4 : c)), [pos[1][0], pos[0][1], pos[0][2] + 1.4], [pos[1][0], pos[1][1], pos[0][2] + 1.4]], t, { r: 1, colores: [COLI.bronce], sep: 6, vel: 4 });
    if (q(2) > 0.05) tuberia([[pos[1][0], pos[1][1], pos[1][2] + 1.4], [pos[2][0], pos[1][1], pos[1][2] + 1.4], [pos[2][0], pos[2][1], pos[1][2] + 1.4]], t, { r: 1, colores: [COLI.ambar], sep: 6, vel: 4 });
    piezas.forEach(([es, en, pal], i) => {
      const [x, y, z] = pos[i], s = q(i);
      if (s < 0.03) return;
      { const [a, b] = pr(x, y, Z + 1.2), [, c] = pr(x, y, z); rect(a, c, 1, b - c, COLI.laton.borde); }
      if (i === 0) { losa(x - 2, y - 2, z, 4, 4, pal); losa(x - 2, y - 2, z + 1.4, 4, 4, pal); }
      else if (i === 1) { caja(x - 1.6, y - 1.6, z, 3.2, 3.2, 3, pal); ribete(x - 1.6, y - 1.6, z, 3.2, 3.2, 3); for (const [dx, dy] of [[-3, 0], [0, -3]]) { linea(pr(x, y, z + 1.5), pr(x + dx, y + dy, z + 1), COLI.laton.borde); caja(x + dx - 0.8, y + dy - 0.8, z, 1.6, 1.6, 1.6, COLI.azul); } }
      else { caja(x - 2.5, y - 0.6, z, 5, 1.2, 4, COLI.oscuro); const f = caraY(x - 2.5, y + 0.6, z); rectC(f, 0.5, 0.5, 4, 3, COLI.oscuro.der); for (let b = 0; b < 3; b++) rectC(f, 1 + b * 1.2, 0.8, 0.7, 0.8 + 1.6 * (0.5 + 0.5 * Math.sin(t / 700 + b)), COLI.verde.izq); marcoC(f, 0.3, 0.3, 4.4, 3.4, COLI.laton.borde); }
      const [lx, ly] = pr(x, y, z + 5);
      nom(es, en, lx, ly - 3, "center", pal, suave(0.5, 1, s));
    });
    { const [nx, ny] = pr(X + W, Y + D, 0); nom("LINAJE", "LINEAGE", nx, ny + 7, "center", COLI.laton, 0.9); }
  }

  // ---- Escenas isométricas
  const ESCENAS_ISO = {
    // 01 En cifras: un notebook optimizado (programación → una sesión de Spark con caché → tres tablas a la vez → gold)
    impacto: {
      ancho: 160, alto: 285, ox: 80, oy: 60,
      etapas: [{ y: 55 }, { y: 140 }, { y: 225 }],
      dibuja(z) {
        const t = z.t, e = z.e, nom = z.nom, ks = suave(0, 0.5, e[1]);
        suelo(0);
        tuberia([[39.5, 43.5, 32], [39.5, 43.5, 17.2 + 6 * ks]], t, { r: 1.2, colores: [COLI.ambar], sep: 14, vel: 5 });
        suelo(32);
        torreReloj(36, 40, e[0], t, nom);
        suelo(0);
        maqSpark(34, 40, e[1], t, nom);
        const cols = [COLI.verde, COLI.azul, COLI.ambar], kt = suave(0, 0.5, e[2]);
        for (let i = 0; i < 3; i++) tuberia([[49.5 + i * 3, 48.5, 0], [49.5 + i * 3, 48.5, -42 + 13.5 + 5 * kt]], t + i * 120, { r: 1, colores: [cols[i]], sep: 7, vel: 7 });
        suelo(-42);
        tanque(48, 44, e[2], t, COLI.ambar, "GOLD", "GOLD", [{ es: "TABLAS DELTA", en: "DELTA TABLES", pal: COLI.verde }, { es: "", en: "", pal: COLI.azul }, { es: "", en: "", pal: COLI.ambar }], nom);
        { const [lx, ly] = pr(58, 54, 0); nom("LAKEHOUSE", "LAKEHOUSE", lx - 8, ly + 7, "center", COLI.laton, 0.9); }
        suelo(0);
      },
    },
    // 02 Sobre mí: arquitectura medallion (orígenes → filtro de tres cuerpos → Power BI)
    "sobre-mi": {
      ancho: 160, alto: 305, ox: 80, oy: -30,
      etapas: [{ y: 55 }, { y: 150 }, { y: 245 }],
      dibuja(z) {
        const t = z.t, e = z.e, nom = z.nom, k0 = suave(0, 0.5, e[0]);
        suelo(0);
        const m = torreMedallion(46, 48, -6, e[1], t, nom);
        tuberia([[46, 48, -1], [46, 48, -14.8]], t, { r: 1.2, colores: [COLI.verde, COLI.metal], sep: 6, vel: 5 });
        // Andén de orígenes con su caja de entrada, que baja al primer cuerpo
        {
          const X = 36, Y = 40, q = (i) => sat((e[0] - 0.08 - i * 0.12) / 0.45);
          quieto(); alfa(1);
          caja(X, Y, -1, 20, 12, 1, COLI.hierro);
          remaches(X, Y, -1, 20, 12, 1, COLI.laton.borde);
          const fz = caraZ(X, Y, 0);
          for (let i = 2; i < 20; i += 2) lineaC(fz, i, 0.5, i, 11.5, COLI.hierro.izq);
          for (let i = 0; i <= 20; i += 5) { const [a, b] = pr(X + i, Y, 0); rect(a, b - 6, 1, 6, COLI.laton.izq); }
          linea(pr(X, Y, 3), pr(X + 20, Y, 3), COLI.laton.borde);
          tuberia([[X + 4.2, Y + 7, 1.2], [X + 4.2, Y + 8, 1.2], [X + 8, Y + 8, 1.2]], t, { r: 1, colores: [COLI.verde], sep: 6, vel: 4 });
          tuberia([[X + 15.7, Y + 7, 1.2], [X + 15.7, Y + 8, 1.2], [X + 12, Y + 8, 1.2]], t + 300, { r: 1, colores: [COLI.metal], sep: 7, vel: 4 });
          bobinaApi(X + 1.5, Y + 1.5, 0, q(0), k0, t, nom);
          prensaCsv(X + 13, Y + 1.5, 0, q(1), t, nom, 12);
          caja(X + 8, Y + 6, 0, 4, 4, 3, COLI.laton);
          ribete(X + 8, Y + 6, 0, 4, 4, 3);
          manometroC(caraY(X + 8, Y + 10, 0), 2, 1.6, 1.1, t, 2);
          sube(3 * k0);
          caja(X + 7.6, Y + 5.6, 3, 4.8, 4.8, 0.8, COLI.cobre);
          quieto();
          const [nx, ny] = pr(X + 20, Y, 3);
          nom("ORÍGENES", "SOURCES", nx + 4, ny - 4, "left", COLI.laton, 0.9);
        }
        tuberia([m.salida, [46, 48, -72], [44, 48, -72], [44, 48, -94 + 7.7 + 5 * suave(0, 0.5, e[2])]], t, { r: 1.2, colores: [COLI.ambar], sep: 7, vel: 5 });
        suelo(-94);
        maqPupitreBI(35, 44, e[2], t, nom);
        suelo(0);
      },
    },
    // 03 Mi recorrido: el flujo completo de un proyecto (prototipo: de momento solo la máquina del pipeline)
    experiencia: {
      ancho: 160, alto: 680, ox: 80, oy: 0,
      etapas: [{ y: 60 }, { y: 165 }, { y: 270 }, { y: 345 }, { y: 450 }, { y: 590 }],
      dibuja(z) {
        const t = z.t, e = z.e, nom = z.nom, k2 = suave(0, 0.45, e[1]);
        const crudos = [COLI.ambar, COLI.azul, COLI.verde, COLI.metal];
        // 1-2. Orígenes en su plataforma y columna de bajada al pipeline
        suelo(0);
        tuberia([[99, 91, 59], [99, 91, 18.5 + 6 * k2]], t, { colores: crudos });
        maqOrigenes(88, 80, 60, e[0], t, nom);
        const m = maqPipeline(92, 84, e[1], t, nom);
        // 3. Del pipeline baja al control de esquema y de ahí al lakehouse
        suelo(0);
        tuberia([m.salida, [127, 96, 4], [127, 96, -16], [127, 118, -16], [127, 118, -38]], t, { colores: [COLI.azul] });
        estacionEsquema(127, 98, -16, e[2], t, nom);
        // 4. Lakehouse: bronze, silver y gold
        const tablas = [[{ es: "TABLAS DELTA", en: "DELTA TABLES", pal: COLI.bronce }], [{ es: "", en: "", pal: COLI.plata }], [{ es: "", en: "", pal: COLI.ambar }]];
        const capas = [["BRONZE", COLI.bronce], ["SILVER", COLI.plata], ["GOLD", COLI.ambar]];
        const zt = -56;
        capas.forEach(([n, pal], i) => {
          suelo(zt);
          const tq = tanque(122.5, 113.5 + i * 14, e[3], t, pal, n, n, tablas[i], nom);
          suelo(0);
          if (i < 2) { tuberia([[127, 122.5 + i * 14, zt + 3], [127, 127.5 + i * 14, zt + 3]], t, { colores: [pal] }); suelo(zt); piston(129.5, 124.5 + i * 14, 0, 2.5, t, i * 2); suelo(0); }
        });
        // 5. Modelo semántico
        suelo(0);
        tuberia([[131.5, 146, zt + 3], [146, 146, zt + 3], [146, 146, -81], [150, 146, -81]], t, { colores: [COLI.ambar] });
        suelo(-84);
        maqModelo(150, 139, e[4], t, nom);
        // 6. Informe de Power BI
        suelo(0);
        tuberia([[157, 153, -81], [157, 153, -121]], t, { colores: [COLI.verde] });
        suelo(-140);
        maqInforme(150, 150, e[5], t, nom);
        suelo(0);
      },
    },
    // 04 Proyectos: análisis de linaje (código en tarjetas → motor analítico → mesa de linaje)
    proyectos: {
      ancho: 160, alto: 350, ox: 80, oy: -20,
      etapas: [{ y: 60 }, { y: 185 }, { y: 315 }],
      dibuja(z) {
        const t = z.t, e = z.e, nom = z.nom;
        suelo(0);
        tuberia([[57, 46, 4], [60, 46, 4], [60, 46, -50], [56, 46, -50]], t, { r: 1.2, colores: [COLI.verde, COLI.azul], sep: 7, vel: 5 });
        tuberia([[57, 48, -54], [60, 48, -54], [60, 48, -116 + 8], [58, 48, -116 + 8]], t, { r: 1.2, colores: [COLI.verde, COLI.ambar, COLI.azul, COLI.bronce], sep: 7, vel: 5 });
        maqTarjetas(37, 40, e[0], t, nom);
        suelo(-58);
        maqAnalitico(33, 40, e[1], t, nom);
        suelo(-116);
        mesaLinaje(31, 38, e[2], t, nom);
        suelo(0);
      },
    },
    // 05 Habilidades: tres cajas de herramientas (Fabric, Azure y Power BI) unidas por una línea de vapor
    habilidades: {
      ancho: 160, alto: 500, ox: 80, oy: 72,
      etapas: [{ y: 100 }, { y: 270 }, { y: 420 }],
      dibuja(z) {
        const t = z.t, e = z.e, nom = z.nom;
        suelo(0);
        cofreHerramientas(40, 44, e[0], t, nom, {
          nombre: ["MICROSOFT FABRIC", "MICROSOFT FABRIC"], cuerpo: COLI.maquina, pal: COLI.verde, W: 19, D: 11, H: 9,
          bandejas: [[["flujo", "PIPELINE", "PIPELINE"], ["lago", "LAKEHOUSE", "LAKEHOUSE"]], [["almacen", "WAREHOUSE", "WAREHOUSE"], ["cuaderno", "NOTEBOOK", "NOTEBOOK"]], [["ondas", "EVENTHOUSE", "EVENTHOUSE"], ["modelo", "MODELO", "MODEL"]]],
          tapa: (x, y, z, t) => { caldera(x + 4, y + 3, z, 1.8, 3.2, t, 0.2); cilindro(x + 15, y + 2.5, z, 1.2, 5, COLI.hierro, 2); const [hx, hy] = pr(x + 15, y + 2.5, z + 5); humoIso(hx, hy - 2, t, 0.5); },
        });
        suelo(-75);
        cofreHerramientas(42, 46, e[1], t, nom, {
          nombre: ["AZURE", "AZURE"], cuerpo: COLI.azul, pal: COLI.azul, W: 16, D: 10, H: 8,
          bandejas: [[["rama", "DEVOPS", "DEVOPS"], ["bd", "SQL", "SQL"]], [["carpeta", "ALMACÉN", "STORAGE"]]],
          tapa: (x, y, z, t) => { cilindro(x + 12, y + 3, z, 1.1, 4, COLI.cobre, 5); const [mx, my] = pr(x + 12, y + 3, z + 4); rect(mx, my - 3, 1, 3, COLI.laton.borde); disco(mx, my - 4, 1, COLI.laton.luz); chispas(mx, my - 4, t, 3, COLI.azul); },
        });
        suelo(-150);
        cofreHerramientas(44, 48, e[2], t, nom, {
          nombre: ["POWER BI", "POWER BI"], cuerpo: COLI.oscuro, pal: COLI.ambar, W: 15, D: 9, H: 7,
          bandejas: [[["fx", "DAX", "DAX"], ["barras", "INFORMES", "REPORTS"]]],
          tapa: (x, y, z, t) => { manometroC(caraY(x, y + 6, z), 4, 1.6, 1.4, t, 2); piston(x + 11, y + 3, z, 2, t, 0); },
        });
        suelo(0);
      },
    },
    // 06 Cómo trabajo: CI/CD como un ferrocarril (dos etapas: la sección es corta)
    metodo: {
      ancho: 160, alto: 140, ox: 80, oy: 22,
      etapas: [{ y: 60 }, { y: 70 }],
      dibuja(z) { suelo(0); escenaCiCd(z.e, z.t, z.nom); },
    },
    // Contacto: un informe de Power BI que se abre y deja ver su modelo en estrella (la última sección: no se apaga)
    contacto: {
      ancho: 160, alto: 152, ox: 80, oy: 32,
      etapas: [{ y: 90 }, { y: 60 }],
      dibuja(z) {
        const t = z.t;
        suelo(0);
        maqEstrella(22, 12, z.e[1], t, z.nom);
        tuberia([[22, 18, 3], [22, 33, 3], [49, 33, 3], [49, 40, 3]], t, { colores: [COLI.ambar, COLI.azul] });
        maqInforme(40, 40, z.e[0], t, z.nom);
      },
    },
    // 07 Comunidad: tiempo real (Eventstream → Eventhouse → Activator)
    comunidad: {
      ancho: 160, alto: 300, ox: 80, oy: 8,
      etapas: [{ y: 50 }, { y: 140 }, { y: 235 }],
      dibuja(z) {
        const t = z.t, e = z.e, nom = z.nom, cols = [COLI.verde, COLI.azul, COLI.ambar];
        suelo(0);
        tuberia([[56, 41.5, 5], [58.5, 41.5, 5], [58.5, 41.5, -40], [52, 41.5, -40]], t, { r: 1.2, colores: cols, sep: 6, vel: 8 });
        maqTelegrafo(38, 36, e[0], t, nom);
        suelo(0);
        tuberia([[52, 44, -40], [56, 44, -40], [56, 44, -82], [54, 44, -82]], t, { r: 1.2, colores: [COLI.verde], sep: 9, vel: 6 });
        suelo(-44);
        maqArchivo(40, 36, e[1], t, nom);
        suelo(-86);
        maqActivador(38, 38, e[2], t, nom);
        suelo(0);
      },
    },
    // 08 Formación: calidad y gobierno (entrada → validación → válidos o cuarentena, con aviso)
    formacion: {
      ancho: 160, alto: 290, ox: 80, oy: -26,
      etapas: [{ y: 45 }, { y: 130 }, { y: 225 }],
      dibuja(z) {
        const t = z.t, e = z.e, nom = z.nom, kc = suave(0, 0.5, e[2]), kt = suave(0, 0.5, e[2]);
        const malo = Math.floor(t / 1800) % 3 === 2;
        suelo(0);
        tuberia([[33, 46.4, 1.2], [33, 46.4, -30 + 8.4], [32.5, 46.4, -30 + 8.4]], t, { r: 1.5, colores: [COLI.verde, COLI.metal], sep: 6, vel: 5 });
        maqEntrada(34, 38, e[0], t, nom);
        suelo(-30);
        maqValidacion(33, 42.4, e[1], t, nom);
        // Desviador: lo válido al depósito, lo que no al cofre
        suelo(0);
        tuberia([[60, 46.4, -21.6], [61, 46.4, -21.6], [61, 46.4, -56]], t, { r: 1.5, colores: [COLI.verde, COLI.azul, COLI.verde, COLI.rojo], sep: 6, vel: 5 });
        tuberia([[61, 46.4, -56], [44.5, 46.4, -56], [44.5, 52.5, -56], [44.5, 52.5, -84 + 13.5 + 5 * kt]], t, { r: 1.5, colores: [COLI.verde, COLI.azul], sep: 6, vel: 5 });
        tuberia([[61, 46.4, -56], [61, 46.4, -84 + 7.2 + 5 * kc + 2]], t, { r: 1.2, colores: [COLI.rojo], sep: 14, vel: 4 });
        { const [vx, vy] = pr(61, 46.4, -56); disco(vx, vy, 3, COLI.laton.der); aro(vx, vy, 3.5, 3.5, COLI.laton.borde); const a = malo ? 0.8 : -0.8; linea([vx, vy], [vx + Math.round(Math.cos(a) * 3), vy + Math.round(Math.sin(a) * 3)], COLI.laton.luz); }
        suelo(-84);
        tanque(40, 48, e[2], t, COLI.verde, "VÁLIDOS", "VALID", [{ es: "TABLAS", en: "TABLES", pal: COLI.verde }], nom);
        cofreCuarentena(57, 42.4, e[2], t, nom, malo);
        suelo(0);
      },
    },
  };

  // Apertura de cada etapa y posición de la cámara según el avance p del scroll por la sección
  function vistaIso(s, esc, p) {
    const n = esc.etapas.length, paso = 0.88 / n, red = reducir.matches;
    const e = esc.etapas.map((et, i) => (red ? 1 : suave(0.04 + i * paso, 0.04 + (i + 1.05) * paso, p)));
    if (esc.alto <= s.vh) return { e, cam: -Math.floor((s.vh - esc.alto) / 2) };
    const max = esc.alto - s.vh, kf = esc.etapas.map((et, i) => [0.04 + (i + 0.5) * paso, Math.max(0, Math.min(max, et.y - s.vh / 2))]);
    let cam = kf[0][1];
    for (let i = 0; i < n - 1; i++) if (p >= kf[i][0]) cam = lerp(kf[i][1], kf[i + 1][1], sat((p - kf[i][0]) / (kf[i + 1][0] - kf[i][0])));
    return { e, cam: Math.round(cam) };
  }

  function dibujaIso(s, p, t) {
    const esc = s.esc, b = s.bx, v = vistaIso(s, esc, p);
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalAlpha = 1;
    b.clearRect(0, 0, s.buf.width, s.buf.height);
    I.b = b; I.ox = esc.ox; I.oy = esc.oy - v.cam; I.dx = I.dy = 0;
    const idioma = document.documentElement.lang === "en" ? 1 : 0, nombres = [];
    const nom = (es, en, x, y, alin, pal, a, fondo) => nombres.push({ texto: idioma ? en : es, x, y, alin, c: pal.borde, a: a == null ? 1 : a, fondo });
    esc.dibuja({ e: v.e, t, nom });
    const ctx = s.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.drawImage(s.buf, s.ox, s.oy, esc.ancho * s.P, s.vh * s.P);
    if (!s.etiquetas) return;
    ctx.font = s.fs + "px PixelPerfil, monospace";
    for (const n of nombres) {
      if (n.a < 0.02) continue;
      ctx.globalAlpha = n.a;
      ctx.textAlign = n.alin;
      const X = Math.round(s.ox + n.x * s.P), Y = Math.round(s.oy + n.y * s.P + s.fs * 0.35);
      if (n.fondo) { // placa oscura detrás cuando el nombre va encima de una pieza
        const m = ctx.measureText(n.texto).width, iz = n.alin === "center" ? X - m / 2 : n.alin === "left" ? X : X - m;
        ctx.fillStyle = "rgba(13,18,36,.8)";
        ctx.fillRect(Math.round(iz - s.P * 1.5), Math.round(Y - s.fs * 0.85), Math.round(m + s.P * 3), Math.round(s.fs * 1.1));
      }
      ctx.fillStyle = n.c;
      ctx.fillText(n.texto, X, Y);
    }
    ctx.globalAlpha = 1;
  }

  // ---- Montaje: una capa fija detrás del contenido con un lienzo por sección, alternando lado
  const estados = [];
  let sucio = true, ultimo = 0;
  const capa = document.createElement("div");
  capa.className = "despiece";
  capa.setAttribute("aria-hidden", "true");
  secciones.forEach((sec) => {
    const esc = ESCENAS_ISO[sec.id];
    if (!esc) return;
    const cv = document.createElement("canvas");
    cv.className = estados.length % 2 ? "izq" : "der";
    capa.appendChild(cv);
    estados.push({ sec, cv, ctx: cv.getContext("2d"), esc, visible: false, medido: false, vacio: true });
  });
  if (!estados.length) return;
  document.body.appendChild(capa);

  function mide(s) {
    const r = s.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr)), alto = Math.max(1, Math.round(r.height * dpr));
    if (s.cv.width !== w || s.cv.height !== alto) { s.cv.width = w; s.cv.height = alto; }
    s.dpr = dpr;
    s.altoCss = r.height;
    s.max = parseFloat(getComputedStyle(s.cv).getPropertyValue("--despiece-max")) || 0.5; // por lienzo: el CSS puede bajarlo en un lado
    s.medido = true;
    // El tamaño de píxel sale del ancho; la altura visible (s.vh, en píxeles de arte) es la que quepa
    const esc = s.esc;
    s.P = Math.max(1, Math.floor(w / esc.ancho));
    s.vh = Math.floor(alto / s.P);
    s.ox = Math.floor((w - esc.ancho * s.P) / 2);
    s.oy = Math.floor((alto - s.vh * s.P) / 2);
    if (!s.buf) { s.buf = document.createElement("canvas"); s.bx = s.buf.getContext("2d"); }
    if (s.buf.width !== esc.ancho || s.buf.height !== s.vh) { s.buf.width = esc.ancho; s.buf.height = s.vh; }
    s.etiquetas = r.width >= 280;
    // La fuente pixel se ve nítida en múltiplos de 5 px
    s.fs = Math.max(10, Math.floor((10 * dpr) / 5) * 5);
  }

  // Ventanas de scroll de cada sección: se enciende entre en0 y en1 (cuando su principio sube del 62 % al 42 % de la
  // pantalla), empieza a abrirse en ini y está abierta del todo en fin (su final al 60 %). Se apaga mientras se enciende
  // la siguiente. La última no puede subir tanto: lo suyo se comprime en lo que queda de página.
  function ventanas() {
    const vh = window.innerHeight, y = window.scrollY, tope = document.documentElement.scrollHeight - vh;
    for (const s of estados) {
      const r = s.sec.getBoundingClientRect(), arriba = y + r.top, abajo = y + r.bottom;
      let en0 = arriba - vh * 0.62, en1 = arriba - vh * 0.42, fin = abajo - vh * 0.6;
      if (fin > tope) {
        en0 = arriba - vh;
        en1 = Math.min(en1, en0 + (tope - en0) * 0.3);
        fin = tope;
      }
      s.v = { arriba, en0, en1, fin };
    }
    const d = vh * 0.04;
    estados.forEach((s, i) => {
      const sig = estados[i + 1];
      s.v.sale0 = sig ? sig.v.en0 + d : Infinity;
      s.v.sale1 = sig ? sig.v.en1 + d : Infinity;
      s.v.fin = Math.min(s.v.fin, s.v.sale0);                   // abierta antes de empezar a apagarse
      s.v.ini = Math.min(s.v.arriba - vh * 0.4, s.v.fin - vh * 0.35); // y con al menos un tercio de pantalla para abrirse
    });
    return y;
  }

  function pinta(s, t, y) {
    if (!s.medido) mide(s);
    const v = s.v, p = sat((y - v.ini) / (v.fin - v.ini));
    const a = suave(v.en0, v.en1, y) * (v.sale0 === Infinity ? 1 : 1 - suave(v.sale0, v.sale1, y)); // la última no se apaga
    s.cv.style.opacity = (a * s.max).toFixed(3);
    const ctx = s.ctx;
    if (a < 0.002) {
      if (!s.vacio) { ctx.clearRect(0, 0, s.cv.width, s.cv.height); s.vacio = true; }
      return;
    }
    s.vacio = false;
    ctx.clearRect(0, 0, s.cv.width, s.cv.height);
    dibujaIso(s, p, t);
  }

  function bucle(t) {
    requestAnimationFrame(bucle);
    if (document.hidden) return;
    const quieto = reducir.matches, toca = !quieto && t - ultimo >= 66; // ~15 fps de animación propia
    if (!sucio && !toca) return;
    if (toca) ultimo = t;
    sucio = false;
    if (!estados.some((s) => s.visible)) return;
    const y = ventanas();
    for (const s of estados) if (s.visible) pinta(s, quieto ? 0 : t, y);
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entradas) => {
      for (const en of entradas) {
        const s = estados.find((x) => x.sec === en.target);
        if (!s) continue;
        s.visible = en.isIntersecting;
        if (!s.visible) s.cv.style.opacity = "0";
        sucio = true;
      }
    });
    estados.forEach((s) => io.observe(s.sec));
  } else {
    estados.forEach((s) => { s.visible = true; });
  }
  window.addEventListener("scroll", () => { sucio = true; }, { passive: true });
  window.addEventListener("resize", () => { estados.forEach((s) => { s.medido = false; }); sucio = true; });
  reducir.addEventListener?.("change", () => { sucio = true; });
  new MutationObserver(() => { sucio = true; }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (document.fonts && document.fonts.load) document.fonts.load("10px PixelPerfil").then(() => { sucio = true; }, () => {});
  requestAnimationFrame(bucle);
})();
