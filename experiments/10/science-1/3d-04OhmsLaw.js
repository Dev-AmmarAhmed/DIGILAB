export const metadata = {
    id: "exp_10_ohms_law",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Effects of Electric Current",
    title: "Ohm's Law",
    titleUrdu: "اوہم کا قانون",
    mode: "3d",
    description:
        "Verify Ohm's Law (V = IR) in 3D using a DC power supply, plug key, ammeter, voltmeter, and resistors. Dynamically add resistors in series or parallel to observe changes in equivalent resistance (R_eq) and current flow (I).",
    descriptionUrdu:
        "بیٹری، پلگ کی، ایمیٹر، وولٹ میٹر اور مزاحموں کی مدد سے 3D میں اوہم کے قانون (V = IR) کی تصدیق کریں۔ مزاحموں کو سلسلہ وار یا متوازی جوڑ کر مساوی مزاحمت اور برقی رو کا موازنہ کریں۔",
    apparatusList: [
        {
            name: "DC Power Supply (Battery)",
            nameUrdu: "بیٹری (DC پاور سپلائی)",
            desc: "Provides an adjustable potential difference (V) from 0 V to 12 V across the 3D circuit.",
            descUrdu: "سرکٹ میں 0V سے 12V تک قابلِ تبدیل برقی دباؤ (V) فراہم کرتی ہے۔"
        },
        {
            name: "Ammeter (A)",
            nameUrdu: "ایمیٹر (A)",
            desc: "Connected in series to measure total electric current (I) with a live deflecting needle.",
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
            desc: "3D ceramic resistors that combine as R_eq = ΣR in series and 1/R_eq = Σ(1/R) in parallel.",
            descUrdu: "سلسلہ وار اور متوازی جوڑ کی مدد سے کل مزاحمت تبدیل ہوتی ہے۔"
        },
        {
            name: "Plug Key (Switch)",
            nameUrdu: "پلگ کی (سوئچ)",
            desc: "Opens or closes the 3D electrical circuit to start and stop current flow.",
            descUrdu: "سرکٹ کو محفوظ طریقے سے چالو یا بند کرنے کے لیے استعمال ہوتی ہے۔"
        }
    ]
};

