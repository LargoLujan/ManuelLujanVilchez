/* «Pregúntame»: chat con IA (Google Gemini, a través del Worker de worker/) que solo conoce la ficha pública.
   - Si datos/chat.js no trae dirección (en local, por ejemplo) o el Worker falla, usa las respuestas preparadas de la
     hoja Preguntas del Excel: busca sus palabras clave en lo que escribe el visitante y elige la que más coincide.
   - Las preguntas sugeridas también las contesta la IA; su texto preparado queda de reserva y su enlace
     «Ver en la página» se mantiene. */
(function () {
  "use strict";
  const P = window.PORTFOLIO;
  const F = window.Portfolio;
  if (!P || !F) return;
  const $ = (s) => document.querySelector(s);
  const panel = $("#asistente");
  const boton = $("#asistente-boton");
  const mensajes = $("#asistente-mensajes");
  const sugerencias = $("#asistente-sugerencias");
  const form = $("#asistente-form");
  const entrada = $("#asistente-texto");
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
  const LI = (P.enlaces.find((e) => e.id === "linkedin") || {}).url;
  const CHAT = (window.CHAT && /^https:\/\//.test(window.CHAT.url || "") && window.CHAT.url) || "";
  const historial = [];  // { rol: "user" | "model", texto }
  let iniciado = false;
  let escribiendo = null;
  let ocupado = false;

  const palabrasDe = (s) => F.norm(s).replace(/[^a-z0-9ñ/+#\- ]/g, " ").split(/\s+/).filter((w) => w.length > 1);

  function busca(texto) {
    const q = ` ${palabrasDe(texto).join(" ")} `;
    let mejor = null, nota = 0;
    for (const p of P.preguntas) {
      let n = 0;
      for (const clave of p.palabras) {
        const c = F.norm(clave);
        if (c && q.includes(` ${c} `)) n += c.includes(" ") ? 3 : 2;
        else if (c.length > 4 && q.includes(c)) n += 1;
      }
      const pregunta = palabrasDe(p[`pregunta_${F.idioma()}`]);
      for (const w of pregunta) if (w.length > 3 && q.includes(` ${w} `)) n += 0.5;
      if (n > nota) { nota = n; mejor = p; }
    }
    return nota >= 2 ? mejor : null;
  }

  function burbuja(quien, html) {
    const el = document.createElement("div");
    el.className = `msj msj-${quien}`;
    el.innerHTML = html;
    mensajes.appendChild(el);
    mensajes.scrollTop = mensajes.scrollHeight;
    return el;
  }

  function responde(p, nota) {
    const texto = p ? p[`respuesta_${F.idioma()}`] : F.t("asistNoSe");
    const enlace = p ? p.enlace : LI;
    historial.push({ rol: "model", texto });
    escribe(texto, enlace, nota);
  }

  function escribe(texto, enlace, nota, el = burbuja("bot", '<p class="msj-texto"></p>')) {
    el.innerHTML = '<p class="msj-texto"></p>';
    const destino = el.querySelector(".msj-texto");
    const remata = () => {
      destino.textContent = texto;
      if (enlace) {
        const externo = /^https:/.test(enlace);
        const a = document.createElement("a");
        a.className = "msj-enlace";
        a.href = enlace;
        a.textContent = externo ? F.t("asistLinkedin") : F.t("asistVer");
        if (externo) { a.target = "_blank"; a.rel = "noopener"; }
        else a.addEventListener("click", () => { if (window.innerWidth < 700) cierra(); });
        el.appendChild(a);
      }
      if (nota) {
        const n = document.createElement("p");
        n.className = "msj-nota";
        n.textContent = nota;
        el.appendChild(n);
      }
      mensajes.scrollTop = mensajes.scrollHeight;
    };
    clearInterval(escribiendo);
    if (reducir.matches) { remata(); return; }
    let i = 0;
    escribiendo = setInterval(() => {
      i += 3;
      destino.textContent = texto.slice(0, i);
      mensajes.scrollTop = mensajes.scrollHeight;
      if (i >= texto.length) { clearInterval(escribiendo); remata(); }
    }, 16);
  }

  function pregunta(texto, p) {
    burbuja("yo", `<p>${F.esc(texto)}</p>`);
    historial.push({ rol: "user", texto });
    if (!CHAT) { responde(p === undefined ? busca(texto) : p); return; }
    preguntaIa(p);
  }

  // Pregunta al Worker; si no contesta en 34 s o da error, responde con lo preparado.
  // p: la pregunta sugerida pulsada (su enlace acompaña a la respuesta), o undefined si la ha escrito el visitante.
  async function preguntaIa(p) {
    ocupado = true;
    form.classList.add("ocupado");
    const el = burbuja("bot", '<p class="pensando"><span></span><span></span><span></span></p>');
    el.setAttribute("aria-label", F.t("asistPensando"));
    const reloj = new AbortController();
    const corte = setTimeout(() => reloj.abort(), 34000);
    try {
      const r = await fetch(CHAT, {
        method: "POST", signal: reloj.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idioma: F.idioma(), mensajes: historial.slice(-12) }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.respuesta) throw new Error(d.error || String(r.status));
      historial.push({ rol: "model", texto: d.respuesta });
      escribe(d.respuesta, p ? p.enlace : "", "", el);
    } catch (_) {
      el.remove();
      const ultima = historial[historial.length - 1];
      const preparada = p || busca(ultima ? ultima.texto : "");
      // Sin IA: la respuesta preparada si hay una que encaje; si no, se dice tal cual que la IA no responde
      // (nada de una frase genérica que parezca una respuesta).
      if (preparada) responde(preparada, F.t("asistSinIa"));
      else { historial.pop(); escribe(F.t("asistCaida"), "", ""); }
    } finally {
      clearTimeout(corte);
      ocupado = false;
      form.classList.remove("ocupado");
    }
  }

  function pintaSugerencias() {
    const idioma = F.idioma();
    sugerencias.innerHTML = P.preguntas.map((p) =>
      `<button type="button" class="sugerencia" data-pregunta="${F.esc(p.id)}">${F.esc(p[`pregunta_${idioma}`])}</button>`).join("");
  }

  function abre() {
    panel.hidden = false;
    boton.setAttribute("aria-expanded", "true");
    document.body.classList.add("asistente-abierto");
    if (!iniciado) {
      iniciado = true;
      burbuja("bot", `<p>${F.esc(F.t("asistHola"))}</p>`);
    }
    entrada.focus();
  }
  function cierra() {
    panel.hidden = true;
    boton.setAttribute("aria-expanded", "false");
    document.body.classList.remove("asistente-abierto");
    boton.focus();
  }

  document.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-abrir-asistente]")) {
      if (panel.hidden) abre(); else cierra();
      return;
    }
    const s = ev.target.closest("[data-pregunta]");
    if (s && !ocupado) {
      const p = P.preguntas.find((x) => x.id === s.dataset.pregunta);
      if (p) pregunta(p[`pregunta_${F.idioma()}`], p);
    }
  });
  $("#asistente-cerrar").addEventListener("click", cierra);
  panel.addEventListener("keydown", (ev) => { if (ev.key === "Escape") cierra(); });
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const texto = entrada.value.trim();
    if (!texto || ocupado) return;
    entrada.value = "";
    pregunta(texto);
  });
  document.addEventListener("keydown", (ev) => {
    const enCampo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    if (ev.key === "/" && !enCampo && panel.hidden) { ev.preventDefault(); abre(); }
  });
  function pintaSub() {
    const sub = document.querySelector("#asistente .asistente-cabecera p");
    if (sub) sub.textContent = F.t(CHAT ? "asistSubIa" : "asistSub");
  }
  document.addEventListener("portfolio:idioma", () => {
    pintaSugerencias();
    pintaSub();
    if (iniciado) {
      historial.length = 0;
      mensajes.innerHTML = "";
      burbuja("bot", `<p>${F.esc(F.t("asistHola"))}</p>`);
    }
  });
  pintaSugerencias();
  pintaSub();
  window.Asistente = { busca, conIa: !!CHAT };
})();
