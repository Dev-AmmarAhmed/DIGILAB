export const metadata = {
    id: "exp_10_refraction_of_light",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Refraction of Light",
    title: "Refraction of Light",
    titleUrdu: "روشنی کا انعطاف",
    mode: "2d",
    description:
        "Study the refraction of light passing through a rectangular glass slab, verify Snell's law (n = sin i / sin r), compare the angle of incidence (i) with the angle of emergence (e), and measure lateral displacement (d).",
    descriptionUrdu:
        "مستطیل شیشے کی سلیب سے گزرتی ہوئی روشنی کے انعطاف کا مطالعہ کریں، سنیل کے قانون (n = sin i / sin r) کی تصدیق کریں، زاویہ وقوع (i) اور زاویہ اخراج (e) کا موازنہ کریں اور جانبی ہٹاؤ (d) کی پیمائش کریں۔",
    apparatusList: [
        {
            name: "Rectangular Glass Slab",
            nameUrdu: "مستطیل شیشے کی سلیب",
            desc: "Transparent optical medium with parallel refracting faces (refractive index n = 1.50 for crown glass).",
            descUrdu: "شفاف بصری واسطہ جس کی دونوں انعطافی سطحیں متوازی ہوتی ہیں (کراؤن شیشے کا انعطاف نما 1.50)۔"
        },
        {
            name: "Monochromatic Ray Source (Laser)",
            nameUrdu: "یک رنگی شعاع کا ماخذ (لیزر)",
            desc: "Emits a sharp, narrow incident light beam at a controlled angle of incidence (0° to 85°).",
            descUrdu: "متعین زاویہ وقوع (0° سے 85°) پر تیز اور باریک روشنی کی شعاع خارج کرتا ہے۔"
        },
        {
            name: "Optical Protractor & Normal",
            nameUrdu: "بصری چاندہ اور عمود",
            desc: "Calibrated angular reference used to measure angles of incidence (i), refraction (r), and emergence (e).",
            descUrdu: "زاویہ وقوع (i)، زاویہ انعطاف (r) اور زاویہ اخراج (e) کی پیمائش کے لیے درجہ بند آلہ۔"
        },
        {
            name: "Drawing Board & Grid",
            nameUrdu: "ڈرائنگ بورڈ اور گرڈ",
            desc: "Reference surface displaying the undeviated original path of light and perpendicular lateral shift.",
            descUrdu: "روشنی کے اصل سیدھے راستے اور جانبی ہٹاؤ کو ظاہر کرنے والی سطح۔"
        }
    ]
};

const MEDIUM_PRESETS = {
    water: { label: "Water (1.33)", labelUrdu: "پانی (1.33)", n: 1.33 },
    glass: { label: "Glass (1.50)", labelUrdu: "شیشہ (1.50)", n: 1.50 },
    flint: { label: "Flint (1.65)", labelUrdu: "فلنٹ (1.65)", n: 1.65 },
    diamond: { label: "Diamond (2.42)", labelUrdu: "ہیرا (2.42)", n: 2.42 }
};

export class Experiment {
    constructor(canvas, lang = "en") {
        this.canvas = canvas;
        this.lang = lang;
        this.renderMode = "2d";
        this.needsUISync = false;

                this.state = {
            rayMode: "slab", // "slab" (Air -> Glass -> Air) | "tir" (Denser -> Air)
            angleI: 40,
            refractiveIndex: 1.50,
            thicknessCm: 6.0,
            rayOn: true,
            showGuides: true,
            medium: "glass",
            angleR: 0,
            angleE: 0,
            criticalAngle: 41.8,
            isTIR: false,
            isCritical: false,
            lateralShiftCm: 0,
            sinRatio: 0,
            observations: []
        };

        this.photonPhase = 0;
        this.geometry = null;
        this.recomputeOptics();
    }