export class Experiment {
    constructor(canvas, lang = "en") {
        this.canvas = canvas;
        this.lang = lang;
        this.renderMode = "3d";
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

        this.THREE = null;
        this.scene = null;
        this.camera = null;
        this.rootGroup = null;
        this.themeObserver = null;

        // 3D scene references
        this.baseBoard = null;
        this.dynamicGroup = null;
        this.switchLeverPivot = null;
        this.ammeterNeedle = null;
        this.voltmeterNeedle = null;

        // Animated 3D charge particles with independent per-branch phases
        this.chargePhase = 0;
        this.branchPhases = {};
        this.chargeSegments = [];
        this.chargeMeshes = [];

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

        this.updateCircuit3D();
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


    init3D(THREE_REF, scene, camera) {
        this.THREE = THREE_REF;
        this.scene = scene;
        this.camera = camera;

        const THREE = this.THREE;
        this.rootGroup = new THREE.Group();
        this.scene.add(this.rootGroup);

        // Lighting
        const ambient = new THREE.AmbientLight(0xffffff, 0.72);
        this.rootGroup.add(ambient);

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
        dirLight.position.set(4, 8, 5);
        this.rootGroup.add(dirLight);

        const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.42);
        rimLight.position.set(-5, 3, -4);
        this.rootGroup.add(rimLight);

        // Insulated Lab Baseboard
        const boardGeo = new THREE.BoxGeometry(7.8, 0.16, 4.8);
        const boardMat = new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            roughness: 0.85,
            metalness: 0.1
        });
        this.baseBoard = new THREE.Mesh(boardGeo, boardMat);
        this.baseBoard.position.set(0, -0.08, 0);
        this.baseBoard.userData = { name: "Circuit Board" };
        this.rootGroup.add(this.baseBoard);

        // DC Battery Pack (bottom-left)
        const batGroup = new THREE.Group();
        const batBody = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.56, 0.7),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.25 })
        );
        batBody.position.set(0, 0.28, 0);
        batBody.userData = { name: "DC Power Supply (Battery)" };

        const posTerm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 0.18, 16),
            new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
        );
        posTerm.position.set(-0.35, 0.65, 0);
        posTerm.userData = { name: "Positive Terminal (+)" };

        const negTerm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 0.18, 16),
            new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 })
        );
        negTerm.position.set(0.35, 0.65, 0);
        negTerm.userData = { name: "Negative Terminal (−)" };

        batGroup.add(batBody, posTerm, negTerm);
        batGroup.position.set(-1.35, 0, 1.55);
        this.rootGroup.add(batGroup);

        // Plug Key / Knife Switch (bottom-right)
        const keyGroup = new THREE.Group();
        const keyBase = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.16, 0.56),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
        );
        keyBase.position.set(0, 0.08, 0);
        keyBase.userData = { name: "Plug Key (Switch)" };

        const postMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 });
        const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), postMat);
        postL.position.set(-0.38, 0.24, 0);
        const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), postMat);
        postR.position.set(0.38, 0.24, 0);

        this.switchLeverPivot = new THREE.Group();
        this.switchLeverPivot.position.set(-0.38, 0.34, 0);
        const lever = new THREE.Mesh(
            new THREE.BoxGeometry(0.82, 0.05, 0.08),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
        );
        lever.position.set(0.41, 0, 0);
        lever.userData = { name: "Plug Key (Switch)" };
        this.switchLeverPivot.add(lever);

        keyGroup.add(keyBase, postL, postR, this.switchLeverPivot);
        keyGroup.position.set(1.25, 0, 1.55);
        this.rootGroup.add(keyGroup);

        // Analog Ammeter (right side)
        const ammeterObj = this.buildAnalogMeter3D("A", 0x34d399, "Ammeter (A)");
        ammeterObj.group.position.set(3.0, 0.55, 0.1);
        ammeterObj.group.rotation.x = -0.35;
        this.ammeterNeedle = ammeterObj.needlePivot;
        this.rootGroup.add(ammeterObj.group);

        // Analog Voltmeter (center, parallel across resistors)
        const voltmeterObj = this.buildAnalogMeter3D("V", 0xc084fc, "Voltmeter (V)");
        voltmeterObj.group.position.set(0, 0.52, -0.05);
        voltmeterObj.group.rotation.x = -0.45;
        this.voltmeterNeedle = voltmeterObj.needlePivot;
        this.rootGroup.add(voltmeterObj.group);

        // Dynamic container for resistors & wires
        this.dynamicGroup = new THREE.Group();
        this.rootGroup.add(this.dynamicGroup);

                // Pool of animated 3D charge spheres (expanded for mixed series-parallel branches)
        const chargeGeo = new THREE.SphereGeometry(0.055, 10, 10);
        const chargeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        this.chargeMeshes = [];
        for (let i = 0; i < 40; i++) {
            const m = new THREE.Mesh(chargeGeo, chargeMat);
            m.visible = false;
            this.rootGroup.add(m);
            this.chargeMeshes.push(m);
        }


        if (this.camera) {
            this.camera.position.set(0.0, 5.2, 6.2);
            this.camera.lookAt(0, 0.2, 0.2);
        }

        this.applyThemeColors3D();
        this.updateCircuit3D();

        if (typeof MutationObserver !== "undefined") {
            this.themeObserver = new MutationObserver(() => this.applyThemeColors3D());
            this.themeObserver.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["data-theme"]
            });
        }
    }

    buildAnalogMeter3D(symbol, accentHex, tapName) {
        const THREE = this.THREE;
        const group = new THREE.Group();

        const caseMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.58, 0.22, 28),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 })
        );
        caseMesh.rotation.x = Math.PI / 2;
        caseMesh.userData = { name: tapName };
        group.add(caseMesh);

        // Dial face canvas texture
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(128, 128, 120, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `#${accentHex.toString(16).padStart(6, "0")}`;
        ctx.lineWidth = 10;
        ctx.stroke();

        // Scale arc
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(128, 150, 74, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        ctx.fillStyle = `#${accentHex.toString(16).padStart(6, "0")}`;
        ctx.font = "800 54px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(symbol, 128, 200);

        const tex = new THREE.CanvasTexture(canvas);
        const face = new THREE.Mesh(
            new THREE.CircleGeometry(0.5, 28),
            new THREE.MeshBasicMaterial({ map: tex })
        );
        face.position.set(0, 0, 0.12);
        face.userData = { name: tapName };
        group.add(face);

        const needlePivot = new THREE.Group();
        needlePivot.position.set(0, -0.1, 0.135);
        const needleMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.028, 0.36, 0.015),
            new THREE.MeshBasicMaterial({ color: 0xef4444 })
        );
        needleMesh.position.set(0, 0.16, 0);
        needlePivot.add(needleMesh);
        group.add(needlePivot);

        return { group, needlePivot };
    }

    applyThemeColors3D() {
        if (!this.baseBoard) return;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        this.baseBoard.material.color.setHex(isDark ? 0x0f172a : 0xe2e8f0);
        this.updateCircuit3D();
    }

    clearDynamicGroup() {
        if (!this.dynamicGroup) return;
        while (this.dynamicGroup.children.length > 0) {
            const child = this.dynamicGroup.children[0];
            this.dynamicGroup.remove(child);
            child.traverse?.((obj) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) {
                    if (obj.material.map) obj.material.map.dispose();
                    obj.material.dispose();
                }
            });
        }
    }

    addWireSegment(start, end, colorHex, radius = 0.032) {
        const THREE = this.THREE;
        const dir = new THREE.Vector3().subVectors(end, start);
        const len = dir.length();
        if (len < 0.001) return;
        const geo = new THREE.CylinderGeometry(radius, radius, len, 10);
        const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.25 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(start).addScaledVector(dir, 0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        this.dynamicGroup.add(mesh);
    }

        addResistor3D(pos, resistanceVal, indexLabel, branchCurrent = null) {
        const THREE = this.THREE;
        const group = new THREE.Group();
        const currentLabel = branchCurrent !== null ? ` • ${branchCurrent.toFixed(2)} A` : "";
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.1 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 18), bodyMat);
        body.rotation.z = Math.PI / 2;
        body.userData = { name: `Resistor ${indexLabel} (${resistanceVal} Ω${currentLabel})` };
        group.add(body);


        const bandMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
        [-0.16, 0, 0.16].forEach((bx) => {
            const band = new THREE.Mesh(new THREE.CylinderGeometry(0.144, 0.144, 0.06, 18), bandMat);
            band.rotation.z = Math.PI / 2;
            band.position.x = bx;
            group.add(band);
        });

        const capMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.2 });
        [-0.36, 0.36].forEach((cx) => {
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12), capMat);
            cap.rotation.z = Math.PI / 2;
            cap.position.x = cx;
            group.add(cap);
        });

        // Compact value badge (Ω) hovering just above resistor
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 56;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(4, 4, 120, 48);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, 120, 48);
        ctx.fillStyle = "#fde68a";
        ctx.font = "700 28px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${resistanceVal} Ω`, 64, 29);

        const tex = new THREE.CanvasTexture(canvas);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
        sp.scale.set(0.55, 0.24, 1);
        sp.position.set(0, 0.34, 0);
        sp.renderOrder = 15;
        group.add(sp);

        group.position.copy(pos);
        this.dynamicGroup.add(group);
    }

    updateCircuit3D() {
        if (!this.dynamicGroup || !this.THREE) return;
        const THREE = this.THREE;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const wireHex = isDark ? 0x38bdf8 : 0x0284c7;
        const vmWireHex = isDark ? 0xc084fc : 0x7c3aed;

        // Animate Plug Key lever & meter needles
        if (this.switchLeverPivot) {
            this.switchLeverPivot.rotation.z = this.state.switchOn ? 0 : 0.45;
        }
        if (this.ammeterNeedle) {
            const fracI = Math.min(1, this.state.current / 5);
            this.ammeterNeedle.rotation.z = 0.72 - fracI * 1.44;
        }
        if (this.voltmeterNeedle) {
            const fracV = this.state.switchOn ? Math.min(1, this.state.voltage / 12) : 0;
            this.voltmeterNeedle.rotation.z = 0.72 - fracV * 1.44;
        }

        this.clearDynamicGroup();
        this.chargeSegments = [];

        const wy = 0.22;
        const topZ = -1.55;
        const botZ = 1.55;
        const leftX = -3.0;
        const rightX = 3.0;

            // Outer circuit wires (main loop shares total circuit current speed)
        const pBL = new THREE.Vector3(leftX, wy, botZ);
        const pTL = new THREE.Vector3(leftX, wy, topZ);
        const pTR = new THREE.Vector3(rightX, wy, topZ);
        const pBR = new THREE.Vector3(rightX, wy, botZ);

        this.addWireSegment(pBL, pTL, wireHex);
        this.addWireSegment(pTR, pBR, wireHex);
        this.addWireSegment(pBR, pBL, wireHex);
        this.chargeSegments.push(
            { start: pBL, end: pTL, phaseKey: null, perSeg: 3 },
            { start: pTR, end: pBR, phaseKey: null, perSeg: 3 },
            { start: pBR, end: pBL, phaseKey: null, perSeg: 3 }
        );

        const stages = this.state.stages;
        const netL = -2.35;
        const netR = 2.35;
        const pNetL = new THREE.Vector3(netL, wy, topZ);
        const pNetR = new THREE.Vector3(netR, wy, topZ);
        this.addWireSegment(pTL, pNetL, wireHex);
        this.addWireSegment(pNetR, pTR, wireHex);

        // Voltmeter parallel leads
        this.addWireSegment(pNetL, new THREE.Vector3(netL, wy, -0.05), vmWireHex, 0.02);
        this.addWireSegment(new THREE.Vector3(netL, wy, -0.05), new THREE.Vector3(-0.55, wy, -0.05), vmWireHex, 0.02);
        this.addWireSegment(pNetR, new THREE.Vector3(netR, wy, -0.05), vmWireHex, 0.02);
        this.addWireSegment(new THREE.Vector3(netR, wy, -0.05), new THREE.Vector3(0.55, wy, -0.05), vmWireHex, 0.02);

        const stageCount = stages.length;
        const stageSlotW = (netR - netL) / stageCount;
        let globalIdx = 1;

        stages.forEach((stage, sIdx) => {
            const sLeft = netL + sIdx * stageSlotW + 0.12;
            const sRight = netL + (sIdx + 1) * stageSlotW - 0.12;
            const sMidX = (sLeft + sRight) / 2;
            const pStageL = new THREE.Vector3(sLeft, wy, topZ);
            const pStageR = new THREE.Vector3(sRight, wy, topZ);
            const metrics = this.state.stageMetrics[sIdx];

            // Inter-stage series connector wires
            if (sIdx === 0) {
                this.addWireSegment(pNetL, pStageL, wireHex);
            } else {
                const prevRight = new THREE.Vector3(netL + sIdx * stageSlotW - 0.12, wy, topZ);
                this.addWireSegment(prevRight, pStageL, wireHex);
            }
            if (sIdx === stageCount - 1) {
                this.addWireSegment(pStageR, pNetR, wireHex);
            }

            if (stage.length > 1) {
                const bCount = stage.length;
                const spanZ = Math.min(1.45, 0.62 * (bCount - 1));
                const startZ = topZ - spanZ * 0.35;

                stage.forEach((rVal, bIdx) => {
                    const bz = startZ + (spanZ * bIdx) / (bCount - 1);
                    const bL = new THREE.Vector3(sLeft, wy, bz);
                    const bR = new THREE.Vector3(sRight, wy, bz);
                    const bCurrent = metrics?.branchCurrents?.[bIdx] || 0;
                    const phaseKey = `${sIdx}_${bIdx}`;

                    this.addWireSegment(pStageL, bL, wireHex, 0.024);
                    this.addWireSegment(bL, bR, wireHex, 0.024);
                    this.addWireSegment(bR, pStageR, wireHex, 0.024);

                    this.addResistor3D(
                        new THREE.Vector3(sMidX, wy, bz),
                        rVal,
                        `R${globalIdx++}`,
                        bCurrent
                    );

                    // Branch dots move at this exact branch's current speed
                    this.chargeSegments.push({ start: bL, end: bR, phaseKey, perSeg: 2 });
                });
            } else {
                const rVal = stage[0];
                this.addWireSegment(pStageL, pStageR, wireHex);
                this.addResistor3D(
                    new THREE.Vector3(sMidX, wy, topZ),
                    rVal,
                    `R${globalIdx++}`,
                    this.state.current
                );
                this.chargeSegments.push({ start: pStageL, end: pStageR, phaseKey: null, perSeg: 2 });
            }
        });
    }

    update(delta = 0.016) {
        if (!this.chargeMeshes || this.chargeMeshes.length === 0) return;

        if (!this.state.switchOn || this.state.current <= 0 || this.chargeSegments.length === 0) {
            this.chargeMeshes.forEach((m) => { m.visible = false; });
            return;
        }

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

        let idx = 0;
        for (let s = 0; s < this.chargeSegments.length; s++) {
            const seg = this.chargeSegments[s];
            const phase = seg.phaseKey ? (this.branchPhases[seg.phaseKey] ?? this.chargePhase) : this.chargePhase;
            const perSeg = seg.perSeg || 2;
            for (let k = 0; k < perSeg; k++) {
                const m = this.chargeMeshes[idx++];
                if (!m) break;
                const t = (phase + k / perSeg) % 1;
                m.visible = true;
                m.position.lerpVectors(seg.start, seg.end, t);
            }
        }
        for (; idx < this.chargeMeshes.length; idx++) {
            this.chargeMeshes[idx].visible = false;
        }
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
        ctx.fillText(isUr ? "ٹیلی میٹری • اوہم کا قانون (3D)" : "TELEMETRY • 3D OHM'S LAW", x + 12, y + 18);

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

    dispose() {
        if (this.themeObserver) {
            this.themeObserver.disconnect();
            this.themeObserver = null;
        }
        this.clearDynamicGroup();
        if (this.rootGroup) {
            this.rootGroup.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) {
                    if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
                    else {
                        if (obj.material.map) obj.material.map.dispose();
                        obj.material.dispose();
                    }
                }
            });
            if (this.scene) this.scene.remove(this.rootGroup);
            this.rootGroup = null;
        }
    }

    destroy() {
        this.dispose();
    }
}
