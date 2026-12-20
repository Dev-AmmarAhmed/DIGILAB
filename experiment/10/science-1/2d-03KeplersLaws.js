import { CONTROL_DEFINITIONS } from "../../../core/controls-catalog.js";

export const metadata = {
    id: "exp_10_03keplerslaws",
    standard: 10,
    subject: "Science 1",
    chapter: 1,
    mode: "2d",
    title: "Kepler's Laws of Planetary Motion (1st, 2nd & 3rd)",
    titleUrdu: "کیپلر کے سیاروی حرکت کے قوانین (اول، دوم اور سوم)",
    description: "Verify Kepler's three laws using an exact Newton-Raphson orbital solver: elliptical orbits with the Sun at one focus (F1), equal areas swept in equal time intervals via Vis-Viva velocity, and the harmonic law T² / a³ = 1 in AU and years.",
    descriptionUrdu: "کیپلر کے تینوں قوانین کی تصدیق کریں: بیضوی مدار جس کے ایک فوکس پر سورج ہے، مساوی وقت میں مساوی رقبہ، اور دورانیہ کے مربع اور نیم محورِ کبیر کے مکعب کا تناسب (T² / a³ = 1)۔",
    apparatusList: [
        {
            name: "Solar Focus (F₁)",
            nameUrdu: "شمسی فوکس (F₁)",
            desc: "Central gravitational body placed strictly at one focus of the elliptical orbit, never at the geometric center.",
            descUrdu: "سورج جو بیضوی مدار کے مرکز کے بجائے اس کے ایک فوکس (F₁) پر واقع ہے۔"
        },
        {
            name: "Empty Focus (F₂)",
            nameUrdu: "خالی فوکس (F₂)",
            desc: "Symmetric geometric conjugate focus located at distance 2ae from the Sun along the major axis.",
            descUrdu: "مدار کے محورِ کبیر پر سورج سے 2ae کے فاصلے پر واقع دوسرا فوکس۔"
        },
        {
            name: "Orbiting Planet & Velocity Vector",
            nameUrdu: "گردش کرتا ہوا سیارہ اور رفتار کا سمتیہ",
            desc: "Instantaneous speed follows the Vis-Viva equation, peaking at perihelion and minimizing at aphelion.",
            descUrdu: "سیارے کی فوری رفتار جو حضیض (Perihelion) پر تیز ترین اور اوج (Aphelion) پر سست ترین ہوتی ہے۔"
        },
        {
            name: "Equal-Area Sweep Sectors",
            nameUrdu: "مساوی رقبے کے قطعے",
            desc: "Shaded wedges swept out over identical Δt intervals demonstrating A₁ = A₂ across all eccentricities.",
            descUrdu: "مساوی وقت میں طے کیے گئے شیڈڈ رقبے جو قانونِ دوم کی تصدیق کرتے ہیں۔"
        }
    ]
};

const PLANET_PRESETS = {
    mercury: { name: "Mercury", a: 0.39, e: 0.21, color: "#94a3b8" },
    venus:   { name: "Venus",   a: 0.72, e: 0.01, color: "#eab308" },
    earth:   { name: "Earth",   a: 1.00, e: 0.02, color: "#38bdf8" },
    mars:    { name: "Mars",    a: 1.52, e: 0.09, color: "#ef4444" },
    jupiter: { name: "Jupiter", a: 2.20, e: 0.05, color: "#f97316" },
    comet:   { name: "Comet",   a: 1.80, e: 0.65, color: "#22d3ee" }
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

function triggerLabHaptic(ms = 10) {
    const settings = readLabSettings();
    if (!settings.haptics) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
            navigator.vibrate(ms);
        } catch {}
    }
}

/**
 * Exact Newton-Raphson solver for Kepler's Equation: M = E - e * sin(E)
 */
