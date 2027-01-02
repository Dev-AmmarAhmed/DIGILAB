export const metadata = {
    id: "exp_10_heat",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Heat",
    title: "Heat",
    titleUrdu: "حرارت",
    mode: "2d",
    description:
        "Study the anomalous behaviour of water using Hope's Apparatus. Observe how lower (T₁) and upper (T₂) thermometers behave around 4°C, track convection currents, and plot the live Temperature vs Time curve.",
    descriptionUrdu:
        "ہوپ کے آلے کی مدد سے پانی کے بے قاعدہ برتاؤ کا مطالعہ کریں۔ دیکھیں کہ 4°C کے قریب نچلے (T₁) اور بالائی (T₂) تھرمامیٹرز کا درجہ حرارت کیسے بدلتا ہے اور حرارت بمقابلہ وقت کا گراف بنائیں۔",
    apparatusList: [
        {
            name: "Hope's Cylindrical Vessel",
            nameUrdu: "ہوپ کا استوانی برتن",
            desc: "Tall metallic cylinder filled with water to demonstrate density inversion between 4°C and 0°C.",
            descUrdu: "پانی سے بھرا ہوا لمبا دھاتی استوانہ جو 4°C اور 0°C کے درمیان کثافت کی تبدیلی ظاہر کرتا ہے۔"
        },
        {
            name: "Freezing Mixture Trough",
            nameUrdu: "برف اور نمک کا پیالہ",
            desc: "Circular outer tray packed with ice and salt placed around the middle of the cylinder to cool the central layer of water.",
            descUrdu: "برف اور نمک سے بھری ہوئی گول ٹرے جو استوانے کے درمیان میں رکھ کر پانی کو ٹھنڈا کرتی ہے۔"
        },
        {
            name: "Lower Thermometer (T₁)",
            nameUrdu: "نچلا تھرمامیٹر (T₁)",
            desc: "Inserted below the freezing trough to measure the temperature of the denser bottom water layer.",
            descUrdu: "برف کی ٹرے کے نیچے لگا ہوا تھرمامیٹر جو بھاری نچلی تہہ کا درجہ حرارت ناپتا ہے۔"
        },
        {
            name: "Upper Thermometer (T₂)",
            nameUrdu: "بالائی تھرمامیٹر (T₂)",
            desc: "Inserted above the freezing trough to measure the temperature of the rising upper water layer.",
            descUrdu: "برف کی ٹرے کے اوپر لگا ہوا تھرمامیٹر جو اوپر اٹھنے والی ہلکی تہہ کا درجہ حرارت ناپتا ہے۔"
        }
    ]
};

export class Experiment {
    constructor(canvas, lang = "en") {
        this.canvas = canvas;
        this.lang = lang;
        this.renderMode = "2d";
        this.needsUISync = false;

        this.state = {
            running: true,
            initialTemp: 12.0,
            simSpeed: 2,
            timeMin: 0,
            tLower: 12.0, // T1 (below trough)
            tUpper: 12.0, // T2 (above trough)
            iceThickness: 0,
            phaseLabel: "Cooling Bottom (T₁ ↓)",
            history: [], // [{ t, t1, t2 }]
            observations: []
        };

        this.particles = [];
        for (let i = 0; i < 24; i++) {
            this.particles.push({
                xNorm: Math.random(),
                yNorm: Math.random(),
                speedOffset: 0.7 + Math.random() * 0.6
            });
        }

        this.lastSampleTime = -1;
        this.hitBoxes = [];
        this.recordHistoryPoint();
    }

    getSettings() {
        try {
            const raw = localStorage.getItem("digilab_settings");
            if (!raw) return { showTelemetry: true, showFps: false, haptics: true };
            return { showTelemetry: true, showFps: false, haptics: true, ...JSON.parse(raw) };
        } catch (err) {
            return { showTelemetry: true, showFps: false, haptics: true };
        }
    }

    vibrate(ms = 10) {
        if (!this.getSettings().haptics) return;
        if (typeof navigator !== "undefined" && navigator.vibrate) {
            try {
                navigator.vibrate(ms);
            } catch (err) {}
        }
    }

    setLanguage(lang) {
        this.lang = lang === "ur" ? "ur" : "en";
        this.updatePhaseLabel();
        this.needsUISync = true;
    }

