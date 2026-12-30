



 // ============================================================
 // Parámetros: pestañas, mostrar y guardar
 // ============================================================

const PARAM_GROUPS = {
    // // Home = sistema + general
    // home: [
    //     // "btAudioName", "bleName", "btAutoConnect",
    //     // "i2s0BckPin", "i2s0WsPin", "i2s0DataPin",
    //     // "i2s1BckPin", "i2s1WsPin", "i2s1DataPin",
    //     "volume", "gainL", "gainR", "bypassDSP","mute"
    // ],

"home-vol":   ["volume"],
"home-gains": ["gainL", "gainR"],
"home-leds":  ["bypassDSP", "mute"],



// Panel ESP32: identidad + pines
    esp32: [
        "btAudioName", "bleName", "btAutoConnect",
        "i2s0BckPin", "i2s0WsPin", "i2s0DataPin",
        "i2s1BckPin", "i2s1WsPin", "i2s1DataPin"
    ],





    // Reservados
    mod1: [],
    mod2: [],
    mod3: [],

    // Crossover

    "lpf-btns":  ["xoMuteLPF", "xoBypassLPF", "xoOrderLPF", "xoInvertLPF"],
    "lpf-knobs": ["xoGainLPF", "xoFreqLPF"],

    "hpf-btns":  ["xoMuteHPF", "xoBypassHPF", "xoOrderHPF", "xoInvertHPF"],
    "hpf-knobs": ["xoGainHPF", "xoFreqHPF"]

};

const PARAM_LABELS = {
    btAudioName:   "Nombre BT Audio",
    bleName:       "Nombre BLE",
    btAutoConnect: "BT auto-connect",
    i2s0BckPin:    "I2S0 BCK (pin)",
    i2s0WsPin:     "I2S0 WS (pin)",
    i2s0DataPin:   "I2S0 DATA (pin)",
    i2s1BckPin:    "I2S1 BCK (pin)",
    i2s1WsPin:     "I2S1 WS (pin)",
    i2s1DataPin:   "I2S1 DATA (pin)",

    volume:    "Volumen",
    gainL:     "Gain L",
    gainR:     "Gain R",
    bypassDSP: "Bypass DSP",
    mute:      "Mute",

xoMuteHPF:   "Mute",
    xoBypassHPF: "Bypass",
    xoInvertHPF: "Inv",
    xoOrderHPF:  "Orden",
    xoGainHPF:   "Gain",
    xoFreqHPF:   "f0",

    xoMuteLPF:   "Mute",
    xoBypassLPF: "Bypass",
    xoInvertLPF: "Inv",
    xoOrderLPF:  "Orden",
    xoGainLPF:   "Gain",
    xoFreqLPF:   "f0",
};

// ============================================================
// Cambio de pestañas
// ============================================================

function cambiarPestana(tabId) {
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.tab === tabId);
    });

    document.querySelectorAll(".tab-content").forEach(content => {
        content.classList.toggle(
            "active",
            content.id === "tab-" + tabId
        );
    });
}

// ============================================================
// Crear control para un parámetro
// ============================================================



function crearParamBox(key, value) {

// 1) Orden 2/4
    if (key === "xoOrderHPF" || key === "xoOrderLPF") {
        return crearOrderButtons(key, value);
    }



// Modo 2.1 / 2.2 (un bool, dos botones)
    if (key === "xoMonoLPF") {
        return crearModoLPFButtons(!!value);
    }


    // Si es un parámetro rotativo → knob
    if (typeof ROTARY_PARAMS !== "undefined" && ROTARY_PARAMS[key] !== undefined) {
        return crearRotary(key, value, ROTARY_PARAMS[key]);
    }

    // Botón LED (booleanos)
    if (typeof LED_PARAMS !== "undefined" && LED_PARAMS[key] !== undefined) {
        return crearLedButton(key, value, LED_PARAMS[key]);
    }




    const box = document.createElement("div");
    box.className = "param-box";

    const label = document.createElement("label");
    label.textContent = PARAM_LABELS[key] || key;
    label.htmlFor = "param_" + key;
    box.appendChild(label);

    const input = document.createElement("input");
    input.id = "param_" + key;
    input.dataset.key = key;

    if (typeof value === "boolean") {
        input.type = "checkbox";
        input.checked = value;

        // Live al marcar/desmarcar
        input.addEventListener("change", () => {
            const obj = {};
            obj[key] = input.checked;
            aplicarParametroLive(obj);
        });
    } else {
        input.type = "text";
        input.value = value ?? "";

        // Live al cambiar el texto (al salir del campo o pulsar Enter)
        const enviarTexto = () => {
            const valor = input.value.trim();
            const esNumero =
                valor !== "" &&
                /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(valor);
            const obj = {};
            obj[key] = esNumero ? Number(valor) : valor;
            aplicarParametroLive(obj);
        };
        input.addEventListener("change", enviarTexto);
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                input.blur();
                enviarTexto();
            }
        });
    }

    box.appendChild(input);

    return box;
}