function solveEccentricAnomaly(M, e) {
    let wrappedM = M % (2 * Math.PI);
    if (wrappedM < 0) wrappedM += 2 * Math.PI;
    let E = e < 0.8 ? wrappedM : Math.PI;
    for (let i = 0; i < 8; i++) {
        const f = E - e * Math.sin(E) - wrappedM;
        const fp = 1 - e * Math.cos(E);
        if (Math.abs(fp) < 1e-9) break;
        E -= f / fp;
    }
    return E;
}

export class Experiment {
    constructor(canvas, lang = "en") {
        this.canvas = canvas;
        this.lang = lang;
        this.renderMode = "2d";
        this.metadata = metadata;
        this.needsUISync = false;

        this.state = {
            presetKey: "comet",
            semiMajorA: 1.60,       // AU (0.35 - 2.50)
            eccentricity: 0.55,     // 0.00 - 0.80
            simSpeed: 1.0,          // Time multiplier
            isRunning: true,
            showSectors: true,
            meanAnomaly: 0.0,       // radians
            currentRadiusAU: 0.72,
            currentSpeedKmS: 44.0,
            sectorAngleSpan: 0.45,  // Equal delta-M for wedge comparison
            readings: []
        };

        this.lastGeom = null;
        this.lastUiSyncTime = 0;
        this.updateOrbitalKinematics();
    }

    getPeriodYears() {
        return Math.pow(this.state.semiMajorA, 1.5);
    }

    getPlanetColor() {
        const preset = PLANET_PRESETS[this.state.presetKey];
        return preset ? preset.color : "#38bdf8";
    }

    getOrbitalPointAU(M) {
        const a = this.state.semiMajorA;
        const e = this.state.eccentricity;
        const b = a * Math.sqrt(Math.max(0.01, 1 - e * e));
        const E = solveEccentricAnomaly(M, e);
        // Sun is at Focus F1 = (0, 0)
        const x = a * (Math.cos(E) - e);
        const y = b * Math.sin(E);
        const r = a * (1 - e * Math.cos(E));
        return { x, y, r, E };
    }

    updateOrbitalKinematics() {
        const a = this.state.semiMajorA;
        const pt = this.getOrbitalPointAU(this.state.meanAnomaly);
        this.state.currentRadiusAU = pt.r;
        // Exact Vis-Viva equation: v = v_earth * sqrt(2/r - 1/a)
        const term = Math.max(0.001, (2 / pt.r) - (1 / a));
        this.state.currentSpeedKmS = 29.78 * Math.sqrt(term);
    }

    getSweepAreaAU2() {
        const a = this.state.semiMajorA;
        const e = this.state.eccentricity;
        const b = a * Math.sqrt(Math.max(0.01, 1 - e * e));
        const totalArea = Math.PI * a * b;
        return totalArea * (this.state.sectorAngleSpan / (2 * Math.PI));
    }

    setLanguage(lang) {
        this.lang = lang;
    }