    getSettings() {
        try {
            const raw = localStorage.getItem("digilab_settings");
            if (!raw) return { showTelemetry: true, haptics: true };
            return { showTelemetry: true, haptics: true, ...JSON.parse(raw) };
        } catch (err) {
            return { showTelemetry: true, haptics: true };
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
    }

      recomputeOptics() {
        const iDeg = Math.min(85, Math.max(0, Number(this.state.angleI) || 0));
        const n = Math.min(2.5, Math.max(1.0, Number(this.state.refractiveIndex) || 1.5));
        const tCm = Math.min(10, Math.max(3, Number(this.state.thicknessCm) || 6));
        const iRad = (iDeg * Math.PI) / 180;
        const sinI = Math.sin(iRad);

        const criticalDeg = n > 1.0001 ? (Math.asin(1 / n) * 180) / Math.PI : 90;
        this.state.criticalAngle = criticalDeg;
        this.state.angleI = iDeg;
        this.state.refractiveIndex = n;
        this.state.thicknessCm = tCm;

        if (this.state.rayMode === "tir") {
            const val = n * sinI;
            if (val > 1.0001) {
                this.state.isTIR = true;
                this.state.isCritical = false;
                this.state.angleR = iDeg; // Reflected angle equals incident angle
                this.state.angleE = 0;
                this.state.sinRatio = n;
            } else if (Math.abs(val - 1.0) <= 0.02 || Math.abs(iDeg - criticalDeg) <= 0.6) {
                this.state.isTIR = false;
                this.state.isCritical = true;
                this.state.angleR = 90;
                this.state.angleE = 90;
                this.state.sinRatio = n;
            } else {
                const rRad = Math.asin(Math.min(1, val));
                const rDeg = (rRad * 180) / Math.PI;
                this.state.isTIR = false;
                this.state.isCritical = false;
                this.state.angleR = rDeg;
                this.state.angleE = rDeg;
                this.state.sinRatio = sinI > 0.0001 ? Math.sin(rRad) / sinI : n;
            }
            this.state.lateralShiftCm = 0;
        } else {
            this.state.isTIR = false;
            this.state.isCritical = false;
            const sinR = Math.min(1, sinI / n);
            const rRad = Math.asin(sinR);
            const rDeg = (rRad * 180) / Math.PI;
            const cosR = Math.max(0.0001, Math.cos(rRad));
            this.state.angleR = rDeg;
            this.state.angleE = iDeg;
            this.state.lateralShiftCm = Math.max(0, tCm * (Math.sin(iRad - rRad) / cosR));
            this.state.sinRatio = sinR > 0.0001 ? sinI / sinR : n;
        }
    }


    getControls() {
        const isUr = this.lang === "ur";
                return [
            {
                id: "rayMode",
                type: "segmented",
                label: isUr ? "شعاع کا طریقہ" : "Ray Path Mode",
                labelUrdu: "شعاع کا طریقہ",
                value: this.state.rayMode,
                defaultValue: "slab",
                options: [
                    { value: "slab", label: isUr ? "سلیب (Air→Glass)" : "Glass Slab" },
                    { value: "tir", label: isUr ? "کلی داخلی انعکاس (TIR)" : "Denser→Air (TIR)" }
                ],
                onChange: (val) => {
                    this.state.rayMode = val === "tir" ? "tir" : "slab";
                    if (this.state.rayMode === "tir" && this.state.angleI < 35) {
                        this.state.angleI = 48;
                    }
                    this.recomputeOptics();
                    this.vibrate(14);
                    this.needsUISync = true;
                }
            },
            {
                id: "rayOn",
                type: "toggle",

                label: isUr ? "لیزر شعاع (آن/آف)" : "Light Ray Beam",
                labelUrdu: "لیزر شعاع (آن/آف)",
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
                label: isUr ? "عمود اور چاندہ دکھائیں" : "Show Normal & Protractor",
                labelUrdu: "عمود اور چاندہ دکھائیں",
                value: this.state.showGuides,
                defaultValue: true,
                onChange: (val) => {
                    this.state.showGuides = Boolean(val);
                    this.vibrate(8);
                }
            },
            {
                id: "angleI",
                type: "slider",
                label: isUr ? "زاویہ وقوع (i)" : "Angle of Incidence (i)",
                labelUrdu: "زاویہ وقوع (i)",
                min: 0,
                max: 85,
                step: 1,
                unit: "°",
                value: this.state.angleI,
                defaultValue: 40,
                onChange: (val) => {
                    this.state.angleI = Number(val);
                    this.recomputeOptics();
                    this.needsUISync = true;
                }
            },
            {
                id: "medium",
                type: "segmented",
                label: isUr ? "واسطہ منتخب کریں" : "Optical Medium",
                labelUrdu: "واسطہ منتخب کریں",
                value: this.state.medium,
                defaultValue: "glass",
                options: [
                    { value: "water", label: isUr ? "پانی (1.33)" : "Water (1.33)" },
                    { value: "glass", label: isUr ? "شیشہ (1.50)" : "Glass (1.50)" },
                    { value: "flint", label: isUr ? "فلنٹ (1.65)" : "Flint (1.65)" },
                    { value: "diamond", label: isUr ? "ہیرا (2.42)" : "Diamond (2.42)" }
                ],
                onChange: (val) => {
                    const preset = MEDIUM_PRESETS[val] || MEDIUM_PRESETS.glass;
                    this.state.medium = val;
                    this.state.refractiveIndex = preset.n;
                    this.recomputeOptics();
                    this.vibrate(12);
                    this.needsUISync = true;
                }
            },
            {
                id: "refractiveIndex",
                type: "slider",
                label: isUr ? "انعطاف نما (n)" : "Refractive Index (n)",
                labelUrdu: "انعطاف نما (n)",
                min: 1.0,
                max: 2.5,
                step: 0.01,
                unit: "",
                value: this.state.refractiveIndex,
                defaultValue: 1.50,
                onChange: (val) => {
                    this.state.refractiveIndex = Number(val);
                    this.recomputeOptics();
                    this.needsUISync = true;
                }
            },
            {
                id: "thicknessCm",
                type: "slider",
                label: isUr ? "سلیب کی موٹائی (t)" : "Slab Thickness (t)",
                labelUrdu: "سلیب کی موٹائی (t)",
                min: 3,
                max: 10,
                step: 0.5,
                unit: " cm",
                value: this.state.thicknessCm,
                defaultValue: 6.0,
                onChange: (val) => {
                    this.state.thicknessCm = Number(val);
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
                label: isUr ? "مشاہداتی جدول (سنیل کا قانون)" : "Observation Table (Snell's Law)",
                labelUrdu: "مشاہداتی جدول (سنیل کا قانون)",
                headers: isUr
                    ? ["i (°)", "r (°)", "e (°)", "n", "d (cm)"]
                    : ["i (°)", "r (°)", "e (°)", "sin i / sin r", "d (cm)"],
                getData: () => this.state.observations
            }

        ];
    }

    recordObservation() {
        const s = this.state;
        const row = [
            s.angleI.toFixed(0),
            s.angleR.toFixed(1),
            s.angleE.toFixed(0),
            s.angleI === 0 ? s.refractiveIndex.toFixed(2) : s.sinRatio.toFixed(2),
            s.lateralShiftCm.toFixed(2)
        ];
        s.observations.unshift(row);
        if (s.observations.length > 10) s.observations.pop();
        this.vibrate(16);
        this.needsUISync = true;
    }

        reset() {
        this.state.rayMode = "slab";
        this.state.angleI = 40;
        this.state.refractiveIndex = 1.50;
        this.state.thicknessCm = 6.0;
        this.state.rayOn = true;
        this.state.showGuides = true;
        this.state.medium = "glass";
        this.state.observations = [];
        this.recomputeOptics();
        this.needsUISync = true;
    }

    update(delta = 0.016) {
        if (this.state.rayOn) {
            const dt = Math.min(0.05, Math.max(0.001, Number(delta) || 0.016));
            this.photonPhase = (this.photonPhase + dt * 1.15) % 1;
        }
    }

    drawAnimatedPhotons(ctx, x1, y1, x2, y2, color, count = 3) {
        const phase = this.photonPhase || 0;
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        for (let k = 0; k < count; k++) {
            const t = (phase + k / count) % 1;
            const px = x1 + (x2 - x1) * t;
            const py = y1 + (y2 - y1) * t;
            ctx.beginPath();
            ctx.arc(px, py, 3.1, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }


    drawArrowHead(ctx, x1, y1, x2, y2, color, size = 8) {
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        const angle = Math.atan2(y2 - y1, x2 - x1);
        ctx.save();
        ctx.translate(midX, midY);
        ctx.rotate(angle);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(size * 0.7, 0);
        ctx.lineTo(-size * 0.6, -size * 0.55);
        ctx.lineTo(-size * 0.6, size * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

        drawTIRScene(ctx, w, h, isDark) {
        const boundaryY = Math.round(h * 0.48);
        const entryX = Math.round(w * 0.5);
        const entryY = boundaryY;
        const iRad = (this.state.angleI * Math.PI) / 180;

        // Denser medium (bottom half)
        const tintAlpha = Math.min(0.38, 0.14 + (this.state.refractiveIndex - 1.0) * 0.14);
        ctx.fillStyle = isDark
            ? `rgba(14, 165, 233, ${tintAlpha})`
            : `rgba(2, 132, 199, ${tintAlpha * 0.85})`;
        ctx.fillRect(0, boundaryY, w, h - boundaryY);

        // Boundary interface line
        ctx.strokeStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, boundaryY);
        ctx.lineTo(w, boundaryY);
        ctx.stroke();

        // Medium Labels
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.8)" : "rgba(71, 85, 105, 0.85)";
        ctx.fillText("AIR (n₂ = 1.00) • RARER", w - 16, boundaryY - 10);
        ctx.fillStyle = isDark ? "#7dd3fc" : "#0369a1";
        ctx.fillText(`DENSER MEDIUM (n₁ = ${this.state.refractiveIndex.toFixed(2)})`, w - 16, boundaryY + 20);

        // Laser source inside denser medium (bottom-left)
        const rayLen = Math.min(w * 0.38, h * 0.38, 175);
        const laserX = entryX - Math.sin(iRad) * rayLen;
        const laserY = entryY + Math.cos(iRad) * rayLen;

        this.geometry = {
            slabX: 0,
            slabY: boundaryY,
            slabW: w,
            slabH: h - boundaryY,
            entryX,
            entryY,
            exitX: entryX,
            exitY: boundaryY,
            laserX,
            laserY
        };

        // Normal guide & angle arcs
        if (this.state.showGuides) {
            ctx.save();
            ctx.strokeStyle = isDark ? "rgba(226, 232, 240, 0.45)" : "rgba(30, 41, 59, 0.45)";
            ctx.setLineDash([5, 5]);
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(entryX, boundaryY - 110);
            ctx.lineTo(entryX, boundaryY + 115);
            ctx.stroke();
            ctx.restore();

            if (this.state.angleI > 0) {
                // Incident arc (lower-left)
                ctx.save();
                ctx.strokeStyle = "#f59e0b";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(entryX, entryY, 34, Math.PI / 2, Math.PI / 2 + iRad);
                ctx.stroke();
                ctx.fillStyle = "#f59e0b";
                ctx.font = "700 11px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(
                    `i=${this.state.angleI}°`,
                    entryX - Math.sin(iRad / 2) * 52,
                    entryY + Math.cos(iRad / 2) * 52
                );
                ctx.restore();
            }
        }

        // Light Rays
        if (this.state.rayOn) {
            const incColor = isDark ? "#fb7185" : "#e11d48";
            const tirColor = isDark ? "#22d3ee" : "#0891b2";

            // Incident ray (Denser -> Boundary)
            ctx.save();
            ctx.strokeStyle = incColor;
            ctx.lineWidth = 3;
            ctx.shadowColor = incColor;
            ctx.shadowBlur = isDark ? 12 : 5;
            ctx.beginPath();
            ctx.moveTo(laserX, laserY);
            ctx.lineTo(entryX, entryY);
            ctx.stroke();
            ctx.restore();
            this.drawAnimatedPhotons(ctx, laserX, laserY, entryX, entryY, incColor, 3);

            if (this.state.isTIR) {
                // 100% Total Internal Reflection ray (bottom-right)
                const refX = entryX + Math.sin(iRad) * rayLen;
                const refY = entryY + Math.cos(iRad) * rayLen;
                ctx.save();
                ctx.strokeStyle = tirColor;
                ctx.lineWidth = 3.2;
                ctx.shadowColor = tirColor;
                ctx.shadowBlur = isDark ? 14 : 6;
                ctx.beginPath();
                ctx.moveTo(entryX, entryY);
                ctx.lineTo(refX, refY);
                ctx.stroke();
                ctx.restore();
                this.drawAnimatedPhotons(ctx, entryX, entryY, refX, refY, tirColor, 3);

                // Highlight badge on boundary
                ctx.fillStyle = isDark ? "#22d3ee" : "#0e7490";
                ctx.font = "800 12px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("TOTAL INTERNAL REFLECTION!", entryX, boundaryY - 16);
            } else if (this.state.isCritical) {
                // Grazing ray along the boundary (90°)
                const grazeX = entryX + rayLen * 1.1;
                ctx.save();
                ctx.strokeStyle = "#facc15";
                ctx.lineWidth = 3.2;
                ctx.shadowColor = "#facc15";
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.moveTo(entryX, entryY);
                ctx.lineTo(grazeX, entryY);
                ctx.stroke();
                ctx.restore();
                this.drawAnimatedPhotons(ctx, entryX, entryY, grazeX, entryY, "#facc15", 3);

                ctx.fillStyle = "#facc15";
                ctx.font = "800 12px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(`CRITICAL ANGLE (i_c = ${this.state.criticalAngle.toFixed(1)}°)`, entryX, boundaryY - 16);
            } else {
                // Refracted ray bending away from normal into Air
                const rRad = (this.state.angleR * Math.PI) / 180;
                const airX = entryX + Math.sin(rRad) * rayLen;
                const airY = entryY - Math.cos(rRad) * rayLen;
                ctx.save();
                ctx.strokeStyle = "#4ade80";
                ctx.lineWidth = 2.8;
                ctx.shadowColor = "#4ade80";
                ctx.shadowBlur = isDark ? 10 : 4;
                ctx.beginPath();
                ctx.moveTo(entryX, entryY);
                ctx.lineTo(airX, airY);
                ctx.stroke();
                ctx.restore();
                this.drawAnimatedPhotons(ctx, entryX, entryY, airX, airY, "#4ade80", 3);

                // Faint partial internal reflection
                const refX = entryX + Math.sin(iRad) * (rayLen * 0.85);
                const refY = entryY + Math.cos(iRad) * (rayLen * 0.85);
                ctx.save();
                ctx.strokeStyle = isDark ? "rgba(34, 211, 238, 0.28)" : "rgba(8, 145, 178, 0.28)";
                ctx.lineWidth = 1.6;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.moveTo(entryX, entryY);
                ctx.lineTo(refX, refY);
                ctx.stroke();
                ctx.restore();
            }

            // Interface hit glow
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(entryX, entryY, 4.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Laser source body
        ctx.save();
        ctx.translate(laserX, laserY);
        ctx.rotate(Math.atan2(entryY - laserY, entryX - laserX));
        ctx.fillStyle = isDark ? "#334155" : "#1e293b";
        ctx.strokeStyle = isDark ? "#94a3b8" : "#475569";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-24, -8, 28, 16, 4) : ctx.rect(-24, -8, 28, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = this.state.rayOn ? "#fb7185" : "#64748b";
        ctx.beginPath();
        ctx.arc(5, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    draw(ctx, w, h) {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        if (this.state.rayMode === "tir") {
            this.drawTIRScene(ctx, w, h, isDark);
            return;
        }
        const pxPerCm = Math.max(14, Math.min(24, h * 0.042));

        const slabW = Math.min(w * 0.72, 340);
        const slabH = this.state.thicknessCm * pxPerCm;
        const slabX = (w - slabW) / 2;
        const slabY = Math.max(92, (h - slabH) / 2 + 10);

        const entryX = slabX + slabW * 0.36;
        const entryY = slabY;

        const iRad = (this.state.angleI * Math.PI) / 180;
        const rRad = (this.state.angleR * Math.PI) / 180;

        // Incident ray origin above top surface
        const incLen = Math.min(130, Math.max(75, slabY - 26));
        const laserX = entryX - Math.sin(iRad) * incLen;
        const laserY = entryY - Math.cos(iRad) * incLen;

        // Refracted ray inside slab to bottom face
        const exitX = entryX + Math.tan(rRad) * slabH;
        const exitY = slabY + slabH;

        // Emergent ray below bottom face (parallel to incident ray)
        const emLen = Math.min(125, Math.max(68, h - exitY - 26));
        const endX = exitX + Math.sin(iRad) * emLen;
        const endY = exitY + Math.cos(iRad) * emLen;

        // Undeviated dashed path for lateral displacement comparison
        const extTotalLen = slabH / Math.max(0.08, Math.cos(iRad)) + emLen;
        const extEndX = entryX + Math.sin(iRad) * extTotalLen;
        const extEndY = entryY + Math.cos(iRad) * extTotalLen;

        this.geometry = {
            slabX,
            slabY,
            slabW,
            slabH,
            entryX,
            entryY,
            exitX,
            exitY,
            laserX,
            laserY
        };

        // 1. Medium label (Air)
        ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.72)" : "rgba(71, 85, 105, 0.75)";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("AIR (n = 1.00)", slabX + slabW, slabY - 12);

        // 2. Rectangular Glass Slab
        const tintAlpha = Math.min(0.36, 0.12 + (this.state.refractiveIndex - 1.0) * 0.14);
        const slabGrad = ctx.createLinearGradient(slabX, slabY, slabX + slabW, slabY + slabH);
        if (isDark) {
            slabGrad.addColorStop(0, `rgba(56, 189, 248, ${tintAlpha + 0.08})`);
            slabGrad.addColorStop(0.5, `rgba(14, 165, 233, ${tintAlpha})`);
            slabGrad.addColorStop(1, `rgba(56, 189, 248, ${tintAlpha + 0.06})`);
        } else {
            slabGrad.addColorStop(0, `rgba(14, 165, 233, ${tintAlpha + 0.05})`);
            slabGrad.addColorStop(1, `rgba(2, 132, 199, ${tintAlpha + 0.12})`);
        }

        ctx.fillStyle = slabGrad;
        ctx.strokeStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(slabX, slabY, slabW, slabH);
        ctx.fill();
        ctx.stroke();

        // Corner gloss highlight
        ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.07)" : "rgba(255, 255, 255, 0.45)";
        ctx.beginPath();
        ctx.moveTo(slabX + 2, slabY + 2);
        ctx.lineTo(slabX + slabW * 0.28, slabY + 2);
        ctx.lineTo(slabX + slabW * 0.1, slabY + slabH - 2);
        ctx.lineTo(slabX + 2, slabY + slabH - 2);
        ctx.closePath();
        ctx.fill();

        // Slab label
        ctx.fillStyle = isDark ? "rgba(226, 232, 240, 0.8)" : "rgba(15, 23, 42, 0.78)";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`GLASS SLAB (n = ${this.state.refractiveIndex.toFixed(2)})`, slabX + slabW - 10, slabY + slabH - 10);

        // 3. Normal lines & Protractor guides
        if (this.state.showGuides) {
            const normalColor = isDark ? "rgba(226, 232, 240, 0.48)" : "rgba(30, 41, 59, 0.48)";
            ctx.save();
            ctx.strokeStyle = normalColor;
            ctx.setLineDash([5, 5]);
            ctx.lineWidth = 1.4;

            // Normal N1 at entry point
            ctx.beginPath();
            ctx.moveTo(entryX, entryY - 76);
            ctx.lineTo(entryX, entryY + 76);
            ctx.stroke();

            // Normal N2 at exit point
            ctx.beginPath();
            ctx.moveTo(exitX, exitY - 62);
            ctx.lineTo(exitX, exitY + 72);
            ctx.stroke();
            ctx.restore();

            // Mini protractor arc at entry
            ctx.save();
            ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.35)" : "rgba(51, 65, 85, 0.35)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(entryX, entryY, 44, -Math.PI / 2 - Math.PI / 2 + 0.05, Math.PI / 2);
            ctx.stroke();

            // Angle arcs
            if (this.state.angleI > 0) {
                // Angle i arc
                ctx.strokeStyle = "#f59e0b";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(entryX, entryY, 34, -Math.PI / 2 - iRad, -Math.PI / 2);
                ctx.stroke();

                // Angle r arc
                ctx.strokeStyle = "#22c55e";
                ctx.beginPath();
                ctx.arc(entryX, entryY, 30, Math.PI / 2 - rRad, Math.PI / 2);
                ctx.stroke();

                // Angle e arc
                ctx.strokeStyle = "#f59e0b";
                ctx.beginPath();
                ctx.arc(exitX, exitY, 30, Math.PI / 2 - iRad, Math.PI / 2);
                ctx.stroke();

                // Angle labels
                ctx.font = "700 11px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillStyle = "#f59e0b";
                ctx.fillText(
                    `i=${this.state.angleI}°`,
                    entryX - Math.sin(iRad / 2) * 52,
                    entryY - Math.cos(iRad / 2) * 52
                );
                ctx.fillStyle = "#22c55e";
                ctx.fillText(
                    `r=${this.state.angleR.toFixed(1)}°`,
                    entryX + Math.sin(rRad / 2) * 48,
                    entryY + Math.cos(rRad / 2) * 48
                );
                ctx.fillStyle = "#f59e0b";
                ctx.fillText(
                    `e=${this.state.angleE}°`,
                    exitX + Math.sin(iRad / 2) * 48,
                    exitY + Math.cos(iRad / 2) * 48
                );
            }
            ctx.restore();
        }

        // 4. Light Rays (Incident -> Refracted -> Emergent) + Lateral Shift
        if (this.state.rayOn) {
            const rayColor = isDark ? "#fb7185" : "#e11d48";

            // Original undeviated path (dashed)
            if (this.state.showGuides && this.state.angleI > 0) {
                ctx.save();
                ctx.strokeStyle = isDark ? "rgba(251, 113, 133, 0.35)" : "rgba(225, 29, 72, 0.32)";
                ctx.setLineDash([6, 6]);
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(entryX, entryY);
                ctx.lineTo(extEndX, extEndY);
                ctx.stroke();
                ctx.restore();

                // Lateral displacement indicator line between emergent ray and dashed path
                const projX = exitX + Math.sin(iRad) * (emLen * 0.55);
                const projY = exitY + Math.cos(iRad) * (emLen * 0.55);
                const shiftPx = this.state.lateralShiftCm * pxPerCm;
                const perpX = projX + Math.cos(iRad) * shiftPx;
                const perpY = projY - Math.sin(iRad) * shiftPx;

                if (shiftPx > 4) {
                    ctx.save();
                    ctx.strokeStyle = isDark ? "#38bdf8" : "#0284c7";
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(projX, projY);
                    ctx.lineTo(perpX, perpY);
                    ctx.stroke();
                    ctx.fillStyle = isDark ? "#38bdf8" : "#0284c7";
                    ctx.font = "700 10px system-ui, sans-serif";
                    ctx.textAlign = "left";
                    ctx.fillText(`d = ${this.state.lateralShiftCm.toFixed(2)} cm`, Math.max(projX, perpX) + 6, (projY + perpY) / 2 + 3);
                    ctx.restore();
                }
            }

            // Solid ray glow
            ctx.save();
            ctx.strokeStyle = rayColor;
            ctx.lineWidth = 2.8;
            ctx.shadowColor = rayColor;
            ctx.shadowBlur = isDark ? 10 : 4;

            // Incident ray
            ctx.beginPath();
            ctx.moveTo(laserX, laserY);
            ctx.lineTo(entryX, entryY);
            ctx.stroke();

            // Refracted ray inside slab
            ctx.beginPath();
            ctx.moveTo(entryX, entryY);
            ctx.lineTo(exitX, exitY);
            ctx.stroke();

            // Emergent ray
            ctx.beginPath();
            ctx.moveTo(exitX, exitY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
            ctx.restore();

                        // Direction arrowheads + animated light photons
            this.drawArrowHead(ctx, laserX, laserY, entryX, entryY, rayColor, 8);
            this.drawArrowHead(ctx, entryX, entryY, exitX, exitY, rayColor, 8);
            this.drawArrowHead(ctx, exitX, exitY, endX, endY, rayColor, 8);
            this.drawAnimatedPhotons(ctx, laserX, laserY, entryX, entryY, rayColor, 2);
            this.drawAnimatedPhotons(ctx, entryX, entryY, exitX, exitY, rayColor, 2);
            this.drawAnimatedPhotons(ctx, exitX, exitY, endX, endY, rayColor, 2);

            // Incidence & Emergence dots
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(entryX, entryY, 4, 0, Math.PI * 2);
            ctx.arc(exitX, exitY, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        // 5. Laser Pointer Source Body
        ctx.save();
        ctx.translate(laserX, laserY);
        ctx.rotate(Math.atan2(entryY - laserY, entryX - laserX));
        ctx.fillStyle = isDark ? "#334155" : "#1e293b";
        ctx.strokeStyle = isDark ? "#94a3b8" : "#475569";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-24, -8, 28, 16, 4) : ctx.rect(-24, -8, 28, 16);
        ctx.fill();
        ctx.stroke();

        // Emitter tip LED
        ctx.fillStyle = this.state.rayOn ? "#fb7185" : "#64748b";
        ctx.beginPath();
        ctx.arc(5, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    drawHUD(ctx) {
        if (this.getSettings().showTelemetry === false) return;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const isUr = this.lang === "ur";

        const x = 14;
        const y = 14;
        const cardW = 196;
        const cardH = 116;

        ctx.save();
        ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.82)" : "rgba(255, 255, 255, 0.88)";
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
        ctx.fillText(isUr ? "ٹیلی میٹری • انعطاف" : "TELEMETRY • SNELL'S LAW", x + 12, y + 18);

               const rows = this.state.rayMode === "tir"
            ? [
                ["Incidence (i)", `${this.state.angleI.toFixed(0)}°`],
                ["Critical (i_c)", `${this.state.criticalAngle.toFixed(1)}°`],
                [this.state.isTIR ? "Reflected (r)" : "Refracted (r)", `${this.state.angleR.toFixed(1)}°`],
                ["Medium (n₁)", this.state.refractiveIndex.toFixed(2)],
                ["Status", this.state.isTIR ? "TIR ACTIVE" : (this.state.isCritical ? "CRITICAL" : "REFRACTED")]
            ]
            : [
                ["Incidence (i)", `${this.state.angleI.toFixed(0)}°`],
                ["Refraction (r)", `${this.state.angleR.toFixed(1)}°`],
                ["Emergence (e)", `${this.state.angleE.toFixed(0)}°`],
                ["Ratio sin i/sin r", this.state.angleI === 0 ? this.state.refractiveIndex.toFixed(2) : this.state.sinRatio.toFixed(2)],
                ["Lateral Shift (d)", `${this.state.lateralShiftCm.toFixed(2)} cm`]
            ];


        ctx.font = "600 11px system-ui, sans-serif";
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
        if (!this.geometry) return null;
        const g = this.geometry;
        const isUr = this.lang === "ur";

        const distLaser = Math.hypot(worldX - g.laserX, worldY - g.laserY);
        if (distLaser <= 28) {
            return {
                id: "laser",
                name: isUr ? "لیزر ماخذ (Laser Source)" : "Monochromatic Laser Source"
            };
        }

        if (
            worldX >= g.slabX &&
            worldX <= g.slabX + g.slabW &&
            worldY >= g.slabY &&
            worldY <= g.slabY + g.slabH
        ) {
            return {
                id: "slab",
                name: isUr
                    ? `مستطیل شیشے کی سلیب (n = ${this.state.refractiveIndex.toFixed(2)})`
                    : `Rectangular Glass Slab (n = ${this.state.refractiveIndex.toFixed(2)})`
            };
        }

        return null;
    }

    destroy() {
        this.geometry = null;
    }
}
