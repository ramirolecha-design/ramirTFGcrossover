




const SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
const CHARACTERISTIC_UUID = "beb5483e-36e1-4688-b7f5-ea07361b26a8";

let bleCharacteristic = null;
let bleDevice = null;


//==============================================
//   restart
//===============================================
async function reiniciarESP32() {
    if (!bleCharacteristic) {
        alert("No conectado");
        return;
    }
    if (!confirm("¿Reiniciar el ESP32?")) return;

    try {
        setEstado("Reiniciando ESP32...", "#ffbb00");

        // Enviamos el comando pero NO esperamos a que termine el write
        // (porque el ESP va a cortar la conexión al reiniciar)
        enviarTextoBLE("RESTART").catch(() => {
            // Ignoramos el error a propósito
        });

        // Opcional: recargar la página después de unos segundos
        setTimeout(() => {
            location.reload();
        }, 2800);

    } catch (e) {
        console.error(e);
        // Solo llegaría aquí si fallara algo antes de enviar
    }
}

// async function reiniciarESP32() {
//     if (!bleCharacteristic) {
//         alert("No conectado");
//         return;
//     }
//     if (!confirm("¿Reiniciar el ESP32?")) return;

//     try {
//         await enviarTextoBLE("RESTART");
//         setEstado("Reiniciando...", "#ffbb00");
//         setTimeout(() => {
//             location.reload();
//         }, 2800);   // 2.8 segundos suele ser un buen valor
//     } catch (e) {
//         console.error(e);
//         alert("No se pudo enviar RESTART");
//     }
// }

//==============================================
//   vu-meter timeout
//===============================================

let ultimaVezVU = 0;
const VU_TIMEOUT_MS = 400;
let ultimaVezBLE = 0;
const BLE_TIMEOUT_MS = 3000;  // 3 s sin ningún mensaje → se considera caído


function resetAllVuMeters() {
    document.querySelectorAll(".vu-mini-bar").forEach((el) => {
        el.style.width = "0%";
    });
    document.querySelectorAll(".vu-mini-peak").forEach((el) => {
        el.style.left = "0%";
    });
    document.querySelectorAll("[id^='vuTxt']").forEach((el) => {
        el.textContent = "-inf";
    });
}



//==============================================
//   volum telefon
//===============================================

function cambiarVolumenTelefono(valor) {
    const v = Math.max(0, Math.min(127, parseInt(valor, 10) || 0));
    const el = document.getElementById("phoneVolumeValue");
    if (el) el.textContent = v;

    enviarTextoBLE("PHONEVOL:" + v).catch((err) => {
        console.warn("No se pudo enviar volumen:", err);
    });
}

function enviarComandoA2DP(cmd) {
    enviarTextoBLE(cmd).catch((err) => {
        console.warn("No se pudo enviar " + cmd + ":", err);
    });
}

// ============================================================
// Estado de la reproduccion
// ============================================================



let estadoReproduccion = "UNKNOWN";

// Actualiza el icono, el color y el texto accesible.
function actualizarBotonPlayPause(estado) {
    estadoReproduccion = estado;

    const boton = document.getElementById("btnPlayPause");
    if (!boton) return;

    const reproduciendo = estado === "PLAYING";

    boton.textContent = reproduciendo ? "❚❚" : "▶";
    boton.dataset.state = estado;

    boton.classList.toggle("is-playing", reproduciendo);

    boton.title = reproduciendo ? "Pausar" : "Reproducir";
    boton.setAttribute(
        "aria-label",
        reproduciendo ? "Pausar" : "Reproducir"
    );
}

// El comando se decide según el último estado recibido por AVRCP.
function alternarPlayPause() {
    if (estadoReproduccion === "PLAYING") {
        enviarComandoA2DP("PAUSE");
    } else {
        enviarComandoA2DP("PLAY");
    }
}














// ============================================================
// Estado de la conexión
// ============================================================

function setEstado(texto, color) {
    const el = document.getElementById("estado");
    const dot = document.getElementById("bleDot");

    if (el) {
        el.innerText = texto;
        el.style.color = color;
    }

    if (dot) {
        dot.style.background = color;
        dot.style.boxShadow = "0 0 6px " + color;
    }
}

function alDesconectarBLE() {
    bleCharacteristic = null;

    setEstado("Desconectado", "#ff5555");

// Ocultar controles
    document.getElementById("uiConnected")?.setAttribute("hidden", "");
    document.querySelector(".tabs")?.setAttribute("hidden", "");
    document.querySelector(".save-bar")?.setAttribute("hidden", "");



    const btnGuardar = document.getElementById("btnGuardar");
    if (btnGuardar) {
        btnGuardar.disabled = true;
    }


    const btnRestart = document.getElementById("btnRestart");
    if (btnRestart) btnRestart.disabled = true;






    console.log("BLE: dispositivo desconectado");
}

