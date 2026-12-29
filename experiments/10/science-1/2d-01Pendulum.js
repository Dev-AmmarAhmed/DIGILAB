import { buildClassControls, CONTROL_DEFINITIONS } from "../../../core/controls-catalog.js";

export const metadata = {
    id: "exp_10_01pendulum",
    title: "Determination of 'g' using Simple Pendulum",
    titleUrdu: "سادہ پینڈولم کے ذریعے 'g' کی قیمت معلوم کرنا",
    mode: "2d",
    description: "Measure the time period (T) for different effective lengths (L) of a simple pendulum and determine the acceleration due to gravity using g = 4π²L / T².",
    descriptionUrdu: "سادہ پینڈولم کی مختلف لمبائیوں (L) کے لیے دورانیہ وقت (T) ناپیں اور فارمولے g = 4π²L / T² کی مدد سے کشش ثقل کی تیزی معلوم کریں۔",
    apparatusList: [
        {
            name: "Retort Stand & Clamp",
            nameUrdu: "ریٹارٹ اسٹینڈ اور کلیمپ",
            desc: "Rigid metallic support holding the pendulum pivot steady above the base.",
            descUrdu: "مضبوط دھاتی اسٹینڈ جو پینڈولم کے محور کو سیدھا اور مستحکم رکھتا ہے۔"
        },
        {
            name: "Inextensible Thread",
            nameUrdu: "ناقابلِ کھنچاؤ دھاگہ",
            desc: "Lightweight calibrated string connecting the pivot clamp to the brass bob.",
            descUrdu: "ہلکا اور مضبوط دھاگہ جو کلیمپ کو دھاتی گولے (بوب) سے جوڑتا ہے۔"
        },
        {
            name: "Metallic Brass Bob",
            nameUrdu: "پیتل کا گولا (بوب)",
            desc: "High-density spherical bob minimizing air resistance during oscillations.",
            descUrdu: "زیادہ کثافت والا گولہ جو حرکت کے دوران ہوا کی مزاحمت کو کم کرتا ہے۔"
        },
        {
            name: "Digital Stopwatch",
            nameUrdu: "ڈیجیٹل اسٹاپ واچ",
            desc: "Precision timer to record the duration of complete oscillations.",
            descUrdu: "مکمل جھولوں کا وقت درستگی سے ناپنے کے لیے ڈیجیٹل گھڑی۔"
        }
    ]
};

function readLabSettings() {
    const defaults = {
        graphics: "high",
        showFps: false,
        showTelemetry: true,
        showGrid: true,
        haptics: true
    };
    try {
        const raw = localStorage.getItem("digilab_settings");
        return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
        return defaults;
    }
}

function triggerLabHaptic(ms = 12) {
    const settings = readLabSettings();
    if (!settings.haptics) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
            navigator.vibrate(ms);
        } catch {}
    }
}

export class Experiment {
    constructor(canvas, lang = "en") {
        this.canvas = canvas;
        this.lang = lang;
        this.renderMode = "2d";
        this.metadata = metadata;
        this.needsUISync = false;

        this.state = {
            lengthCm: 100,
            initialAngleDeg: 10,
            gravity: 9.81,
            damping: 0.008,
            angleRad: (10 * Math.PI) / 180,
            angularVel: 0,
            isSwinging: false,
            stopwatchRunning: false,
            stopwatchTime: 0,
            oscillations: 0,
            lastSign: 1,
            halfCrossings: 0,
            readings: []
        };

        this.lastGeom = null;
        this.lastUiSyncTime = 0;
    }

        getControls(lang = this.lang) {
        const handlers = {
            onChange: (id, val) => this.onControlChange(id, val)
        };

        return buildClassControls("10", {
            lang,
            keys: [
                "lengthCmSlider",
                "thetaSlider85",
                "gravitySegmented",
                "swingToggle",
                "stopwatchToggle",
                "recordReadingButton"
            ],
            values: {
                lengthCm: this.state.lengthCm,
                initialAngleDeg: this.state.initialAngleDeg,
                gravity: this.state.gravity,
                toggleSwing: this.state.isSwinging,
                toggleStopwatch: this.state.stopwatchRunning
            },
            handlers,
            extraControls: [
                CONTROL_DEFINITIONS.readout(
                    "readoutPeriod",
                    "Theoretical Time Period (T)",
                    "نظریاتی دورانیہ (T)",
                    this.getFormattedTheoreticalPeriod()
                ),
                CONTROL_DEFINITIONS.readout(
                    "readoutStopwatch",
                    "Stopwatch Timer",
                    "اسٹاپ واچ کا وقت",
                    `${this.state.stopwatchTime.toFixed(2)} s`
                ),
                CONTROL_DEFINITIONS.readout(
                    "readoutOscillations",
                    "Completed Oscillations",
                    "مکمل جھولے",
                    String(this.state.oscillations)
                ),
                CONTROL_DEFINITIONS.readout(
                    "readoutGravityCalc",
                    "Calculated g (4π²L/T²)",
                    "حساب شدہ g",
                    this.getCalculatedGString()
                ),
                CONTROL_DEFINITIONS.observationTable(
                    "obsTable",
                    "Observation Readings",
                    "مشاہداتی جدول",
                    ["L (cm)", "Osc", "t (s)", "T (s)", "g (m/s²)"],
                    () => this.state.readings.map(r => [
                        r.lengthCm,
                        r.oscillations,
                        r.timeSec.toFixed(2),
                        r.periodT.toFixed(2),
                        r.gValue.toFixed(2)
                    ])
                )
            ]
        });
    }