    updatePhaseLabel() {
        const s = this.state;
        const isUr = this.lang === "ur";
        if (s.tLower > 4.2) {
            s.phaseLabel = isUr ? "نچلا حصہ ٹھنڈا (T₁ ↓)" : "Bottom Cooling (T₁ ↓)";
        } else if (s.tUpper > 0.25) {
            s.phaseLabel = isUr ? "اوپری حصہ ٹھنڈا (T₂ ↓)" : "Anomalous Top Cooling (T₂ ↓)";
        } else {
            s.phaseLabel = isUr ? "برف کی تہہ بن گئی" : "Ice Layer Formed (0°C)";
        }
    }

    recordHistoryPoint() {
        const s = this.state;
        if (s.timeMin - this.lastSampleTime >= 0.4 || s.history.length === 0) {
            s.history.push({
                t: s.timeMin,
                t1: s.tLower,
                t2: s.tUpper
            });
            if (s.history.length > 160) s.history.shift();
            this.lastSampleTime = s.timeMin;
        }
    }

    recordObservation() {
        const s = this.state;
        const row = [
            s.timeMin.toFixed(1),
            s.tLower.toFixed(1),
            s.tUpper.toFixed(1),
            (s.tUpper - s.tLower).toFixed(1)
        ];
        s.observations.unshift(row);
        if (s.observations.length > 10) s.observations.pop();
        this.vibrate(16);
        this.needsUISync = true;
    }

    getControls(lang = this.lang) {
        const isUr = lang === "ur";
        return [
            {
                id: "running",
                type: "toggle",
                label: isUr ? "تجربہ چلائیں / روکیں" : "Simulation (Run / Pause)",
                labelUrdu: "تجربہ چلائیں / روکیں",
                value: this.state.running,
                defaultValue: true,
                onChange: (val) => {
                    this.state.running = Boolean(val);
                    this.vibrate(10);
                    this.needsUISync = true;
                }
            },
            {
                id: "simSpeed",
                type: "slider",
                label: isUr ? "وقت کی رفتار" : "Time-Lapse Speed",
                labelUrdu: "وقت کی رفتار",
                min: 1,
                max: 5,
                step: 1,
                unit: "×",
                value: this.state.simSpeed,
                defaultValue: 2,
                onChange: (val) => {
                    this.state.simSpeed = Number(val);
                }
            },
            {
                id: "initialTemp",
                type: "slider",
                label: isUr ? "ابتدائی درجہ حرارت" : "Initial Water Temp",
                labelUrdu: "ابتدائی درجہ حرارت",
                min: 8,
                max: 20,
                step: 1,
                unit: " °C",
                value: this.state.initialTemp,
                defaultValue: 12,
                onChange: (val) => {
                    this.state.initialTemp = Number(val);
                    this.resetKeepingInitial();
                }
            },
            {
                id: "recordReading",
                type: "button",
                label: isUr ? "مشاہدہ درج کریں" : "Record Reading",
                labelUrdu: "مشاہدہ درج کریں",
                onClick: () => this.recordObservation()
            },
            {
                id: "observationTable",
                type: "table",
                label: isUr ? "مشاہداتی جدول (ہوپ کا آلہ)" : "Observation Table (Hope's Apparatus)",
                labelUrdu: "مشاہداتی جدول (ہوپ کا آلہ)",
                headers: ["Time (m)", "T₁ (°C)", "T₂ (°C)", "ΔT (°C)"],
                getData: () => this.state.observations
            }
        ];
    }

    resetKeepingInitial() {
        const initT = Math.min(20, Math.max(8, Number(this.state.initialTemp) || 12));
        this.state.timeMin = 0;
        this.state.tLower = initT;
        this.state.tUpper = initT;
        this.state.iceThickness = 0;
        this.state.history = [];
        this.state.observations = [];
        this.lastSampleTime = -1;
        this.updatePhaseLabel();
        this.recordHistoryPoint();
        this.needsUISync = true;
    }

    reset() {
        this.state.running = true;
        this.state.initialTemp = 12;
        this.state.simSpeed = 2;
        this.resetKeepingInitial();
    }