    getControls(lang = this.lang) {
        const isUr = lang === "ur";
        const T = this.getPeriodYears();
        const T2 = T * T;
        const a3 = Math.pow(this.state.semiMajorA, 3);
        const ratio = T2 / Math.max(0.0001, a3);
        const area = this.getSweepAreaAU2();

        return [
            {
                id: "planetPreset",
                type: "segmented",
                label: isUr ? "سیارے کا انتخاب" : "Orbital Preset",
                labelUrdu: "سیارے کا انتخاب",
                value: this.state.presetKey,
                defaultValue: this.state.presetKey,
                options: [
                    { label: "Mercury", labelUrdu: "عطارد", value: "mercury" },
                    { label: "Earth", labelUrdu: "زمین", value: "earth" },
                    { label: "Mars", labelUrdu: "مریخ", value: "mars" },
                    { label: "Comet", labelUrdu: "دم دار", value: "comet" }
                ],
                onChange: (val) => this.onControlChange("planetPreset", val)
            },
            {
                id: "semiMajorA",
                type: "slider",
                label: isUr ? "نیم محورِ کبیر (a)" : "Semi-Major Axis (a)",
                labelUrdu: "نیم محورِ کبیر (a)",
                min: 0.4,
                max: 2.5,
                step: 0.05,
                unit: " AU",
                value: this.state.semiMajorA,
                defaultValue: this.state.semiMajorA,
                onChange: (val) => this.onControlChange("semiMajorA", val)
            },
            {
                id: "eccentricity",
                type: "slider",
                label: isUr ? "مرکز سے دوری (e)" : "Eccentricity (e)",
                labelUrdu: "مرکز سے دوری (e)",
                min: 0.0,
                max: 0.80,
                step: 0.02,
                unit: "",
                value: this.state.eccentricity,
                defaultValue: this.state.eccentricity,
                onChange: (val) => this.onControlChange("eccentricity", val)
            },
            {
                id: "simSpeed",
                type: "slider",
                label: isUr ? "رفتار (Speed)" : "Simulation Speed",
                labelUrdu: "رفتار (Speed)",
                min: 0.2,
                max: 3.0,
                step: 0.1,
                unit: "x",
                value: this.state.simSpeed,
                defaultValue: this.state.simSpeed,
                onChange: (val) => this.onControlChange("simSpeed", val)
            },
            {
                id: "toggleMotion",
                type: "toggle",
                label: isUr ? "مداری گردش" : "Orbital Motion",
                labelUrdu: "مداری گردش",
                textOn: isUr ? "گردش جاری ہے (ON)" : "Orbiting (ON)",
                textOff: isUr ? "رکی ہوئی ہے (PAUSED)" : "Paused (OFF)",
                value: this.state.isRunning,
                defaultValue: this.state.isRunning,
                onChange: (val) => this.onControlChange("toggleMotion", val)
            },
            {
                id: "toggleSectors",
                type: "toggle",
                label: isUr ? "مساوی رقبے کے قطعے" : "Equal-Area Wedges (2nd Law)",
                labelUrdu: "مساوی رقبے کے قطعے",
                textOn: isUr ? "قطعے نمایاں (ON)" : "Sectors Visible (ON)",
                textOff: isUr ? "قطعے پوشیدہ (OFF)" : "Sectors Hidden (OFF)",
                value: this.state.showSectors,
                defaultValue: this.state.showSectors,
                onChange: (val) => this.onControlChange("toggleSectors", val)
            },
            {
                id: "recordReading",
                type: "button",
                label: isUr ? "ریڈنگ محفوظ کریں" : "Record Reading",
                labelUrdu: "ریڈنگ محفوظ کریں",
                buttonText: isUr ? "ریڈنگ محفوظ کریں (T²/a³)" : "Log 3rd Law Reading",
                onClick: () => this.onControlChange("recordReading", true),
                onChange: () => this.onControlChange("recordReading", true)
            },
            CONTROL_DEFINITIONS.readout(
                "readoutPeriod",
                "Orbital Period (T = a^1.5)",
                "دورانیہ وقت (T)",
                `${T.toFixed(3)} yr`
            ),
            CONTROL_DEFINITIONS.readout(
                "readoutRatio",
                "Kepler 3rd Law Ratio (T² / a³)",
                "تناسب (T² / a³)",
                `${ratio.toFixed(3)}`
            ),
            CONTROL_DEFINITIONS.readout(
                "readoutArea",
                "Each Equal-Time Wedge Area",
                "مساوی رقبہ",
                `${area.toFixed(3)} AU²`
            ),
            CONTROL_DEFINITIONS.readout(
                "readoutSpeed",
                "Instantaneous Speed (v)",
                "فوری رفتار (v)",
                `${this.state.currentSpeedKmS.toFixed(2)} km/s`
            ),
            CONTROL_DEFINITIONS.observationTable(
                "obsTable",
                "Kepler's 3rd Law Verification",
                "مشاہداتی جدول (قانونِ سوم)",
                ["a (AU)", "e", "T (yr)", "T²", "a³", "T²/a³"],
                () => this.state.readings.map((r) => [
                    r.a.toFixed(2),
                    r.e.toFixed(2),
                    r.T.toFixed(2),
                    r.T2.toFixed(2),
                    r.a3.toFixed(2),
                    r.ratio.toFixed(3)
                ])
            )
        ];
    }