// ============================================================
// Conexión BLE
// ============================================================

async function conectarBLE() {
    if (!navigator.bluetooth) {
        setEstado("Bluetooth no disponible", "#ff5555");
        console.error("Este navegador no admite Web Bluetooth.");
        return;
    }

    try {
      const device = await navigator.bluetooth.requestDevice({
            filters: [{ services: [SERVICE_UUID] }],
            optionalServices: [SERVICE_UUID]
        });
        // const device = await navigator.bluetooth.requestDevice({
        //     filters: [{ name: "ESP32_DSP_BLE" }],
        //     optionalServices: [SERVICE_UUID]
        // });

        bleDevice = device;

        // Detectar si el ESP32 se desconecta posteriormente.
        bleDevice.addEventListener(
            "gattserverdisconnected",
            alDesconectarBLE
        );

        setEstado("Conectando...", "#ffbb00");

        const server = await bleDevice.gatt.connect();
        const service = await server.getPrimaryService(SERVICE_UUID);
        const characteristic =
            await service.getCharacteristic(CHARACTERISTIC_UUID);

        bleCharacteristic = characteristic;

        characteristic.addEventListener(
            "characteristicvaluechanged",
            recibirDatosBLE
        );

        await characteristic.startNotifications();

        // Solicitar los parámetros actuales al ESP32.
        await enviarTextoBLE("GET_PARAMS");

        setEstado("Conectado", "#00ff00");


        // Mostrar la interfaz completa
        document.getElementById("uiConnected")?.removeAttribute("hidden");
        document.querySelector(".tabs")?.removeAttribute("hidden");
        document.querySelector(".save-bar")?.removeAttribute("hidden");








        const btnGuardar = document.getElementById("btnGuardar");
        if (btnGuardar) {
            btnGuardar.disabled = false;
        }










        const btnRestart = document.getElementById("btnRestart");
        if (btnRestart) btnRestart.disabled = false;


        console.log("BLE: conectado correctamente");

    } catch (error) {
        console.error("Error de conexión BLE:", error);

        bleCharacteristic = null;
        setEstado("Error de conexión", "#ffff00");

        const btnGuardar = document.getElementById("btnGuardar");
        if (btnGuardar) {
            btnGuardar.disabled = true;
        }
    }
}


// ============================================================
// Envío de datos al ESP32 (cola: un write a la vez)
// ============================================================

// Evita "GATT operation already in progress" cuando hay clics rápidos
// o se solapan live + VU/notificaciones.
let _bleWriteQueue = Promise.resolve();

async function enviarTextoBLE(texto) {
    if (!bleCharacteristic) {
        throw new Error("No hay una conexión BLE activa.");
    }

    const encoder = new TextEncoder();
    const bytes = encoder.encode(texto);

    // Encadenar este write detrás del anterior
    const job = _bleWriteQueue.then(async () => {
        await bleCharacteristic.writeValue(bytes);
    });

    // La cola sigue aunque este write falle
    _bleWriteQueue = job.catch(() => { });

    return job;
}



// ============================================================
// Recepción de datos del ESP32
// ============================================================

