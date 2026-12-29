import { buildClassControls, CONTROL_DEFINITIONS } from "../../../core/controls-catalog.js";

export const metadata = {
    id: "exp_10_02freefall",
    title: "Free Fall & Variation of Weight (W = mg)",
    titleUrdu: "آزادانہ گرنے کا عمل اور وزن کی تبدیلی (W = mg)",
    mode: "2d",
    description: "Compare the free fall of a dense steel sphere and a light feather in vacuum versus air, and observe how weight (W = mg) varies with mass and planetary gravity.",
    descriptionUrdu: "خلا اور ہوا میں اسٹیل کی گیند اور پر کے آزادانہ گرنے کا موازنہ کریں اور کمیت اور سیارے کی کششِ ثقل کے ساتھ وزن (W = mg) کی تبدیلی کا مشاہدہ کریں۔",
    apparatusList: [
        {
            name: "Glass Vacuum Chamber",
            nameUrdu: "شیشے کا خلائی چیمبر",
            desc: "Tall sealed cylindrical tube allowing evacuation of air to eliminate drag resistance.",
            descUrdu: "لمبی بند نلی جس سے ہوا نکال کر ہوا کی مزاحمت ختم کی جاتی ہے۔"
        },
        {
            name: "Steel Sphere",
            nameUrdu: "اسٹیل کی گیند",
            desc: "High-density metallic sphere experiencing negligible air resistance during short drops.",
            descUrdu: "زیادہ کثافت والی دھاتی گیند جس پر ہوا کی مزاحمت بہت کم ہوتی ہے۔"
        },
        {
            name: "Bird Feather",
            nameUrdu: "پر (Feather)",
            desc: "Low-density object with large surface area that flutters slowly in air but falls with the sphere in vacuum.",
            descUrdu: "کم کثافت والی شے جو ہوا میں آہستہ گرتی ہے لیکن خلا میں گیند کے ساتھ گرتی ہے۔"
        },
        {
            name: "Electromagnetic Release Mechanism",
            nameUrdu: "برقی مقناطیسی ریلیز کلیمپ",
            desc: "Releases both objects simultaneously from the exact same height without initial velocity.",
            descUrdu: "دونوں اشیاء کو ایک ہی وقت اور ایک ہی اونچائی سے بغیر ابتدائی رفتار کے چھوڑتا ہے۔"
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
            massGrams: 500,
            gravity: 9.81,
            dropHeightM: 2.0,
            isVacuum: false,
            isDropping: false,
            elapsedTime: 0,
            ballY: 0,
            ballVel: 0,
            ballLanded: false,
            ballTime: 0,
            featherY: 0,
            featherVel: 0,
            featherLanded: false,
            featherTime: 0,
            featherFlutter: 0,
            readings: []
        };

        this.lastGeom = null;
        this.lastUiSyncTime = 0;
    }

    getControls(lang = this.lang) {
        const isUr = lang === "ur";
        const handlers = {
            onChange: (id, val) => this.onControlChange(id, val)
        };

        const weightN = ((this.state.massGrams / 1000) * this.state.gravity).toFixed(2);
        const envName = this.getGravityLabel();

        return buildClassControls("10", {
            lang,
            keys: ["massGramsSlider", "gravitySegmented"],
            values: {
                massGrams: this.state.massGrams,
                gravity: this.state.gravity
            },
            handlers,
            extraControls: [
                {
                    id: "dropHeightM",
                    type: "slider",
                    label: isUr ? "اونچائی (h)" : "Drop Height (h)",
                    labelUrdu: "اونچائی (h)",
                    min: 1.0,
                    max: 5.0,
                    step: 0.5,
                    unit: "m",
                    value: this.state.dropHeightM,
                    defaultValue: this.state.dropHeightM,
                    onChange: (val) => this.onControlChange("dropHeightM", val)
                },
                {
                    id: "vacuumMode",
                    type: "toggle",
                    label: isUr ? "خلائی موڈ (Vacuum)" : "Vacuum Mode (No Air)",
                    labelUrdu: "خلائی موڈ (Vacuum)",
                    textOn: isUr ? "خلا فعال ہے (VACUUM)" : "Vacuum Active (No Drag)",
                    textOff: isUr ? "ہوا موجود ہے (AIR)" : "Air Present (Drag ON)",
                    value: this.state.isVacuum,
                    defaultValue: this.state.isVacuum,
                    onChange: (val) => this.onControlChange("vacuumMode", val)
                },
                {
                    id: "dropAction",
                    type: "button",
                    label: isUr ? "اشیاء چھوڑیں" : "Release Objects",
                    labelUrdu: "اشیاء چھوڑیں",
                    buttonText: isUr ? "ڈراپ شروع کریں" : "Drop Ball & Feather",
                    onClick: () => this.onControlChange("dropAction", true),
                    onChange: () => this.onControlChange("dropAction", true)
                },
                {
                    id: "recordReading",
                    type: "button",
                    label: isUr ? "ریڈنگ محفوظ کریں" : "Record Reading",
                    labelUrdu: "ریڈنگ محفوظ کریں",
                    onClick: () => this.onControlChange("recordReading", true),
                    onChange: () => this.onControlChange("recordReading", true)
                },
                CONTROL_DEFINITIONS.readout(
                    "readoutWeight",
                    `Weight on ${envName} (W = mg)`,
                    "وزن (W = mg)",
                    `${weightN} N`
                ),
                CONTROL_DEFINITIONS.readout(
                    "readoutBallTime",
                    "Steel Ball Fall Time",
                    "گیند کا وقت",
                    this.state.ballLanded ? `${this.state.ballTime.toFixed(2)} s` : `${this.state.elapsedTime.toFixed(2)} s`
                ),
                CONTROL_DEFINITIONS.readout(
                    "readoutFeatherTime",
                    "Feather Fall Time",
                    "پر کا وقت",
                    this.state.featherLanded ? `${this.state.featherTime.toFixed(2)} s` : `${this.state.elapsedTime.toFixed(2)} s`
                ),
                CONTROL_DEFINITIONS.observationTable(
                    "obsTable",
                    "Drop Observation Log",
                    "مشاہداتی جدول",
                    ["Medium", "g", "W (N)", "t Ball", "t Feather"],
                    () => this.state.readings.map((r) => [
                        r.medium,
                        r.gravity.toFixed(2),
                        r.weightN.toFixed(2),
                        `${r.ballTime.toFixed(2)}s`,
                        `${r.featherTime.toFixed(2)}s`
                    ])
                )
            ]
        });
    }

    getGravityLabel() {
        if (Math.abs(this.state.gravity - 1.62) < 0.05) return "Moon";
        if (Math.abs(this.state.gravity - 3.71) < 0.05) return "Mars";
        return "Earth";
    }

    getWeightN() {
        return (this.state.massGrams / 1000) * this.state.gravity;
    }

    setLanguage(lang) {
        this.lang = lang;
    }

    startDrop() {
        this.state.isDropping = true;
        this.state.elapsedTime = 0;
        this.state.ballY = 0;
        this.state.ballVel = 0;
        this.state.ballLanded = false;
        this.state.ballTime = 0;
        this.state.featherY = 0;
        this.state.featherVel = 0;
        this.state.featherLanded = false;
        this.state.featherTime = 0;
        this.state.featherFlutter = 0;
        triggerLabHaptic(16);
        this.needsUISync = true;
    }

    update(delta = 0.016) {
        const dt = Math.min(Math.max(delta, 0), 0.05);
        if (!this.state.isDropping || dt <= 0) return;

        const g = this.state.gravity;
        const h = this.state.dropHeightM;
        this.state.elapsedTime += dt;

        // Steel ball kinematics (negligible air drag in air, zero in vacuum)
        if (!this.state.ballLanded) {
            const ballDrag = this.state.isVacuum ? 0 : 0.04;
            const accBall = g - ballDrag * this.state.ballVel;
            this.state.ballVel += accBall * dt;
            this.state.ballY += this.state.ballVel * dt;

            if (this.state.ballY >= h) {
                this.state.ballY = h;
                this.state.ballLanded = true;
                this.state.ballTime = this.state.elapsedTime;
                triggerLabHaptic(14);
                this.needsUISync = true;
            }
        }

        // Feather kinematics (strong air drag when not in vacuum)
        if (!this.state.featherLanded) {
            const featherDrag = this.state.isVacuum ? 0 : 4.2;
            const accFeather = g - featherDrag * this.state.featherVel;
            this.state.featherVel += Math.max(0, accFeather) * dt;
            this.state.featherY += this.state.featherVel * dt;

            if (!this.state.isVacuum) {
                this.state.featherFlutter += dt * 7.5;
            } else {
                this.state.featherFlutter = 0;
            }

            if (this.state.featherY >= h) {
                this.state.featherY = h;
                this.state.featherLanded = true;
                this.state.featherTime = this.state.elapsedTime;
                triggerLabHaptic(10);
                this.needsUISync = true;
            }
        }

        if (this.state.ballLanded && this.state.featherLanded) {
            this.state.isDropping = false;
            this.needsUISync = true;
        }

        const now = performance.now();
        if (now - this.lastUiSyncTime > 110) {
            this.lastUiSyncTime = now;
            this.needsUISync = true;
        }
    }

    draw(ctx, w, h) {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const settings = readLabSettings();
        const isLow = (settings.graphics || "high") === "low";

        const chamberW = Math.min(260, Math.max(180, w * 0.48));
        const chamberH = Math.min(340, Math.max(180, h * 0.66));
        const chamberX = (w - chamberW) / 2 + 24;
        const chamberY = Math.max(46, (h - chamberH) / 2 - 8);
        const floorY = chamberY + chamberH - 12;
        const startY = chamberY + 34;
        const travelPx = Math.max(80, floorY - startY - 18);

        const ballX = chamberX + chamberW * 0.30;
        const featherXBase = chamberX + chamberW * 0.70;
        const ballRatio = this.state.ballY / this.state.dropHeightM;
        const featherRatio = this.state.featherY / this.state.dropHeightM;

        const ballRadius = Math.max(9, Math.min(18, 8 + (this.state.massGrams / 1000) * 9));
        const ballY = startY + ballRatio * travelPx;
        const featherY = startY + featherRatio * travelPx;
        const flutterOffset = this.state.isVacuum ? 0 : Math.sin(this.state.featherFlutter) * 14;
        const featherX = featherXBase + flutterOffset;
        const featherTilt = this.state.isVacuum ? 0 : Math.cos(this.state.featherFlutter) * 0.35;

        this.lastGeom = {
            chamberX, chamberY, chamberW, chamberH,
            ballX, ballY, ballRadius,
            featherX, featherY
        };

        ctx.save();

        // 1. Glass Vacuum Chamber Body
        ctx.fillStyle = this.state.isVacuum
            ? (isDark ? "rgba(56, 189, 248, 0.05)" : "rgba(2, 132, 199, 0.06)")
            : (isDark ? "rgba(148, 163, 184, 0.09)" : "rgba(15, 23, 42, 0.05)");
        ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.45)" : "rgba(71, 85, 105, 0.55)";
        ctx.lineWidth = 2;

        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(chamberX, chamberY, chamberW, chamberH, 12);
        } else {
            ctx.rect(chamberX, chamberY, chamberW, chamberH);
        }
        ctx.fill();
        ctx.stroke();

        // Glass specular reflection strip
        if (!isLow) {
            ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(255, 255, 255, 0.35)";
            ctx.fillRect(chamberX + 10, chamberY + 14, 10, chamberH - 28);
        }

        // 2. Top & Bottom Metallic Caps
        ctx.fillStyle = isDark ? "#334155" : "#475569";
        ctx.fillRect(chamberX - 6, chamberY - 8, chamberW + 12, 14);
        ctx.fillRect(chamberX - 8, floorY, chamberW + 16, 16);

        // 3. Height Calibration Ruler inside chamber
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.35)" : "rgba(2, 132, 199, 0.4)";
        ctx.lineWidth = 1;
        ctx.font = "600 9px monospace";
        ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
        ctx.textAlign = "left";
        const ticks = 4;
        for (let i = 0; i <= ticks; i++) {
            const ty = startY + (travelPx / ticks) * i;
            const meters = ((this.state.dropHeightM / ticks) * i).toFixed(1);
            ctx.beginPath();
            ctx.moveTo(chamberX + 2, ty);
            ctx.lineTo(chamberX + 10, ty);
            ctx.stroke();
            ctx.fillText(`${meters}m`, chamberX + 13, ty + 3);
        }

        // 4. Air Flow Particles (only when Air is present)
        if (!this.state.isVacuum && !isLow) {
            ctx.fillStyle = isDark ? "rgba(226, 232, 240, 0.16)" : "rgba(30, 41, 59, 0.12)";
            for (let i = 0; i < 12; i++) {
                const px = chamberX + 24 + ((i * 37) % (chamberW - 48));
                const py = chamberY + 22 + ((i * 53 + Math.floor(this.state.elapsedTime * 15)) % (chamberH - 44));
                ctx.beginPath();
                ctx.arc(px, py, 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 5. Electromagnetic Release Pads
        ctx.fillStyle = this.state.isDropping ? "#64748b" : "#38bdf8";
        ctx.fillRect(ballX - 14, chamberY + 6, 28, 6);
        ctx.fillRect(featherXBase - 14, chamberY + 6, 28, 6);

        // 6. Steel Ball
        ctx.beginPath();
        ctx.arc(ballX, ballY, ballRadius, 0, Math.PI * 2);
        if (isLow) {
            ctx.fillStyle = "#94a3b8";
        } else {
            const grad = ctx.createRadialGradient(
                ballX - ballRadius * 0.35,
                ballY - ballRadius * 0.35,
                ballRadius * 0.1,
                ballX,
                ballY,
                ballRadius
            );
            grad.addColorStop(0, "#f8fafc");
            grad.addColorStop(0.45, "#94a3b8");
            grad.addColorStop(1, "#334155");
            ctx.fillStyle = grad;
        }
        ctx.fill();
        ctx.strokeStyle = isDark ? "rgba(255,255,255,0.25)" : "rgba(15,23,42,0.35)";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // 7. Feather
        ctx.save();
        ctx.translate(featherX, featherY);
        ctx.rotate(featherTilt);

        // Feather vane
        ctx.fillStyle = isDark ? "#fde68a" : "#f59e0b";
        ctx.beginPath();
        ctx.ellipse(0, 0, 17, 6.5, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isDark ? "#fef3c7" : "#b45309";
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Feather quill
        ctx.strokeStyle = isDark ? "#fffbeb" : "#78350f";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-20, 3);
        ctx.lineTo(16, -2);
        ctx.stroke();
        ctx.restore();

        // 8. Medium Label Badge inside Chamber Top
        ctx.font = "700 9.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = this.state.isVacuum
            ? (isDark ? "#38bdf8" : "#0284c7")
            : (isDark ? "#fbbf24" : "#b45309");
        ctx.fillText(
            this.state.isVacuum ? "VACUUM (NO AIR DRAG)" : "AIR PRESENT (DRAG ACTIVE)",
            chamberX + chamberW / 2,
            floorY + 12
        );

        ctx.restore();
    }

    drawHUD(ctx) {
        const settings = readLabSettings();
        if (settings.showTelemetry === false) return;

        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const cardX = 12;
        const cardY = settings.showFps ? 44 : 12;
        const cardW = 156;
        const cardH = 88;
        const envName = this.getGravityLabel();
        const weightN = this.getWeightN().toFixed(2);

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
            { k: "Medium", v: this.state.isVacuum ? "Vacuum" : "Air" },
            { k: "Weight (mg)", v: `${weightN} N` },
            { k: "Ball t", v: `${(this.state.ballLanded ? this.state.ballTime : this.state.elapsedTime).toFixed(2)} s` },
            { k: "Feather t", v: `${(this.state.featherLanded ? this.state.featherTime : this.state.elapsedTime).toFixed(2)} s` }
        ];

        rows.forEach((row, idx) => {
            const ry = cardY + 37 + idx * 13;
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
        const { chamberX, chamberY, chamberW, chamberH, ballX, ballY, ballRadius, featherX, featherY } = this.lastGeom;
        if (Math.hypot(x - ballX, y - ballY) <= ballRadius + 10) {
            triggerLabHaptic(10);
            return { name: this.lang === "ur" ? "اسٹیل کی گیند" : "Steel Sphere" };
        }
        if (Math.hypot(x - featherX, y - featherY) <= 22) {
            triggerLabHaptic(10);
            return { name: this.lang === "ur" ? "پر (Feather)" : "Bird Feather" };
        }
        if (x >= chamberX && x <= chamberX + chamberW && y >= chamberY && y <= chamberY + chamberH) {
            triggerLabHaptic(8);
            return { name: this.lang === "ur" ? "خلائی چیمبر" : "Glass Vacuum Chamber" };
        }
        return null;
    }

    onControlChange(id, value) {
        if (id === "massGrams") {
            this.state.massGrams = Number(value);
            triggerLabHaptic(6);
            this.needsUISync = true;
        } else if (id === "gravity") {
            this.state.gravity = Number(value);
            triggerLabHaptic(12);
            this.needsUISync = true;
        } else if (id === "dropHeightM") {
            this.state.dropHeightM = Number(value);
            if (!this.state.isDropping) {
                this.resetPositions();
            }
            triggerLabHaptic(6);
            this.needsUISync = true;
        } else if (id === "vacuumMode") {
            this.state.isVacuum = typeof value === "boolean" ? value : !this.state.isVacuum;
            this.resetPositions();
            triggerLabHaptic(14);
            this.needsUISync = true;
        } else if (id === "dropAction") {
            this.startDrop();
        } else if (id === "recordReading") {
            if (this.state.ballLanded && this.state.featherLanded) {
                this.state.readings.push({
                    medium: this.state.isVacuum ? "Vac" : "Air",
                    gravity: this.state.gravity,
                    weightN: this.getWeightN(),
                    ballTime: this.state.ballTime,
                    featherTime: this.state.featherTime
                });
                triggerLabHaptic(20);
                this.needsUISync = true;
            } else {
                triggerLabHaptic([20, 40, 20]);
                if (this.showNote) {
                    const isUr = this.lang === "ur";
                    this.showNote(
                        isUr ? "پہلے ڈراپ مکمل کریں" : "Complete Drop First",
                        isUr
                            ? "ریڈنگ محفوظ کرنے سے پہلے گیند اور پر دونوں کو نیچے گرنے دیں۔"
                            : "Wait until both the steel ball and the feather reach the bottom before recording."
                    );
                }
            }
        }
    }

    resetPositions() {
        this.state.isDropping = false;
        this.state.elapsedTime = 0;
        this.state.ballY = 0;
        this.state.ballVel = 0;
        this.state.ballLanded = false;
        this.state.ballTime = 0;
        this.state.featherY = 0;
        this.state.featherVel = 0;
        this.state.featherLanded = false;
        this.state.featherTime = 0;
        this.state.featherFlutter = 0;
    }

    reset() {
        this.resetPositions();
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
