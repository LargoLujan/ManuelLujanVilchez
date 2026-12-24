/* Pinta el portfolio a partir de window.PORTFOLIO (generado desde el Excel) y window.TEXTOS. */
(function () {
  "use strict";
  // Contra el clickjacking: GitHub Pages no deja poner la cabecera X-Frame-Options, así que si alguien mete la web
  // en un marco de otro sitio, no se muestra (e intenta abrirse fuera del marco, si el navegador lo deja).
  if (window.top !== window.self) {
    document.documentElement.style.display = "none";
    try { window.top.location.href = window.location.href; } catch { /* el navegador lo impide: queda oculta */ }
    return;
  }
  const P = window.PORTFOLIO;
  const T = window.TEXTOS;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  if (!P) {
    document.body.insertAdjacentHTML("afterbegin", '<p class="sin-js">No se encuentran los datos (datos/portfolio.js). Ejecuta herramientas/exportar.py.</p>');
    return;
  }

  // Páginas por idioma (las genera herramientas/seo.py al publicar): «/» en castellano y «/en/» en inglés. Cada una
  // lleva data-idioma (su idioma), data-raiz (cómo volver a la raíz de la web: "" o "../") y data-otra (la otra).
  // Sin data-idioma (web/index.html abierto en local) se elige como antes: ?lang, lo guardado o el navegador.
  const RAIZ_DOC = document.documentElement.dataset;
  const RAIZ = RAIZ_DOC.raiz || "";
  const FIJO = RAIZ_DOC.idioma === "es" || RAIZ_DOC.idioma === "en" ? RAIZ_DOC.idioma : "";
  const relativa = (s) => typeof s === "string" && s && !/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(s);
  if (RAIZ) {
    // las rutas de imágenes y guías del Excel son relativas a la raíz: en /en/ hay que anteponer «../»
    const ajusta = (o) => {
      if (Array.isArray(o)) o.forEach(ajusta);
      else if (o && typeof o === "object") Object.keys(o).forEach((k) => {
        if (["imagen", "guia_es", "guia_en"].includes(k) && relativa(o[k])) o[k] = RAIZ + o[k];
        else if (o[k] && typeof o[k] === "object") ajusta(o[k]);
      });
    };
    ajusta(P);
  }
  if (FIJO && irAlIdiomaGuardado()) return;
  let idioma = elegirIdioma();
  const estado = { categoria: "todos", area: "todas", busqueda: "", grupo: null, habilidad: null, cifrasVistas: false };

  function guardado() {
    try {
      const g = localStorage.getItem("portfolio-idioma");
      return g === "es" || g === "en" ? g : "";
    } catch (_) { return ""; }
  }
  // Enlaces antiguos con ?lang=xx, o alguien que eligió el otro idioma antes y vuelve a la portada: a su página.
  function irAlIdiomaGuardado() {
    const u = new URLSearchParams(location.search).get("lang");
    const quiere = (u === "es" || u === "en") ? u : (FIJO === "es" ? guardado() : "");
    if (!quiere || quiere === FIJO || !RAIZ_DOC.otra) return false;
    location.replace(RAIZ_DOC.otra + location.hash);
    return true;
  }
  function prefiereIngles() {
    const lista = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
    for (const l of lista) {
      const base = String(l).toLowerCase().split("-")[0];
      if (["es", "ca", "gl", "eu"].includes(base)) return false;
      if (base === "en") return true;
    }
    return true;
  }

  function elegirIdioma() {
    if (FIJO) return FIJO;
    const u = new URLSearchParams(location.search).get("lang");
    if (u === "es" || u === "en") return u;
    try {
      const g = localStorage.getItem("portfolio-idioma");
      if (g === "es" || g === "en") return g;
    } catch (_) { /* almacenamiento bloqueado */ }
    // Idioma del navegador: el primero de su lista que sea castellano (o catalán, gallego, euskera) o inglés.
    // Si no hay ninguno de los dos (un reclutador francés o alemán, por ejemplo), inglés.
    const lista = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
    for (const l of lista) {
      const base = String(l).toLowerCase().split("-")[0];
      if (["es", "ca", "gl", "eu"].includes(base)) return "es";
      if (base === "en") return "en";
    }
    return "en";
  }
  const t = (k, ...a) => {
    const v = T[idioma][k];
    return typeof v === "function" ? v(...a) : (v ?? k);
  };
  const tx = (o, campo) => o[`${campo}_${idioma}`] ?? o[campo] ?? "";
  const pf = (clave) => (P.perfil[clave] ? P.perfil[clave][idioma] : "");
  const pcAttr = (o) => (o && o.pc ? ' data-pc="1"' : "");
  const pcMarca = (o) => (o && o.pc ? `<span class="pc-marca">${esc(t("porConfirmar"))}</span>` : "");
  const externo = (url) => /^https:/.test(url) ? ' target="_blank" rel="noopener"' : "";

  // ------------------------------------------------------------------ fechas y duraciones
  const ahora = new Date();
  const mesActual = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}`;
  const aMeses = (ym) => { const [a, m] = ym.split("-").map(Number); return a * 12 + (m - 1); };
  const fechaCorta = (ym) => {
    if (!ym) return t("actualidad");
    const [a, m] = ym.split("-").map(Number);
    return `${t("meses")[m - 1]} ${a}`;
  };
  const duracion = (ini, fin) => {
    const n = aMeses(fin || mesActual) - aMeses(ini) + 1;
    const a = Math.floor(n / 12), m = n % 12;
    return [a ? t("anio", a) : "", m ? t("mes", m) : ""].filter(Boolean).join(" ");
  };
  const fechaLarga = (iso) => {
    // una fecha sola (AAAA-MM-DD) se lee a mediodía local: a medianoche UTC saldría el día anterior en América
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(idioma === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  };

  // ------------------------------------------------------------------ textos fijos
  function pintaTextosFijos() {
    document.documentElement.lang = idioma;
    $$("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    $$("[data-t-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.tAria)); });
    $$("[data-t-placeholder]").forEach((el) => { el.setAttribute("placeholder", t(el.dataset.tPlaceholder)); });
    $$(".idioma button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.idioma === idioma)));
    const aviso = $("#aviso-borrador");
    aviso.hidden = !P.borrador;
    if (P.borrador) aviso.textContent = t("borrador");
  }

  // ------------------------------------------------------------------ portada
  const maquina = (() => {
    let frases = [], i = 0, j = 0, borrando = false, reloj;
    const el = $("#maquina");
    function paso() {
      const f = frases[i] || "";
      if (!borrando) {
        j++;
        el.textContent = f.slice(0, j);
        if (j >= f.length) { borrando = true; reloj = setTimeout(paso, 1900); return; }
        reloj = setTimeout(paso, 48);
      } else {
        j--;
        el.textContent = f.slice(0, j);
        if (j <= 0) { borrando = false; i = (i + 1) % frases.length; reloj = setTimeout(paso, 280); return; }
        reloj = setTimeout(paso, 22);
      }
    }
    return {
      reinicia(fs) {
        clearTimeout(reloj);
        frases = fs.filter(Boolean);
        i = 0; j = 0; borrando = false;
        if (reducir.matches) { el.textContent = frases[0] || ""; return; }
        paso();
      },
    };
  })();

  function boton(e, clase = "", etiqueta) {
    return `<a class="boton boton-${esc(e.icono || e.id)} ${clase}" href="${esc(e.url)}"${externo(e.url)}>${icono(e.icono || e.id)}<span>${esc(etiqueta || tx(e, "etiqueta"))}</span></a>`;
  }

  // CV en PDF (lo genera herramientas/generar_cv.py en el idioma de la página). Ahora no se publica: el botón
  // solo aparece si index.html carga datos/cv.js (ver LEEME.md, «Volver a mostrar el CV»).
  function botonCv() {
    const cv = window.CV;
    if (!cv || !cv[idioma]) return "";
    const nombre = cv[idioma].split("/").pop();
    return `<a class="boton boton-cv" href="${esc(cv[idioma])}" download="${esc(nombre)}" type="application/pdf"
      title="${esc(t("cvNota", fechaLarga(cv.fecha)))}">${icono("descarga")}<span>${esc(t("cv"))}</span></a>`;
  }

  function pintaPortada() {
    $("#nombre").textContent = pf("nombre");
    $("#titular").textContent = pf("titular");
    $("#frase").textContent = pf("frase");
    $("#ubicacion").textContent = pf("ubicacion");
    $(".pin").innerHTML = icono("pin");
    const principales = P.enlaces.filter((e) => e.principal);
    const cv = botonCv();
    $("#acciones-principales").innerHTML = principales.map((e) => boton(e)).join("") + cv;
    $("#acciones-contacto").innerHTML = principales
      .map((e) => (e.id === "linkedin" ? boton(e, "boton-grande", t("escribeLinkedin")) : boton(e, "boton-fantasma"))).join("")
      + cv;
    $("#contacto-texto").textContent = pf("contacto");
    const frases = pf("rotativos").split("|");
    maquina.reinicia(frases);
  }

  // ------------------------------------------------------------------ cifras
  function pintaCifras() {
    $("#cifras").innerHTML = P.cifras.map((c) => `
      <div class="cifra marco"${pcAttr(c)}>
        <p class="cifra-num"><span class="cifra-valor" data-valor="${c.valor}">${esc(c.prefijo)}${Math.round(c.valor)}${esc(c.sufijo)}</span></p>
        <p class="cifra-texto">${esc(tx(c, "texto"))}</p>${pcMarca(c)}
      </div>`).join("");
    if (estado.cifrasVistas || reducir.matches) return;
    $$(".cifra-valor").forEach((el) => { el.dataset.final = el.textContent; el.textContent = el.textContent.replace(/\d+/, "0"); });
  }
  function cuentaCifras() {
    if (estado.cifrasVistas) return;
    estado.cifrasVistas = true;
    $$(".cifra-valor").forEach((el) => {
      const fin = Number(el.dataset.valor);
      const plantilla = el.dataset.final || el.textContent;
      if (reducir.matches) { el.textContent = plantilla; return; }
      const t0 = performance.now();
      const paso = (ts) => {
        const k = Math.min(1, (ts - t0) / 1300);
        const v = Math.round(fin * (1 - Math.pow(1 - k, 3)));
        el.textContent = plantilla.replace(/\d+/, String(v));
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
  }

  // ------------------------------------------------------------------ sobre mí
  const ICONO_APORTO = { rendimiento: "rayo", estandares: "bloques", cicd: "ciclo", calidad: "escudo", ia: "robot", negocio: "personas" };
  function pintaSobreMi() {
    $("#resumen").textContent = pf("resumen");
    $("#recorrido").textContent = pf("recorrido");
    $("#diferencial").textContent = pf("diferencial");
    const stack = pf("stack") ? [pf("stack")] : P.habilidades.filter((h) => h.nivel === "Consolidado").slice(0, 8).map((h) => tx(h, "habilidad"));
    const filas = [
      [t("fRol"), pf("titular")],
      [t("fDonde"), pf("ubicacion")],
      [t("fIdiomas"), pf("idiomas")],
      P.perfil.modalidad ? [t("fModalidad"), pf("modalidad"), P.perfil.modalidad] : null,
      [t("fStack"), stack.join(" · ")],
    ].filter(Boolean);
    $("#ficha").innerHTML = filas.map(([k, v, o]) => `<div${pcAttr(o)}><dt>${esc(k)}</dt><dd>${esc(v)}${pcMarca(o)}</dd></div>`).join("");
    $("#aporto").innerHTML = P.aporto.map((a) => `
      <article class="aporte marco"${pcAttr(a)}>
        <span class="aporte-icono">${icono(ICONO_APORTO[a.id] || "bloques")}</span>
        <h4>${esc(tx(a, "titulo"))}</h4>
        <p>${esc(tx(a, "texto"))}</p>${pcMarca(a)}
      </article>`).join("");
  }

  // ------------------------------------------------------------------ recorrido
  function grupos() {
    const g = new Map();
    for (const e of P.experiencia) {
      if (!g.has(e.grupo)) g.set(e.grupo, []);
      g.get(e.grupo).push(e);
    }
    return Array.from(g, ([id, roles]) => {
      roles = roles.slice().sort((a, b) => (b.fin || "9999").localeCompare(a.fin || "9999") || b.inicio.localeCompare(a.inicio));
      const ini = roles.map((r) => r.inicio).sort()[0];
      const actual = roles.some((r) => !r.fin);
      const fin = actual ? "" : roles.map((r) => r.fin).sort().slice(-1)[0];
      const tipos = new Set(roles.map((r) => r.tipo));
      const tipo = tipos.size > 1 ? "mixto" : [...tipos][0];
      const cabeza = roles.slice().sort((a, b) =>
        (b.fin || "9999").localeCompare(a.fin || "9999") || (aMeses(b.fin || mesActual) - aMeses(b.inicio)) - (aMeses(a.fin || mesActual) - aMeses(a.inicio)))[0];
      return { id, roles, ini, fin, actual, tipo, cabeza, empresa: cabeza.empresa };
    }).sort((a, b) => a.ini.localeCompare(b.ini));
  }
  const ETQ_TIPO = { datos: "tipoDatos", operaciones: "tipoOps", mixto: "tipoMixto" };

  function rolHtml(r) {
    const logros = tx(r, "logros");
    return `
      <article class="rol"${pcAttr(r)} id="rol-${esc(r.id)}">
        <h4>${esc(tx(r, "puesto"))}</h4>
        <p class="rol-meta">${esc(r.empresa)} · ${esc(fechaCorta(r.inicio))} – ${esc(fechaCorta(r.fin))} · ${esc(duracion(r.inicio, r.fin))} · ${esc(tx(r, "lugar"))}</p>
        ${tx(r, "resumen") ? `<p>${esc(tx(r, "resumen"))}</p>` : ""}
        ${logros.length ? `<ul class="logros">${logros.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
        ${r.stack.length ? `<ul class="chips chips-mini">${r.stack.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
        ${pcMarca(r)}
      </article>`;
  }
  // Escena pixel art de cada etapa (hoja Etapas del Excel)
  function escenaHtml(g, perezosa) {
    const e = P.etapas && P.etapas[g.id];
    if (!e) return "";
    return `<figure class="etapa-escena"><img src="${esc(e.imagen)}" alt="${esc(tx(e, "alt"))}" width="384" height="216"
      decoding="async"${perezosa ? ' loading="lazy"' : ""}><canvas width="384" height="216" aria-hidden="true"></canvas></figure>`;
  }
  function etapaHtml(g, perezosa = false) {
    return `
      <header class="etapa-cabecera">
        <div class="etapa-datos">
          <h3>${esc(g.empresa)}</h3>
          <p>${esc(fechaCorta(g.ini))} – ${esc(fechaCorta(g.fin))} · ${esc(duracion(g.ini, g.fin))} · ${esc(t("rolesEtapa", g.roles.length))}
            <span class="tipo tipo-${g.tipo}">${esc(t(ETQ_TIPO[g.tipo]))}</span></p>
        </div>
        ${escenaHtml(g, perezosa)}
      </header>
      ${g.roles.map(rolHtml).join("")}`;
  }
  // Transición de pixelado: la escena aparece de bloques grandes a nítida
  function pixela(fig) {
    if (!fig || reducir.matches) return;
    const img = $("img", fig), lienzo = $("canvas", fig);
    const ctx = lienzo.getContext("2d");
    const peq = document.createElement("canvas"), pctx = peq.getContext("2d");
    const W = lienzo.width, H = lienzo.height, pasos = [48, 32, 24, 16, 12, 8, 6, 4, 3, 2];
    let k = 0;
    const dibuja = () => {
      if (!fig.isConnected) return;
      if (k >= pasos.length) { fig.classList.remove("animando"); return; }
      const f = pasos[k++];
      peq.width = Math.ceil(W / f); peq.height = Math.ceil(H / f);
      pctx.drawImage(img, 0, 0, peq.width, peq.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(peq, 0, 0, W, H);
      setTimeout(dibuja, 42);
    };
    const empieza = () => { fig.classList.add("animando"); dibuja(); };
    if (img.complete && img.naturalWidth) empieza(); else img.addEventListener("load", empieza, { once: true });
  }
  function pintaRecorrido() {
    const gs = grupos();
    if (!estado.grupo || !gs.some((g) => g.id === estado.grupo)) estado.grupo = (gs.find((g) => g.actual) || gs[gs.length - 1]).id;
    const n = gs.length;
    $("#mapa").style.setProperty("--n", n);
    $("#mapa").innerHTML = `<span class="mapa-camino" aria-hidden="true"></span>` + gs.map((g, i) => `
      <button type="button" role="tab" class="nodo nodo-${g.tipo}" id="nodo-${esc(g.id)}" data-grupo="${esc(g.id)}"
        aria-selected="${g.id === estado.grupo}" aria-controls="etapa" tabindex="${g.id === estado.grupo ? 0 : -1}" style="--i:${i}">
        <span class="nodo-punto" aria-hidden="true"></span>
        <span class="nodo-anio">${g.ini.slice(0, 4)}${g.actual ? `–${esc(t("hoy"))}` : g.fin.slice(0, 4) !== g.ini.slice(0, 4) ? `–${g.fin.slice(2, 4)}` : ""}</span>
        <span class="nodo-empresa">${esc(g.empresa.split(" · ").slice(-1)[0])}</span>
        <span class="nodo-puesto">${esc(tx(g.cabeza, "puesto"))}</span>
      </button>`).join("") + `<span class="mapa-marcador" aria-hidden="true"><img src="${RAIZ}assets/retrato/marcador.webp" alt="" width="384" height="48" draggable="false"></span>`;
    seleccionaGrupo(estado.grupo, null);
    $("#todas").innerHTML = gs.slice().reverse().map((g) => `<section class="etapa marco">${etapaHtml(g, true)}</section>`).join("");
  }
  function seleccionaGrupo(id, foco = true) {
    const gs = grupos();
    const i = gs.findIndex((g) => g.id === id);
    if (i < 0) return;
    estado.grupo = id;
    let elegido = null;
    $$("#mapa .nodo").forEach((b) => {
      const sel = b.dataset.grupo === id;
      b.setAttribute("aria-selected", String(sel));
      b.tabIndex = sel ? 0 : -1;
      if (sel) elegido = b;
      if (sel && foco) b.focus({ preventScroll: true });
    });
    $("#mapa").style.setProperty("--sel", i);
    // En pantallas estrechas el recorrido se desliza: centra la etapa elegida (y su marcador) sin mover la página
    const franja = $("#mapa").closest(".mapa-scroll");
    if (franja && elegido && franja.scrollWidth > franja.clientWidth) {
      franja.scrollTo({ left: elegido.offsetLeft + elegido.offsetWidth / 2 - franja.clientWidth / 2,
        behavior: foco === null || reducir.matches ? "auto" : "smooth" });
    }
    const panel = $("#etapa");
    panel.setAttribute("aria-labelledby", `nodo-${id}`);
    panel.innerHTML = etapaHtml(gs[i]);
    panel.classList.remove("entra");
    void panel.offsetWidth;
    panel.classList.add("entra");
    if (foco !== null) pixela($(".etapa-escena", panel));
  }

  // ------------------------------------------------------------------ proyectos
  const CATS = { datos: "catDatos", ia: "catIa", ml: "catMl", web: "catWeb" };
  const ICONO_CAT = { datos: "bloques", ia: "robot", ml: "cuaderno", web: "codigo" };
  function pintaProyectos() {
    const cuenta = {};
    P.proyectos.forEach((p) => { cuenta[p.categoria] = (cuenta[p.categoria] || 0) + 1; });
    const cats = ["todos", ...Object.keys(CATS).filter((c) => cuenta[c])];
    $("#filtros-proyectos").innerHTML = cats.map((c) => `
      <button type="button" class="chip-filtro" data-cat="${c}" aria-pressed="${estado.categoria === c}">
        ${c === "todos" ? esc(t("todos")) : esc(t(CATS[c]))} <span class="cuenta">${c === "todos" ? P.proyectos.length : cuenta[c]}</span>
      </button>`).join("");
    $("#lista-proyectos").innerHTML = P.proyectos.map(proyectoHtml).join("");
    filtraProyectos();
  }
  function accion(url, etiqueta, ico, clase = "") {
    return url ? `<a class="mini-boton ${clase}" href="${esc(url)}"${externo(url)}>${icono(ico)}<span>${esc(etiqueta)}</span></a>` : "";
  }
  function proyectoHtml(p) {
    const img = p.imagen ? `<div class="proyecto-imagen"><img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" loading="lazy" decoding="async" width="800" height="418"></div>` : "";
    const probar = p.comando ? `
      <details class="probar">
        <summary>${icono("terminal")}<span>${esc(t("probar"))}</span></summary>
        <p>${esc(t("probarTexto"))}</p>
        <div class="comando"><code>${esc(p.comando)}</code>
          <button type="button" class="copiar" data-copiar="${esc(p.comando)}" aria-label="${esc(t("copiar"))}">${icono("copiar")}<span>${esc(t("copiar"))}</span></button>
        </div>
      </details>` : "";
    return `
      <article class="proyecto marco${p.destacado ? " destacado" : ""}" id="p-${esc(p.id)}" data-cat="${esc(p.categoria)}"${pcAttr(p)}>
        ${img}
        <div class="proyecto-cuerpo">
          <p class="proyecto-cat">${icono(ICONO_CAT[p.categoria] || "bloques")}<span>${esc(t(CATS[p.categoria]))}</span>
            ${p.destacado ? `<span class="sello">${esc(t("destacado"))}</span>` : ""}${p.version ? `<span class="version">${esc(p.version)}</span>` : ""}</p>
          <h3>${esc(p.nombre)}</h3>
          ${tx(p, "subtitulo") ? `<p class="proyecto-sub">${esc(tx(p, "subtitulo"))}</p>` : ""}
          <p class="proyecto-desc">${esc(tx(p, "descripcion"))}</p>
          ${p.tecnologias.length ? `<ul class="chips chips-mini">${p.tecnologias.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
          <div class="proyecto-acciones">
            ${accion(tx(p, "guia"), t("guia"), "libro", "principal")}
            ${p.demo ? `<a class="mini-boton principal" href="${esc(p.demo)}"${externo(p.demo)}>${icono("play")}<span>${esc(t("demo"))}</span></a>` : ""}
            ${accion(p.repo, t("codigo"), "codigo")}
            ${accion(p.docs, t("docs"), "libro")}
            ${accion(p.cuaderno, t("cuaderno"), "cuaderno")}
            ${accion(p.kaggle, t("kaggle"), "kaggle")}
            ${accion(p.version_url, `${t("version")} ${p.version || ""}`.trim(), "etiqueta")}
          </div>
          ${p.demo && tx(p, "demo_nota") ? `<p class="nota">${esc(tx(p, "demo_nota"))}</p>` : ""}
          ${probar}
          ${pcMarca(p)}
        </div>
      </article>`;
  }
  function filtraProyectos() {
    $$("#filtros-proyectos .chip-filtro").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === estado.categoria)));
    $$("#lista-proyectos .proyecto").forEach((el) => {
      el.hidden = !(estado.categoria === "todos" || el.dataset.cat === estado.categoria);
    });
  }
  async function copia(boton) {
    const texto = boton.dataset.copiar;
    const etiqueta = boton.querySelector("span");
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(texto); ok = true; }
    } catch (_) { ok = false; }
    if (!ok) {
      const code = boton.parentElement.querySelector("code");
      const r = document.createRange();
      r.selectNodeContents(code);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
    }
    etiqueta.textContent = ok ? t("copiado") : t("noCopiado");
    setTimeout(() => { etiqueta.textContent = t("copiar"); }, 2200);
  }

  // ------------------------------------------------------------------ habilidades
  const NIVELES = ["Consolidado", "Con experiencia", "Aprendiendo"];
  const claveNivel = (n) => n.replace(/ /g, "_");
  function pintaHabilidades() {
    const cuenta = {};
    P.habilidades.forEach((h) => { cuenta[h.area] = (cuenta[h.area] || 0) + 1; });
    const areas = ["todas", ...Object.keys(P.areas).filter((a) => cuenta[a])];
    $("#filtros-areas").innerHTML = areas.map((a) => `
      <button type="button" class="chip-filtro" data-area="${esc(a)}" aria-pressed="${estado.area === a}">
        ${a === "todas" ? esc(t("todas")) : esc(P.areas[a][idioma])}</button>`).join("");
    $("#niveles").innerHTML = NIVELES.filter((n) => P.habilidades.some((h) => h.nivel === n)).map((n) => `
      <section class="nivel nivel-${claveNivel(n)}" data-nivel="${esc(n)}">
        <h3><span class="nivel-barra" aria-hidden="true"></span>${esc(t(`nivel_${claveNivel(n)}`))} <span class="cuenta"></span></h3>
        <p class="nivel-desc">${esc(t(`desc_${claveNivel(n)}`))}</p>
        <ul class="habs">${P.habilidades.filter((h) => h.nivel === n).map((h) => `
          <li${pcAttr(h)}><button type="button" class="hab" data-hab="${esc(h.habilidad_es)}" data-area="${esc(h.area)}"
            aria-pressed="${estado.habilidad === h.habilidad_es}">${esc(tx(h, "habilidad"))}${h.pc ? " *" : ""}</button></li>`).join("")}
        </ul>
      </section>`).join("");
    filtraHabilidades();
    pintaRadar();
    pintaDonde();
  }

  // Gráfica de araña: un eje por área; verde = consolidadas, ámbar = todas las que tiene
  const RADAR = { c: 200, r: 128, etiqueta: 166 };
  function areasRadar() {
    return Object.keys(P.areas).map((id) => {
      const hs = P.habilidades.filter((h) => h.area === id);
      const n = (nivel) => hs.filter((h) => h.nivel === nivel).length;
      return { id, hs, total: hs.length, cons: n("Consolidado"), exp: n("Con experiencia"), apr: n("Aprendiendo") };
    }).filter((a) => a.total);
  }
  const punto = (i, n, k) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [RADAR.c + Math.cos(ang) * k, RADAR.c + Math.sin(ang) * k];
  };
  const poligono = (vals, max, n) => vals.map((v, i) => punto(i, n, (RADAR.r * v) / max).map((x) => x.toFixed(1)).join(",")).join(" ");
  function pintaRadar() {
    const as = areasRadar(), n = as.length;
    if (n < 3) { $(".radar-zona").hidden = true; return; }
    const max = Math.max(...as.map((a) => a.total));
    const anillos = [0.25, 0.5, 0.75, 1].map((k) => `<polygon class="radar-anillo" points="${poligono(as.map(() => max * k), max, n)}"/>`).join("");
    const ejes = as.map((a, i) => { const [x, y] = punto(i, n, RADAR.r); return `<line class="radar-eje-linea" data-area="${esc(a.id)}" x1="${RADAR.c}" y1="${RADAR.c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join("");
    const vertices = as.map((a, i) => { const [x, y] = punto(i, n, (RADAR.r * a.total) / max); return `<rect class="radar-vertice" data-area="${esc(a.id)}" x="${(x - 5).toFixed(1)}" y="${(y - 5).toFixed(1)}" width="10" height="10"/>`; }).join("");
    const barrido = punto(0, n, RADAR.r);
    $("#radar").innerHTML = `
      <svg viewBox="0 0 400 400" role="img" aria-label="${esc(t("radarAria"))}">
        <g class="radar-fondo">${anillos}${ejes}</g>
        <g class="radar-barrido" aria-hidden="true"><path d="M${RADAR.c} ${RADAR.c} L${barrido[0].toFixed(1)} ${barrido[1].toFixed(1)} A${RADAR.r} ${RADAR.r} 0 0 1 ${punto(0.5, 8, RADAR.r).map((x) => x.toFixed(1)).join(" ")} Z"/></g>
        <g class="radar-datos">
          <polygon class="radar-todas" points="${poligono(as.map((a) => a.total), max, n)}"/>
          <polygon class="radar-cons" points="${poligono(as.map((a) => a.cons), max, n)}"/>
          ${vertices}
        </g>
      </svg>` + as.map((a, i) => {
        const [x, y] = punto(i, n, RADAR.etiqueta);
        return `<button type="button" class="radar-etiqueta" data-radar-area="${esc(a.id)}" style="left:${(x / 4).toFixed(2)}%;top:${(y / 4).toFixed(2)}%"
          aria-pressed="${estado.area === a.id}"><span>${esc(P.areas[a.id][idioma])}</span><small>${a.total}</small></button>`;
      }).join("");
    actualizaRadar();
  }
  function actualizaRadar(vista) {
    const as = areasRadar();
    const sel = vista || (estado.area !== "todas" ? estado.area : null);
    $$("#radar .radar-etiqueta").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.radarArea === estado.area)));
    $$("#radar [data-area]").forEach((el) => el.classList.toggle("activo", el.dataset.area === sel));
    const info = $("#radar-info");
    const a = as.find((x) => x.id === sel);
    if (!a) {
      info.innerHTML = `
        <ul class="radar-leyenda">
          <li><span class="muestra muestra-cons"></span>${esc(t("radarCons"))}</li>
          <li><span class="muestra muestra-todas"></span>${esc(t("radarTodas"))}</li>
        </ul>
        <p>${esc(t("radarAyuda"))}</p>`;
      return;
    }
    const d = dondeDe(a.hs);
    const items = [
      ...d.grupos.map((g) => `<li><a href="#experiencia" data-ir-grupo="${esc(g.id)}">${icono("personas")}<span>${esc(g.corto)}</span></a></li>`),
      ...d.prys.map((p) => `<li><a href="#p-${esc(p.id)}" data-ir-proyecto="${esc(p.id)}">${icono(ICONO_CAT[p.categoria] || "bloques")}<span>${esc(p.nombre)}</span></a></li>`),
    ];
    info.innerHTML = `
      <h3>${esc(P.areas[a.id][idioma])}</h3>
      <p class="radar-cuenta">${esc(t("radarCuenta", a.cons, a.exp, a.apr))}</p>
      <ul class="chips chips-mini">${a.hs.map((h) => `<li class="nivel-${claveNivel(h.nivel)}">${esc(tx(h, "habilidad"))}</li>`).join("")}</ul>
      <h4>${esc(t("radarDonde"))}</h4>
      ${items.length ? `<ul class="donde-lista">${items.join("")}</ul>` : `<p>${esc(t("radarSinDonde"))}</p>`}
      ${vista ? "" : `<button type="button" class="enlace-boton" data-radar-area="todas">${esc(t("radarVerTodas"))}</button>`}`;
  }
  function eligeArea(id) {
    estado.area = id && id === estado.area ? "todas" : id || "todas";
    estado.habilidad = null;
    filtraHabilidades();
    actualizaRadar();
    pintaDonde();
  }
  // Experiencias (por empresa) y proyectos donde se aplican unas habilidades
  function dondeDe(habs) {
    const ids = new Set(habs.flatMap((h) => h.donde));
    const vistos = new Set();
    const gs = P.experiencia.filter((e) => ids.has(e.id)).map((e) => e.grupo).filter((g) => !vistos.has(g) && vistos.add(g));
    const todos = grupos();
    return {
      grupos: gs.map((g) => todos.find((x) => x.id === g)).filter(Boolean)
        .map((g) => ({ id: g.id, corto: g.empresa.split(" · ").slice(-1)[0] })),
      prys: P.proyectos.filter((p) => ids.has(p.id)),
    };
  }
  function filtraHabilidades() {
    $$("#filtros-areas .chip-filtro").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.area === estado.area)));
    const q = norm(estado.busqueda.trim());
    let total = 0;
    $$("#niveles .nivel").forEach((sec) => {
      let n = 0;
      $$(".hab", sec).forEach((b) => {
        const ok = (estado.area === "todas" || b.dataset.area === estado.area) && (!q || norm(b.textContent).includes(q));
        b.parentElement.hidden = !ok;
        if (ok) n++;
      });
      $(".cuenta", sec).textContent = n;
      sec.classList.toggle("vacio", n === 0);
      total += n;
    });
    $("#hab-vacio").hidden = total > 0;
  }
  function pintaDonde() {
    const caja = $("#donde");
    $$(".proyecto.resaltado, .nodo.resaltado").forEach((el) => el.classList.remove("resaltado"));
    const h = P.habilidades.find((x) => x.habilidad_es === estado.habilidad);
    $$("#niveles .hab").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hab === estado.habilidad)));
    if (!h) {
      caja.hidden = true; caja.innerHTML = "";
      if (estado.area !== "todas") {
        const d = dondeDe(P.habilidades.filter((x) => x.area === estado.area));
        d.prys.forEach((p) => $(`#p-${CSS.escape(p.id)}`)?.classList.add("resaltado"));
        d.grupos.forEach((g) => $(`#nodo-${CSS.escape(g.id)}`)?.classList.add("resaltado"));
      }
      return;
    }
    const exps = h.donde.map((id) => P.experiencia.find((e) => e.id === id)).filter(Boolean);
    const prys = h.donde.map((id) => P.proyectos.find((p) => p.id === id)).filter(Boolean);
    prys.forEach((p) => $(`#p-${CSS.escape(p.id)}`)?.classList.add("resaltado"));
    exps.forEach((e) => $(`#nodo-${CSS.escape(e.grupo)}`)?.classList.add("resaltado"));
    const items = [
      ...exps.map((e) => `<li><a href="#experiencia" data-ir-grupo="${esc(e.grupo)}">${icono("personas")}<span>${esc(tx(e, "puesto"))} · ${esc(e.empresa)}</span></a></li>`),
      ...prys.map((p) => `<li><a href="#p-${esc(p.id)}" data-ir-proyecto="${esc(p.id)}">${icono(ICONO_CAT[p.categoria] || "bloques")}<span>${esc(p.nombre)}</span></a></li>`),
    ];
    caja.hidden = false;
    caja.innerHTML = `
      <div class="donde-cabecera"><h3>${esc(t("dondeTitulo", tx(h, "habilidad")))}</h3>
        <button type="button" class="asistente-cerrar" data-cerrar-donde aria-label="${esc(t("cerrar"))}">×</button></div>
      ${items.length ? `<ul class="donde-lista">${items.join("")}</ul>` : `<p>${esc(t("sinDonde"))}</p>`}`;
  }

  // ------------------------------------------------------------------ método, comunidad, formación, roles
  function pintaMetodo() {
    $("#tuberia").innerHTML = P.metodo.map((m) => `
      <li class="paso marco"${pcAttr(m)} style="--i:${Number(m.paso) - 1}">
        <span class="paso-num">${esc(m.paso)}</span>
        <h3>${esc(tx(m, "titulo"))}</h3>
        <p>${esc(tx(m, "texto"))}</p>${pcMarca(m)}
      </li>`).join("");
  }
  const ICONO_TIPO = { Hilo: "hilo", Idea: "idea", LinkedIn: "linkedin" };
  // Comunidad: lo del Excel y las publicaciones públicas de LinkedIn (herramientas/linkedin_sync.py), de la más
  // reciente a la más antigua. Se ven las primeras VISIBLES_COMUNIDAD y el resto con «Ver más».
  const VISIBLES_COMUNIDAD = 6;
  function pintaComunidad() {
    const sobran = Math.max(0, P.comunidad.length - VISIBLES_COMUNIDAD);
    const boton = $("#ver-mas-comunidad");
    boton.hidden = !sobran;
    boton.textContent = estado.comunidadAbierta ? t("verMenos") : t("verMas", sobran);
    boton.setAttribute("aria-expanded", String(!!estado.comunidadAbierta));
    $("#lista-comunidad").innerHTML = P.comunidad.map((c, i) => `
      <li class="aporte-comunidad marco"${pcAttr(c)}${i >= VISIBLES_COMUNIDAD && !estado.comunidadAbierta ? " hidden" : ""}>
        <p class="comunidad-meta"><span class="tipo-c">${icono(ICONO_TIPO[c.tipo_es] || "hilo")}<span>${esc(tx(c, "tipo"))}</span></span>
          <time datetime="${esc(c.fecha)}">${esc(fechaLarga(c.fecha))}</time></p>
        <h3><a href="${esc(c.url)}"${externo(c.url)}>${esc(tx(c, "titulo"))}</a></h3>
        ${tx(c, "resumen") ? `<p>${esc(tx(c, "resumen"))}</p>` : ""}${pcMarca(c)}
      </li>`).join("");
  }
  // Aportaciones: cifras por tipo y las más recientes; la lista entera está en su página (aportaciones/ y
  // en/contributions/, que genera herramientas/seo.py sin JavaScript).
  const ICONO_APORTE = { respuesta: "hilo", hilo: "fabric", idea: "idea", codigo: "github", guia: "libro", video: "play", publicacion: "linkedin" };
  const VISIBLES_APORTES = 6;
  const urlAporte = (a) => (idioma === "en" && a.url_en) || a.url;
  function pintaAportaciones() {
    const lista = P.aportaciones || [];
    const sec = $("#aportaciones");
    if (!sec) return;
    sec.hidden = !lista.length;
    const n = (tipo) => lista.filter((a) => a.tipo === tipo).length;
    const soluciones = lista.filter((a) => /^(Solución aceptada|Accepted solution)/.test(a.resultado_es || "")).length;
    const cuentas = [["respuesta", n("respuesta")], ["soluciones", soluciones], ["hilo", n("hilo")], ["idea", n("idea")],
      ["codigo", n("codigo")], ["guia", n("guia")]].filter(([, v]) => v);
    $("#aportes-cifras").innerHTML = cuentas.map(([k, v]) =>
      `<li class="marco"><strong>${v}</strong> <span>${esc(t("aporteCuenta")[k](v))}</span></li>`).join("");
    $("#lista-aportaciones").innerHTML = lista.slice(0, VISIBLES_APORTES).map((a) => `
      <li class="aporte-comunidad marco">
        <p class="comunidad-meta"><span class="tipo-c">${icono(ICONO_APORTE[a.tipo] || "hilo")}<span>${esc(t("aporteTipo")[a.tipo] || a.tipo)}</span></span>
          <time datetime="${esc(a.fecha)}">${esc(fechaLarga(a.fecha))}</time></p>
        <h3><a href="${esc(urlAporte(a))}"${externo(urlAporte(a))}>${esc(tx(a, "titulo"))}</a></h3>
        <p>${esc(tx(a, "donde"))}${tx(a, "resultado") ? ` · <strong class="aporte-resultado">${esc(tx(a, "resultado"))}</strong>` : ""}</p>
      </li>`).join("");
    const ver = $("#ver-aportaciones");
    ver.textContent = t("verAportaciones", lista.length);
    // siempre desde la raíz («../en/...» en la página inglesa), para que valga también en «/en» sin barra final
    ver.href = RAIZ + (idioma === "en" ? "en/contributions/" : "aportaciones/");
  }
  function pintaFormacion() {
    $("#lista-formacion").innerHTML = P.formacion.map((f) => {
      const ico = f.tipo_es === "Estudios" ? "birrete" : "medalla";
      const nombre = esc(tx(f, "nombre"));
      return `
      <article class="titulo-formacion marco"${pcAttr(f)}>
        <span class="formacion-icono">${icono(ico)}</span>
        <div><p class="formacion-tipo">${esc(tx(f, "tipo"))}</p>
          <h3>${f.url ? `<a href="${esc(f.url)}"${externo(f.url)}>${nombre}</a>` : nombre}</h3>
          ${f.emisor ? `<p class="formacion-emisor">${esc(f.emisor)}</p>` : ""}${pcMarca(f)}</div>
      </article>`;
    }).join("") + `
      <article class="titulo-formacion marco">
        <span class="formacion-icono">${icono("hilo")}</span>
        <div><p class="formacion-tipo">${esc(t("fIdiomas"))}</p><h3>${esc(pf("idiomas"))}</h3></div>
      </article>`;
    $("#lista-roles").innerHTML = P.roles.map((r) => `<li${pcAttr(r)}>${esc(r.rol)}</li>`).join("");
    $("#roles").hidden = !P.roles.length;
  }

  // ------------------------------------------------------------------ mini-yo de cada sección
  // Sección → tira de fotogramas de assets/miniyo («-anim.webp», hecha con SpriteCook). Solo salen los que tienen
  // animación de verdad (cuadros > 1); los demás tienen ya su imagen quieta y esperan a tener su tira.
  const MINIYO = {
    impacto: { img: "cifras", cuadros: 10, fps: 8, tam: 136 }, "sobre-mi": { img: "sobre-mi" }, proyectos: { img: "proyectos", cuadros: 8, fps: 8, tam: 142 },
    habilidades: { img: "habilidades" }, metodo: { img: "metodo" }, comunidad: { img: "comunidad" },
    formacion: { img: "formacion" }, contacto: { img: "contacto" },
  };
  function pintaMiniyos() {
    Object.entries(MINIYO).forEach(([sec, m]) => {
      const env = $(`#${sec} .envoltura`);
      if (!env || $(".miniyo", env) || !(m.cuadros > 1)) return;
      env.insertAdjacentHTML("afterbegin", `
        <div class="miniyo" data-miniyo="${m.img}" aria-hidden="true"
          style="--cuadros:${m.cuadros};--tam:${m.tam}px;--duracion:${(m.cuadros / (m.fps || 8)).toFixed(3)}s">
          <span class="miniyo-bocadillo"></span>
          <span class="miniyo-marco"><img src="${RAIZ}assets/miniyo/${m.img}-anim.webp" alt="" loading="lazy" decoding="async" draggable="false"></span>
        </div>`);
    });
  }
  const vueltasMiniyo = {};
  function hablaMiniyo(el) {
    // al pulsarlo: primero «¡Hola!» y, en los clics siguientes, una frase de su sección
    const frases = [t("miniyoHola"), ...(t("miniyo")[el.dataset.miniyo] || [])];
    const n = vueltasMiniyo[el.dataset.miniyo] = ((vueltasMiniyo[el.dataset.miniyo] ?? -1) + 1) % frases.length;
    const b = $(".miniyo-bocadillo", el);
    b.textContent = frases[n];
    el.classList.remove("habla");
    void el.offsetWidth;
    el.classList.add("habla");
    clearTimeout(el._reloj);
    el._reloj = setTimeout(() => el.classList.remove("habla"), 2600);
  }
  document.addEventListener("click", (ev) => {
    const m = ev.target.closest(".miniyo");
    if (m) hablaMiniyo(m);
  });

  // ------------------------------------------------------------------ todo
  function pintaTodo() {
    pintaTextosFijos();
    pintaPortada();
    pintaCifras();
    pintaSobreMi();
    pintaRecorrido();
    pintaProyectos();
    pintaHabilidades();
    pintaMetodo();
    pintaComunidad();
    pintaAportaciones();
    pintaFormacion();
    document.dispatchEvent(new CustomEvent("portfolio:idioma", { detail: idioma }));
  }

  function cambiaIdioma(nuevo) {
    if (nuevo === idioma) return;
    try { localStorage.setItem("portfolio-idioma", nuevo); } catch (_) { /* nada */ }
    if (FIJO && RAIZ_DOC.otra) { location.href = RAIZ_DOC.otra + location.hash; return; }  // cada idioma, su página
    idioma = nuevo;
    try {
      const u = new URL(location.href);
      u.searchParams.set("lang", idioma);
      history.replaceState(null, "", u);
    } catch (_) { /* file:// en algunos navegadores */ }
    pintaTodo();
    if (estado.cifrasVistas) $$(".cifra-valor").forEach((el) => { el.textContent = el.dataset.final || el.textContent; });
  }

  // ------------------------------------------------------------------ eventos
  function irAGrupo(id) {
    seleccionaGrupo(id, false);
    $("#experiencia").scrollIntoView({ behavior: reducir.matches ? "auto" : "smooth" });
  }
  function irAProyecto(id) {
    estado.categoria = "todos";
    filtraProyectos();
    const el = $(`#p-${CSS.escape(id)}`);
    if (!el) return;
    el.scrollIntoView({ behavior: reducir.matches ? "auto" : "smooth", block: "center" });
    el.classList.remove("destello");
    void el.offsetWidth;
    el.classList.add("destello");
  }

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button, a");
    if (!b) return;
    if (b.dataset.idioma) cambiaIdioma(b.dataset.idioma);
    else if (b.dataset.grupo) seleccionaGrupo(b.dataset.grupo, false);
    else if (b.dataset.cat) { estado.categoria = b.dataset.cat; filtraProyectos(); }
    else if (b.dataset.area && b.classList.contains("chip-filtro")) { estado.area = "todas"; eligeArea(b.dataset.area); }
    else if (b.dataset.radarArea) eligeArea(b.dataset.radarArea);
    else if (b.dataset.hab) { estado.habilidad = estado.habilidad === b.dataset.hab ? null : b.dataset.hab; pintaDonde(); }
    else if (b.hasAttribute("data-cerrar-donde")) { estado.habilidad = null; pintaDonde(); }
    else if (b.dataset.irGrupo) { ev.preventDefault(); irAGrupo(b.dataset.irGrupo); }
    else if (b.dataset.irProyecto) { ev.preventDefault(); irAProyecto(b.dataset.irProyecto); }
    else if (b.dataset.copiar !== undefined) copia(b);
    else if (b.id === "ver-mas-comunidad") { estado.comunidadAbierta = !estado.comunidadAbierta; pintaComunidad(); }
    else if (b.id === "ver-todo") {
      const abrir = $("#todas").hidden;
      $("#todas").hidden = !abrir;
      b.setAttribute("aria-expanded", String(abrir));
      b.textContent = t(abrir ? "verMapa" : "verTodo");
      b.dataset.t = abrir ? "verMapa" : "verTodo";
    } else if (b.classList.contains("menu-boton")) {
      const abierto = b.getAttribute("aria-expanded") === "true";
      b.setAttribute("aria-expanded", String(!abierto));
      document.body.classList.toggle("menu-abierto", !abierto);
    } else if (b.closest("#menu-lista")) {
      $(".menu-boton").setAttribute("aria-expanded", "false");
      document.body.classList.remove("menu-abierto");
    }
  });
  $("#mapa").addEventListener("keydown", (ev) => {
    const gs = grupos();
    const i = gs.findIndex((g) => g.id === estado.grupo);
    let j = i;
    if (ev.key === "ArrowRight" || ev.key === "ArrowDown") j = Math.min(gs.length - 1, i + 1);
    else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") j = Math.max(0, i - 1);
    else if (ev.key === "Home") j = 0;
    else if (ev.key === "End") j = gs.length - 1;
    else return;
    ev.preventDefault();
    seleccionaGrupo(gs[j].id, true);
  });
  const radar = $("#radar");
  radar.addEventListener("pointerover", (ev) => {
    const el = ev.target.closest("[data-radar-area], [data-area]");
    if (el && ev.pointerType === "mouse") actualizaRadar(el.dataset.radarArea || el.dataset.area);
  });
  radar.addEventListener("pointerleave", () => actualizaRadar());
  radar.addEventListener("focusin", (ev) => { if (ev.target.dataset.radarArea) actualizaRadar(ev.target.dataset.radarArea); });
  radar.addEventListener("focusout", () => actualizaRadar());
  // Etiqueta pulsada: si se mueve entre pulsar y soltar, el navegador manda el clic al contenedor y no a la etiqueta
  let etiquetaPulsada = null;
  radar.addEventListener("pointerdown", (ev) => { etiquetaPulsada = ev.target.closest(".radar-etiqueta"); });
  radar.addEventListener("click", (ev) => {
    const pulsada = etiquetaPulsada;
    etiquetaPulsada = null;
    if (ev.target.closest("button")) return;
    if (pulsada) { eligeArea(pulsada.dataset.radarArea); return; }
    // clic en el gráfico (no en una etiqueta): elige el eje más cercano al punto pulsado
    const svg = $("svg", radar);
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * 400 - RADAR.c, y = ((ev.clientY - r.top) / r.height) * 400 - RADAR.c;
    if (Math.hypot(x, y) > RADAR.r * 1.15) return;
    const as = areasRadar(), n = as.length;
    const ang = (Math.atan2(y, x) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI);
    eligeArea(as[Math.round(ang / ((2 * Math.PI) / n)) % n].id);
  });
  $("#buscar-hab").addEventListener("input", (ev) => { estado.busqueda = ev.target.value; filtraHabilidades(); });
  window.addEventListener("beforeprint", () => { $("#todas").hidden = false; });
  window.addEventListener("afterprint", () => { $("#todas").hidden = $("#ver-todo").getAttribute("aria-expanded") !== "true"; });

  // Barra de progreso y sección activa del menú
  const barra = $(".progreso span");
  const alDesplazar = () => {
    const h = document.documentElement;
    const k = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    barra.style.transform = `scaleX(${k.toFixed(3)})`;
    document.body.classList.toggle("desplazado", h.scrollTop > 40);
  };
  window.addEventListener("scroll", alDesplazar, { passive: true });
  alDesplazar();
  if ("IntersectionObserver" in window) {
    const enlaces = $$("#menu-lista a");
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        enlaces.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#${e.target.id}`));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main > section[id]").forEach((s) => io.observe(s));
    const rev = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("visto"); rev.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    $$(".seccion").forEach((s) => { s.classList.add("revelar"); rev.observe(s); });
    const vc = new IntersectionObserver((e) => { if (e[0].isIntersecting) { cuentaCifras(); vc.disconnect(); } }, { threshold: 0.3 });
    vc.observe($("#cifras"));
  } else {
    cuentaCifras();
  }

  // Retrato
  pintaMiniyos();
  pintaTodo();
  // Precarga las escenas de las etapas (unos 500 KB) solo cuando el recorrido se acerca a la pantalla
  const precarga = () => Object.values(P.etapas || {}).forEach((e) => { const i = new Image(); i.src = e.imagen; });
  if ("IntersectionObserver" in window) {
    const ve = new IntersectionObserver((e) => { if (e[0].isIntersecting) { precarga(); ve.disconnect(); } }, { rootMargin: "600px 0px" });
    ve.observe($("#experiencia"));
  } else {
    precarga();
  }
  // Portada en castellano con un navegador en inglés: se ofrece la versión inglesa (sin redirigir: el buscador
  // tiene que ver cada página tal cual). Si la cierra, se queda en castellano.
  const avisoIdioma = $("#aviso-idioma");
  if (avisoIdioma) {
    $("#aviso-idioma-cerrar").addEventListener("click", () => {
      avisoIdioma.hidden = true;
      try { localStorage.setItem("portfolio-idioma", "es"); } catch (_) { /* nada */ }
    });
    if (FIJO === "es" && !guardado() && prefiereIngles()) avisoIdioma.hidden = false;
  }
  const retrato = new window.Animador($("#retrato"));
  new window.Animador($("#asistente-cara"));
  const bocadillo = $("#bocadillo");
  const saluda = () => {
    bocadillo.textContent = t("hola");
    bocadillo.classList.add("visible");
    retrato.saluda(() => bocadillo.classList.remove("visible"));
  };
  $("#retrato-boton").addEventListener("click", saluda);
  setTimeout(saluda, 900);

  window.Portfolio = { idioma: () => idioma, t, tx, irAGrupo, irAProyecto, esc, norm };
})();