function recibirDatosBLE(event) {
    const decoder = new TextDecoder("utf-8");
    const data = decoder.decode(event.target.value).trim();
    ultimaVezBLE = Date.now();   // ← cualquier notificación cuenta

    // ---------- Confirmación de guardado ----------
    if (data === "OK_SAVED") {
        const mensaje = document.getElementById("msgGuardar");
        if (mensaje) {
            mensaje.innerText = "Guardado en flash OK";
            mensaje.style.color = "#00ff00";
        }
        return;
    }


    // ---------- Estado de reproducción AVRCP ----------
    if (data.startsWith("PLAYER:")) {
        const estado = data.substring(7).trim();

        if (["PLAYING", "PAUSED", "STOPPED", "UNKNOWN"].includes(estado)) {
            actualizarBotonPlayPause(estado);
        }

        return;
    }


    // ---------- Volumen del teléfono ----------

    if (data.startsWith("PHONEVOL:")) {
        const volumen = Number.parseInt(data.substring(9), 10);
        const elemento = document.getElementById("phoneVolumeValue");
        const slider = document.getElementById("phoneVolumeSlider");
        if (!Number.isNaN(volumen)) {
            if (elemento) elemento.textContent = volumen;
            if (slider && document.activeElement !== slider) {
                slider.value = volumen;
            }
        }
        return;
    }



    // ---------- Mensajes JSON ----------
    if (data.startsWith("{")) {
        try {
            const mensaje = JSON.parse(data);

            // Info sistema (ESP32)

            if (mensaje.type === "SYS") {
                const heap = document.getElementById("sysHeap");
                const heapMin = document.getElementById("sysHeapMin");
                const cpu0 = document.getElementById("sysCpu0");
                const cpu1 = document.getElementById("sysCpu1");

                if (heap && mensaje.heap !== undefined) {
                    heap.textContent = Math.round(mensaje.heap / 1024) + " KB";
                }
                if (heapMin && mensaje.heapMin !== undefined) {
                    heapMin.textContent = Math.round(mensaje.heapMin / 1024) + " KB";
                }
                if (cpu0 && mensaje.cpu0 !== undefined) {
                    cpu0.textContent = mensaje.cpu0 + " %";
                }
                if (cpu1 && mensaje.cpu1 !== undefined) {
                    cpu1.textContent = mensaje.cpu1 + " %";
                }
                return;
            }



            // 1) Medidores VU
            if (mensaje.type === "VUMETERS" && mensaje.meters) {
                ultimaVezVU = Date.now();


                const medidores = mensaje.meters;

                if (medidores.BLUETOOTH) {
                    actualizarVUMeterDBFS(
                        "BLUETOOTH",
                        medidores.BLUETOOTH.L,
                        medidores.BLUETOOTH.R
                    );
                }
                if (medidores.XO_IN) {
                    actualizarVUMeterDBFS(
                        "XO_IN",
                        medidores.XO_IN.L,
                        medidores.XO_IN.R
                    );
                }
                if (medidores.HPF) {
                    actualizarVUMeterDBFS(
                        "HPF",
                        medidores.HPF.L,
                        medidores.HPF.R
                    );
                }
                if (medidores.LPF) {
                    actualizarVUMeterDBFS(
                        "LPF",
                        medidores.LPF.L,
                        medidores.LPF.R
                    );
                }

                if (medidores.I2S0) {
                    actualizarVUMeterDBFS("I2S0", medidores.I2S0.L, medidores.I2S0.R);
                }
                if (medidores.I2S1) {
                    actualizarVUMeterDBFS("I2S1", medidores.I2S1.L, medidores.I2S1.R);
                }




                return;
            }




            // 2) Parámetros completos del DSP
            //    Solo reconstruir la UI si parece el JSON completo
            //    (tiene varios campos típicos), no un JSON parcial de live.
            const pareceParamsCompletos =
                mensaje.volume !== undefined &&
                mensaje.xoGainHPF !== undefined &&
                mensaje.xoMuteHPF !== undefined;

            if (pareceParamsCompletos && typeof mostrarParametros === "function") {
                console.log("Parámetros completos recibidos:", mensaje);
                mostrarParametros(mensaje);
                return;
            }

            // JSON parcial u otro → ignorar (no tocar la UI)
            return;

        } catch (error) {
            console.warn("JSON BLE no válido:", error);
            return;
        }
    }

    // Mensaje de texto no reconocido
    console.log("Mensaje no reconocido:", data);
}


// setInterval(() => {
//     if (ultimaVezVU > 0 && Date.now() - ultimaVezVU > VU_TIMEOUT_MS) {
//         resetAllVuMeters();
//         ultimaVezVU = 0;
//     }
// }, 250);


setInterval(() => {
    // VU (lo que ya tienes)
    if (ultimaVezVU > 0 && Date.now() - ultimaVezVU > VU_TIMEOUT_MS) {
        resetAllVuMeters();
        ultimaVezVU = 0;
    }

    // Enlace BLE “vivo”
    if (
        bleCharacteristic &&
        ultimaVezBLE > 0 &&
        Date.now() - ultimaVezBLE > BLE_TIMEOUT_MS
    ) {
        console.warn("BLE: timeout sin datos");
        alDesconectarBLE();
        // opcional: intentar bleDevice.gatt.disconnect();
    }
}, 250);


document.addEventListener("DOMContentLoaded", () => {
    // Estado inicial: solo la barra BLE visible
    document.getElementById("uiConnected")?.setAttribute("hidden", "");
    document.querySelector(".tabs")?.setAttribute("hidden", "");
    document.querySelector(".save-bar")?.setAttribute("hidden", "");
});