    update(delta = 0.016) {
        const dt = Math.min(Math.max(delta, 0), 0.05);
        if (!this.state.isRunning || dt <= 0) return;

        const T = this.getPeriodYears();
        // Scale angular rate so 1 AU (Earth) completes 1 orbit in ~6 seconds at 1.0x speed
        const omegaMean = ((2 * Math.PI) / (T * 6.0)) * this.state.simSpeed;
        this.state.meanAnomaly = (this.state.meanAnomaly + omegaMean * dt) % (2 * Math.PI);
        this.updateOrbitalKinematics();

        const now = performance.now();
        if (now - this.lastUiSyncTime > 120) {
            this.lastUiSyncTime = now;
            this.needsUISync = true;
        }
    }

    drawWedge(ctx, centerX, centerY, pxPerAU, Mstart, Mspan, fillColor, strokeColor) {
        const steps = 24;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        for (let i = 0; i <= steps; i++) {
            const M = Mstart + (Mspan * i) / steps;
            const pt = this.getOrbitalPointAU(M);
            ctx.lineTo(centerX + pt.x * pxPerAU, centerY - pt.y * pxPerAU);
        }
        ctx.closePath();
        ctx.fillStyle = fillColor;
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.2;
        ctx.stroke();
    }

    draw(ctx, w, h) {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const settings = readLabSettings();
        const isLow = (settings.graphics || "high") === "low";

        const a = this.state.semiMajorA;
        const e = this.state.eccentricity;
        const b = a * Math.sqrt(Math.max(0.01, 1 - e * e));
        const c = a * e;

        // Compute scale so full orbit fits comfortably in viewport
        const maxExtentX = a + 0.35;
        const maxExtentY = b + 0.35;
        const pxPerAU = Math.min((w * 0.43) / maxExtentX, (h * 0.40) / maxExtentY, 120);

        // Place geometric center slightly right of canvas center, Sun at Focus F1
        const centerX = w * 0.50;
        const centerY = h * 0.52;
        const sunX = centerX + c * pxPerAU;
        const sunY = centerY;
        const focus2X = centerX - c * pxPerAU;
        const focus2Y = centerY;

        const planetPt = this.getOrbitalPointAU(this.state.meanAnomaly);
        const planetX = sunX + planetPt.x * pxPerAU;
        const planetY = sunY - planetPt.y * pxPerAU;

        this.lastGeom = {
            sunX, sunY, focus2X, focus2Y,
            planetX, planetY,
            centerX, centerY, pxPerAU
        };

        ctx.save();

        // 1. Major & Minor Axes (Subtle Dashed Guides)
        ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.22)" : "rgba(71, 85, 105, 0.24)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(centerX - a * pxPerAU - 18, centerY);
        ctx.lineTo(centerX + a * pxPerAU + 18, centerY);
        ctx.moveTo(centerX, centerY - b * pxPerAU - 14);
        ctx.lineTo(centerX, centerY + b * pxPerAU + 14);
        ctx.stroke();
        ctx.setLineDash([]);

