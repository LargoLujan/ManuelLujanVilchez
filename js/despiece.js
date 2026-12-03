/* Despiece: detrás de cada sección, un diagrama pixel art de un flujo de datos en Fabric (fábricas, depósitos y
   tuberías). Al empezar la sección se ve compacto; conforme se baja por ella, se abre como una vista explosionada y
   enseña sus piezas (el origen es una API o una base de datos, el pipeline lleva dentro copias, notebooks y correos...).
   Al llegar a la siguiente sección se apaga y empieza la suya: cada sección tiene su propia escena.
   Es decorativo: aria-hidden, sin clics y detrás del texto. Con «reducir movimiento» se ve abierto y quieto. */
(function () {
  "use strict";
  const secciones = document.querySelectorAll("main > section.seccion[id]");
  if (!secciones.length || !window.requestAnimationFrame) return;
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
  const BARRA = 76; // alto de la barra fija (el mismo que scroll-padding-top)
  const ANCHO = 100, ALTO = 160; // rejilla de cada escena, en píxeles de arte

  // Colores de la web, en cuatro tonos: [oscuro, medio, claro, brillo]
  const PAL = {
    verde: ["#0d3326", "#157a51", "#3ddc97", "#b4f7d6"],
    azul: ["#0f2440", "#2f5f99", "#7cb8ff", "#d6e9ff"],
    ambar: ["#36270a", "#9a7316", "#ffcc4d", "#fff1c4"],
    rosa: ["#3a1520", "#a3455a", "#ff8fa3", "#ffdbe2"],
    bronce: ["#33200f", "#8a5530", "#d9925a", "#f6caa0"],
    plata: ["#232a36", "#66718a", "#c3cad8", "#f0f3f8"],
  };
  const FONDO = "#0b1020", TUBO = "#2c3b63", BRIDA = "#4a5f96", HUMO = "#93a0c0", SOMBRA = "rgba(0,0,0,.45)";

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

  // ---- Escenas: una por sección. Grupo = fábrica, depósito o armario que se abre; parte = pieza que sale de dentro.
  const TAM = { fabrica: [34, 16], deposito: [28, 18], caja: [30, 14] };
  const g = (id, forma, col, es, en, c, marco, partes) => ({ id, forma, col, et: [es, en], c, marco, partes, tam: TAM[forma] });
  const h = (id, gl, es, en, x, y, extra) => Object.assign({ id, gl, et: [es, en], p: [x, y] }, extra);

  const ESCENAS = {
    // 01 En cifras: un notebook optimizado (sesión compartida, caché y tablas en paralelo)
    impacto: {
      grupos: [
        g("prog", "caja", "azul", "PROGRAMACIÓN", "SCHEDULE", [40, 42], [4, 4, 92, 30], [
          h("diario", "reloj", "DIARIO", "DAILY", 32, 19),
          h("deps", "dag", "DEPENDENCIAS", "DEPENDENCIES", 68, 19),
        ]),
        g("nb", "fabrica", "verde", "NOTEBOOK", "NOTEBOOK", [40, 80], [4, 46, 92, 62], [
          h("spark", "chispa", "SESIÓN SPARK", "SPARK SESSION", 32, 62),
          h("cache", "rayo", "CACHÉ", "CACHE", 68, 62),
          h("t1", "tabla", "TABLA 1", "TABLE 1", 20, 89),
          h("t2", "tabla", "TABLA 2", "TABLE 2", 50, 89),
          h("t3", "tabla", "TABLA 3", "TABLE 3", 80, 89),
        ]),
        g("lh", "deposito", "ambar", "LAKEHOUSE", "LAKEHOUSE", [40, 118], [4, 120, 92, 34], [
          h("delta", "delta", "DELTA", "DELTA", 32, 136),
          h("gold", "tabla", "GOLD", "GOLD", 68, 136),
        ]),
      ],
      tubos: [["prog", "nb"], ["nb", "lh"]],
      enlaces: [["diario", "deps"], ["deps", "spark", { m: 40 }], ["spark", "cache"], ["spark", "t1", { m: 76 }],
        ["spark", "t2", { m: 76 }], ["spark", "t3", { m: 76 }], ["t1", "gold", { m: 114 }], ["t2", "gold", { m: 114 }],
        ["t3", "gold", { m: 114 }], ["delta", "gold"]],
    },
    // 02 Sobre mí: arquitectura medallion
    "sobre-mi": {
      grupos: [
        g("ori", "deposito", "azul", "ORÍGENES", "SOURCES", [40, 42], [4, 4, 92, 32], [
          h("api", "api", "API", "API", 32, 20),
          h("fich", "doc", "FICHEROS", "FILES", 68, 20),
        ]),
        g("lh", "fabrica", "verde", "LAKEHOUSE", "LAKEHOUSE", [40, 80], [4, 48, 92, 66], [
          h("bronce", "tabla", "BRONZE", "BRONZE", 28, 63, { col: "bronce", lado: "der" }),
          h("plata", "tabla", "SILVER", "SILVER", 28, 82, { col: "plata", lado: "der" }),
          h("oro", "tabla", "GOLD", "GOLD", 28, 101, { col: "ambar", lado: "der" }),
          h("delta", "delta", "DELTA", "DELTA", 76, 80),
        ]),
        g("bi", "caja", "ambar", "POWER BI", "POWER BI", [40, 118], [4, 126, 92, 30], [
          h("modelo", "modelo", "MODELO", "MODEL", 32, 141),
          h("inf", "barras", "INFORME", "REPORT", 68, 141),
        ]),
      ],
      tubos: [["ori", "lh"], ["lh", "bi"]],
      enlaces: [["api", "bronce", { m: 42 }], ["fich", "bronce", { m: 42 }], ["bronce", "plata"], ["plata", "oro"],
        ["plata", "delta", { h: true }], ["oro", "modelo", { m: 120 }], ["modelo", "inf"]],
    },
    // 03 Mi recorrido: origen → pipeline → lakehouse
    experiencia: {
      grupos: [
        g("ori", "deposito", "azul", "ORIGEN", "SOURCE", [40, 42], [4, 4, 92, 34], [
          h("api", "api", "API REST", "REST API", 20, 21),
          h("pg", "bd", "POSTGRESQL", "POSTGRESQL", 50, 21),
          h("sql", "bd", "SQL SERVER", "SQL SERVER", 80, 21),
        ]),
        g("pl", "fabrica", "verde", "PIPELINE", "PIPELINE", [40, 80], [4, 52, 92, 38], [
          h("copy", "copia", "COPY", "COPY", 20, 70),
          h("nb", "cuaderno", "NOTEBOOK", "NOTEBOOK", 50, 70),
          h("mail", "correo", "EMAIL", "EMAIL", 80, 70),
        ]),
        g("lh", "deposito", "ambar", "LAKEHOUSE", "LAKEHOUSE", [40, 118], [4, 106, 92, 40], [
          h("tab", "tabla", "TABLAS", "TABLES", 32, 125),
          h("delta", "delta", "DELTA", "DELTA", 68, 125),
        ]),
      ],
      tubos: [["ori", "pl"], ["pl", "lh"]],
      enlaces: [["api", "copy", { m: 45 }], ["pg", "copy", { m: 45 }], ["sql", "copy", { m: 45 }], ["copy", "nb"],
        ["nb", "mail"], ["nb", "tab", { m: 98 }], ["tab", "delta"]],
    },
    // 04 Proyectos: análisis de linaje
    proyectos: {
      grupos: [
        g("cod", "caja", "azul", "CÓDIGO", "CODE", [40, 42], [4, 4, 92, 34], [
          h("nb", "cuaderno", "NOTEBOOK", "NOTEBOOK", 32, 21),
          h("sql", "doc", "SQL", "SQL", 68, 21),
        ]),
        g("ana", "fabrica", "verde", "ANALIZADOR", "ANALYZER", [40, 80], [4, 52, 92, 38], [
          h("lector", "engranaje", "LECTOR", "PARSER", 32, 70),
          h("grafo", "dag", "GRAFO", "GRAPH", 68, 70),
        ]),
        g("lin", "caja", "ambar", "LINAJE", "LINEAGE", [40, 118], [4, 106, 92, 40], [
          h("tabla", "tabla", "TABLA", "TABLE", 20, 125),
          h("modelo", "modelo", "MODELO", "MODEL", 50, 125),
          h("inf", "barras", "INFORME", "REPORT", 80, 125),
        ]),
      ],
      tubos: [["cod", "ana"], ["ana", "lin"]],
      enlaces: [["nb", "lector"], ["sql", "lector", { m: 45 }], ["lector", "grafo"], ["grafo", "tabla", { m: 98 }],
        ["tabla", "modelo"], ["modelo", "inf"]],
    },
    // 05 Habilidades: lo que hay dentro de Fabric, Azure y Power BI
    habilidades: {
      grupos: [
        g("fab", "fabrica", "verde", "FABRIC", "FABRIC", [40, 44], [4, 4, 92, 60], [
          h("pl", "flujo", "PIPELINE", "PIPELINE", 20, 22),
          h("lh", "lago", "LAKEHOUSE", "LAKEHOUSE", 50, 22),
          h("wh", "almacen", "WAREHOUSE", "WAREHOUSE", 80, 22),
          h("nb", "cuaderno", "NOTEBOOK", "NOTEBOOK", 20, 46),
          h("eh", "rayo", "EVENTHOUSE", "EVENTHOUSE", 50, 46),
          h("mod", "modelo", "MODELO", "MODEL", 80, 46),
        ]),
        g("az", "caja", "azul", "AZURE", "AZURE", [40, 82], [4, 76, 92, 34], [
          h("devops", "rama", "DEVOPS", "DEVOPS", 20, 93),
          h("sqlaz", "bd", "SQL", "SQL", 44, 93),
          h("alm", "carpeta", "ALMACÉN", "STORAGE", 68, 93),
        ]),
        g("bi", "caja", "ambar", "POWER BI", "POWER BI", [40, 118], [4, 122, 92, 34], [
          h("dax", "fx", "DAX", "DAX", 50, 139),
          h("inf", "barras", "INFORME", "REPORT", 80, 139),
        ]),
      ],
      tubos: [["fab", "az"], ["az", "bi"]],
      enlaces: [["pl", "lh"], ["lh", "wh"], ["nb", "lh", { m: 34 }], ["wh", "mod"], ["mod", "inf"], ["dax", "inf"]],
    },
    // 06 Cómo trabajo: rama, revisión y despliegue (CI/CD)
    metodo: {
      grupos: [
        g("git", "caja", "azul", "GIT", "GIT", [40, 42], [4, 4, 92, 34], [
          h("rama", "rama", "FEATURE", "FEATURE", 32, 21),
          h("pr", "pr", "PULL REQUEST", "PULL REQUEST", 68, 21),
        ]),
        g("ci", "fabrica", "verde", "CI", "CI", [40, 80], [4, 52, 92, 38], [
          h("tests", "check", "TESTS", "TESTS", 20, 70),
          h("build", "engranaje", "BUILD", "BUILD", 50, 70),
          h("rev", "persona", "REVISIÓN", "REVIEW", 80, 70),
        ]),
        g("dep", "deposito", "ambar", "DESPLIEGUE", "DEPLOY", [40, 118], [4, 106, 92, 40], [
          h("dev", "carpeta", "DEV", "DEV", 32, 125),
          h("pro", "carpeta", "PRO", "PRO", 68, 125),
        ]),
      ],
      tubos: [["git", "ci"], ["ci", "dep"]],
      enlaces: [["rama", "pr"], ["pr", "tests", { m: 45 }], ["tests", "build"], ["build", "rev"], ["rev", "dev", { m: 98 }],
        ["dev", "pro"]],
    },
    // 07 Comunidad: tiempo real (Eventstream → Eventhouse → Activator)
    comunidad: {
      grupos: [
        g("es", "fabrica", "azul", "EVENTSTREAM", "EVENTSTREAM", [40, 42], [4, 4, 92, 34], [
          h("ev", "ondas", "EVENTOS", "EVENTS", 32, 21),
          h("filtro", "engranaje", "FILTRO", "FILTER", 68, 21),
        ]),
        g("eh", "deposito", "verde", "EVENTHOUSE", "EVENTHOUSE", [40, 80], [4, 52, 92, 38], [
          h("kql", "lupa", "KQL", "KQL", 32, 70),
          h("tabla", "tabla", "TABLA", "TABLE", 68, 70),
        ]),
        g("act", "caja", "rosa", "ACTIVATOR", "ACTIVATOR", [40, 118], [4, 106, 92, 40], [
          h("regla", "campana", "REGLA", "RULE", 20, 125),
          h("aviso", "correo", "AVISO", "ALERT", 50, 125),
          h("panel", "barras", "PANEL", "DASHBOARD", 80, 125),
        ]),
      ],
      tubos: [["es", "eh"], ["eh", "act"]],
      enlaces: [["ev", "filtro"], ["filtro", "tabla"], ["tabla", "kql"], ["kql", "regla", { m: 98 }], ["regla", "aviso"],
        ["kql", "panel", { m: 98 }]],
    },
    // 08 Formación: calidad y gobierno del dato (contratos, reglas y cuarentena)
    formacion: {
      grupos: [
        g("ent", "deposito", "azul", "ENTRADA", "INPUT", [40, 42], [4, 4, 92, 34], [
          h("csv", "doc", "CSV", "CSV", 32, 21),
          h("api", "api", "API", "API", 68, 21),
        ]),
        g("val", "fabrica", "verde", "VALIDACIÓN", "VALIDATION", [40, 80], [4, 52, 92, 38], [
          h("esq", "escudo", "ESQUEMA", "SCHEMA", 20, 70),
          h("reglas", "lista", "REGLAS", "RULES", 50, 70),
          h("tests", "check", "TESTS", "TESTS", 80, 70),
        ]),
        g("sal", "caja", "ambar", "SALIDA", "OUTPUT", [40, 118], [4, 106, 92, 40], [
          h("ok", "tabla", "VÁLIDOS", "VALID", 20, 125),
          h("cuar", "cuarentena", "CUARENTENA", "QUARANTINE", 50, 125, { col: "rosa" }),
          h("alerta", "alerta", "AVISO", "ALERT", 80, 125, { col: "rosa" }),
        ]),
      ],
      tubos: [["ent", "val"], ["val", "sal"]],
      enlaces: [["csv", "esq", { m: 45 }], ["api", "esq", { m: 45 }], ["esq", "reglas"], ["reglas", "tests"],
        ["tests", "ok", { m: 98 }], ["tests", "cuar", { m: 98 }], ["cuar", "alerta"]],
    },
    // Contacto: un informe que se abre en su modelo en estrella
    contacto: {
      grupos: [
        g("inf", "caja", "ambar", "INFORME", "REPORT", [40, 52], [4, 6, 92, 34], [
          h("vis", "barras", "VISUALES", "VISUALS", 32, 23),
          h("dax", "fx", "DAX", "DAX", 68, 23),
        ]),
        g("mod", "fabrica", "verde", "MODELO", "MODEL", [40, 96], [4, 52, 92, 102], [
          h("fecha", "reloj", "FECHA", "DATE", 20, 72, { col: "azul" }),
          h("prod", "tabla", "PRODUCTO", "PRODUCT", 80, 72, { col: "azul" }),
          h("hechos", "tabla", "HECHOS", "FACTS", 50, 103, { col: "ambar" }),
          h("zona", "tabla", "ZONA", "REGION", 20, 134, { col: "azul" }),
          h("canal", "tabla", "CANAL", "CHANNEL", 80, 134, { col: "azul" }),
        ]),
      ],
      tubos: [["inf", "mod"]],
      enlaces: [["dax", "hechos", { m: 46 }], ["fecha", "hechos", { h: true, m: 35 }], ["prod", "hechos", { h: true, m: 65 }],
        ["zona", "hechos", { h: true, m: 35 }], ["canal", "hechos", { h: true, m: 65 }]],
    },
  };

  // ---- Utilidades
  const lerp = (a, b, t) => a + (b - a) * t;
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const suave = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const sale = (t) => 1 - Math.pow(1 - t, 3);

  // Rectángulo en píxeles de arte (siempre en la rejilla: así se ve pixel art aunque la pieza se mueva)
  function R(s, x, y, w, h, color) {
    if (w <= 0 || h <= 0) return;
    s.ctx.fillStyle = color;
    s.ctx.fillRect(s.ox + Math.round(x) * s.P, s.oy + Math.round(y) * s.P, Math.round(w) * s.P, Math.round(h) * s.P);
  }

  // Texto con la fuente pixel de la web, centrado en vertical en y. Solo si la escena es lo bastante grande para leerlo.
  function texto(s, cadena, x, y, alin, color, fondo) {
    if (!s.etiquetas) return;
    const ctx = s.ctx, X = Math.round(s.ox + x * s.P), base = Math.round(s.oy + y * s.P + s.fs * 0.35);
    ctx.textAlign = alin;
    if (fondo) {
      const m = ctx.measureText(cadena).width, izq = alin === "center" ? X - m / 2 : alin === "left" ? X : X - m;
      ctx.fillStyle = fondo;
      ctx.fillRect(Math.round(izq - s.P), Math.round(base - s.fs * 0.85), Math.round(m + 2 * s.P), Math.round(s.fs * 1.1));
    }
    ctx.fillStyle = color;
    ctx.fillText(cadena, X, base);
  }

  // Recorrido de una tubería en ángulo recto: vertical-horizontal-vertical (o al revés con {h: true})
  function ruta(a, b, op) {
    if (Math.abs(a[1] - b[1]) < 0.5 || Math.abs(a[0] - b[0]) < 0.5) return [a, b];
    if (op && op.h) { const mx = op.m != null ? op.m : (a[0] + b[0]) / 2; return [a, [mx, a[1]], [mx, b[1]], b]; }
    const my = op && op.m != null ? op.m : (a[1] + b[1]) / 2;
    return [a, [a[0], my], [b[0], my], b];
  }

  function trazo(s, pts, grosor, color) {
    const o = Math.floor(grosor / 2);
    for (let i = 0; i < pts.length - 1; i++) {
      const x1 = Math.round(Math.min(pts[i][0], pts[i + 1][0])), x2 = Math.round(Math.max(pts[i][0], pts[i + 1][0]));
      const y1 = Math.round(Math.min(pts[i][1], pts[i + 1][1])), y2 = Math.round(Math.max(pts[i][1], pts[i + 1][1]));
      R(s, x1 - o, y1 - o, x2 - x1 + grosor, y2 - y1 + grosor, color);
    }
  }

  // Paquetes de datos que avanzan por la tubería
  function paquetes(s, pts, t, color, vel, sep) {
    const tramos = [];
    let L = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.abs(pts[i + 1][0] - pts[i][0]) + Math.abs(pts[i + 1][1] - pts[i][1]);
      tramos.push(l);
      L += l;
    }
    if (L < 3) return;
    for (let d = ((t / 1000) * vel) % sep; d < L; d += sep) {
      let resto = d, i = 0;
      while (i < tramos.length - 1 && resto > tramos[i]) resto -= tramos[i++];
      const f = tramos[i] ? resto / tramos[i] : 0;
      R(s, lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), 1, 1, color);
    }
  }

  function humo(s, x, y, t, semilla) {
    const ctx = s.ctx, a0 = ctx.globalAlpha;
    for (let i = 0; i < 3; i++) {
      const f = (t / 2400 + i / 3 + semilla * 0.13) % 1, tam = 2 + Math.floor(f * 3);
      ctx.globalAlpha = a0 * (1 - f) * 0.75;
      R(s, x + Math.round(Math.sin((f + i) * 4) * 1.5) - (tam > 2 ? 1 : 0), y - Math.round(f * 13), tam, tam, HUMO);
    }
    ctx.globalAlpha = a0;
  }

  // Cuerpo de la carcasa (sin techo): fábrica con ventanas, depósito con aros y nivel, o armario con luces
  function cuerpo(s, forma, x, y, w, alto, pal, t, semilla) {
    R(s, x + 1, y + 1, w, alto, SOMBRA);
    R(s, x, y, w, alto, pal[2]);
    R(s, x + 1, y + 1, w - 2, alto - 2, pal[0]);
    if (forma === "fabrica") {
      const puerta = x + Math.floor(w / 2) - 2;
      R(s, puerta, y + alto - 7, 4, 6, pal[1]);
      for (let fila = 0; fila < 2; fila++) {
        for (let i = 0; i < Math.floor((w - 4) / 6); i++) {
          const vx = x + 3 + i * 6, vy = y + 3 + fila * 6;
          if (fila === 1 && vx + 3 > puerta - 1 && vx < puerta + 5) continue;
          const luz = (Math.floor(t / 900) + i * 3 + fila * 5 + semilla) % 7 !== 0;
          R(s, vx, vy, 3, 3, luz ? "#ffcc4d" : "#4a3d1a");
        }
      }
    } else if (forma === "deposito") {
      for (let j = 4; j < alto - 1; j += 5) R(s, x + 1, y + j, w - 2, 1, pal[1]);
      const hv = alto - 6, lleno = Math.round(hv * (0.5 + 0.35 * Math.sin(t / 1400 + semilla)));
      R(s, x + w - 6, y + 3, 3, hv, FONDO);
      R(s, x + w - 6, y + 3 + hv - lleno, 3, lleno, pal[2]);
    } else {
      for (let i = 0; i < 4; i++) {
        const on = Math.sin(t / 260 + i * 1.9 + semilla) > 0.2;
        R(s, x + 3 + i * 4, y + 3, 2, 2, on ? (i % 2 ? "#ffcc4d" : "#3ddc97") : "#22304f");
      }
      for (let j = y + 7; j < y + alto - 2; j += 2) R(s, x + 3, j, w - 6, 1, pal[1]);
    }
  }

  // Techo: dientes de sierra y chimenea (fábrica), cúpula (depósito) o tapa con antena (armario)
  function techo(s, forma, x, y, w, pal, t, semilla) {
    if (forma === "fabrica") {
      const n = Math.max(2, Math.floor(w / 8)), tw = w / n;
      for (let i = 0; i < n; i++) {
        const tx = x + Math.round(i * tw), ancho = Math.round((i + 1) * tw) - Math.round(i * tw);
        for (let r = 0; r < 5; r++) {
          const ww = Math.max(1, Math.round(((r + 1) * ancho) / 5));
          R(s, tx, y - 5 + r, ww, 1, pal[1]);
          R(s, tx + ww - 1, y - 5 + r, 1, 1, pal[2]);
        }
        R(s, tx, y - 5, 1, 5, pal[3]);
      }
      const cx = x + w - 7;
      R(s, cx, y - 12, 4, 7, pal[2]);
      R(s, cx + 1, y - 11, 2, 6, pal[1]);
      humo(s, cx + 1, y - 14, t, semilla);
    } else if (forma === "deposito") {
      for (const [r, m] of [[1, 1], [2, 3], [3, 6], [4, 10]]) {
        R(s, x + m, y - r, w - 2 * m, 1, r === 4 ? pal[2] : pal[1]);
        R(s, x + m, y - r, 1, 1, pal[2]);
        R(s, x + w - m - 1, y - r, 1, 1, pal[2]);
      }
      R(s, x + Math.floor(w / 2) - 1, y - 7, 2, 3, pal[2]);
    } else {
      R(s, x - 1, y - 2, w + 2, 2, pal[2]);
      R(s, x, y - 1, w, 1, pal[1]);
      R(s, x + w - 5, y - 6, 1, 4, pal[2]);
      if (Math.sin(t / 400 + semilla) > 0) R(s, x + w - 6, y - 7, 3, 1, pal[3]);
    }
  }

  // Carcasa completa. k = cuánto se ha abierto: las dos mitades se separan y el techo sube.
  function carcasa(s, gr, cx, cy, k, t, semilla) {
    const [w, alto] = gr.tam, pal = PAL[gr.col], ctx = s.ctx;
    const dx = ((gr.marco[2] - w) / 2) * k, dy = Math.min(14, (gr.marco[3] - alto) / 2) * k;
    const x0 = cx - w / 2, y0 = cy - alto / 2;
    for (const lado of [-1, 1]) {
      const desp = lado * dx, desde = lado < 0 ? x0 + desp : cx + desp;
      ctx.save();
      ctx.beginPath();
      ctx.rect(s.ox + Math.round(desde) * s.P, 0, Math.round(w / 2 + 1) * s.P, s.cv.height);
      ctx.clip();
      cuerpo(s, gr.forma, x0 + desp, y0, w, alto, pal, t, semilla);
      ctx.restore();
    }
    techo(s, gr.forma, x0, y0 - dy, w, pal, t, semilla);
  }

  // Marco discontinuo del grupo abierto
  function marco(s, x, y, w, alto, pal) {
    for (let i = 0; i < w; i += 4) { R(s, x + i, y, Math.min(2, w - i), 1, pal[1]); R(s, x + i, y + alto - 1, Math.min(2, w - i), 1, pal[1]); }
    for (let j = 0; j < alto; j += 4) { R(s, x, y + j, 1, Math.min(2, alto - j), pal[1]); R(s, x + w - 1, y + j, 1, Math.min(2, alto - j), pal[1]); }
    for (const [ex, ey, sx, sy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + alto - 1, 1, -1], [x + w - 1, y + alto - 1, -1, -1]]) {
      R(s, Math.min(ex, ex + sx * 2), ey, 3, 1, pal[2]);
      R(s, ex, Math.min(ey, ey + sy * 2), 1, 3, pal[2]);
    }
  }

  // Pestaña con el nombre del grupo (se pinta al final para que ninguna tubería la tape)
  function pestana(s, x, y, pal, titulo) {
    const ancho = s.etiquetas ? Math.ceil(s.ctx.measureText(titulo).width / s.P) + 4 : 10;
    R(s, x + 3, y - 3, ancho, 7, pal[1]);
    R(s, x + 3, y + 4, ancho, 1, SOMBRA);
    texto(s, titulo, x + 5, y + 0.5, "left", "#e9eef8");
  }

  // Pieza: baldosa 13×13 con su icono y, debajo (o a la derecha), su nombre
  function ficha(s, cx, cy, parte, pal, t, i) {
    const x = Math.round(cx) - 6, y = Math.round(cy) - 6;
    R(s, x + 1, y + 1, 13, 13, SOMBRA);
    R(s, x, y, 13, 13, pal[2]);
    R(s, x + 1, y + 1, 11, 11, pal[0]);
    R(s, x + 1, y + 1, 11, 1, pal[1]);
    const gl = GLIFOS[parte.gl];
    if (gl) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const ch = gl[r][c];
          if (ch !== ".") R(s, x + 3 + c, y + 3 + r, 1, 1, ch === "o" ? pal[3] : ch === "-" ? pal[1] : pal[2]);
        }
      }
    }
    if (Math.sin(t / 350 + i * 1.7) > 0.55) R(s, x + 11, y + 1, 1, 1, pal[3]);
  }

  // ---- Una escena en el instante t, abierta en la proporción e (0 compacta, 1 despiezada)
  function dibuja(s, e, t) {
    const ctx = s.ctx, esc = s.escena, idioma = document.documentElement.lang === "en" ? 1 : 0;
    const m = sale(suave(0, 0.6, e));          // cuánto se han desplazado los grupos hacia su marco
    const k = suave(0, 0.5, e);                 // cuánto se han abierto las carcasas
    const aCarcasa = 1 - suave(0.25, 0.75, e);
    const aMarco = suave(0.12, 0.5, e);
    const aEnlace = suave(0.5, 0.85, e);
    ctx.font = s.fs + "px PixelPerfil, monospace";

    // Posición actual de cada grupo y de cada pieza
    const grupos = {}, piezas = {};
    esc.grupos.forEach((gr, gi) => {
      const [mx, my, mw, mh] = gr.marco;
      const c = [lerp(gr.c[0], mx + mw / 2, m), lerp(gr.c[1], my + mh / 2, m)];
      grupos[gr.id] = { gr, c, gi };
      gr.partes.forEach((hi, i) => {
        const q = sat((e - 0.1 - i * 0.07) / 0.45), f = sale(q);
        piezas[hi.id] = { hi, gr, q, i, p: [lerp(c[0], hi.p[0], f), lerp(c[1], hi.p[1], f)] };
      });
    });

    // 1. Tuberías gruesas entre carcasas (vista compacta)
    const aTubo = 1 - suave(0.15, 0.55, e);
    if (aTubo > 0.01) {
      for (const [a, b] of esc.tubos) {
        const A = grupos[a], B = grupos[b], pts = ruta(A.c, B.c);
        ctx.globalAlpha = aTubo;
        trazo(s, pts, 5, TUBO);
        trazo(s, pts, 1, PAL[A.gr.col][1]);
        for (let y = Math.round(Math.min(A.c[1], B.c[1])) + 4; y < Math.max(A.c[1], B.c[1]); y += 7) R(s, Math.round(pts[0][0]) - 3, y, 7, 1, BRIDA);
        paquetes(s, pts, t, PAL[A.gr.col][3], 16, 9);
      }
    }

    // 2. Marcos de los grupos abiertos
    if (aMarco > 0.01) {
      ctx.globalAlpha = aMarco;
      for (const id in grupos) {
        const G = grupos[id], gr = G.gr, [w, alto] = gr.tam;
        G.mx = lerp(gr.c[0] - w / 2, gr.marco[0], m);
        G.my = lerp(gr.c[1] - alto / 2, gr.marco[1], m);
        marco(s, G.mx, G.my, lerp(w, gr.marco[2], m), lerp(alto, gr.marco[3], m), PAL[gr.col]);
      }
    }

    // 3. Tuberías finas entre piezas (vista despiezada)
    if (aEnlace > 0.01) {
      ctx.globalAlpha = aEnlace;
      for (const [a, b, op] of esc.enlaces) {
        const A = piezas[a], B = piezas[b];
        if (!A || !B) continue;
        const pts = ruta(A.p, B.p, op), pal = PAL[A.hi.col || A.gr.col];
        trazo(s, pts, 3, FONDO);
        trazo(s, pts, 1, pal[1]);
        if (aEnlace > 0.4) paquetes(s, pts, t, pal[3], 12, 8);
      }
    }

    // 4. Líneas guía de la vista explosionada (de la carcasa a cada pieza mientras sale)
    for (const id in piezas) {
      const { q, gr, p } = piezas[id], aGuia = q * (1 - q) * 2.4;
      if (aGuia < 0.04) continue;
      const c = grupos[gr.id].c, pasos = Math.floor(Math.hypot(p[0] - c[0], p[1] - c[1]) / 3);
      ctx.globalAlpha = aGuia;
      for (let j = 1; j < pasos; j++) R(s, lerp(c[0], p[0], j / pasos), lerp(c[1], p[1], j / pasos), 1, 1, PAL[gr.col][2]);
    }

    // 5. Carcasas (fábrica, depósito, armario) que se abren y se desvanecen
    if (aCarcasa > 0.01) {
      ctx.globalAlpha = aCarcasa;
      for (const id in grupos) carcasa(s, grupos[id].gr, grupos[id].c[0], grupos[id].c[1], k, t, grupos[id].gi * 2.3);
    }

    // 6. Piezas y sus nombres
    for (const id in piezas) {
      const { hi, gr, q, i, p } = piezas[id];
      if (q <= 0) continue;
      const pal = PAL[hi.col || gr.col];
      ctx.globalAlpha = sat(q * 2.5);
      ficha(s, p[0], p[1], hi, pal, t, i);
      const aEt = suave(0.7, 1, q);
      if (aEt > 0.01) {
        ctx.globalAlpha = aEt;
        if (hi.lado === "der") texto(s, hi.et[idioma], p[0] + 9, p[1], "left", "#b8c3dc", FONDO);
        else texto(s, hi.et[idioma], p[0], p[1] + 10, "center", "#b8c3dc", FONDO);
      }
    }

    // 7. Pestañas de los marcos
    if (aMarco > 0.01) {
      ctx.globalAlpha = aMarco;
      for (const id in grupos) pestana(s, grupos[id].mx, grupos[id].my, PAL[grupos[id].gr.col], grupos[id].gr.et[idioma]);
    }

    // 8. Nombres de los grupos en la vista compacta
    const aNombre = 1 - suave(0, 0.3, e);
    if (aNombre > 0.01) {
      ctx.globalAlpha = aNombre;
      for (const id in grupos) {
        const { gr, c } = grupos[id];
        texto(s, gr.et[idioma], c[0] + gr.tam[0] / 2 + 4, c[1], "left", PAL[gr.col][2], FONDO);
      }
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
    const escena = ESCENAS[sec.id];
    if (!escena) return;
    const cv = document.createElement("canvas");
    cv.className = estados.length % 2 ? "izq" : "der";
    capa.appendChild(cv);
    estados.push({ sec, cv, ctx: cv.getContext("2d"), escena, visible: false, medido: false, vacio: true });
  });
  if (!estados.length) return;
  document.body.appendChild(capa);

  function mide(s) {
    const r = s.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr)), alto = Math.max(1, Math.round(r.height * dpr));
    if (s.cv.width !== w || s.cv.height !== alto) { s.cv.width = w; s.cv.height = alto; }
    s.dpr = dpr;
    s.altoCss = r.height;
    s.P = Math.max(1, Math.floor(Math.min(w / ANCHO, alto / ALTO)));
    s.ox = Math.floor((w - ANCHO * s.P) / 2);
    s.oy = Math.floor((alto - ALTO * s.P) / 2);
    s.etiquetas = s.P / dpr >= 2.5;
    // La fuente pixel se ve nítida en múltiplos de 5 px; que los nombres quepan entre piezas vecinas
    s.fs = Math.max(10, Math.floor(Math.min(4.3 * s.P, 10 * dpr) / 5) * 5);
    s.max = parseFloat(getComputedStyle(capa).getPropertyValue("--despiece-max")) || 0.5;
    s.medido = true;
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
    const e = reducir.matches ? 1 : suave(0.03, 0.85, p);
    const a = suave(v.en0, v.en1, y) * (v.sale0 === Infinity ? 1 : 1 - suave(v.sale0, v.sale1, y)); // la última no se apaga
    s.cv.style.opacity = (a * s.max).toFixed(3);
    const ctx = s.ctx;
    if (a < 0.002) {
      if (!s.vacio) { ctx.clearRect(0, 0, s.cv.width, s.cv.height); s.vacio = true; }
      return;
    }
    s.vacio = false;
    ctx.clearRect(0, 0, s.cv.width, s.cv.height);
    dibuja(s, e, t);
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