    getTheoreticalPeriod() {
        const L = this.state.lengthCm / 100;
        return 2 * Math.PI * Math.sqrt(L / this.state.gravity);
    }

    getFormattedTheoreticalPeriod() {
        return `${this.getTheoreticalPeriod().toFixed(2)} s`;
    }

    getCalculatedGString() {
        if (this.state.oscillations >= 1 && this.state.stopwatchTime > 0.2) {
            const T = this.state.stopwatchTime / this.state.oscillations;
            const L = this.state.lengthCm / 100;
            const gCalc = (4 * Math.PI * Math.PI * L) / (T * T);
            return `${gCalc.toFixed(2)} m/s²`;
        }
        return "-- m/s²";
    }

    getGravityLabel() {
        if (Math.abs(this.state.gravity - 1.62) < 0.05) return "Moon";
        if (Math.abs(this.state.gravity - 3.71) < 0.05) return "Mars";
        return "Earth";
    }

    setLanguage(lang) {
        this.lang = lang;
    }

    update(delta = 0.016) {
        const dt = Math.min(Math.max(delta, 0), 0.05);

        if (this.state.isSwinging && dt > 0) {
            const L = this.state.lengthCm / 100;
            const g = this.state.gravity;
            const b = this.state.damping;

            const subDt = dt / 2;
            for (let i = 0; i < 2; i++) {
                const alpha = -(g / L) * Math.sin(this.state.angleRad) - b * this.state.angularVel;
                this.state.angularVel += alpha * subDt;
                this.state.angleRad += this.state.angularVel * subDt;

                const sign = this.state.angleRad >= 0 ? 1 : -1;
                if (sign !== this.state.lastSign) {
                    this.state.halfCrossings += 1;
                    this.state.lastSign = sign;
                    if (this.state.halfCrossings % 2 === 0 && this.state.stopwatchRunning) {
                        this.state.oscillations += 1;
                        triggerLabHaptic(8);
                        this.needsUISync = true;
                    }
                }
            }
        }

        if (this.state.stopwatchRunning && dt > 0) {
            this.state.stopwatchTime += dt;
            const now = performance.now();
            if (now - this.lastUiSyncTime > 120) {
                this.lastUiSyncTime = now;
                this.needsUISync = true;
            }
        }
    }

