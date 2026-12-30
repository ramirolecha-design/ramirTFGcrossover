

const DBFS_MIN = -60;
const DBFS_MAX = 0;

// Tiempo en milisegundos que el pico se queda quieto antes de caer
const PEAK_HOLD_MS = 800; 
// Velocidad de caída por cada actualización una vez pasado el tiempo
const PEAK_FALL_STEP = 5; 

const picosVU = {};

function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(maximo, valor));
}

function dbfsAPorcentaje(dbfs) {
    return limitar(
        ((dbfs - DBFS_MIN) / (DBFS_MAX - DBFS_MIN)) * 100,
        0,
        100
    );
}

function formatoDbfs(dbfs) {
    if (dbfs <= DBFS_MIN) {
        return "≤ -60 dBFS";
    }
    return dbfs.toFixed(1) + " dBFS";
}

function actualizarVUMeterDBFS(origen, izquierda, derecha) {
    const ahora = performance.now();

    const canales = [
        { nombre: "L", valor: izquierda },
        { nombre: "R", valor: derecha }
    ];

    // Guardamos tanto el valor del pico como el instante (timestamp) en que ocurrió
    if (!picosVU[origen]) {
        picosVU[origen] = {
            L: { valor: 0, tiempo: 0 },
            R: { valor: 0, tiempo: 0 }
        };
    }

    const id = origen === "BLUETOOTH" ? "Bluetooth"
             : origen === "HPF"       ? "Hpf"
             : origen === "LPF"       ? "Lpf"
             : origen === "XO_IN"     ? "xo_in"
             : origen;

    canales.forEach(canal => {
        if (!Number.isFinite(canal.valor)) return;

        const dbfs = limitar(canal.valor, DBFS_MIN, DBFS_MAX);
        const porcentaje = dbfsAPorcentaje(dbfs);
        const sufijo = canal.nombre;

        const barra = document.getElementById("vuBar" + id + sufijo);
        const texto = document.getElementById("vuTxt" + id + sufijo);
        const pico  = document.getElementById("vuPeak" + id + sufijo);

        if (barra) {
            barra.style.width = porcentaje + "%";
        }

        if (texto) {
            texto.textContent = formatoDbfs(dbfs);
        }

        const estadoPico = picosVU[origen][sufijo];

        if (porcentaje >= estadoPico.valor) {
            // Nuevo pico máximo: actualizamos valor y reiniciamos el temporizador
            estadoPico.valor = porcentaje;
            estadoPico.tiempo = ahora;
        } else {
            // La señal actual está por debajo del pico: comprobamos si ya pasó el tiempo de espera
            if (ahora - estadoPico.tiempo > PEAK_HOLD_MS) {
                estadoPico.valor = Math.max(porcentaje, estadoPico.valor - PEAK_FALL_STEP);
            }
            // Si aún no ha pasado PEAK_HOLD_MS, estadoPico.valor no se toca (se queda congelado)
        }

        if (pico) {
            pico.style.left = estadoPico.valor + "%";
        }
    });
}














// const DBFS_MIN = -60;
// const DBFS_MAX = 0;

// const picosVU = {};

// function limitar(valor, minimo, maximo) {
//     return Math.max(minimo, Math.min(maximo, valor));
// }

// function dbfsAPorcentaje(dbfs) {
//     return limitar(
//         ((dbfs - DBFS_MIN) / (DBFS_MAX - DBFS_MIN)) * 100,
//         0,
//         100
//     );
// }

// function formatoDbfs(dbfs) {
//     if (dbfs <= DBFS_MIN) {
//         return "≤ -60 dBFS";
//     }

//     return dbfs.toFixed(1) + " dBFS";
// }

// function actualizarVUMeterDBFS(origen, izquierda, derecha) {
//     const canales = [
//         { nombre: "L", valor: izquierda },
//         { nombre: "R", valor: derecha }
//     ];

//     if (!picosVU[origen]) {
//         picosVU[origen] = { L: 0, R: 0 };
//     }

//     canales.forEach(canal => {
//         if (!Number.isFinite(canal.valor)) return;

//         const dbfs = limitar(canal.valor, DBFS_MIN, DBFS_MAX);
//         const porcentaje = dbfsAPorcentaje(dbfs);


// const id = origen === "BLUETOOTH" ? "Bluetooth"
//          : origen === "HPF"       ? "Hpf"
//          : origen === "LPF"       ? "Lpf"
//          : origen === "XO_IN"     ? "xo_in"
//          : origen;  // I2S0, I2S1, etc.




//         const sufijo = canal.nombre;

//         const barra = document.getElementById(
//             "vuBar" + id + sufijo
//         );

//         const texto = document.getElementById(
//             "vuTxt" + id + sufijo
//         );

//         const pico = document.getElementById(
//             "vuPeak" + id + sufijo
//         );

//         if (barra) {
//             barra.style.width = porcentaje + "%";
//         }

//         if (texto) {
//             texto.textContent = formatoDbfs(dbfs);
//         }

//         const anterior = picosVU[origen][sufijo];

//         picosVU[origen][sufijo] = porcentaje > anterior
//             ? porcentaje
//             : Math.max(porcentaje, anterior - 0.8);

//         if (pico) {
//             pico.style.left = picosVU[origen][sufijo] + "%";
//         }
//     });
// }




