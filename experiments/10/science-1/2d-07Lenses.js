export const metadata = {
    id: "exp_10_lenses",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Lenses",
    title: "Lenses",
    titleUrdu: "عدسے",
    mode: "2d",
    description:
        "Explore image formation by Convex and Concave lenses using ray diagrams. Verify the thin lens formula (1/f = 1/v - 1/u), calculate magnification (m = v/u), and compute lens power (P = 1/f).",
    descriptionUrdu:
        "محدب اور مقعر عدسوں کے ذریعے بننے والی شبیہوں کا شعاعی خاکوں کی مدد سے مطالعہ کریں۔ عدسے کے ضابطے (1/f = 1/v - 1/u)، تکبیر (m = v/u) اور عدسے کی طاقت (P = 1/f) کی تصدیق کریں۔",
    apparatusList: [
        {
            name: "Convex Lens (Converging)",
            nameUrdu: "محدب عدسہ (تقاربی)",
            desc: "Thicker at the center and thinner at the edges; converges parallel light rays to a real focus (f > 0).",
            descUrdu: "درمیان میں موٹا اور کناروں پر پتلا؛ متوازی شعاعوں کو حقیقی ماسکے (f > 0) پر مرکوز کرتا ہے۔"
        },
        {
            name: "Concave Lens (Diverging)",
            nameUrdu: "مقعر عدسہ (تباعدی)",
            desc: "Thinner at the center and thicker at the edges; diverges parallel light rays from a virtual focus (f < 0).",
            descUrdu: "درمیان میں پتلا اور کناروں پر موٹا؛ متوازی شعاعوں کو مجازی ماسکے (f < 0) سے منتشر کرتا ہے۔"
        },
        {
            name: "Illuminated Object",
            nameUrdu: "روشن جسم",
            desc: "Upright luminous arrow placed along the principal axis at object distance u.",
            descUrdu: "محور اصلی پر فاصلہ u پر رکھا ہوا سیدھا روشن جسم۔"
        },
        {
            name: "Optical Bench",
            nameUrdu: "بصری بینچ",
            desc: "Calibrated linear rail measuring distances from the optical center (O) in centimetres.",
            descUrdu: "بصری مرکز (O) سے فاصلے سینٹی میٹر میں ناپنے والی پٹری۔"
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
            lensType: "convex", // "convex" | "concave"
            focalMagCm: 15,
            objectDistCm: 35,
            objectHeightCm: 5,
            rayOn: true,
            showGuides: true,
            // Computed optics
            fCm: 15,
            uCm: -35,
            vCm: 26.25,
            magnification: -0.75,
            imageHeightCm: -3.75,
            powerD: 6.67,
            isAtInfinity: false,
            isVirtual: false,
            natureText: "Real & Inverted",
            observations: []
        };

        this.photonPhase = 0;
        this.geometry = null;
        this.recomputeOptics();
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
        this.recomputeOptics();
        this.needsUISync = true;
    }

    recomputeOptics() {
        const fMag = Math.min(25, Math.max(10, Number(this.state.focalMagCm) || 15));
        const uMag = Math.min(60, Math.max(5, Number(this.state.objectDistCm) || 35));
        const hO = Math.min(8, Math.max(2, Number(this.state.objectHeightCm) || 5));

        const f = this.state.lensType === "concave" ? -fMag : fMag;
        const u = -uMag;
        const powerD = 100 / f;

        // 1/v = 1/f + 1/u
        const invV = 1 / f + 1 / u;
        const isAtInfinity = this.state.lensType === "convex" && Math.abs(invV) < 0.0025;

        this.state.focalMagCm = fMag;
        this.state.objectDistCm = uMag;
        this.state.objectHeightCm = hO;
        this.state.fCm = f;
        this.state.uCm = u;
        this.state.powerD = powerD;
        this.state.isAtInfinity = isAtInfinity;

        const isUr = this.lang === "ur";

        if (isAtInfinity) {
            this.state.vCm = Infinity;
            this.state.magnification = Infinity;
            this.state.imageHeightCm = Infinity;
            this.state.isVirtual = false;
            this.state.natureText = isUr ? "حقیقی، لا محدود" : "At Infinity";
            return;
        }

        const v = 1 / invV;
        const m = v / u;
        const hI = m * hO;
        const isVirtual = v < 0;

        this.state.vCm = v;
        this.state.magnification = m;
        this.state.imageHeightCm = hI;
        this.state.isVirtual = isVirtual;

        const absM = Math.abs(m);
        const sizeLabel = Math.abs(absM - 1) < 0.04
            ? (isUr ? "ہم قد" : "Same Size")
            : absM > 1
                ? (isUr ? "بڑی" : "Magnified")
                : (isUr ? "چھوٹی" : "Diminished");

        this.state.natureText = isVirtual
            ? (isUr ? `مجازی، سیدھی، ${sizeLabel}` : `Virtual, Erect, ${sizeLabel}`)
            : (isUr ? `حقیقی، الٹی، ${sizeLabel}` : `Real, Inverted, ${sizeLabel}`);
    }

    getControls(lang = this.lang) {
        const isUr = lang === "ur";
        return [
            {
                id: "lensType",
                type: "segmented",
                label: isUr ? "عدسے کی قسم" : "Lens Type",
                labelUrdu: "عدسے کی قسم",
                value: this.state.lensType,
                defaultValue: "convex",
                options: [
                    { value: "convex", label: isUr ? "محدب (Convex)" : "Convex (+f)" },
                    { value: "concave", label: isUr ? "مقعر (Concave)" : "Concave (−f)" }
                ],
                onChange: (val) => {
                    this.state.lensType = val === "concave" ? "concave" : "convex";
                    this.recomputeOptics();
                    this.vibrate(12);
                    this.needsUISync = true;
                }
            },
            {
                id: "rayOn",
                type: "toggle",
                label: isUr ? "شعاعی خاکہ (آن/آف)" : "Principal Light Rays",
                labelUrdu: "شعاعی خاکہ (آن/آف)",
                value: this.state.rayOn,
                defaultValue: true,
                onChange: (val) => {
                    this.state.rayOn = Boolean(val);
                    this.vibrate(10);
                }
            },
            {
                id: "showGuides",
                type: "toggle",
                label: isUr ? "ماسکے اور محور دکھائیں" : "Show Focal Guides (F, 2F)",
                labelUrdu: "ماسکے اور محور دکھائیں",
                value: this.state.showGuides,
                defaultValue: true,
                onChange: (val) => {
                    this.state.showGuides = Boolean(val);
                    this.vibrate(8);
                }
            },
            {
                id: "objectDistCm",
                type: "slider",
                label: isUr ? "جسم کا فاصلہ |u|" : "Object Distance |u|",
                labelUrdu: "جسم کا فاصلہ |u|",
                min: 5,
                max: 60,
                step: 1,
                unit: " cm",
                value: this.state.objectDistCm,
                defaultValue: 35,
                onChange: (val) => {
                    this.state.objectDistCm = Number(val);
                    this.recomputeOptics();
                    this.needsUISync = true;
                }
            },
            {
                id: "focalMagCm",
                type: "slider",
                label: isUr ? "ماسکی طول |f|" : "Focal Length |f|",
                labelUrdu: "ماسکی طول |f|",
                min: 10,
                max: 25,
                step: 1,
                unit: " cm",
                value: this.state.focalMagCm,
                defaultValue: 15,
                onChange: (val) => {
                    this.state.focalMagCm = Number(val);
                    this.recomputeOptics();
                    this.needsUISync = true;
                }
            },
            {
                id: "objectHeightCm",
                type: "slider",
                label: isUr ? "جسم کی اونچائی (h₀)" : "Object Height (h₀)",
                labelUrdu: "جسم کی اونچائی (h₀)",
                min: 2,
                max: 8,
                step: 0.5,
                unit: " cm",
                value: this.state.objectHeightCm,
                defaultValue: 5,
                onChange: (val) => {
                    this.state.objectHeightCm = Number(val);
                    this.recomputeOptics();
                    this.needsUISync = true;
                }
            },
            {
                id: "recordReading",
                type: "button",
                label: isUr ? "مشاہدہ درج کریں" : "Record Reading",
                labelUrdu: "مشاہدہ درج کریں",
                onClick: () => {
                    this.recordObservation();
                }
            },
            {
                id: "observationTable",
                type: "table",
                label: isUr ? "مشاہداتی جدول (عدسے کا ضابطہ)" : "Observation Table (Lens Formula)",
                labelUrdu: "مشاہداتی جدول (عدسے کا ضابطہ)",
                headers: isUr
                    ? ["u (cm)", "f (cm)", "v (cm)", "m", "P (D)"]
                    : ["u (cm)", "f (cm)", "v (cm)", "m", "P (D)"],
                getData: () => this.state.observations
            }
        ];
    }

    recordObservation() {
        const s = this.state;
        const row = [
            s.uCm.toFixed(0),
            s.fCm.toFixed(0),
            s.isAtInfinity ? "∞" : s.vCm.toFixed(1),
            s.isAtInfinity ? "∞" : s.magnification.toFixed(2),
            `${s.powerD >= 0 ? "+" : ""}${s.powerD.toFixed(2)}`
        ];
        s.observations.unshift(row);
        if (s.observations.length > 10) s.observations.pop();
        this.vibrate(16);
        this.needsUISync = true;
    }

    reset() {
        this.state.lensType = "convex";
        this.state.focalMagCm = 15;
        this.state.objectDistCm = 35;
        this.state.objectHeightCm = 5;
        this.state.rayOn = true;
        this.state.showGuides = true;
        this.state.observations = [];
        this.recomputeOptics();
        this.needsUISync = true;
    }

    update(delta = 0.016) {
        if (this.state.rayOn) {
            const dt = Math.min(0.05, Math.max(0.001, Number(delta) || 0.016));
            this.photonPhase = (this.photonPhase + dt * 0.85) % 1;
        }
    }

    drawAnimatedPhotons(ctx, x1, y1, x2, y2, color, count = 2) {
        const phase = this.photonPhase || 0;
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        for (let k = 0; k < count; k++) {
            const t = (phase + k / count) % 1;
            const px = x1 + (x2 - x1) * t;
            const py = y1 + (y2 - y1) * t;
            ctx.beginPath();
            ctx.arc(px, py, 2.7, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    drawArrow(ctx, x, yBase, yTip, color, width = 3.2, isDashed = false) {
        const dir = yTip < yBase ? -1 : 1;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = width;
        if (isDashed) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(x, yBase);
        ctx.lineTo(x, yTip);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(x, yTip);
        ctx.lineTo(x - 6, yTip - dir * 10);
        ctx.lineTo(x + 6, yTip - dir * 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    draw(ctx, w, h) {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const cx = w * 0.5;
        const cy = h * 0.54;
        const pxPerCm = Math.max(3.2, Math.min(6.2, w / 128));
        const heightScale = pxPerCm * 1.6;

        const lensH = Math.min(h * 0.62, 220);
        const halfLensH = lensH / 2;
        const fMagPx = this.state.focalMagCm * pxPerCm;
        const objX = cx + this.state.uCm * pxPerCm;
        const objTopY = cy - this.state.objectHeightCm * heightScale;

        const imgX = this.state.isAtInfinity ? cx + w : cx + this.state.vCm * pxPerCm;
        const imgTopY = this.state.isAtInfinity ? cy : cy - this.state.imageHeightCm * heightScale;

        this.geometry = {
            cx,
            cy,
            halfLensH,
            objX,
            objTopY,
            imgX,
            imgTopY
        };

        // 1. Principal Axis & Focal Guides
        if (this.state.showGuides) {
            ctx.save();
            ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.55)" : "rgba(51, 65, 85, 0.55)";
            ctx.lineWidth = 1.4;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.moveTo(12, cy);
            ctx.lineTo(w - 12, cy);
            ctx.stroke();

            // Lens vertical optical center plane
            ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.25)" : "rgba(2, 132, 199, 0.25)";
            ctx.beginPath();
            ctx.moveTo(cx, cy - halfLensH - 18);
            ctx.lineTo(cx, cy + halfLensH + 18);
            ctx.stroke();
            ctx.restore();

            const marks = [
                { x: cx - 2 * fMagPx, label: "2F₁" },
                { x: cx - fMagPx, label: "F₁" },
                { x: cx + fMagPx, label: "F₂" },
                { x: cx + 2 * fMagPx, label: "2F₂" }
            ];
            ctx.font = "700 10.5px system-ui, sans-serif";
            ctx.textAlign = "center";
            marks.forEach((m) => {
                if (m.x < 18 || m.x > w - 18) return;
                ctx.fillStyle = isDark ? "#38bdf8" : "#0284c7";
                ctx.beginPath();
                ctx.arc(m.x, cy, 3.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = isDark ? "#cbd5e1" : "#334155";
                ctx.fillText(m.label, m.x, cy + 16);
            });

            ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
            ctx.fillText("O", cx + 10, cy + 15);
        }

        // 2. Glass Lens Shape (Convex or Concave)
        const lensGrad = ctx.createLinearGradient(cx - 22, cy, cx + 22, cy);
        if (isDark) {
            lensGrad.addColorStop(0, "rgba(56, 189, 248, 0.18)");
            lensGrad.addColorStop(0.5, "rgba(125, 211, 252, 0.36)");
            lensGrad.addColorStop(1, "rgba(56, 189, 248, 0.18)");
        } else {
            lensGrad.addColorStop(0, "rgba(2, 132, 199, 0.16)");
            lensGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.34)");
            lensGrad.addColorStop(1, "rgba(2, 132, 199, 0.16)");
        }

        ctx.save();
        ctx.fillStyle = lensGrad;
        ctx.strokeStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (this.state.lensType === "convex") {
            const bulge = 20 + (25 - this.state.focalMagCm) * 0.6;
            ctx.moveTo(cx, cy - halfLensH);
            ctx.quadraticCurveTo(cx + bulge, cy, cx, cy + halfLensH);
            ctx.quadraticCurveTo(cx - bulge, cy, cx, cy - halfLensH);
        } else {
            const edgeHalfW = 18;
            const waist = 6 + (this.state.focalMagCm - 10) * 0.25;
            ctx.moveTo(cx - edgeHalfW, cy - halfLensH);
            ctx.lineTo(cx + edgeHalfW, cy - halfLensH);
            ctx.quadraticCurveTo(cx + waist, cy, cx + edgeHalfW, cy + halfLensH);
            ctx.lineTo(cx - edgeHalfW, cy + halfLensH);
            ctx.quadraticCurveTo(cx - waist, cy, cx - edgeHalfW, cy - halfLensH);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 3. Principal Light Rays
        if (this.state.rayOn) {
            const ray1Color = isDark ? "#fb7185" : "#e11d48";
            const ray2Color = isDark ? "#fbbf24" : "#d97706";

            // Ray 1: Parallel to principal axis -> refracts through focus (or diverges from virtual focus)
            ctx.save();
            ctx.strokeStyle = ray1Color;
            ctx.lineWidth = 2.3;
            ctx.beginPath();
            ctx.moveTo(objX, objTopY);
            ctx.lineTo(cx, objTopY);
            ctx.stroke();
            this.drawAnimatedPhotons(ctx, objX, objTopY, cx, objTopY, ray1Color, 2);

            if (this.state.lensType === "convex") {
                const focusX = cx + fMagPx;
                const slope = (cy - objTopY) / (focusX - cx);
                const endX = w + 10;
                const endY = objTopY + slope * (endX - cx);
                ctx.beginPath();
                ctx.moveTo(cx, objTopY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                this.drawAnimatedPhotons(ctx, cx, objTopY, endX, endY, ray1Color, 3);

                if (this.state.isVirtual) {
                    ctx.save();
                    ctx.setLineDash([5, 5]);
                    ctx.strokeStyle = isDark ? "rgba(251, 113, 133, 0.55)" : "rgba(225, 29, 72, 0.5)";
                    ctx.beginPath();
                    ctx.moveTo(cx, objTopY);
                    ctx.lineTo(imgX, imgTopY);
                    ctx.stroke();
                    ctx.restore();
                }
            } else {
                // Concave: diverges from left focus F1 (cx - fMagPx)
                const vFocusX = cx - fMagPx;
                const slope = (objTopY - cy) / (cx - vFocusX);
                const endX = w + 10;
                const endY = objTopY + slope * (endX - cx);
                ctx.beginPath();
                ctx.moveTo(cx, objTopY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                this.drawAnimatedPhotons(ctx, cx, objTopY, endX, endY, ray1Color, 3);

                ctx.save();
                ctx.setLineDash([5, 5]);
                ctx.strokeStyle = isDark ? "rgba(251, 113, 133, 0.58)" : "rgba(225, 29, 72, 0.52)";
                ctx.beginPath();
                ctx.moveTo(cx, objTopY);
                ctx.lineTo(vFocusX, cy);
                ctx.stroke();
                ctx.restore();
            }
            ctx.restore();

            // Ray 2: Straight through optical center O (undeviated)
            ctx.save();
            ctx.strokeStyle = ray2Color;
            ctx.lineWidth = 2.3;
            const slopeO = (cy - objTopY) / (cx - objX);
            const endOX = w + 10;
            const endOY = objTopY + slopeO * (endOX - objX);
            ctx.beginPath();
            ctx.moveTo(objX, objTopY);
            ctx.lineTo(endOX, endOY);
            ctx.stroke();
            this.drawAnimatedPhotons(ctx, objX, objTopY, Math.min(endOX, cx + 180), objTopY + slopeO * Math.min(endOX - objX, cx + 180 - objX), ray2Color, 3);

            if (this.state.isVirtual && this.state.lensType === "convex") {
                ctx.save();
                ctx.setLineDash([5, 5]);
                ctx.strokeStyle = isDark ? "rgba(251, 191, 36, 0.55)" : "rgba(217, 119, 6, 0.5)";
                ctx.beginPath();
                ctx.moveTo(objX, objTopY);
                ctx.lineTo(imgX, imgTopY);
                ctx.stroke();
                ctx.restore();
            }
            ctx.restore();
        }

        // 4. Object Arrow (emerald green)
        this.drawArrow(ctx, objX, cy, objTopY, isDark ? "#4ade80" : "#16a34a", 3.4, false);

        // 5. Image Arrow (purple if real, cyan dashed if virtual)
        if (!this.state.isAtInfinity && imgX >= -20 && imgX <= w + 20) {
            const clampedTopY = Math.max(-20, Math.min(h + 20, imgTopY));
            const imgColor = this.state.isVirtual
                ? (isDark ? "#22d3ee" : "#0891b2")
                : (isDark ? "#c084fc" : "#7c3aed");
            this.drawArrow(ctx, imgX, cy, clampedTopY, imgColor, 3.2, this.state.isVirtual);
        }
    }

    drawHUD(ctx) {
        const settings = this.getSettings();
        if (settings.showTelemetry === false) return;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const isUr = this.lang === "ur";

        const x = 12;
        const y = settings.showFps ? 44 : 12;
        const cardW = 204;
        const cardH = 128;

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
        ctx.fillText(isUr ? "ٹیلی میٹری • عدسے" : "TELEMETRY • LENSES", x + 12, y + 18);

        const rows = [
            ["Object (u)", `${this.state.uCm.toFixed(0)} cm`],
            ["Focal (f)", `${this.state.fCm > 0 ? "+" : ""}${this.state.fCm.toFixed(0)} cm`],
            ["Image (v)", this.state.isAtInfinity ? "∞" : `${this.state.vCm.toFixed(1)} cm`],
            ["Magnification", this.state.isAtInfinity ? "∞" : `${this.state.magnification.toFixed(2)}×`],
            ["Power (P)", `${this.state.powerD >= 0 ? "+" : ""}${this.state.powerD.toFixed(2)} D`],
            ["Image", this.state.natureText.slice(0, 18)]
        ];

        ctx.font = "600 10.5px system-ui, sans-serif";
        rows.forEach(([label, val], idx) => {
            const ry = y + 35 + idx * 16;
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
        if (!this.geometry) return null;
        const g = this.geometry;
        const isUr = this.lang === "ur";

        if (Math.abs(worldX - g.cx) <= 24 && Math.abs(worldY - g.cy) <= g.halfLensH) {
            return {
                id: "lens",
                name: this.state.lensType === "convex"
                    ? (isUr ? "محدب عدسہ (Convex Lens)" : "Convex Lens (Converging)")
                    : (isUr ? "مقعر عدسہ (Concave Lens)" : "Concave Lens (Diverging)")
            };
        }

        const objMinY = Math.min(g.cy, g.objTopY) - 10;
        const objMaxY = Math.max(g.cy, g.objTopY) + 10;
        if (Math.abs(worldX - g.objX) <= 18 && worldY >= objMinY && worldY <= objMaxY) {
            return {
                id: "object",
                name: isUr ? "روشن جسم (Object)" : "Illuminated Object"
            };
        }

        if (!this.state.isAtInfinity) {
            const imgMinY = Math.min(g.cy, g.imgTopY) - 10;
            const imgMaxY = Math.max(g.cy, g.imgTopY) + 10;
            if (Math.abs(worldX - g.imgX) <= 18 && worldY >= imgMinY && worldY <= imgMaxY) {
                return {
                    id: "image",
                    name: this.state.isVirtual
                        ? (isUr ? "مجازی شبیہ (Virtual Image)" : "Virtual Image")
                        : (isUr ? "حقیقی شبیہ (Real Image)" : "Real Image")
                };
            }
        }

        return null;
    }

    dispose() {
        this.geometry = null;
    }

    destroy() {
        this.dispose();
    }
}
