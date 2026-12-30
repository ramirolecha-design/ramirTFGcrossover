

// ============================================================
// Potenciómetros rotativos
// Depende de: PARAM_LABELS, aplicarParametroLive, aplicarParametroLiveDebounced (params.js)
// ============================================================

// Parámetros que se muestran como potenciómetro rotativo
// display: "db" → se muestra en dB; internamente se envía valor lineal al ESP32
// De momento solo uno para probar
const ROTARY_PARAMS = {
    volume:    { min: 0, max: 2, step: 0.01, display: "db" },
    xoGainHPF: { min: 0, max: 2, step: 0.01, display: "db" },
    xoGainLPF: { min: 0, max: 2, step: 0.01, display: "db" },
    xoFreqHPF: { min: 20, max: 2000, step: 1, display: "hz" },
    xoFreqLPF: { min: 20, max: 2000, step: 1, display: "hz" }
};

// ---------- Conversión lineal ↔ dB ----------
// 0.0 → -∞ (UI: -60 dB), 1.0 → 0 dB, 2.0 → +6.02 dB
const DB_FLOOR = -60;

function linToDb(lin) {
    if (!(lin > 0)) return DB_FLOOR;
    return 20 * Math.log10(lin);
}

function dbToLin(db) {
    if (db <= DB_FLOOR) return 0;
    return Math.pow(10, db / 20);
}

function formatRotaryValue(lin, display) {
    if (display === "db") {
        const db = linToDb(lin);
        if (db <= DB_FLOOR) return "-∞ dB";
        const sign = db > 0 ? "+" : "";
        return sign + db.toFixed(1) + " dB";
    }
    if (display === "hz") {
    return Math.round(lin) + " Hz";
}
    return Number(lin).toFixed(2);
}

// ============================================================
// Potenciómetro rotativo (estilo plugin)
// ============================================================

