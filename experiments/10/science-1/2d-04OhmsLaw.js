export const metadata = {
    id: "exp_10_ohms_law",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Effects of Electric Current",
    title: "Ohm's Law",
    titleUrdu: "اوہم کا قانون",
    mode: "2d",
    description:
        "Verify Ohm's Law (V = IR) using a battery, plug key, ammeter, voltmeter, and resistors. Dynamically add resistors in series or parallel to compare equivalent resistance (R_eq) and electric current (I).",
    descriptionUrdu:
        "بیٹری، پلگ کی، ایمیٹر، وولٹ میٹر اور مزاحموں کی مدد سے اوہم کے قانون (V = IR) کی تصدیق کریں۔ مزاحموں کو سلسلہ وار یا متوازی جوڑ کر مساوی مزاحمت اور برقی رو کا موازنہ کریں۔",
    apparatusList: [
        {
            name: "DC Power Supply (Battery)",
            nameUrdu: "بیٹری (DC پاور سپلائی)",
            desc: "Provides an adjustable potential difference (V) from 0 V to 12 V across the circuit.",
            descUrdu: "سرکٹ میں 0V سے 12V تک قابلِ تبدیل برقی دباؤ (V) فراہم کرتی ہے۔"
        },
        {
            name: "Ammeter (A)",
            nameUrdu: "ایمیٹر (A)",
            desc: "Connected in series to measure the total electric current (I) flowing through the circuit in amperes.",
            descUrdu: "سرکٹ میں بہنے والی کل برقی رو (I) کو ایمپیئر میں ناپنے کے لیے سلسلہ وار جوڑا جاتا ہے۔"
        },
        {
            name: "Voltmeter (V)",
            nameUrdu: "وولٹ میٹر (V)",
            desc: "Connected in parallel across the resistor network to measure potential difference (V).",
            descUrdu: "مزاحموں کے آر پار برقی دباؤ (V) ناپنے کے لیے متوازی جوڑا جاتا ہے۔"
        },
        {
            name: "Resistors (Series / Parallel)",
            nameUrdu: "مزاحم (سلسلہ وار / متوازی)",
            desc: "Restricts electric current according to V = IR; combines as R_eq = ΣR in series and 1/R_eq = Σ(1/R) in parallel.",
            descUrdu: "اوہم کے قانون کے مطابق برقی رو کو کنٹرول کرتے ہیں؛ سلسلہ وار اور متوازی جوڑ کی مدد سے کل مزاحمت تبدیل ہوتی ہے۔"
        },
        {
            name: "Plug Key (Switch)",
            nameUrdu: "پلگ کی (سوئچ)",
            desc: "Opens or closes the electrical circuit to safely start and stop current flow.",
            descUrdu: "سرکٹ کو محفوظ طریقے سے چالو یا بند کرنے کے لیے استعمال ہوتی ہے۔"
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
            circuitMode: "single", // "single" | "series" | "parallel" | "mixed"
            switchOn: true,
            voltage: 6.0,
            baseResistance: 5,
            addResistance: 5,
            stages: [[5]], // Array of series stages; each stage is an array of parallel resistors
            stageMetrics: [],
            equivalentR: 5,
            current: 1.2,
            powerW: 7.2,
            observations: []
        };

        this.chargePhase = 0;
        this.branchPhases = {}; // Independent phase per "${stageIdx}_${branchIdx}"
        this.hitBoxes = [];
        this.recomputeCircuit();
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
        this.needsUISync = true;
    }

        recomputeCircuit() {
        const s = this.state;
        const baseR = Math.min(20, Math.max(1, Number(s.baseResistance) || 5));
        s.baseResistance = baseR;

        if (!Array.isArray(s.stages) || s.stages.length === 0) {
            s.stages = [[baseR]];
        } else if (!Array.isArray(s.stages[0]) || s.stages[0].length === 0) {
            s.stages[0] = [baseR];
        } else {
            s.stages[0][0] = baseR;
        }

        const hasMultipleStages = s.stages.length > 1;
        const hasParallelStage = s.stages.some((st) => st.length > 1);
        if (hasMultipleStages && hasParallelStage) {
            s.circuitMode = "mixed";
        } else if (hasMultipleStages) {
            s.circuitMode = "series";
        } else if (hasParallelStage) {
            s.circuitMode = "parallel";
        } else {
            s.circuitMode = "single";
        }

        const stageRList = s.stages.map((stage) => {
            const invSum = stage.reduce((acc, r) => acc + 1 / Math.max(0.1, Number(r)), 0);
            return invSum > 0 ? 1 / invSum : baseR;
        });

        const rEq = stageRList.reduce((acc, r) => acc + r, 0);
        const v = Math.min(12, Math.max(0, Number(s.voltage) || 0));
        s.voltage = v;
        s.equivalentR = rEq;

        if (!s.switchOn || v <= 0) {
            s.current = 0;
            s.powerW = 0;
            s.stageMetrics = s.stages.map((stage, sIdx) => ({
                stageR: stageRList[sIdx],
                stageV: 0,
                branchCurrents: stage.map(() => 0)
            }));
        } else {
            s.current = v / rEq;
            s.powerW = v * s.current;
            s.stageMetrics = s.stages.map((stage, sIdx) => {
                const stageV = s.current * stageRList[sIdx];
                return {
                    stageR: stageRList[sIdx],
                    stageV,
                    branchCurrents: stage.map((r) => stageV / Math.max(0.1, Number(r)))
                };
            });
        }
    }

    getTotalResistorCount() {
        return this.state.stages.reduce((acc, st) => acc + st.length, 0);
    }

    addSeriesResistor() {
        const s = this.state;
        if (s.stages.length >= 3) {
            this.vibrate(18);
            return;
        }
        const val = Math.min(20, Math.max(1, Number(s.addResistance) || 5));
        s.stages.push([val]);
        this.recomputeCircuit();
        this.vibrate(12);
        this.needsUISync = true;
    }

    addParallelResistor() {
        const s = this.state;
        const lastStage = s.stages[s.stages.length - 1];
        if (lastStage.length >= 3) {
            this.vibrate(18);
            return;
        }
        const val = Math.min(20, Math.max(1, Number(s.addResistance) || 5));
        lastStage.push(val);
        this.recomputeCircuit();
        this.vibrate(12);
        this.needsUISync = true;
    }

    removeLastResistor() {
        const s = this.state;
        if (this.getTotalResistorCount() <= 1) return;
        const lastStage = s.stages[s.stages.length - 1];
        if (lastStage.length > 1) {
            lastStage.pop();
        } else if (s.stages.length > 1) {
            s.stages.pop();
        }
        this.recomputeCircuit();
        this.vibrate(10);
        this.needsUISync = true;
    }

    recordObservation() {
        const s = this.state;
        const vOverI = s.current > 0.0001 ? (s.voltage / s.current).toFixed(2) : "-";
        const total = this.getTotalResistorCount();
        const modeLabel =
            s.circuitMode === "mixed"
                ? `Mixed (${total})`
                : s.circuitMode === "series"
                    ? `Series (${total})`
                    : s.circuitMode === "parallel"
                        ? `Parallel (${total})`
                        : "Single";

        s.observations.unshift([
            modeLabel,
            s.voltage.toFixed(1),
            s.equivalentR.toFixed(2),
            s.current.toFixed(2),
            vOverI
        ]);
        if (s.observations.length > 10) s.observations.pop();
        this.vibrate(16);
        this.needsUISync = true;
    }


    getControls(lang = this.lang) {
        const isUr = lang === "ur";
        return [
            {
                id: "switchOn",
                type: "toggle",
                label: isUr ? "پلگ کی (سرکٹ آن/آف)" : "Circuit Key (Switch)",
                labelUrdu: "پلگ کی (سرکٹ آن/آف)",
                value: this.state.switchOn,
                defaultValue: true,
                onChange: (val) => {
                    this.state.switchOn = Boolean(val);
                    this.recomputeCircuit();
                    this.vibrate(10);
                    this.needsUISync = true;
                }
            },
            {
                id: "voltage",
                type: "slider",
                label: isUr ? "وولٹیج (V)" : "Supply Voltage (V)",
                labelUrdu: "وولٹیج (V)",
                min: 0,
                max: 12,
                step: 0.5,
                unit: " V",
                value: this.state.voltage,
                defaultValue: 6.0,
                onChange: (val) => {
                    this.state.voltage = Number(val);
                    this.recomputeCircuit();
                    this.needsUISync = true;
                }
            },
            {
                id: "baseResistance",
                type: "slider",
                label: isUr ? "بنیادی مزاحمت (R₁)" : "Base Resistor (R₁)",
                labelUrdu: "بنیادی مزاحمت (R₁)",
                min: 1,
                max: 20,
                step: 1,
                unit: " Ω",
                value: this.state.baseResistance,
                defaultValue: 5,
                onChange: (val) => {
                    this.state.baseResistance = Number(val);
                    this.recomputeCircuit();
                    this.needsUISync = true;
                }
            },
            {
                id: "addResistance",
                type: "slider",
                label: isUr ? "نئے مزاحم کی قدر (R_add)" : "New Resistor Value",
                labelUrdu: "نئے مزاحم کی قدر (R_add)",
                min: 1,
                max: 20,
                step: 1,
                unit: " Ω",
                value: this.state.addResistance,
                defaultValue: 5,
                onChange: (val) => {
                    this.state.addResistance = Number(val);
                }
            },
            {
                id: "btnAddSeries",
                type: "button",
                label: isUr ? "+ سلسلہ وار مزاحم جوڑیں" : "+ Add Series Resistor",
                labelUrdu: "+ سلسلہ وار مزاحم جوڑیں",
                onClick: () => this.addSeriesResistor()
            },
            {
                id: "btnAddParallel",
                type: "button",
                label: isUr ? "+ متوازی مزاحم جوڑیں" : "+ Add Parallel Resistor",
                labelUrdu: "+ متوازی مزاحم جوڑیں",
                onClick: () => this.addParallelResistor()
            },
            {
                id: "btnRemoveResistor",
                type: "button",
                label: isUr ? "− آخری مزاحم ہٹائیں" : "− Remove Last Resistor",
                labelUrdu: "− آخری مزاحم ہٹائیں",
                onClick: () => this.removeLastResistor()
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
                label: isUr ? "مشاہداتی جدول (V = IR)" : "Observation Table (V = IR)",
                labelUrdu: "مشاہداتی جدول (V = IR)",
                headers: ["Mode", "V (V)", "R_eq (Ω)", "I (A)", "V/I (Ω)"],
                getData: () => this.state.observations
            }
        ];
    }

        reset() {
        this.state.circuitMode = "single";
        this.state.switchOn = true;
        this.state.voltage = 6.0;
        this.state.baseResistance = 5;
        this.state.addResistance = 5;
        this.state.stages = [[5]];
        this.state.observations = [];
        this.branchPhases = {};
        this.recomputeCircuit();
        this.needsUISync = true;
    }

    update(delta = 0.016) {
        if (!this.state.switchOn || this.state.current <= 0) return;
        const dt = Math.min(0.05, Math.max(0.001, Number(delta) || 0.016));

        const mainSpeed = Math.min(2.6, 0.18 + this.state.current * 0.28);
        this.chargePhase = (this.chargePhase + dt * mainSpeed) % 1;

        this.state.stages.forEach((stage, sIdx) => {
            const metrics = this.state.stageMetrics[sIdx];
            stage.forEach((_, bIdx) => {
                const key = `${sIdx}_${bIdx}`;
                const bCurrent = metrics?.branchCurrents?.[bIdx] || 0;
                const bSpeed = Math.min(3.0, 0.12 + bCurrent * 0.34);
                this.branchPhases[key] = ((this.branchPhases[key] || 0) + dt * bSpeed) % 1;
            });
        });
    }

    drawCurrentDots(ctx, x1, y1, x2, y2, count, color, phaseOverride = null) {
        if (!this.state.switchOn || this.state.current <= 0) return;
        const phase = phaseOverride !== null ? phaseOverride : this.chargePhase;
        ctx.save();
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 7;
        for (let i = 0; i < count; i++) {
            const t = (phase + i / count) % 1;
            const px = x1 + (x2 - x1) * t;
            const py = y1 + (y2 - y1) * t;
            ctx.beginPath();
            ctx.arc(px, py, 3.0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }


    drawResistorSymbol(ctx, cx, cy, width, labelText, isDark) {
        const halfW = width / 2;
        const amp = 9;
        const zigs = 6;

        ctx.save();
        // Clean cutout behind resistor
        ctx.fillStyle = isDark ? "#0f172a" : "#f8fafc";
        ctx.fillRect(cx - halfW, cy - amp - 4, width, (amp + 4) * 2);

        ctx.strokeStyle = isDark ? "#f59e0b" : "#d97706";
        ctx.lineWidth = 2.6;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(cx - halfW, cy);
        for (let i = 1; i <= zigs; i++) {
            const px = cx - halfW + (width * (i - 0.5)) / zigs;
            const py = cy + (i % 2 === 0 ? amp : -amp);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(cx + halfW, cy);
        ctx.stroke();

        // Numeric value label (e.g., 5 Ω)
        ctx.fillStyle = isDark ? "#fde68a" : "#92400e";
        ctx.font = "700 10.5px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(labelText, cx, cy - 14);
        ctx.restore();
    }

    drawAnalogMeter(ctx, cx, cy, radius, symbol, valueText, fraction, accentHex, isDark) {
        ctx.save();
        ctx.fillStyle = isDark ? "#1e293b" : "#ffffff";
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Mini scale arc
        ctx.strokeStyle = isDark ? "rgba(148,163,184,0.45)" : "rgba(71,85,105,0.45)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, radius * 0.62, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        // Deflection needle
        const clamped = Math.max(0, Math.min(1, fraction));
        const angle = Math.PI * 1.15 + clamped * (Math.PI * 0.7);
        const nx = cx + Math.cos(angle) * (radius * 0.58);
        const ny = cy + 4 + Math.sin(angle) * (radius * 0.58);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 4);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.fillStyle = accentHex;
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(symbol, cx, cy + 16);

        ctx.fillStyle = isDark ? "#e2e8f0" : "#0f172a";
        ctx.font = "700 9.5px system-ui, sans-serif";
        ctx.fillText(valueText, cx, cy + radius + 13);
        ctx.restore();
    }

    draw(ctx, w, h) {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        this.hitBoxes = [];

        const left = Math.max(48, w * 0.14);
        const right = Math.min(w - 48, w * 0.86);
        const top = Math.max(122, h * 0.30);
        const bottom = Math.min(h - 54, h * 0.78);
        const midX = (left + right) / 2;
        const midY = (top + bottom) / 2;

        const wireColor = isDark ? "#38bdf8" : "#0284c7";
        const chargeColor = isDark ? "#facc15" : "#ca8a04";

        // Outer circuit loop wires
        ctx.save();
        ctx.strokeStyle = wireColor;
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.rect(left, top, right - left, bottom - top);
        ctx.stroke();
        ctx.restore();

        // Animated conventional current flow (clockwise around loop)
        this.drawCurrentDots(ctx, left, top, right, top, 4, chargeColor);
        this.drawCurrentDots(ctx, right, top, right, bottom, 3, chargeColor);
        this.drawCurrentDots(ctx, right, bottom, left, bottom, 4, chargeColor);
        this.drawCurrentDots(ctx, left, bottom, left, top, 3, chargeColor);

             // 1. Mixed Series-Parallel Resistor Network on Top Branch
        const stages = this.state.stages;
        const netLeft = left + (right - left) * 0.12;
        const netRight = right - (right - left) * 0.12;
        const netW = netRight - netLeft;
        const stageCount = stages.length;
        const stageSlotW = netW / stageCount;
        let maxParallelSpread = 0;
        let globalIdx = 1;

        stages.forEach((stage, sIdx) => {
            const sLeft = netLeft + sIdx * stageSlotW + 6;
            const sRight = netLeft + (sIdx + 1) * stageSlotW - 6;
            const sMidX = (sLeft + sRight) / 2;
            const sWidth = sRight - sLeft;
            const metrics = this.state.stageMetrics[sIdx];

            if (stage.length > 1) {
                const bCount = stage.length;
                const spanH = Math.min(92, 42 * (bCount - 1));
                const startY = top - spanH / 2 + 8;
                maxParallelSpread = Math.max(maxParallelSpread, spanH / 2 + 22);

                // Clear main wire segment between parallel stage nodes
                ctx.fillStyle = isDark ? "#0b1120" : "#f8fafc";
                ctx.fillRect(sLeft + 2, top - 6, sWidth - 4, 12);

                stage.forEach((rVal, bIdx) => {
                    const by = startY + (spanH * bIdx) / (bCount - 1);
                    const bCurrent = metrics?.branchCurrents?.[bIdx] || 0;
                    const phaseKey = `${sIdx}_${bIdx}`;
                    const bPhase = this.branchPhases[phaseKey] ?? this.chargePhase;

                    ctx.save();
                    ctx.strokeStyle = wireColor;
                    ctx.lineWidth = 2.4;
                    ctx.beginPath();
                    ctx.moveTo(sLeft, top);
                    ctx.lineTo(sLeft, by);
                    ctx.lineTo(sRight, by);
                    ctx.lineTo(sRight, top);
                    ctx.stroke();
                    ctx.restore();

                    // Dots move strictly at this branch's own current speed!
                    this.drawCurrentDots(ctx, sLeft, by, sRight, by, 2, chargeColor, bPhase);
                    const rDrawW = Math.min(54, sWidth * 0.62);
                    this.drawResistorSymbol(ctx, sMidX, by, rDrawW, `${rVal} Ω`, isDark);

                    // Branch current micro-label right under resistor
                    if (this.state.switchOn) {
                        ctx.fillStyle = isDark ? "#38bdf8" : "#0369a1";
                        ctx.font = "600 9px system-ui, sans-serif";
                        ctx.textAlign = "center";
                        ctx.fillText(`${bCurrent.toFixed(2)}A`, sMidX, by + 16);
                    }

                    const labelNum = globalIdx++;
                    this.hitBoxes.push({
                        x: sMidX - rDrawW / 2 - 4,
                        y: by - 18,
                        w: rDrawW + 8,
                        h: 36,
                        id: `res_${sIdx}_${bIdx}`,
                        name: `Resistor R${labelNum} (${rVal} Ω • ${bCurrent.toFixed(2)} A)`
                    });
                });

                ctx.fillStyle = wireColor;
                ctx.beginPath();
                ctx.arc(sLeft, top, 4.2, 0, Math.PI * 2);
                ctx.arc(sRight, top, 4.2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                const rVal = stage[0];
                const rDrawW = Math.min(60, sWidth * 0.68);
                this.drawResistorSymbol(ctx, sMidX, top, rDrawW, `${rVal} Ω`, isDark);
                const labelNum = globalIdx++;
                this.hitBoxes.push({
                    x: sMidX - rDrawW / 2 - 4,
                    y: top - 22,
                    w: rDrawW + 8,
                    h: 44,
                    id: `res_${sIdx}_0`,
                    name: `Resistor R${labelNum} (${rVal} Ω • ${this.state.current.toFixed(2)} A)`
                });
            }
        });

        // 2. Voltmeter connected in parallel below the resistor network
        const vmY = Math.min(midY + 14, top + Math.max(58, maxParallelSpread + 36));
   ctx.save();
        ctx.strokeStyle = isDark ? "#a78bfa" : "#7c3aed";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(netLeft, top);
        ctx.lineTo(netLeft, vmY);
        ctx.lineTo(netRight, vmY);
        ctx.lineTo(netRight, top);
        ctx.stroke();
        ctx.restore();

        this.drawAnalogMeter(
            ctx,
            midX,
            vmY,
            24,
            "V",
            `${this.state.switchOn ? this.state.voltage.toFixed(1) : "0.0"} V`,
            this.state.switchOn ? this.state.voltage / 12 : 0,
            isDark ? "#c084fc" : "#7c3aed",
            isDark
        );
        this.hitBoxes.push({
            x: midX - 28,
            y: vmY - 28,
            w: 56,
            h: 56,
            id: "voltmeter",
            name: "Voltmeter (V)"
        });

        // 3. Ammeter on Right Vertical Branch
        this.drawAnalogMeter(
            ctx,
            right,
            midY,
            24,
            "A",
            `${this.state.current.toFixed(2)} A`,
            Math.min(1, this.state.current / 5),
            isDark ? "#34d399" : "#059669",
            isDark
        );
        this.hitBoxes.push({
            x: right - 28,
            y: midY - 28,
            w: 56,
            h: 56,
            id: "ammeter",
            name: "Ammeter (A)"
        });

        // 4. DC Battery on Bottom Branch (left-center)
        const batX = left + (right - left) * 0.34;
        ctx.fillStyle = isDark ? "#0b1120" : "#f8fafc";
        ctx.fillRect(batX - 16, bottom - 20, 32, 40);

        ctx.strokeStyle = isDark ? "#e2e8f0" : "#0f172a";
        ctx.lineWidth = 3;
        // Positive (tall thin)
        ctx.beginPath();
        ctx.moveTo(batX - 8, bottom - 18);
        ctx.lineTo(batX - 8, bottom + 18);
        ctx.stroke();
        // Negative (short thick)
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(batX + 8, bottom - 10);
        ctx.lineTo(batX + 8, bottom + 10);
        ctx.stroke();

        ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
        ctx.font = "700 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${this.state.voltage.toFixed(1)} V`, batX, bottom + 30);
        this.hitBoxes.push({
            x: batX - 24,
            y: bottom - 24,
            w: 48,
            h: 48,
            id: "battery",
            name: "DC Power Supply (Battery)"
        });

        // 5. Plug Key Switch on Bottom Branch (right-center)
        const keyX = left + (right - left) * 0.68;
        ctx.fillStyle = isDark ? "#0b1120" : "#f8fafc";
        ctx.fillRect(keyX - 22, bottom - 16, 44, 32);

        ctx.strokeStyle = this.state.switchOn ? "#22c55e" : "#ef4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(keyX - 20, bottom);
        if (this.state.switchOn) {
            ctx.lineTo(keyX + 20, bottom);
        } else {
            ctx.lineTo(keyX + 16, bottom - 15);
        }
        ctx.stroke();

        ctx.fillStyle = this.state.switchOn ? "#22c55e" : "#ef4444";
        ctx.beginPath();
        ctx.arc(keyX - 20, bottom, 4, 0, Math.PI * 2);
        ctx.arc(keyX + 20, bottom, 4, 0, Math.PI * 2);
        ctx.fill();

        this.hitBoxes.push({
            x: keyX - 26,
            y: bottom - 22,
            w: 52,
            h: 44,
            id: "key",
            name: this.state.switchOn ? "Plug Key (Closed)" : "Plug Key (Open)"
        });
    }

    drawHUD(ctx) {
        const settings = this.getSettings();
        if (settings.showTelemetry === false) return;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const isUr = this.lang === "ur";

        const x = 12;
        const y = settings.showFps ? 44 : 12;
        const cardW = 202;
        const cardH = 114;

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
        ctx.fillText(isUr ? "ٹیلی میٹری • اوہم کا قانون" : "TELEMETRY • OHM'S LAW", x + 12, y + 18);

               const totalR = this.getTotalResistorCount();
        const modeText =
            this.state.circuitMode === "mixed"
                ? `Mixed (${totalR})`
                : this.state.circuitMode === "series"
                    ? `Series (${totalR})`
                    : this.state.circuitMode === "parallel"
                        ? `Parallel (${totalR})`
                        : "Single";


        const rows = [
            ["Mode", modeText],
            ["Voltage (V)", `${this.state.switchOn ? this.state.voltage.toFixed(1) : "0.0"} V`],
            ["R_eq", `${this.state.equivalentR.toFixed(2)} Ω`],
            ["Current (I)", `${this.state.current.toFixed(2)} A`],
            ["Power (P)", `${this.state.powerW.toFixed(2)} W`]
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
