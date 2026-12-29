import * as THREE_DEFAULT from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { buildClassControls, CONTROL_DEFINITIONS } from "../../../core/controls-catalog.js";

export const metadata = {
    id: "exp_10_02freefall",
    title: "Free Fall & Variation of Weight (W = mg)",
    titleUrdu: "آزادانہ گرنے کا عمل اور وزن کی تبدیلی (W = mg)",
    mode: "3d",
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
        this.renderMode = "3d";
        this.metadata = metadata;
        this.needsUISync = false;

        this.THREE = THREE_DEFAULT;
        this.scene = null;
        this.camera = null;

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

        // 3D Scene References
        this.rootGroup = null;
        this.chamberGlassMesh = null;
        this.topCapMesh = null;
        this.bottomCapMesh = null;
        this.ballMesh = null;
        this.featherGroup = null;
        this.featherVaneMesh = null;
        this.featherQuillMesh = null;
        this.padBallMesh = null;
        this.padFeatherMesh = null;
        this.rulerRings = [];
        this.themeObserver = null;

        this.chamberHeight = 3.2;
        this.chamberRadius = 0.85;
        this.startWorldY = 2.85;
        this.floorWorldY = 0.34;
        this.ballX = -0.34;
        this.featherXBase = 0.34;

        this.lastUiSyncTime = 0;
    }

    getControls(lang = this.lang) {
        const isUr = lang === "ur";
        const handlers = {
            onChange: (id, val) => this.onControlChange(id, val)
        };

        const weightN = this.getWeightN().toFixed(2);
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

    getQualityConfig() {
        const q = readLabSettings().graphics || "high";
        if (q === "low") {
            return { radialSegments: 18, sphereSegments: 14, usePBR: false, shadows: false };
        }
        if (q === "medium") {
            return { radialSegments: 28, sphereSegments: 24, usePBR: true, shadows: true };
        }
        return { radialSegments: 42, sphereSegments: 36, usePBR: true, shadows: true };
    }

    createMaterial(params, usePBR = true) {
        const THREE = this.THREE || THREE_DEFAULT;
        if (!usePBR) {
            return new THREE.MeshLambertMaterial({
                color: params.color,
                transparent: params.transparent || false,
                opacity: params.opacity ?? 1
            });
        }
        return new THREE.MeshStandardMaterial(params);
    }

    applyThemeColors3D() {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";

        if (this.topCapMesh?.material) {
            this.topCapMesh.material.color.setHex(isDark ? 0x334155 : 0x475569);
        }
        if (this.bottomCapMesh?.material) {
            this.bottomCapMesh.material.color.setHex(isDark ? 0x334155 : 0x475569);
        }
        if (this.chamberGlassMesh?.material) {
            this.chamberGlassMesh.material.color.setHex(
                this.state.isVacuum ? (isDark ? 0x38bdf8 : 0x0284c7) : (isDark ? 0x94a3b8 : 0x64748b)
            );
            this.chamberGlassMesh.material.opacity = this.state.isVacuum ? (isDark ? 0.10 : 0.12) : (isDark ? 0.17 : 0.18);
        }
        if (this.ballMesh?.material) {
            this.ballMesh.material.color.setHex(isDark ? 0xe2e8f0 : 0x64748b);
            if ("emissive" in this.ballMesh.material) {
                this.ballMesh.material.emissive.setHex(isDark ? 0x1e293b : 0x0f172a);
                this.ballMesh.material.emissiveIntensity = isDark ? 0.28 : 0.12;
            }
        }
        if (this.featherVaneMesh?.material) {
            this.featherVaneMesh.material.color.setHex(isDark ? 0xfde68a : 0xd97706);
        }
        if (this.featherQuillMesh?.material) {
            this.featherQuillMesh.material.color.setHex(isDark ? 0xfffbeb : 0x78350f);
        }
        const padColor = this.state.isDropping ? 0x64748b : (isDark ? 0x38bdf8 : 0x0284c7);
        if (this.padBallMesh?.material) this.padBallMesh.material.color.setHex(padColor);
        if (this.padFeatherMesh?.material) this.padFeatherMesh.material.color.setHex(padColor);

        this.rulerRings.forEach((ring) => {
            if (ring.material) {
                ring.material.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
            }
        });
    }

    init3D(THREE_REF, scene, camera) {
        const THREE = THREE_REF || THREE_DEFAULT;
        this.THREE = THREE;
        this.scene = scene;
        this.camera = camera;

        const cfg = this.getQualityConfig();
        this.rootGroup = new THREE.Group();
        this.rootGroup.name = "FreeFallChamberRig";

        // 1. Bottom Metallic Base Cap
        const bottomGeo = new THREE.CylinderGeometry(this.chamberRadius + 0.12, this.chamberRadius + 0.18, 0.24, cfg.radialSegments);
        const capMat = this.createMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.55 }, cfg.usePBR);
        this.bottomCapMesh = new THREE.Mesh(bottomGeo, capMat);
        this.bottomCapMesh.position.set(0, 0.12, 0);
        this.bottomCapMesh.receiveShadow = cfg.shadows;
        this.bottomCapMesh.castShadow = cfg.shadows;
        this.bottomCapMesh.userData = { name: "Chamber Base" };
        this.rootGroup.add(this.bottomCapMesh);

        // 2. Top Metallic Cap
        const topGeo = new THREE.CylinderGeometry(this.chamberRadius + 0.08, this.chamberRadius + 0.08, 0.20, cfg.radialSegments);
        const topMat = this.createMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.55 }, cfg.usePBR);
        this.topCapMesh = new THREE.Mesh(topGeo, topMat);
        this.topCapMesh.position.set(0, 0.24 + this.chamberHeight + 0.08, 0);
        this.topCapMesh.castShadow = cfg.shadows;
        this.rootGroup.add(this.topCapMesh);

        // 3. Glass Vacuum Cylinder
        const glassGeo = new THREE.CylinderGeometry(this.chamberRadius, this.chamberRadius, this.chamberHeight, cfg.radialSegments, 1, true);
        const glassMat = this.createMaterial({
            color: 0x94a3b8,
            transparent: true,
            opacity: 0.16,
            roughness: 0.12,
            metalness: 0.1,
            side: THREE.DoubleSide,
            depthWrite: false
        }, cfg.usePBR);
        this.chamberGlassMesh = new THREE.Mesh(glassGeo, glassMat);
        this.chamberGlassMesh.position.set(0, 0.24 + this.chamberHeight / 2, 0);
        this.chamberGlassMesh.renderOrder = 3;
        this.chamberGlassMesh.userData = { name: "Glass Vacuum Chamber" };
        this.rootGroup.add(this.chamberGlassMesh);

        // 4. Calibration Rings along Cylinder Height
        this.rulerRings = [];
        for (let i = 1; i <= 3; i++) {
            const frac = i / 4;
            const ringY = this.floorWorldY + (this.startWorldY - this.floorWorldY) * frac;
            const ringGeo = new THREE.TorusGeometry(this.chamberRadius + 0.006, 0.007, 8, cfg.radialSegments);
            const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 });
            const ringMesh = new THREE.Mesh(ringGeo, ringMat);
            ringMesh.rotation.x = Math.PI / 2;
            ringMesh.position.set(0, ringY, 0);
            this.rootGroup.add(ringMesh);
            this.rulerRings.push(ringMesh);
        }

        // 5. Electromagnetic Release Pads
        const padGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20);
        const padMatBall = this.createMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.4 }, cfg.usePBR);
        const padMatFeather = this.createMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.4 }, cfg.usePBR);
        this.padBallMesh = new THREE.Mesh(padGeo, padMatBall);
        this.padFeatherMesh = new THREE.Mesh(padGeo, padMatFeather);
        this.padBallMesh.position.set(this.ballX, 3.28, 0);
        this.padFeatherMesh.position.set(this.featherXBase, 3.28, 0);
        this.rootGroup.add(this.padBallMesh);
        this.rootGroup.add(this.padFeatherMesh);

        // 6. Metallic Steel Sphere
        const ballGeo = new THREE.SphereGeometry(0.15, cfg.sphereSegments, cfg.sphereSegments);
        const ballMat = this.createMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.65 }, cfg.usePBR);
        this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
        this.ballMesh.position.set(this.ballX, this.startWorldY, 0);
        this.ballMesh.castShadow = cfg.shadows;
        this.ballMesh.receiveShadow = cfg.shadows;
        this.ballMesh.userData = { name: "Steel Sphere" };
        this.rootGroup.add(this.ballMesh);

        // 7. 3D Feather Group (Vane + Quill)
        this.featherGroup = new THREE.Group();
        const vaneGeo = new THREE.SphereGeometry(0.14, 16, 10);
        vaneGeo.scale(1.45, 0.16, 0.58);
        const vaneMat = this.createMaterial({ color: 0xfde68a, roughness: 0.68, metalness: 0.05 }, cfg.usePBR);
        this.featherVaneMesh = new THREE.Mesh(vaneGeo, vaneMat);
        this.featherGroup.add(this.featherVaneMesh);

        const quillGeo = new THREE.CylinderGeometry(0.012, 0.008, 0.46, 8);
        quillGeo.rotateZ(Math.PI / 2);
        const quillMat = this.createMaterial({ color: 0xfffbeb, roughness: 0.6, metalness: 0.05 }, cfg.usePBR);
        this.featherQuillMesh = new THREE.Mesh(quillGeo, quillMat);
        this.featherQuillMesh.position.set(-0.02, -0.005, 0);
        this.featherGroup.add(this.featherQuillMesh);

        this.featherGroup.position.set(this.featherXBase, this.startWorldY, 0);
        this.featherGroup.userData = { name: "Bird Feather" };
        this.rootGroup.add(this.featherGroup);

        if (this.scene) {
            this.scene.add(this.rootGroup);
        }

        this.syncBallScale();
        this.applyThemeColors3D();

        if (typeof MutationObserver !== "undefined") {
            this.themeObserver = new MutationObserver(() => this.applyThemeColors3D());
            this.themeObserver.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["data-theme"]
            });
        }

        if (this.camera) {
            this.camera.position.set(0, 2.0, 5.4);
            this.camera.lookAt(0, 1.7, 0);
        }
    }

    syncBallScale() {
        if (!this.ballMesh) return;
        const scale = 0.78 + (this.state.massGrams / 1000) * 0.52;
        this.ballMesh.scale.set(scale, scale, scale);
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
        this.applyThemeColors3D();
        triggerLabHaptic(16);
        this.needsUISync = true;
    }

    update(delta = 0.016) {
        const dt = Math.min(Math.max(delta, 0), 0.05);

        if (this.state.isDropping && dt > 0) {
            const g = this.state.gravity;
            const h = this.state.dropHeightM;
            this.state.elapsedTime += dt;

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
                this.applyThemeColors3D();
                this.needsUISync = true;
            }

            const now = performance.now();
            if (now - this.lastUiSyncTime > 110) {
                this.lastUiSyncTime = now;
                this.needsUISync = true;
            }
        }

        // Apply 3D positions
        const travelWorld = this.startWorldY - this.floorWorldY;
        const ballFrac = this.state.ballY / this.state.dropHeightM;
        const featherFrac = this.state.featherY / this.state.dropHeightM;

        if (this.ballMesh) {
            this.ballMesh.position.y = this.startWorldY - ballFrac * travelWorld;
        }
        if (this.featherGroup) {
            this.featherGroup.position.y = this.startWorldY - featherFrac * travelWorld;
            const swayX = this.state.isVacuum ? 0 : Math.sin(this.state.featherFlutter) * 0.16;
            const tiltZ = this.state.isVacuum ? 0 : Math.cos(this.state.featherFlutter) * 0.34;
            this.featherGroup.position.x = this.featherXBase + swayX;
            this.featherGroup.rotation.z = tiltZ;
        }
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

    onControlChange(id, value) {
        if (id === "massGrams") {
            this.state.massGrams = Number(value);
            this.syncBallScale();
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
            this.applyThemeColors3D();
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
        this.applyThemeColors3D();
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
        if (this.themeObserver) {
            this.themeObserver.disconnect();
            this.themeObserver = null;
        }
        if (!this.rootGroup) return;
        this.rootGroup.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
                else obj.material.dispose();
            }
        });
        if (this.scene && this.rootGroup.parent) {
            this.scene.remove(this.rootGroup);
        }
        this.rootGroup = null;
        this.rulerRings = [];
    }
}