function crearRotary(key, value, opts) {
    const min = opts.min;
    const max = opts.max;
    const step = opts.step || 0.01;
    const display = opts.display || "lin";

    // Pasos de teclado / ajuste fino
    const stepDb = 0.1;          // 0.1 dB
    const stepDbCoarse = 1.0;    // 1 dB

    let val = Number(value);
    if (isNaN(val)) val = min;
    val = Math.max(min, Math.min(max, val));

    const box = document.createElement("div");
    box.className = "param-knob";

    // Label
    const label = document.createElement("div");
    label.className = "knob-label";
    label.textContent = PARAM_LABELS[key] || key;
    box.appendChild(label);

    // Contenedor del knob
    const knobWrap = document.createElement("div");
    knobWrap.className = "knob-wrap";

    const knob = document.createElement("div");
    knob.className = "knob";
    knob.dataset.key = key;
    knob.tabIndex = 0;
    knob.setAttribute("role", "slider");
    knob.setAttribute("aria-valuemin", String(min));
    knob.setAttribute("aria-valuemax", String(max));
    knob.setAttribute("aria-valuenow", String(val));

    const indicator = document.createElement("div");
    indicator.className = "knob-indicator";
    knob.appendChild(indicator);

    // Valor mostrado (dB o lineal)
    const valueEl = document.createElement("div");
    valueEl.className = "knob-value";
    valueEl.textContent = formatRotaryValue(val, display);

    // Input oculto: siempre valor LINEAL (lo que espera el ESP32)
    const hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.id = "param_" + key;
    hidden.dataset.key = key;
    hidden.value = val.toFixed(4);

    knobWrap.appendChild(knob);
    box.appendChild(knobWrap);
    box.appendChild(valueEl);
    box.appendChild(hidden);

    // Ángulo: -135° (min) … +135° (max) → 270°
    function valueToAngle(v) {
        const t = (v - min) / (max - min);
        return -135 + t * 270;
    }

    function updateVisual(lin, sendLive = false) {
        lin = Math.max(min, Math.min(max, lin));
        const angle = valueToAngle(lin);
        indicator.style.transform = `rotate(${angle}deg)`;
        valueEl.textContent = formatRotaryValue(lin, display);
        hidden.value = lin.toFixed(4);
        knob.setAttribute("aria-valuenow", lin.toFixed(4));

        if (sendLive) {
            const obj = {};
            obj[key] = Number(lin.toFixed(4));
            aplicarParametroLiveDebounced(obj);
        }
    }

    updateVisual(val, false);

    // ----- Ratón / táctil -----
    let dragging = false;
    let startY = 0;
    let startVal = 0;

    function onStart(e) {
        e.preventDefault();
        knob.focus();
        dragging = true;
        startY = (e.touches ? e.touches[0].clientY : e.clientY);
        startVal = Number(hidden.value);
        knob.classList.add("active");
        document.addEventListener("pointermove", onMove);
        document.addEventListener("pointerup", onEnd);
        document.addEventListener("touchmove", onMove, { passive: false });
        document.addEventListener("touchend", onEnd);
    }

    function onMove(e) {
        if (!dragging) return;
        e.preventDefault();
        const y = (e.touches ? e.touches[0].clientY : e.clientY);
        const deltaPx = startY - y; // arriba = subir

        let newVal;
        if (display === "db") {
            // Ajuste en espacio dB (más natural para gain)
            const startDb = linToDb(startVal);
            const newDb = startDb + deltaPx * 0.05; // ~0.05 dB por píxel
            newVal = dbToLin(newDb);
        } else {
            const delta = deltaPx * 0.008;
            newVal = startVal + delta * (max - min);
            newVal = Math.round(newVal / step) * step;
        }

        newVal = Math.max(min, Math.min(max, newVal));
        updateVisual(newVal, true);
    }

    function onEnd() {
        dragging = false;
        knob.classList.remove("active");
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onEnd);
        document.removeEventListener("touchmove", onMove);
        document.removeEventListener("touchend", onEnd);

        const obj = {};
        obj[key] = Number(hidden.value);
        aplicarParametroLive(obj);
    }

    knob.addEventListener("pointerdown", onStart);
    knob.addEventListener("touchstart", onStart, { passive: false });

    // Doble clic → 0 dB (lineal 1.0)
    knob.addEventListener("dblclick", () => {
        updateVisual(1.0, true);
    });

    // ----- Teclado -----
    knob.addEventListener("keydown", (e) => {
        let current = Number(hidden.value);
        let next = current;

        if (display === "db") {
            let db = linToDb(current);
            if (e.key === "ArrowUp" || e.key === "ArrowRight") {
                db += stepDb;
                e.preventDefault();
            } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
                db -= stepDb;
                e.preventDefault();
            } else if (e.key === "PageUp") {
                db += stepDbCoarse;
                e.preventDefault();
            } else if (e.key === "PageDown") {
                db -= stepDbCoarse;
                e.preventDefault();
            } else if (e.key === "Home") {
                next = min;
                e.preventDefault();
                updateVisual(next, true);
                return;
            } else if (e.key === "End") {
                next = max;
                e.preventDefault();
                updateVisual(next, true);
                return;
            } else {
                return;
            }
            next = dbToLin(db);
        } else {
            const fine = step;
            const coarse = step * 10;
            if (e.key === "ArrowUp" || e.key === "ArrowRight") {
                next = current + fine;
                e.preventDefault();
            } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
                next = current - fine;
                e.preventDefault();
            } else if (e.key === "PageUp") {
                next = current + coarse;
                e.preventDefault();
            } else if (e.key === "PageDown") {
                next = current - coarse;
                e.preventDefault();
            } else if (e.key === "Home") {
                next = min;
                e.preventDefault();
            } else if (e.key === "End") {
                next = max;
                e.preventDefault();
            } else {
                return;
            }
            next = Math.round(next / step) * step;
        }

        next = Math.max(min, Math.min(max, next));
        if (next !== current) {
            updateVisual(next, true);
        }
    });

    return box;
}



