    draw(ctx, w, h) {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const settings = readLabSettings();
        const isLow = (settings.graphics || "high") === "low";

                // Responsive apparatus geometry (centered front-view layout for full 85° swing clearance)
        const pivotX = w * 0.5;
        const pivotY = Math.max(56, h * 0.14);
        const standX = pivotX;
        const baseY = Math.min(h - 62, h * 0.80);
               const bobRadius = Math.max(13, Math.min(20, w * 0.036));
        const maxVisualLen = Math.max(80, baseY - pivotY - bobRadius - 18);
        const clampedLenCm = Math.min(120, Math.max(20, this.state.lengthCm));
        const lenPx = (clampedLenCm / 120) * maxVisualLen;

        const bobX = pivotX + Math.sin(this.state.angleRad) * lenPx;
        const bobY = pivotY + Math.cos(this.state.angleRad) * lenPx;

        this.lastGeom = { pivotX, pivotY, standX, baseY, bobX, bobY, bobRadius, lenPx };

        ctx.save();

        // 1. Protractor Arc Reference
        const maxTheta = (this.state.initialAngleDeg * Math.PI) / 180;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, Math.min(54, lenPx * 0.45), Math.PI / 2 - maxTheta, Math.PI / 2 + maxTheta);
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.42)" : "rgba(2, 132, 199, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Trajectory Arc at bob radius
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, lenPx, Math.PI / 2 - maxTheta, Math.PI / 2 + maxTheta);
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.30)" : "rgba(2, 132, 199, 0.42)";
        ctx.lineWidth = 1.3;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // 2. Mean Position Dashed Line
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(pivotX, baseY - 6);
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.42)" : "rgba(2, 132, 199, 0.52)";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

              // 3. Wooden Base Plate (centered beneath swing plane)
        const baseW = Math.min(w - 40, Math.max(220, lenPx * 1.45));
        const baseX = pivotX - baseW / 2;
        const baseH = 14;
        ctx.fillStyle = isDark ? "#5c4033" : "#6d4c41";
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(baseX, baseY, baseW, baseH, 4);
        } else {
            ctx.rect(baseX, baseY, baseW, baseH);
        }
        ctx.fill();

        // 4. Rear Vertical Retort Rod (behind swing plane for unobstructed 85° arc)
        ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.55)" : "rgba(71, 85, 105, 0.45)";
        ctx.fillRect(standX - 4, pivotY - 18, 8, baseY - pivotY + 18);

        // Overhead Clamp Collar & Pivot Pin
        ctx.fillStyle = isDark ? "#334155" : "#1e293b";
        ctx.fillRect(pivotX - 11, pivotY - 14, 22, 16);
        ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
        ctx.fillRect(pivotX - 16, pivotY - 10, 32, 6);
        ctx.fillStyle = isDark ? "#e2e8f0" : "#0f172a";
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
        ctx.fill();


        // 5. Bob Shadow on Base
        const shadowDist = Math.max(0.2, 1 - Math.abs(Math.sin(this.state.angleRad)) * 0.45);
        ctx.beginPath();
        ctx.ellipse(bobX, baseY + 1, bobRadius * 0.9 * shadowDist, 3.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "rgba(0, 0, 0, 0.35)" : "rgba(15, 23, 42, 0.22)";
        ctx.fill();

        // 6. Inextensible String
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.strokeStyle = isDark ? "#f1f5f9" : "#1e293b";
        ctx.lineWidth = 2.1;
        ctx.stroke();

        // 7. Metallic Brass Bob
        ctx.beginPath();
        ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
        if (isLow) {
            ctx.fillStyle = "#e0a938";
        } else {
            const grad = ctx.createRadialGradient(
                bobX - bobRadius * 0.32,
                bobY - bobRadius * 0.32,
                bobRadius * 0.12,
                bobX,
                bobY,
                bobRadius
            );
            grad.addColorStop(0, "#fef3c7");
            grad.addColorStop(0.35, "#f5be41");
            grad.addColorStop(1, "#9a6510");
            ctx.fillStyle = grad;
        }
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(120, 53, 15, 0.45)";
        ctx.stroke();

        ctx.restore();
    }

    // Screen-space fixed HUD: never moves or scales during pan/zoom
    drawHUD(ctx) {
        const settings = readLabSettings();
        if (settings.showTelemetry === false) return;

        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const cardX = 12;
        const cardY = settings.showFps ? 44 : 12;
        const cardW = 148;
        const cardH = 82;
        const angleDeg = ((this.state.angleRad * 180) / Math.PI).toFixed(1);
        const envName = this.getGravityLabel();

        ctx.save();
        ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.80)" : "rgba(255, 255, 255, 0.88)";
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.38)" : "rgba(2, 132, 199, 0.35)";
        ctx.lineWidth = 1.1;

        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(cardX, cardY, cardW, cardH, 9);
        } else {
            ctx.rect(cardX, cardY, cardW, cardH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.font = "700 9px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        ctx.fillStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.textAlign = "left";
        ctx.fillText(`TELEMETRY • ${envName.toUpperCase()}`, cardX + 10, cardY + 16);

        ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.20)" : "rgba(15, 23, 42, 0.14)";
        ctx.beginPath();
        ctx.moveTo(cardX + 10, cardY + 22);
        ctx.lineTo(cardX + cardW - 10, cardY + 22);
        ctx.stroke();

        const rows = [
            { k: "Length (L)", v: `${this.state.lengthCm} cm` },
            { k: "Angle (θ)", v: `${angleDeg}°` },
            { k: "Period (T)", v: this.getFormattedTheoreticalPeriod() },
            { k: "Timer", v: `${this.state.stopwatchTime.toFixed(2)} s (${this.state.oscillations})` }
        ];

        rows.forEach((row, idx) => {
            const ry = cardY + 36 + idx * 13;
            ctx.font = "600 9.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
            ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
            ctx.textAlign = "left";
            ctx.fillText(row.k, cardX + 10, ry);

            ctx.font = "700 9.5px monospace";
            ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
            ctx.textAlign = "right";
            ctx.fillText(row.v, cardX + cardW - 10, ry);
        });

        ctx.restore();
    }

    getInstrumentAtPoint(x, y) {
        if (!this.lastGeom) return null;
        const { bobX, bobY, bobRadius, standX, pivotY, baseY } = this.lastGeom;
        if (Math.hypot(x - bobX, y - bobY) <= bobRadius + 10) {
            triggerLabHaptic(10);
            return { name: this.lang === "ur" ? "پیتل کا بوب" : "Metallic Brass Bob" };
        }
        if (Math.hypot(x - standX, y - pivotY) <= 18) {
            triggerLabHaptic(10);
            return { name: this.lang === "ur" ? "باس ہیڈ کلیمپ" : "Pivot Clamp" };
        }
        if (Math.abs(x - standX) <= 12 && y >= pivotY && y <= baseY) {
            triggerLabHaptic(10);
            return { name: this.lang === "ur" ? "ریٹارٹ اسٹینڈ راڈ" : "Retort Stand Rod" };
        }
        return null;
    }

    onControlChange(id, value) {
        if (id === "lengthCm") {
            this.state.lengthCm = Number(value);
            triggerLabHaptic(6);
            this.needsUISync = true;
        } else if (id === "initialAngleDeg") {
            this.state.initialAngleDeg = Number(value);
            if (!this.state.isSwinging) {
                this.state.angleRad = (this.state.initialAngleDeg * Math.PI) / 180;
                this.state.angularVel = 0;
            }
            triggerLabHaptic(6);
        } else if (id === "gravity") {
            this.state.gravity = Number(value);
            triggerLabHaptic(12);
            this.needsUISync = true;
        } else if (id === "toggleSwing") {
            this.state.isSwinging = typeof value === "boolean" ? value : !this.state.isSwinging;
            if (this.state.isSwinging && Math.abs(this.state.angleRad) < 0.01) {
                this.state.angleRad = (this.state.initialAngleDeg * Math.PI) / 180;
            }
            triggerLabHaptic(15);
            this.needsUISync = true;
        } else if (id === "toggleStopwatch") {
            const nextState = typeof value === "boolean" ? value : !this.state.stopwatchRunning;
            this.state.stopwatchRunning = nextState;
            if (nextState) {
                this.state.stopwatchTime = 0;
                this.state.oscillations = 0;
                this.state.halfCrossings = 0;
            }
            triggerLabHaptic(12);
            this.needsUISync = true;
        } else if (id === "recordReading") {
            if (this.state.oscillations >= 1 && this.state.stopwatchTime > 0.2) {
                const T = this.state.stopwatchTime / this.state.oscillations;
                const L = this.state.lengthCm / 100;
                const gCalc = (4 * Math.PI * Math.PI * L) / (T * T);
                this.state.readings.push({
                    lengthCm: this.state.lengthCm,
                    oscillations: this.state.oscillations,
                    timeSec: Number(this.state.stopwatchTime.toFixed(2)),
                    periodT: Number(T.toFixed(3)),
                    gValue: Number(gCalc.toFixed(2))
                });
                triggerLabHaptic(20);
                this.needsUISync = true;
                if (this.showNote) {
                    const isUr = this.lang === "ur";
                    this.showNote(
                        isUr ? "ریڈنگ محفوظ ہوگئی" : "Reading Recorded",
                        `L = ${this.state.lengthCm} cm | T = ${T.toFixed(2)} s | g = ${gCalc.toFixed(2)} m/s²`
                    );
                }
            } else {
                triggerLabHaptic([20, 40, 20]);
                if (this.showNote) {
                    const isUr = this.lang === "ur";
                    this.showNote(
                        isUr ? "اسٹاپ واچ شروع کریں" : "Start Stopwatch First",
                        isUr
                            ? "ریڈنگ لینے کے لیے کم از کم 1 مکمل جھولا مکمل کریں۔"
                            : "Release the bob and let at least 1 oscillation complete while the stopwatch runs."
                    );
                }
            }
        }
    }

    reset() {
        this.state.isSwinging = false;
        this.state.stopwatchRunning = false;
        this.state.stopwatchTime = 0;
        this.state.oscillations = 0;
        this.state.halfCrossings = 0;
        this.state.angleRad = (this.state.initialAngleDeg * Math.PI) / 180;
        this.state.angularVel = 0;
        this.state.lastSign = 1;
        this.needsUISync = true;
        triggerLabHaptic(16);
    }

    destroy() {
        this.dispose();
    }

    dispose() {
        this.lastGeom = null;
    }
}