function actualizarModoLPF(es21) {
    const host = document.getElementById("xoMode21_22");
    if (!host) return;

    host.innerHTML = "";

    const lab = document.createElement("div");
    lab.className = "led-label";
    lab.textContent = "Sistema";
    host.appendChild(lab);

    const row = document.createElement("div");
    row.className = "xo-mode-row";

    function make(txt, mono, activo) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "led-btn led-text";
        b.setAttribute("aria-pressed", activo ? "true" : "false");
        b.title = txt + (activo ? " (ON)" : " (OFF)");

        const dot = document.createElement("span");
        dot.className = "led-dot";
        b.appendChild(dot);

        const caption = document.createElement("span");
        caption.className = "led-caption";
        caption.textContent = txt;
        b.appendChild(caption);

        b.addEventListener("click", () => {
            aplicarParametroLive({ xoMonoLPF: mono });
            actualizarModoLPF(mono);
        });
        return b;
    }

    row.appendChild(make("2.1", true, !!es21));
    row.appendChild(make("2.2", false, !es21));
    host.appendChild(row);
}







// ============================================================
// Mostrar parámetros recibidos del ESP32
// ============================================================

function mostrarParametros(params) {
    if (
        params === null ||
        typeof params !== "object" ||
        Array.isArray(params)
    ) {
        console.error("Formato de parámetros no válido:", params);
        return;
    }

    // Limpiar los contenedores existentes.
    // ["home", "esp32", "mod1", "mod2", "mod3",
    // "lpf-btns", "lpf-knobs", "hpf-btns", "hpf-knobs"]
    ["home", "home-vol", "home-gains", "home-leds", "esp32", "mod1", "mod2", "mod3",
 "lpf-btns", "lpf-knobs", "hpf-btns", "hpf-knobs"]
    .forEach(id => {
        const container = document.getElementById("paramsContainer-" + id);
        if (container) container.innerHTML = "";
    });

    // Mostrar los parámetros conocidos en sus grupos.
    Object.entries(PARAM_GROUPS).forEach(([group, keys]) => {
        const container =
            document.getElementById("paramsContainer-" + group);

        if (!container) return;

        keys.forEach(key => {
            if (Object.prototype.hasOwnProperty.call(params, key)) {
                container.appendChild(
                    crearParamBox(key, params[key])
                );
            }
        });
    });

    // Los parámetros desconocidos se muestran en Home.
    const allGrouped = new Set(
        Object.values(PARAM_GROUPS).flat()
    );

    const containerHome =
        document.getElementById("paramsContainer-home");

    if (containerHome) {
        Object.keys(params).forEach(key => {
            if (
                !allGrouped.has(key) &&
                !containerHome.querySelector(
                    '[data-key="' + key + '"]'
                )
            ) {
                containerHome.appendChild(
                    crearParamBox(key, params[key])
                );
            }
        });
    }

    const mensaje = document.getElementById("msgGuardar");
    if (mensaje) {
        mensaje.innerText = "";
    }


    // 2.1 / 2.2
    if (params.xoMonoLPF !== undefined) {
        actualizarModoLPF(!!params.xoMonoLPF);
    } else {
        actualizarModoLPF(false); // por defecto 2.2
    }
actualizarXoGraph(params);

}



// ============================================================
// Aplicar en vivo (solo RAM) y Guardar en flash
// ============================================================

// Envía un solo parámetro (o varios) al ESP32 para aplicar en vivo.
// NO guarda en flash.
async function aplicarParametroLive(obj) {
    if (!bleCharacteristic) return;

    try {
        const json = JSON.stringify(obj);
        await enviarTextoBLE(json);

        if (
            obj.xoFreqLPF !== undefined ||
            obj.xoFreqHPF !== undefined ||
            obj.xoOrderLPF !== undefined ||
            obj.xoOrderHPF !== undefined ||
            obj.xoGainLPF !== undefined ||
            obj.xoGainHPF !== undefined
        ) {
            actualizarXoGraph(obj);
        }
    } catch (error) {
        console.error("Error al aplicar parámetro live:", error);
    }
}

// Debounce simple para no saturar el BLE al girar el knob
let _liveTimer = null;
function aplicarParametroLiveDebounced(obj, ms = 40) {
    if (_liveTimer) clearTimeout(_liveTimer);
    _liveTimer = setTimeout(() => {
        aplicarParametroLive(obj);
    }, ms);
}

// Botón Guardar → solo escribe en flash los valores que ya están en RAM
async function guardarParametros() {
    const mensaje = document.getElementById("msgGuardar");

    if (!bleCharacteristic) {
        if (mensaje) {
            mensaje.innerText = "No conectado";
            mensaje.style.color = "#ff4444";
        }
        return;
    }

    if (mensaje) {
        mensaje.innerText = "Guardando en flash...";
        mensaje.style.color = "#ffbb00";
    }

    try {
        await enviarTextoBLE("SAVE");
        // La confirmación "OK_SAVED" la pone recibirDatosBLE
    } catch (error) {
        console.error("Error al guardar en flash:", error);
        if (mensaje) {
            mensaje.innerText = "Error al guardar";
            mensaje.style.color = "#ff4444";
        }
    }
}


