    update(delta = 0.016) {
        const s = this.state;
        const dt = Math.min(0.05, Math.max(0.001, Number(delta) || 0.016));

        // Convection particle motion even when ice forms (slows near 0°C)
        if (s.running && s.timeMin < 40) {
            const dMin = dt * s.simSpeed * 1.15;
            s.timeMin = Math.min(40, s.timeMin + dMin);

            // Stage 1: T1 drops quickly toward 4°C while T2 drops slightly
            if (s.tLower > 4.0) {
                const coolRate = (0.14 + (s.tLower - 4.0) * 0.045) * dMin;
                s.tLower = Math.max(4.0, s.tLower - coolRate);
                s.tUpper = Math.max(4.0, s.tUpper - coolRate * 0.12);
            } else {
                // Stage 2: T1 stays steady at 4.0°C while T2 drops rapidly to 0°C
                s.tLower = 4.0;
                if (s.tUpper > 0.0) {
                    const topRate = (0.16 + s.tUpper * 0.04) * dMin;
                    s.tUpper = Math.max(0.0, s.tUpper - topRate);
                }
                if (s.tUpper < 0.8) {
                    s.iceThickness = Math.min(1.0, (0.8 - s.tUpper) / 0.8);
                }
            }

            // Animate convection particles
            this.particles.forEach((p) => {
                if (s.tLower > 4.15) {
                    // Dense cooling water sinks downward in the lower half
                    p.yNorm += dt * 0.22 * p.speedOffset * s.simSpeed * 0.5;
                    if (p.yNorm > 1) p.yNorm -= 1;
                } else if (s.tUpper > 0.1) {
                    // Anomalous light water (<4°C) rises upward toward top
                    p.yNorm -= dt * 0.22 * p.speedOffset * s.simSpeed * 0.5;
                    if (p.yNorm < 0) p.yNorm += 1;
                }
            });

            this.updatePhaseLabel();
            this.recordHistoryPoint();
            this.needsUISync = true;
        }
    }

    drawThermometer2D(ctx, x, y, width, temp, maxTemp, label, accentHex, isDark) {
        const height = 14;
        const frac = Math.max(0, Math.min(1, temp / maxTemp));

        ctx.save();
        // Tube casing
        ctx.fillStyle = isDark ? "#1e293b" : "#ffffff";
        ctx.strokeStyle = isDark ? "#94a3b8" : "#475569";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(x, y - height / 2, width, height, 7);
        } else {
            ctx.rect(x, y - height / 2, width, height);
        }
        ctx.fill();
        ctx.stroke();

        // Mercury / alcohol fill
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        const fillW = Math.max(6, (width - 8) * frac);
        if (ctx.roundRect) {
            ctx.roundRect(x + 4, y - height / 2 + 3.5, fillW, height - 7, 4);
        } else {
            ctx.rect(x + 4, y - height / 2 + 3.5, fillW, height - 7);
        }
        ctx.fill();

