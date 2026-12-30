// ============================================================
// Botones tipo LED (booleanos)
// Depende de: PARAM_LABELS, aplicarParametroLive (params.js)
// ============================================================

// Parámetros booleanos que se muestran como botón LED
// color: "red" (default) | "green"
const LED_PARAMS = {
    bypassDSP:   { color: "red" },
    mute:        { color: "red" },
    xoMuteHPF:   { color: "red" },
    xoBypassHPF: { color: "red" },
    xoInvertHPF: { color: "green" },
    xoMuteLPF:   { color: "red" },
    xoBypassLPF: { color: "red" },
    xoInvertLPF: { color: "green" }
};

function crearLedButton(key, value, opts) {
    const color = (opts && opts.color) || "red";
    const on = !!value;

    const wrap = document.createElement("div");
    wrap.className = "param-led";

    const label = document.createElement("div");
    label.className = "led-label";
    label.textContent = PARAM_LABELS[key] || key;
    wrap.appendChild(label);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "led-btn" + (color === "green" ? " led-green" : "");
    btn.id = "param_" + key;
    btn.dataset.key = key;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.title = (PARAM_LABELS[key] || key) + (on ? " (ON)" : " (OFF)");

    const dot = document.createElement("span");
    dot.className = "led-dot";
    btn.appendChild(dot);

    // Input oculto para mantener compatibilidad (valor booleano)
    const hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.dataset.key = key;
    hidden.value = on ? "true" : "false";

    function setState(next) {
        btn.setAttribute("aria-pressed", next ? "true" : "false");
        hidden.value = next ? "true" : "false";
        btn.title = (PARAM_LABELS[key] || key) + (next ? " (ON)" : " (OFF)");
    }

    btn.addEventListener("click", () => {
        const next = btn.getAttribute("aria-pressed") !== "true";
        setState(next);
        const obj = {};
        obj[key] = next;
        aplicarParametroLive(obj);
    });

    // Teclado: Espacio / Enter conmutan
    btn.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            btn.click();
        }
    });

    wrap.appendChild(btn);
    wrap.appendChild(hidden);
    return wrap;
}


function crearModoLPFButtons(es21) {
    const wrap = document.createElement("div");
    wrap.className = "param-led modo-lpf";

    const label = document.createElement("div");
    label.className = "led-label";
    label.textContent = "Salida LPF";
    wrap.appendChild(label);

    const row = document.createElement("div");
    row.className = "modo-lpf-row";

    function makeBtn(id, text, activo) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "led-btn" + (activo ? " led-on" : "");
        btn.id = id;
        btn.textContent = text;
        btn.setAttribute("aria-pressed", activo ? "true" : "false");
        return btn;
    }

    const btn21 = makeBtn("param_xoMonoLPF_21", "2.1", es21);
    const btn22 = makeBtn("param_xoMonoLPF_22", "2.2", !es21);

    function setUI(mono) {
        btn21.classList.toggle("led-on", mono);
        btn22.classList.toggle("led-on", !mono);
        btn21.setAttribute("aria-pressed", mono ? "true" : "false");
        btn22.setAttribute("aria-pressed", mono ? "false" : "true");
    }

    btn21.addEventListener("click", () => {
        setUI(true);
        aplicarParametroLive({ xoMonoLPF: true });
    });
    btn22.addEventListener("click", () => {
        setUI(false);
        aplicarParametroLive({ xoMonoLPF: false });
    });

    row.appendChild(btn21);
    row.appendChild(btn22);
    wrap.appendChild(row);
    return wrap;
}


// Orden del filtro: un botón que alterna 2 / 4
function crearOrderButtons(key, value) {
    let order = Number(value) === 2 ? 2 : 4;

    const wrap = document.createElement("div");
    wrap.className = "param-led";

    const label = document.createElement("div");
    label.className = "led-label";
    label.textContent = "Orden";
    wrap.appendChild(label);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "led-btn led-text led-on";
    btn.textContent = "n=" + order;
    btn.title = "Orden del filtro (2 / 4)";

    btn.addEventListener("click", () => {
        order = (order === 2) ? 4 : 2;
        btn.textContent = "n=" + order;
        const obj = {};
        obj[key] = order;
        aplicarParametroLive(obj);
    });

    wrap.appendChild(btn);
    return wrap;
}