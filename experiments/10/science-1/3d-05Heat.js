export const metadata = {
    id: "exp_10_heat",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Heat",
    title: "Heat",
    titleUrdu: "حرارت",
    mode: "3d",
    description:
        "Study the anomalous behaviour of water in 3D using Hope's Apparatus. Watch lower (T₁) and upper (T₂) thermometers change around 4°C, observe rising/sinking convection particles, and see the top ice layer form.",
    descriptionUrdu:
        "ہوپ کے 3D آلے کی مدد سے پانی کے بے قاعدہ برتاؤ کا مطالعہ کریں۔ دیکھیں کہ 4°C کے قریب نچلے (T₁) اور بالائی (T₂) تھرمامیٹرز کا درجہ حرارت کیسے بدلتا ہے اور اوپر برف کی تہہ بنتی ہے۔",
    apparatusList: [
        {
            name: "Hope's Cylindrical Vessel",
            nameUrdu: "ہوپ کا استوانی برتن",
            desc: "Tall cylindrical vessel filled with water to demonstrate density inversion between 4°C and 0°C.",
            descUrdu: "پانی سے بھرا ہوا لمبا دھاتی استوانہ جو 4°C اور 0°C کے درمیان کثافت کی تبدیلی ظاہر کرتا ہے۔"
        },
        {
            name: "Freezing Mixture Trough",
            nameUrdu: "برف اور نمک کا پیالہ",
            desc: "Circular tray filled with ice and salt mounted around the middle of the vessel to cool the central water layer.",
            descUrdu: "برف اور نمک سے بھری ہوئی گول ٹرے جو استوانے کے درمیان میں رکھ کر پانی کو ٹھنڈا کرتی ہے۔"
        },
        {
            name: "Lower Thermometer (T₁)",
            nameUrdu: "نچلا تھرمامیٹر (T₁)",
            desc: "Mounted below the freezing trough to measure the denser bottom water layer.",
            descUrdu: "برف کی ٹرے کے نیچے لگا ہوا تھرمامیٹر جو بھاری نچلی تہہ کا درجہ حرارت ناپتا ہے۔"
        },
        {
            name: "Upper Thermometer (T₂)",
            nameUrdu: "بالائی تھرمامیٹر (T₂)",
            desc: "Mounted above the freezing trough to measure the rising cooler water layer.",
            descUrdu: "برف کی ٹرے کے اوپر لگا ہوا تھرمامیٹر جو اوپر اٹھنے والی ہلکی تہہ کا درجہ حرارت ناپتا ہے۔"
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
            running: true,
            initialTemp: 12.0,
            simSpeed: 2,
            timeMin: 0,
            tLower: 12.0,
            tUpper: 12.0,
            iceThickness: 0,
            phaseLabel: "Bottom Cooling (T₁ ↓)",
            observations: []
        };

        this.THREE = null;
        this.scene = null;
        this.camera = null;
        this.rootGroup = null;
        this.themeObserver = null;

        // 3D scene references
        this.basePlate = null;
        this.waterMesh = null;
        this.iceMesh = null;
        this.t1Mercury = null;
        this.t2Mercury = null;
        this.t1Group = null;
        this.t2Group = null;
        this.particles = [];
        this.particleMeshes = [];

        this.updatePhaseLabel();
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
        this.state.observations = [];
        this.updatePhaseLabel();
        this.syncThermometers3D();
        this.needsUISync = true;
    }

    reset() {
        this.state.running = true;
        this.state.initialTemp = 12;
        this.state.simSpeed = 2;
        this.resetKeepingInitial();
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
        dirLight.position.set(4, 7, 5);
        this.rootGroup.add(dirLight);

        const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
        rimLight.position.set(-4, 3, -4);
        this.rootGroup.add(rimLight);

        // Base stand plate
        const baseGeo = new THREE.CylinderGeometry(1.6, 1.75, 0.16, 32);
        const baseMat = new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.72,
            metalness: 0.25
        });
        this.basePlate = new THREE.Mesh(baseGeo, baseMat);
        this.basePlate.position.set(0, -0.08, 0);
        this.basePlate.userData = { name: "Hope's Apparatus Base" };
        this.rootGroup.add(this.basePlate);

        // Tall Glass/Metal Vessel outer shell
        const vesselGeo = new THREE.CylinderGeometry(0.76, 0.76, 4.2, 32, 1, true);
        const vesselMat = new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            transparent: true,
            opacity: 0.24,
            roughness: 0.18,
            metalness: 0.35,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const vesselMesh = new THREE.Mesh(vesselGeo, vesselMat);
        vesselMesh.position.set(0, 2.1, 0);
        vesselMesh.userData = { name: "Hope's Cylindrical Vessel" };
        this.rootGroup.add(vesselMesh);

        // Inner Water Column
        const waterGeo = new THREE.CylinderGeometry(0.72, 0.72, 3.85, 28);
        const waterMat = new THREE.MeshStandardMaterial({
            color: 0x0ea5e9,
            transparent: true,
            opacity: 0.42,
            roughness: 0.15,
            metalness: 0.05,
            depthWrite: false
        });
        this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
        this.waterMesh.position.set(0, 1.96, 0);
        this.waterMesh.userData = { name: "Water Column" };
        this.rootGroup.add(this.waterMesh);

        // Top & Bottom metallic rims
        const rimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.3 });
        const botRim = new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.80, 0.14, 32), rimMat);
        botRim.position.set(0, 0.07, 0);
        const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 14, 32), rimMat);
        topRim.rotation.x = Math.PI / 2;
        topRim.position.set(0, 4.2, 0);
        this.rootGroup.add(botRim, topRim);

        // Thin Top Ice Layer (grows as T2 approaches 0°C)
        const iceGeo = new THREE.CylinderGeometry(0.71, 0.71, 0.22, 28);
        const iceMat = new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.88,
            roughness: 0.22
        });
        this.iceMesh = new THREE.Mesh(iceGeo, iceMat);
        this.iceMesh.position.set(0, 3.86, 0);
        this.iceMesh.visible = false;
        this.iceMesh.userData = { name: "Surface Ice Layer (0°C)" };
        this.rootGroup.add(this.iceMesh);

        // Central Freezing Mixture Trough (Ice + Salt)
        const troughGroup = new THREE.Group();
        const troughOuter = new THREE.Mesh(
            new THREE.CylinderGeometry(1.38, 1.24, 0.92, 32, 1, true),
            new THREE.MeshStandardMaterial({
                color: 0x475569,
                transparent: true,
                opacity: 0.68,
                roughness: 0.5,
                metalness: 0.35,
                side: THREE.DoubleSide
            })
        );
        troughOuter.userData = { name: "Freezing Mixture Trough (Ice + Salt)" };
        const troughBottom = new THREE.Mesh(
            new THREE.RingGeometry(0.76, 1.24, 32),
            new THREE.MeshStandardMaterial({ color: 0x334155, side: THREE.DoubleSide })
        );
        troughBottom.rotation.x = -Math.PI / 2;
        troughBottom.position.y = -0.46;
        troughGroup.add(troughOuter, troughBottom);

        // Ice cubes packed inside trough
        const cubeGeo = new THREE.BoxGeometry(0.24, 0.22, 0.24);
        const cubeMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85, roughness: 0.25 });
        for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            const cube = new THREE.Mesh(cubeGeo, cubeMat);
            cube.position.set(Math.cos(ang) * 1.02, -0.18 + (i % 2) * 0.24, Math.sin(ang) * 1.02);
            cube.rotation.set(i * 0.3, i * 0.5, i * 0.2);
            cube.userData = { name: "Freezing Mixture (Ice + Salt)" };
            troughGroup.add(cube);
        }
        troughGroup.position.set(0, 2.1, 0);
        this.rootGroup.add(troughGroup);

        // Upper Thermometer T2 (amber, mounted at y = 3.25)
        const t2Obj = this.buildThermometer3D(0xfbbf24, "Upper Thermometer (T₂)");
        t2Obj.group.position.set(0.76, 3.25, 0);
        this.t2Mercury = t2Obj.mercuryMesh;
        this.t2Group = t2Obj.group;
        this.rootGroup.add(t2Obj.group);

        // Lower Thermometer T1 (cyan, mounted at y = 0.88)
        const t1Obj = this.buildThermometer3D(0x22d3ee, "Lower Thermometer (T₁)");
        t1Obj.group.position.set(0.76, 0.88, 0);
        this.t1Mercury = t1Obj.mercuryMesh;
        this.t1Group = t1Obj.group;
        this.rootGroup.add(t1Obj.group);

        // Animated 3D convection particles
        const pGeo = new THREE.SphereGeometry(0.042, 8, 8);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
        this.particles = [];
        this.particleMeshes = [];
        for (let i = 0; i < 24; i++) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 0.14 + Math.random() * 0.48;
            const yNorm = Math.random();
            const mesh = new THREE.Mesh(pGeo, pMat);
            mesh.position.set(Math.cos(ang) * rad, 0.2 + yNorm * 3.55, Math.sin(ang) * rad);
            this.rootGroup.add(mesh);
            this.particleMeshes.push(mesh);
            this.particles.push({ ang, rad, yNorm, speedOffset: 0.7 + Math.random() * 0.6 });
        }

        if (this.camera) {
            this.camera.position.set(2.4, 3.2, 6.2);
            this.camera.lookAt(0.3, 2.0, 0);
        }

        this.applyThemeColors3D();
        this.syncThermometers3D();

        if (typeof MutationObserver !== "undefined") {
            this.themeObserver = new MutationObserver(() => this.applyThemeColors3D());
            this.themeObserver.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["data-theme"]
            });
        }
    }

    buildThermometer3D(colorHex, tapName) {
        const THREE = this.THREE;
        const group = new THREE.Group();

        const tubeGeo = new THREE.CylinderGeometry(0.075, 0.075, 1.55, 16);
        tubeGeo.rotateZ(Math.PI / 2);
        const tubeMat = new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            transparent: true,
            opacity: 0.42,
            roughness: 0.12
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        tube.position.set(0.76, 0, 0);
        tube.userData = { name: tapName };
        group.add(tube);

        const mercGeo = new THREE.CylinderGeometry(0.042, 0.042, 1.0, 12);
        mercGeo.rotateZ(Math.PI / 2);
        const mercMat = new THREE.MeshBasicMaterial({ color: colorHex });
        const mercuryMesh = new THREE.Mesh(mercGeo, mercMat);
        mercuryMesh.position.set(0.5, 0, 0);
        mercuryMesh.userData = { name: tapName };
        group.add(mercuryMesh);

        return { group, mercuryMesh };
    }

    applyThemeColors3D() {
        if (!this.basePlate) return;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        this.basePlate.material.color.setHex(isDark ? 0x1e293b : 0xcbd5e1);
    }

    syncThermometers3D() {
        const maxT = Math.max(12, this.state.initialTemp);
        const frac1 = Math.max(0.08, Math.min(1, this.state.tLower / maxT));
        const frac2 = Math.max(0.08, Math.min(1, this.state.tUpper / maxT));

        if (this.t1Mercury) {
            const len1 = frac1 * 1.42;
            this.t1Mercury.scale.set(len1, 1, 1);
            this.t1Mercury.position.set(len1 / 2 + 0.02, 0, 0);
        }
        if (this.t2Mercury) {
            const len2 = frac2 * 1.42;
            this.t2Mercury.scale.set(len2, 1, 1);
            this.t2Mercury.position.set(len2 / 2 + 0.02, 0, 0);
        }
        if (this.t1Group) {
            const n1 = `Lower Thermometer T₁ (${this.state.tLower.toFixed(1)} °C)`;
            this.t1Group.children.forEach((c) => { c.userData = { name: n1 }; });
        }
        if (this.t2Group) {
            const n2 = `Upper Thermometer T₂ (${this.state.tUpper.toFixed(1)} °C)`;
            this.t2Group.children.forEach((c) => { c.userData = { name: n2 }; });
        }
        if (this.iceMesh) {
            const showIce = this.state.iceThickness > 0.02;
            this.iceMesh.visible = showIce;
            if (showIce) {
                this.iceMesh.scale.set(1, 0.3 + this.state.iceThickness * 0.9, 1);
            }
        }
    }

    update(delta = 0.016) {
        const s = this.state;
        const dt = Math.min(0.05, Math.max(0.001, Number(delta) || 0.016));

        if (s.running && s.timeMin < 40) {
            const dMin = dt * s.simSpeed * 1.15;
            s.timeMin = Math.min(40, s.timeMin + dMin);

            if (s.tLower > 4.0) {
                const coolRate = (0.14 + (s.tLower - 4.0) * 0.045) * dMin;
                s.tLower = Math.max(4.0, s.tLower - coolRate);
                s.tUpper = Math.max(4.0, s.tUpper - coolRate * 0.12);
            } else {
                s.tLower = 4.0;
                if (s.tUpper > 0.0) {
                    const topRate = (0.16 + s.tUpper * 0.04) * dMin;
                    s.tUpper = Math.max(0.0, s.tUpper - topRate);
                }
                if (s.tUpper < 0.8) {
                    s.iceThickness = Math.min(1.0, (0.8 - s.tUpper) / 0.8);
                }
            }

            // Convection particles move downward before 4°C, then upward after inversion
            this.particles.forEach((p, idx) => {
                if (s.tLower > 4.15) {
                    p.yNorm += dt * 0.22 * p.speedOffset * s.simSpeed * 0.5;
                    if (p.yNorm > 1) p.yNorm -= 1;
                } else if (s.tUpper > 0.1) {
                    p.yNorm -= dt * 0.22 * p.speedOffset * s.simSpeed * 0.5;
                    if (p.yNorm < 0) p.yNorm += 1;
                }
                const mesh = this.particleMeshes[idx];
                if (mesh) {
                    mesh.position.y = 0.2 + p.yNorm * 3.55;
                }
            });

            this.updatePhaseLabel();
            this.syncThermometers3D();
            this.needsUISync = true;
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
        ctx.fillText(isUr ? "ٹیلی میٹری • حرارت (3D)" : "TELEMETRY • 3D HEAT", x + 12, y + 18);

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

    dispose() {
        if (this.themeObserver) {
            this.themeObserver.disconnect();
            this.themeObserver = null;
        }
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
        this.particleMeshes = [];
    }

    destroy() {
        this.dispose();
    }
}