        // Scale label (T1 / T2) and live numeric reading
        ctx.fillStyle = isDark ? "#e2e8f0" : "#0f172a";
        ctx.font = "700 10.5px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`${label}: ${temp.toFixed(1)}°C`, x + 4, y - 12);
        ctx.restore();
    }

    drawTempGraph(ctx, gx, gy, gw, gh, isDark) {
        const maxT = Math.max(12, this.state.initialTemp);
        const maxTime = 40;

        ctx.save();
        ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.78)" : "rgba(255, 255, 255, 0.90)";
        ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.30)" : "rgba(51, 65, 85, 0.25)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(gx, gy, gw, gh, 10);
        } else {
            ctx.rect(gx, gy, gw, gh);
        }
        ctx.fill();
        ctx.stroke();

        const padL = 34;
        const padR = 14;
        const padT = 26;
        const padB = 26;
        const pw = gw - padL - padR;
        const ph = gh - padT - padB;
        const ox = gx + padL;
        const oy = gy + padT;

        ctx.fillStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.font = "700 10px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("Temp (°C) vs Time (min)", gx + 12, gy + 16);

        // 4°C dashed reference line
        const y4 = oy + ph * (1 - 4 / maxT);
        ctx.strokeStyle = isDark ? "rgba(248, 113, 113, 0.55)" : "rgba(220, 38, 38, 0.5)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(ox, y4);
        ctx.lineTo(ox + pw, y4);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = isDark ? "#f87171" : "#dc2626";
        ctx.font = "700 9px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("4°C", ox - 5, y4 + 3);

        // Axes
        ctx.strokeStyle = isDark ? "#64748b" : "#475569";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox, oy + ph);
        ctx.lineTo(ox + pw, oy + ph);
        ctx.stroke();

        // Axis ticks
        ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
        ctx.font = "600 9px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`${maxT}°`, ox - 5, oy + 4);
        ctx.fillText("0°", ox - 5, oy + ph + 3);

        ctx.textAlign = "center";
        ctx.fillText("0", ox, oy + ph + 13);
        ctx.fillText("20m", ox + pw / 2, oy + ph + 13);
        ctx.fillText("40m", ox + pw, oy + ph + 13);

        // Plot T1 (cyan) & T2 (amber)
        const hist = this.state.history;
        if (hist.length > 1) {
            // T1 Curve
            ctx.strokeStyle = isDark ? "#22d3ee" : "#0891b2";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            hist.forEach((pt, idx) => {
                const px = ox + (pt.t / maxTime) * pw;
                const py = oy + ph * (1 - pt.t1 / maxT);
                if (idx === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.stroke();

            // T2 Curve
            ctx.strokeStyle = isDark ? "#fbbf24" : "#d97706";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            hist.forEach((pt, idx) => {
                const px = ox + (pt.t / maxTime) * pw;
                const py = oy + ph * (1 - pt.t2 / maxT);
                if (idx === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.stroke();
        }

        // Tiny legend inside top-right of graph
        ctx.textAlign = "right";
        ctx.font = "700 9.5px system-ui, sans-serif";
        ctx.fillStyle = isDark ? "#22d3ee" : "#0891b2";
        ctx.fillText("— T₁", ox + pw - 36, gy + 16);
        ctx.fillStyle = isDark ? "#fbbf24" : "#d97706";
        ctx.fillText("— T₂", ox + pw, gy + 16);
        ctx.restore();
    }

    draw(ctx, w, h) {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        this.hitBoxes = [];

        const isNarrow = w < 560;
        const cylW = Math.min(82, Math.max(58, w * 0.14));
        const cylH = Math.min(240, Math.max(165, h * 0.56));
        const cylX = isNarrow ? Math.round(w * 0.16) : Math.round(w * 0.25);
        const cylY = isNarrow ? Math.round(h * 0.24) : Math.round((h - cylH) * 0.56);

        // Water inside cylinder (temperature gradient)
        const waterGrad = ctx.createLinearGradient(cylX, cylY, cylX, cylY + cylH);
        const topRatio = Math.max(0, Math.min(1, this.state.tUpper / 12));
        const botRatio = Math.max(0, Math.min(1, this.state.tLower / 12));
        const topCol = `rgba(${Math.round(56 + topRatio * 40)}, ${Math.round(189 + topRatio * 20)}, 248, 0.48)`;
        const botCol = `rgba(${Math.round(14 + botRatio * 40)}, ${Math.round(116 + botRatio * 60)}, 210, 0.62)`;
        waterGrad.addColorStop(0, topCol);
        waterGrad.addColorStop(1, botCol);

        ctx.fillStyle = waterGrad;
        ctx.fillRect(cylX + 3, cylY + 12, cylW - 6, cylH - 15);

        // Thin ice layer at the top when T2 nears 0°C
        if (this.state.iceThickness > 0.02) {
            const iceH = 6 + this.state.iceThickness * 12;
            ctx.fillStyle = isDark ? "rgba(224, 242, 254, 0.85)" : "rgba(186, 230, 253, 0.92)";
            ctx.fillRect(cylX + 3, cylY + 12, cylW - 6, iceH);
        }

        // Convection current particles
        ctx.fillStyle = isDark ? "rgba(224, 242, 254, 0.68)" : "rgba(3, 105, 161, 0.55)";
        this.particles.forEach((p) => {
            const px = cylX + 10 + p.xNorm * (cylW - 20);
            const py = cylY + 20 + p.yNorm * (cylH - 30);
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
        });

        // Metallic cylinder outer border
        ctx.strokeStyle = isDark ? "#cbd5e1" : "#334155";
        ctx.lineWidth = 3;
        ctx.strokeRect(cylX, cylY, cylW, cylH);
        this.hitBoxes.push({
            x: cylX,
            y: cylY,
            w: cylW,
            h: cylH,
            id: "cylinder",
            name: "Hope's Cylindrical Vessel"
        });

        // Central Freezing Mixture Trough (ice + salt)
        const troughW = cylW + 46;
        const troughH = 54;
        const troughX = cylX - 23;
        const troughY = cylY + cylH / 2 - troughH / 2;

        ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.28)" : "rgba(203, 213, 225, 0.72)";
        ctx.strokeStyle = isDark ? "#94a3b8" : "#475569";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(troughX, troughY, troughW, troughH, 8);
        } else {
            ctx.rect(troughX, troughY, troughW, troughH);
        }
        ctx.fill();
        ctx.stroke();

        // Ice cubes inside trough
        ctx.fillStyle = isDark ? "rgba(224, 242, 254, 0.78)" : "rgba(125, 211, 252, 0.80)";
        for (let i = 0; i < 4; i++) {
            const ix = troughX + 8 + (i % 2) * (troughW - 28);
            const iy = troughY + 8 + Math.floor(i / 2) * 20;
            ctx.fillRect(ix, iy, 12, 12);
        }
        this.hitBoxes.push({
            x: troughX,
            y: troughY,
            w: troughW,
            h: troughH,
            id: "trough",
            name: "Freezing Mixture Trough (Ice + Salt)"
        });

        // Thermometers (T2 upper, T1 lower)
        const thermW = isNarrow ? 92 : 112;
        const maxT = Math.max(12, this.state.initialTemp);
        const t2Y = cylY + cylH * 0.22;
        const t1Y = cylY + cylH * 0.78;
        const thermX = cylX + cylW + 4;

        this.drawThermometer2D(ctx, thermX, t2Y, thermW, this.state.tUpper, maxT, "T₂", "#fbbf24", isDark);
        this.hitBoxes.push({
            x: thermX,
            y: t2Y - 18,
            w: thermW,
            h: 32,
            id: "therm_upper",
            name: `Upper Thermometer T₂ (${this.state.tUpper.toFixed(1)} °C)`
        });

        this.drawThermometer2D(ctx, thermX, t1Y, thermW, this.state.tLower, maxT, "T₁", "#22d3ee", isDark);
        this.hitBoxes.push({
            x: thermX,
            y: t1Y - 18,
            w: thermW,
            h: 32,
            id: "therm_lower",
            name: `Lower Thermometer T₁ (${this.state.tLower.toFixed(1)} °C)`
        });

        // Live Temperature vs Time Graph
        if (isNarrow) {
            const gw = Math.min(w - 28, 360);
            const gh = Math.max(125, h - (cylY + cylH) - 24);
            if (gh >= 110) {
                this.drawTempGraph(ctx, (w - gw) / 2, cylY + cylH + 14, gw, gh, isDark);
            }
        } else {
            const gx = Math.max(thermX + thermW + 20, w * 0.50);
            const gw = w - gx - 20;
            const gh = Math.min(250, h - 100);
            const gy = Math.max(40, (h - gh) * 0.55);
            if (gw >= 150) {
                this.drawTempGraph(ctx, gx, gy, gw, gh, isDark);
            }
        }
    }

    drawHUD(ctx) {
        const settings = this.getSettings();
        if (settings.showTelemetry === false) return;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const isUr = this.lang === "ur";

        const x = 12;
        const y = settings.showFps ? 44 : 12;
        const cardW = 208;
        const cardH = 104;

        ctx.save();
        ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.84)" : "rgba(255, 255, 255, 0.90)";
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.35)" : "rgba(2, 132, 199, 0.35)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(x, y, cardW, cardH, 10);
        } else {
            ctx.rect(x, y, cardW, cardH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.font = "800 9.5px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(isUr ? "ٹیلی میٹری • حرارت" : "TELEMETRY • HEAT", x + 12, y + 18);

        const rows = [
            ["Time", `${this.state.timeMin.toFixed(1)} min`],
            ["Lower (T₁)", `${this.state.tLower.toFixed(1)} °C`],
            ["Upper (T₂)", `${this.state.tUpper.toFixed(1)} °C`],
            ["Stage", this.state.phaseLabel.slice(0, 19)]
        ];

        ctx.font = "600 10.5px system-ui, sans-serif";
        rows.forEach(([label, val], idx) => {
            const ry = y + 36 + idx * 17;
            ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
            ctx.textAlign = "left";
            ctx.fillText(label, x + 12, ry);

            ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
            ctx.textAlign = "right";
            ctx.fillText(val, x + cardW - 12, ry);
        });
        ctx.restore();
    }

    getInstrumentAtPoint(worldX, worldY) {
        for (let i = 0; i < this.hitBoxes.length; i++) {
            const box = this.hitBoxes[i];
            if (
                worldX >= box.x &&
                worldX <= box.x + box.w &&
                worldY >= box.y &&
                worldY <= box.y + box.h
            ) {
                return { id: box.id, name: box.name };
            }
        }
        return null;
    }

    dispose() {
        this.hitBoxes = [];
    }

    destroy() {
        this.dispose();
    }
}