        // 2. Elliptical Orbit Path
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, a * pxPerAU, b * pxPerAU, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.55)" : "rgba(2, 132, 199, 0.65)";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // 3. Kepler's 2nd Law: Equal-Area Shaded Wedges (Perihelion vs Aphelion)
        if (this.state.showSectors) {
            const span = this.state.sectorAngleSpan;
            // Perihelion wedge (centered at M = 0)
            this.drawWedge(
                ctx, sunX, sunY, pxPerAU,
                -span / 2, span,
                isDark ? "rgba(249, 115, 22, 0.26)" : "rgba(234, 88, 12, 0.22)",
                isDark ? "rgba(251, 146, 60, 0.72)" : "rgba(234, 88, 12, 0.70)"
            );
            // Aphelion wedge (centered at M = PI)
            this.drawWedge(
                ctx, sunX, sunY, pxPerAU,
                Math.PI - span / 2, span,
                isDark ? "rgba(56, 189, 248, 0.24)" : "rgba(2, 132, 199, 0.20)",
                isDark ? "rgba(56, 189, 248, 0.72)" : "rgba(2, 132, 199, 0.70)"
            );

            ctx.font = "700 9px monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = isDark ? "#fdba74" : "#c2410c";
            ctx.fillText("A₁ (Fast)", sunX + a * (1 - e) * pxPerAU * 0.55, sunY - 12);
            ctx.fillStyle = isDark ? "#7dd3fc" : "#0369a1";
            ctx.fillText("A₂ (Slow)", centerX - a * pxPerAU * 0.52, sunY - 12);
        }

        // 4. Radius Vector Line (Sun -> Planet)
        ctx.beginPath();
        ctx.moveTo(sunX, sunY);
        ctx.lineTo(planetX, planetY);
        ctx.strokeStyle = isDark ? "rgba(250, 204, 21, 0.72)" : "rgba(217, 119, 6, 0.80)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // 5. Empty Focus F2 Marker
        if (e > 0.03) {
            ctx.beginPath();
            ctx.arc(focus2X, focus2Y, 4, 0, Math.PI * 2);
            ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.75)" : "rgba(71, 85, 105, 0.75)";
            ctx.lineWidth = 1.3;
            ctx.stroke();
            ctx.font = "600 9px sans-serif";
            ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
            ctx.textAlign = "center";
            ctx.fillText("F₂", focus2X, focus2Y + 14);
        }

        // 6. Perihelion & Aphelion Markers
        const periX = centerX + a * pxPerAU;
        const apheX = centerX - a * pxPerAU;
        ctx.font = "600 8.5px monospace";
        ctx.fillStyle = isDark ? "#fca5a5" : "#b91c1c";
        ctx.textAlign = "left";
        ctx.fillText("P", periX + 5, centerY + 3);
        ctx.fillStyle = isDark ? "#93c5fd" : "#1d4ed8";
        ctx.textAlign = "right";
        ctx.fillText("A", apheX - 5, centerY + 3);

        // 7. Sun at Focus F1
        if (!isLow) {
            const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 26);
            sunGlow.addColorStop(0, "rgba(253, 224, 71, 0.95)");
            sunGlow.addColorStop(0.45, "rgba(245, 158, 11, 0.40)");
            sunGlow.addColorStop(1, "rgba(245, 158, 11, 0)");
            ctx.fillStyle = sunGlow;
            ctx.beginPath();
            ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(sunX, sunY, 12, 0, Math.PI * 2);
        ctx.fillStyle = isLow ? "#f59e0b" : "#fde047";
        ctx.fill();
        ctx.strokeStyle = "#ea580c";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = "700 8.5px sans-serif";
        ctx.fillStyle = isDark ? "#fef08a" : "#92400e";
        ctx.textAlign = "center";
        ctx.fillText("Sun (F₁)", sunX, sunY + 23);

        // 8. Orbiting Planet
        const pColor = this.getPlanetColor();
        const pRadius = Math.max(6.5, Math.min(10, 5.5 + a * 1.4));
        ctx.beginPath();
        ctx.arc(planetX, planetY, pRadius, 0, Math.PI * 2);
        ctx.fillStyle = pColor;
        ctx.fill();
        ctx.strokeStyle = isDark ? "#f8fafc" : "#0f172a";
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.restore();
    }

    drawHUD(ctx) {
        const settings = readLabSettings();
        if (settings.showTelemetry === false) return;

        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const cardX = 12;
        const cardY = settings.showFps ? 44 : 12;
        const cardW = 166;
        const cardH = 88;
        const T = this.getPeriodYears();
        const ratio = (T * T) / Math.max(0.0001, Math.pow(this.state.semiMajorA, 3));

        ctx.save();
        ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.82)" : "rgba(255, 255, 255, 0.90)";
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.38)" : "rgba(2, 132, 199, 0.35)";
        ctx.lineWidth = 1.1;

        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(cardX, cardY, cardW, cardH, 9);
        else ctx.rect(cardX, cardY, cardW, cardH);
        ctx.fill();
        ctx.stroke();

        ctx.font = "700 9px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        ctx.fillStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.textAlign = "left";
        ctx.fillText("KEPLER TELEMETRY", cardX + 10, cardY + 16);

        ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.20)" : "rgba(15, 23, 42, 0.14)";
        ctx.beginPath();
        ctx.moveTo(cardX + 10, cardY + 22);
        ctx.lineTo(cardX + cardW - 10, cardY + 22);
        ctx.stroke();

        const rows = [
            { k: "Radius (r)", v: `${this.state.currentRadiusAU.toFixed(2)} AU` },
            { k: "Speed (v)", v: `${this.state.currentSpeedKmS.toFixed(1)} km/s` },
            { k: "Period (T)", v: `${T.toFixed(2)} yr` },
            { k: "T² / a³", v: `${ratio.toFixed(3)}` }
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
        const { sunX, sunY, focus2X, focus2Y, planetX, planetY } = this.lastGeom;
        if (Math.hypot(x - sunX, y - sunY) <= 18) {
            triggerLabHaptic(10);
            return { name: this.lang === "ur" ? "سورج (فوکس F₁)" : "Sun at Focus (F₁)" };
        }
        if (Math.hypot(x - planetX, y - planetY) <= 16) {
            triggerLabHaptic(10);
            return { name: this.lang === "ur" ? "گردش کرتا سیارہ" : "Orbiting Planet" };
        }
        if (this.state.eccentricity > 0.03 && Math.hypot(x - focus2X, y - focus2Y) <= 14) {
            triggerLabHaptic(8);
            return { name: this.lang === "ur" ? "خالی فوکس (F₂)" : "Empty Focus (F₂)" };
        }
        return null;
    }

    onControlChange(id, value) {
        if (id === "planetPreset") {
            const preset = PLANET_PRESETS[value];
            if (preset) {
                this.state.presetKey = value;
                this.state.semiMajorA = preset.a;
                this.state.eccentricity = preset.e;
                this.updateOrbitalKinematics();
                triggerLabHaptic(12);
                this.needsUISync = true;
            }
        } else if (id === "semiMajorA") {
            this.state.semiMajorA = Number(value);
            this.updateOrbitalKinematics();
            triggerLabHaptic(6);
            this.needsUISync = true;
        } else if (id === "eccentricity") {
            this.state.eccentricity = Number(value);
            this.updateOrbitalKinematics();
            triggerLabHaptic(6);
            this.needsUISync = true;
        } else if (id === "simSpeed") {
            this.state.simSpeed = Number(value);
            triggerLabHaptic(5);
        } else if (id === "toggleMotion") {
            this.state.isRunning = typeof value === "boolean" ? value : !this.state.isRunning;
            triggerLabHaptic(12);
            this.needsUISync = true;
        } else if (id === "toggleSectors") {
            this.state.showSectors = typeof value === "boolean" ? value : !this.state.showSectors;
            triggerLabHaptic(10);
            this.needsUISync = true;
        } else if (id === "recordReading") {
            const a = this.state.semiMajorA;
            const e = this.state.eccentricity;
            const T = this.getPeriodYears();
            const T2 = T * T;
            const a3 = Math.pow(a, 3);
            this.state.readings.push({
                a,
                e,
                T,
                T2,
                a3,
                ratio: T2 / Math.max(0.0001, a3)
            });
            triggerLabHaptic(18);
            this.needsUISync = true;
        }
    }

    reset() {
        this.state.presetKey = "comet";
        this.state.semiMajorA = 1.60;
        this.state.eccentricity = 0.55;
        this.state.simSpeed = 1.0;
        this.state.isRunning = true;
        this.state.showSectors = true;
        this.state.meanAnomaly = 0.0;
        this.updateOrbitalKinematics();
        this.needsUISync = true;
        triggerLabHaptic(14);
    }

    destroy() {
        this.dispose();
    }

    dispose() {
        this.lastGeom = null;
    }
}
