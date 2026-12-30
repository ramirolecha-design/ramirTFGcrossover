
// Gráfico crossover — aspecto TRC (fósforo verde)
function dibujarXoGraph(params) {
    const canvas = document.getElementById("xoCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    const fLpf = Number(params.xoFreqLPF) || 200;
    const fHpf = Number(params.xoFreqHPF) || 2000;
    const nLpf = Number(params.xoOrderLPF) === 2 ? 2 : 4;
    const nHpf = Number(params.xoOrderHPF) === 2 ? 2 : 4;

    const fMin = 20;
    const fMax = 20000;
    const dbMin = -60;
    const dbMax = 12;

    const pad = { l: 44, r: 16, t: 28, b: 36 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;

    const gLpf = Number(params.xoGainLPF);
    const gHpf = Number(params.xoGainHPF);
    const gainLpfDb = (gLpf > 0) ? 20 * Math.log10(gLpf) : -60;
    const gainHpfDb = (gHpf > 0) ? 20 * Math.log10(gHpf) : -60;

    function fToX(f) {
        const t = Math.log(f / fMin) / Math.log(fMax / fMin);
        return pad.l + t * plotW;
    }
    function dbToY(db) {
        const t = (db - dbMax) / (dbMin - dbMax);
        return pad.t + t * plotH;
    }

    function dbLPF(f, fc, nLr) {
        const nB = nLr / 2;
        const r = f / fc;
        const one = 1 / Math.sqrt(1 + Math.pow(r, 2 * nB));
        return 20 * Math.log10(Math.max(one * one, 1e-10));
    }
    function dbHPF(f, fc, nLr) {
        const nB = nLr / 2;
        const r = fc / Math.max(f, 1e-12);
        const one = 1 / Math.sqrt(1 + Math.pow(r, 2 * nB));
        return 20 * Math.log10(Math.max(one * one, 1e-10));
    }

    // —— Fondo tipo TRC ——
    ctx.fillStyle = "#041208";
    ctx.fillRect(0, 0, W, H);

    // Brillo central suave
    const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, H * 0.7);
    g.addColorStop(0, "rgba(20, 60, 30, 0.35)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Rejilla
    ctx.strokeStyle = "rgba(40, 120, 55, 0.35)";
    ctx.lineWidth = 1;
    [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(f => {
        const x = fToX(f);
        ctx.beginPath();
        ctx.moveTo(x, pad.t);
        ctx.lineTo(x, pad.t + plotH);
        ctx.stroke();
    });
    for (let db = 0; db >= -60; db -= 12) {
        const y = dbToY(db);
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(pad.l + plotW, y);
        ctx.stroke();
    }

    // Eje 0 dB un poco más visible
    ctx.strokeStyle = "rgba(60, 160, 80, 0.5)";
    ctx.beginPath();
    ctx.moveTo(pad.l, dbToY(0));
    ctx.lineTo(pad.l + plotW, dbToY(0));
    ctx.stroke();

    // —— Curva con fósforo (halo + núcleo) ——
    function pathFor(fn) {
        ctx.beginPath();
        let first = true;
        for (let i = 0; i <= plotW; i++) {
            const t = i / plotW;
            const f = fMin * Math.pow(fMax / fMin, t);
            let db = fn(f);
            if (db < dbMin) db = dbMin;
            if (db > dbMax) db = dbMax;
            const x = pad.l + i;
            const y = dbToY(db);
            if (first) { ctx.moveTo(x, y); first = false; }
            else ctx.lineTo(x, y);
        }
    }

    function drawGlowCurve(coreColor, glowColor, fn) {
        pathFor(fn);
        // halo exterior
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 6;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.25;
        ctx.stroke();
        // halo medio
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.45;
        ctx.stroke();
        // núcleo brillante
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 1;
        ctx.stroke();
    }

    // LPF y HPF en verde fósforo (HPF un poco más amarillo-verde)
    drawGlowCurve("#b6ff9a", "rgba(80, 255, 120, 0.9)",
        f => dbLPF(f, fLpf, nLpf) + gainLpfDb);
    drawGlowCurve("#e8ffb0", "rgba(180, 255, 100, 0.85)",
        f => dbHPF(f, fHpf, nHpf) + gainHpfDb);

    // Marcadores fc
    function markFc(f, label, color) {
        const x = fToX(f);
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = color;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, pad.t);
        ctx.lineTo(x, pad.t + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.font = "11px monospace";
        ctx.fillText(label, x + 4, pad.t + 14);
    }
    markFc(fLpf, "LP " + Math.round(fLpf) + " Hz", "#9dffb0");
    markFc(fHpf, "HP " + Math.round(fHpf) + " Hz", "#d8ff90");

    // Texto
    ctx.fillStyle = "rgba(140, 220, 150, 0.75)";
    ctx.font = "12px monospace";
    ctx.fillText("X-OVER", pad.l, 18);

    ctx.fillStyle = "rgba(100, 170, 120, 0.7)";
    ctx.font = "10px monospace";
    [100, 1000, 10000].forEach(f => {
        const x = fToX(f);
        ctx.fillText(f >= 1000 ? (f / 1000) + "k" : String(f), x - 8, H - 12);
    });
    ctx.fillText("0 dB", 4, dbToY(0) + 3);
    ctx.fillText("-60", 4, dbToY(-60) + 3);


// Viñeta suave en bordes (estilo tubo)
    const vig = ctx.createRadialGradient(W/2, H/2, H*0.35, W/2, H/2, H*0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.4)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);



}

let _xoGraphParams = {};

function actualizarXoGraph(partial) {
    _xoGraphParams = Object.assign({}, _xoGraphParams, partial || {});
    dibujarXoGraph(_xoGraphParams);
}
































// // Gráfico orientativo del crossover (LPF + HPF)
// function dibujarXoGraph(params) {
//     const canvas = document.getElementById("xoCanvas");
//     if (!canvas) return;

//     const ctx = canvas.getContext("2d");
//     const W = canvas.width;
//     const H = canvas.height;

//     const fLpf = Number(params.xoFreqLPF) || 200;
//     const fHpf = Number(params.xoFreqHPF) || 2000;
//     const nLpf = Number(params.xoOrderLPF) === 2 ? 2 : 4;
//     const nHpf = Number(params.xoOrderHPF) === 2 ? 2 : 4;

//     const fMin = 20;
//     const fMax = 20000;
//     const dbMin = -60;
//     const dbMax = 12;

//     const pad = { l: 44, r: 16, t: 28, b: 36 };
//     const plotW = W - pad.l - pad.r;
//     const plotH = H - pad.t - pad.b;

//     const gLpf = Number(params.xoGainLPF);
//     const gHpf = Number(params.xoGainHPF);
//     const gainLpfDb = (gLpf > 0) ? 20 * Math.log10(gLpf) : -60;
//     const gainHpfDb = (gHpf > 0) ? 20 * Math.log10(gHpf) : -60;

//     function fToX(f) {
//         const t = Math.log(f / fMin) / Math.log(fMax / fMin);
//         return pad.l + t * plotW;
//     }
//     function dbToY(db) {
//         const t = (db - dbMax) / (dbMin - dbMax);
//         return pad.t + t * plotH;
//     }

//     function dbLPF(f, fc, nLr) {
//         const nB = nLr / 2;
//         const r = f / fc;
//         const one = 1 / Math.sqrt(1 + Math.pow(r, 2 * nB));
//         const h = one * one;
//         return 20 * Math.log10(Math.max(h, 1e-10));
//     }
//     function dbHPF(f, fc, nLr) {
//         const nB = nLr / 2;
//         const r = fc / Math.max(f, 1e-12);
//         const one = 1 / Math.sqrt(1 + Math.pow(r, 2 * nB));
//         const h = one * one;
//         return 20 * Math.log10(Math.max(h, 1e-10));
//     }

//     // Fondo
//     ctx.fillStyle = "#000";
//     ctx.fillRect(0, 0, W, H);

//     // Rejilla
//     ctx.strokeStyle = "#1a3a1a";
//     ctx.lineWidth = 1;
//     [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(f => {
//         const x = fToX(f);
//         ctx.beginPath();
//         ctx.moveTo(x, pad.t);
//         ctx.lineTo(x, pad.t + plotH);
//         ctx.stroke();
//     });
//     for (let db = 0; db >= -60; db -= 12) {
//         const y = dbToY(db);
//         ctx.beginPath();
//         ctx.moveTo(pad.l, y);
//         ctx.lineTo(pad.l + plotW, y);
//         ctx.stroke();
//     }

//     ctx.strokeStyle = "#2a5a2a";
//     ctx.beginPath();
//     ctx.moveTo(pad.l, dbToY(0));
//     ctx.lineTo(pad.l + plotW, dbToY(0));
//     ctx.stroke();

//     function drawCurve(color, fn) {
//         ctx.strokeStyle = color;
//         ctx.lineWidth = 2;
//         ctx.beginPath();
//         let first = true;
//         for (let i = 0; i <= plotW; i++) {
//             const t = i / plotW;
//             const f = fMin * Math.pow(fMax / fMin, t);
//             let db = fn(f);
//             if (db < dbMin) db = dbMin;
//             if (db > dbMax) db = dbMax;
//             const x = pad.l + i;
//             const y = dbToY(db);
//             if (first) { ctx.moveTo(x, y); first = false; }
//             else ctx.lineTo(x, y);
//         }
//         ctx.stroke();
//     }

//     drawCurve("#4fc3f7", f => dbLPF(f, fLpf, nLpf) + gainLpfDb);
//     drawCurve("#ffb74d", f => dbHPF(f, fHpf, nHpf) + gainHpfDb);

//     function markFc(f, label, color) {
//         const x = fToX(f);
//         ctx.strokeStyle = color;
//         ctx.setLineDash([4, 3]);
//         ctx.beginPath();
//         ctx.moveTo(x, pad.t);
//         ctx.lineTo(x, pad.t + plotH);
//         ctx.stroke();
//         ctx.setLineDash([]);
//         ctx.fillStyle = color;
//         ctx.font = "11px sans-serif";
//         ctx.fillText(label, x + 4, pad.t + 14);
//     }
//     markFc(fLpf, "LP " + Math.round(fLpf) + " Hz", "#4fc3f7");
//     markFc(fHpf, "HP " + Math.round(fHpf) + " Hz", "#ffb74d");

//     ctx.fillStyle = "#9aaa9a";
//     ctx.font = "12px sans-serif";
//     ctx.fillText("X-Over", pad.l, 18);

//     ctx.fillStyle = "#6a7a6a";
//     ctx.font = "10px sans-serif";
//     [100, 1000, 10000].forEach(f => {
//         const x = fToX(f);
//         const txt = f >= 1000 ? (f / 1000) + "k" : String(f);
//         ctx.fillText(txt, x - 8, H - 12);
//     });
//     ctx.fillText("0 dB", 4, dbToY(0) + 3);
//     ctx.fillText("-60", 4, dbToY(-60) + 3);
// }

// let _xoGraphParams = {};

// function actualizarXoGraph(partial) {
//     _xoGraphParams = Object.assign({}, _xoGraphParams, partial || {});
//     dibujarXoGraph(_xoGraphParams);
// }


















// // Gráfico orientativo del crossover (LPF + HPF) — estilo CRT limpio
// function dibujarXoGraph(params) {
//     const canvas = document.getElementById("xoCanvas");
//     if (!canvas) return;

//     const ctx = canvas.getContext("2d");
//     const W = canvas.width;
//     const H = canvas.height;

//     const fLpf = Number(params.xoFreqLPF) || 200;
//     const fHpf = Number(params.xoFreqHPF) || 2000;
//     const nLpf = Number(params.xoOrderLPF) === 2 ? 2 : 4;
//     const nHpf = Number(params.xoOrderHPF) === 2 ? 2 : 4;

//     const fMin = 20;
//     const fMax = 20000;
//     const dbMin = -60;
//     const dbMax = 12;

//     const pad = { l: 44, r: 16, t: 28, b: 36 };
//     const plotW = W - pad.l - pad.r;
//     const plotH = H - pad.t - pad.b;

//     const gLpf = Number(params.xoGainLPF);
//     const gHpf = Number(params.xoGainHPF);
//     const gainLpfDb = (gLpf > 0) ? 20 * Math.log10(gLpf) : -60;
//     const gainHpfDb = (gHpf > 0) ? 20 * Math.log10(gHpf) : -60;

//     function fToX(f) {
//         const t = Math.log(f / fMin) / Math.log(fMax / fMin);
//         return pad.l + t * plotW;
//     }
//     function dbToY(db) {
//         const t = (db - dbMax) / (dbMin - dbMax);
//         return pad.t + t * plotH;
//     }

//     // Linkwitz-Riley
//     function dbLPF(f, fc, nLr) {
//         const nB = nLr / 2;
//         const r = f / fc;
//         const one = 1 / Math.sqrt(1 + Math.pow(r, 2 * nB));
//         const h = one * one;
//         return 20 * Math.log10(Math.max(h, 1e-10));
//     }
//     function dbHPF(f, fc, nLr) {
//         const nB = nLr / 2;
//         const r = fc / Math.max(f, 1e-12);
//         const one = 1 / Math.sqrt(1 + Math.pow(r, 2 * nB));
//         const h = one * one;
//         return 20 * Math.log10(Math.max(h, 1e-10));
//     }

//     // Fondo
//     ctx.fillStyle = "#050805";
//     ctx.fillRect(0, 0, W, H);
//     ctx.fillStyle = "#0a100a";
//     ctx.fillRect(pad.l, pad.t, plotW, plotH);

//     // Rejilla
//     ctx.strokeStyle = "rgba(50, 100, 60, 0.28)";
//     ctx.lineWidth = 1;
//     [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(f => {
//         const x = fToX(f);
//         ctx.beginPath();
//         ctx.moveTo(x, pad.t);
//         ctx.lineTo(x, pad.t + plotH);
//         ctx.stroke();
//     });
//     for (let db = 0; db >= -60; db -= 12) {
//         const y = dbToY(db);
//         ctx.beginPath();
//         ctx.moveTo(pad.l, y);
//         ctx.lineTo(pad.l + plotW, y);
//         ctx.stroke();
//     }

//     // 0 dB
//     ctx.strokeStyle = "rgba(80, 160, 100, 0.45)";
//     ctx.beginPath();
//     ctx.moveTo(pad.l, dbToY(0));
//     ctx.lineTo(pad.l + plotW, dbToY(0));
//     ctx.stroke();

//     function drawCurve(color, fn) {
//         ctx.beginPath();
//         let first = true;
//         for (let i = 0; i <= plotW; i++) {
//             const t = i / plotW;
//             const f = fMin * Math.pow(fMax / fMin, t);
//             let db = fn(f);
//             if (db < dbMin) db = dbMin;
//             if (db > dbMax) db = dbMax;
//             const x = pad.l + i;
//             const y = dbToY(db);
//             if (first) { ctx.moveTo(x, y); first = false; }
//             else ctx.lineTo(x, y);
//         }
//         ctx.strokeStyle = color;
//         ctx.lineWidth = 2.2;
//         ctx.shadowColor = color;
//         ctx.shadowBlur = 6;
//         ctx.stroke();
//         ctx.shadowBlur = 0;
//     }

//     drawCurve("#3dff9a", f => dbLPF(f, fLpf, nLpf) + gainLpfDb);
//     drawCurve("#ffcc33", f => dbHPF(f, fHpf, nHpf) + gainHpfDb);

//     function markFc(f, label, color) {
//         const x = fToX(f);
//         ctx.strokeStyle = color;
//         ctx.globalAlpha = 0.35;
//         ctx.setLineDash([3, 3]);
//         ctx.lineWidth = 1;
//         ctx.beginPath();
//         ctx.moveTo(x, pad.t);
//         ctx.lineTo(x, pad.t + plotH);
//         ctx.stroke();
//         ctx.setLineDash([]);
//         ctx.globalAlpha = 1;
//         ctx.fillStyle = color;
//         ctx.font = "10px monospace";
//         ctx.fillText(label, x + 3, pad.t + 12);
//     }
//     markFc(fLpf, "LP " + Math.round(fLpf) + " Hz", "#3dff9a");
//     markFc(fHpf, "HP " + Math.round(fHpf) + " Hz", "#ffcc33");

//     ctx.fillStyle = "rgba(140, 200, 150, 0.7)";
//     ctx.font = "11px monospace";
//     ctx.fillText("X-OVER", pad.l, 16);

//     ctx.fillStyle = "rgba(100, 150, 110, 0.75)";
//     ctx.font = "10px monospace";
//     [100, 1000, 10000].forEach(f => {
//         const x = fToX(f);
//         ctx.fillText(f >= 1000 ? (f / 1000) + "k" : String(f), x - 6, H - 10);
//     });
//     ctx.fillText("0 dB", 4, dbToY(0) + 3);
//     ctx.fillText("-60", 4, dbToY(-60) + 3);
// }

// let _xoGraphParams = {};

// function actualizarXoGraph(partial) {
//     _xoGraphParams = Object.assign({}, _xoGraphParams, partial || {});
//     dibujarXoGraph(_xoGraphParams);
// }



