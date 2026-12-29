import * as THREE_DEFAULT from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { buildClassControls, CONTROL_DEFINITIONS } from "../../../core/controls-catalog.js";

export const metadata = {
    id: "exp_10_01pendulum",
    title: "Determination of 'g' using Simple Pendulum",
    titleUrdu: "سادہ پینڈولم کے ذریعے 'g' کی قیمت معلوم کرنا",
    mode: "3d",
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
        this.renderMode = "3d";
        this.metadata = metadata;
        this.needsUISync = false;

        this.THREE = THREE_DEFAULT;
        this.scene = null;
        this.camera = null;

        this.settings = readLabSettings();
        this.graphicsQuality = this.settings.graphics || "high";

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

        // 3D Scene References
        this.rootGroup = null;
        this.pivotGroup = null;
        this.baseMesh = null;
        this.rodMesh = null;
        this.armMesh = null;
        this.collarMesh = null;
        this.refLine = null;
        this.stringMesh = null;
        this.bobMesh = null;
        this.clampMesh = null;
        this.arcLine = null;
        this.shadowBlob = null;
        this.themeObserver = null;

                this.pivotY = 3.2;
        // Max 120 cm -> 2.52 world units, leaving clean clearance above base (y=0.16) with bob radius (0.18)
        this.visualScale = 0.021;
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

    getQualityConfig() {
        const q = readLabSettings().graphics || "high";
        this.graphicsQuality = q;
        if (q === "low") {
            return { bobSegments: 14, rodSegments: 8, usePBR: false, shadows: false };
        }
        if (q === "medium") {
            return { bobSegments: 24, rodSegments: 14, usePBR: true, shadows: true };
        }
        return { bobSegments: 40, rodSegments: 24, usePBR: true, shadows: true };
    }

    createMaterial(params, usePBR = true) {
        const THREE = this.THREE || THREE_DEFAULT;
        if (!usePBR) {
            return new THREE.MeshLambertMaterial({
                color: params.color,
                emissive: params.emissive || 0x000000,
                emissiveIntensity: params.emissiveIntensity || 0
            });
        }
        return new THREE.MeshStandardMaterial(params);
    }

    applyThemeColors3D() {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const usePBR = (readLabSettings().graphics || "high") !== "low";

        if (this.baseMesh?.material) {
            this.baseMesh.material.color.setHex(isDark ? 0x5c4033 : 0x795548);
        }
        if (this.rodMesh?.material) {
            this.rodMesh.material.color.setHex(isDark ? 0xcbd5e1 : 0x475569);
        }
        if (this.armMesh?.material) {
            this.armMesh.material.color.setHex(isDark ? 0xcbd5e1 : 0x475569);
        }
        if (this.clampMesh?.material) {
            this.clampMesh.material.color.setHex(isDark ? 0x334155 : 0x1e293b);
        }
        if (this.collarMesh?.material) {
            this.collarMesh.material.color.setHex(isDark ? 0x475569 : 0x1e293b);
        }
        if (this.stringMesh?.material) {
            this.stringMesh.material.color.setHex(isDark ? 0xf8fafc : 0x1e293b);
        }
        if (this.bobMesh?.material) {
            this.bobMesh.material.color.setHex(isDark ? 0xf2be3e : 0xd9961f);
            if (usePBR && "metalness" in this.bobMesh.material) {
                this.bobMesh.material.metalness = isDark ? 0.55 : 0.45;
                this.bobMesh.material.roughness = 0.28;
            }
            if ("emissive" in this.bobMesh.material) {
                this.bobMesh.material.emissive.setHex(isDark ? 0x452b04 : 0x2b1a02);
                this.bobMesh.material.emissiveIntensity = isDark ? 0.25 : 0.1;
            }
        }
        if (this.refLine?.material) {
            this.refLine.material.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
        }
        if (this.arcLine?.material) {
            this.arcLine.material.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
        }
    }

    init3D(THREE_REF, scene, camera) {
        const THREE = THREE_REF || THREE_DEFAULT;
        this.THREE = THREE;
        this.scene = scene;
        this.camera = camera;

        const cfg = this.getQualityConfig();
        this.rootGroup = new THREE.Group();
        this.rootGroup.name = "SimplePendulumRig";

        // Base Plate
        const baseGeo = new THREE.BoxGeometry(2.8, 0.16, 1.5);
        const baseMat = this.createMaterial({ color: 0x5c4033, roughness: 0.72, metalness: 0.08 }, cfg.usePBR);
        this.baseMesh = new THREE.Mesh(baseGeo, baseMat);
        this.baseMesh.position.set(0, 0.08, 0);
        this.baseMesh.receiveShadow = cfg.shadows;
        this.baseMesh.castShadow = cfg.shadows;
        this.baseMesh.userData = { name: this.lang === "ur" ? "لکڑی کا بیس" : "Laboratory Wooden Base" };
        this.rootGroup.add(this.baseMesh);

        // Vertical Steel Retort Rod
        const rodGeo = new THREE.CylinderGeometry(0.055, 0.055, 3.4, cfg.rodSegments);
        const steelMat = this.createMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.65 }, cfg.usePBR);
        this.rodMesh = new THREE.Mesh(rodGeo, steelMat);
        this.rodMesh.position.set(-0.85, 1.78, 0);
        this.rodMesh.castShadow = cfg.shadows;
        this.rodMesh.userData = { name: this.lang === "ur" ? "ریٹارٹ اسٹینڈ راڈ" : "Retort Stand Rod" };
        this.rootGroup.add(this.rodMesh);

        // Horizontal Clamp Arm
        const armGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.0, cfg.rodSegments);
        const armMat = this.createMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.65 }, cfg.usePBR);
        this.armMesh = new THREE.Mesh(armGeo, armMat);
        this.armMesh.rotation.z = Math.PI / 2;
        this.armMesh.position.set(-0.4, this.pivotY, 0);
        this.armMesh.castShadow = cfg.shadows;
        this.rootGroup.add(this.armMesh);

        // Bosshead Clamp Block
        const clampGeo = new THREE.BoxGeometry(0.18, 0.22, 0.18);
        const clampMat = this.createMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.45 }, cfg.usePBR);
        this.clampMesh = new THREE.Mesh(clampGeo, clampMat);
        this.clampMesh.position.set(-0.85, this.pivotY, 0);
        this.clampMesh.castShadow = cfg.shadows;
        this.clampMesh.userData = { name: this.lang === "ur" ? "باس ہیڈ کلیمپ" : "Pivot Clamp" };
        this.rootGroup.add(this.clampMesh);

        // Pivot Collar
        const collarGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.12, cfg.rodSegments);
        const collarMat = this.createMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.45 }, cfg.usePBR);
        this.collarMesh = new THREE.Mesh(collarGeo, collarMat);
        this.collarMesh.position.set(0, this.pivotY, 0);
        this.collarMesh.castShadow = cfg.shadows;
        this.rootGroup.add(this.collarMesh);

        // Mean Position Reference Line
        const refLineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, this.pivotY, 0),
            new THREE.Vector3(0, 0.18, 0)
        ]);
        const refLineMat = new THREE.LineDashedMaterial({
            color: 0x38bdf8,
            dashSize: 0.1,
            gapSize: 0.08,
            transparent: true,
            opacity: 0.55
        });
        this.refLine = new THREE.Line(refLineGeo, refLineMat);
        this.refLine.computeLineDistances();
        this.rootGroup.add(this.refLine);

        // Pivot Group
        this.pivotGroup = new THREE.Group();
        this.pivotGroup.position.set(0, this.pivotY, 0);
        this.rootGroup.add(this.pivotGroup);

        // String
        const stringGeo = new THREE.CylinderGeometry(0.013, 0.013, 1, Math.max(6, Math.floor(cfg.rodSegments / 2)));
        const stringMat = this.createMaterial({ color: 0xf8fafc, roughness: 0.75, metalness: 0.05 }, cfg.usePBR);
        this.stringMesh = new THREE.Mesh(stringGeo, stringMat);
        this.stringMesh.castShadow = cfg.shadows;
        this.pivotGroup.add(this.stringMesh);

        // Metallic Brass Bob
        const bobGeo = new THREE.SphereGeometry(0.18, cfg.bobSegments, cfg.bobSegments);
        const bobMat = this.createMaterial(
            { color: 0xf2be3e, roughness: 0.28, metalness: 0.55 },
            cfg.usePBR
        );
        this.bobMesh = new THREE.Mesh(bobGeo, bobMat);
        this.bobMesh.castShadow = cfg.shadows;
        this.bobMesh.receiveShadow = cfg.shadows;
        this.bobMesh.userData = { name: this.lang === "ur" ? "پیتل کا بوب" : "Metallic Brass Bob" };
        this.pivotGroup.add(this.bobMesh);

        // Low-Quality Shadow Blob
        if (!cfg.shadows) {
            const shadowGeo = new THREE.CircleGeometry(0.22, 16);
            const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 });
            this.shadowBlob = new THREE.Mesh(shadowGeo, shadowMat);
            this.shadowBlob.rotation.x = -Math.PI / 2;
            this.shadowBlob.position.set(0, 0.165, 0);
            this.rootGroup.add(this.shadowBlob);
        }

        // Trajectory Arc
        this.arcLine = new THREE.Line(
            new THREE.BufferGeometry(),
            new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 })
        );
        this.rootGroup.add(this.arcLine);

        if (this.scene) {
            this.scene.add(this.rootGroup);
        }

                this.applyThemeColors3D();
        this.applyGeometryLengths();
        this.pivotGroup.rotation.z = 0;
        this.pivotGroup.rotation.x = this.state.angleRad;

        if (typeof MutationObserver !== "undefined") {
            this.themeObserver = new MutationObserver(() => this.applyThemeColors3D());
            this.themeObserver.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["data-theme"]
            });
        }

        if (this.camera) {
            this.camera.position.set(3.2, 2.1, 4.8);
            this.camera.lookAt(0, 1.75, 0);
        }
    }

        applyGeometryLengths() {
        const THREE = this.THREE || THREE_DEFAULT;
        if (!this.stringMesh || !this.bobMesh) return;
        const clampedLenCm = Math.min(120, Math.max(20, this.state.lengthCm));
        const lenWorld = clampedLenCm * this.visualScale;

        this.stringMesh.scale.set(1, lenWorld, 1);
        this.stringMesh.position.set(0, -lenWorld / 2, 0);
        this.bobMesh.position.set(0, -lenWorld, 0);

        if (this.arcLine) {
            const maxTheta = (this.state.initialAngleDeg * Math.PI) / 180;
            const pts = [];
            const steps = 28;
            for (let i = 0; i <= steps; i++) {
                const a = -maxTheta + (2 * maxTheta * i) / steps;
                pts.push(new THREE.Vector3(0, this.pivotY - Math.cos(a) * lenWorld, -Math.sin(a) * lenWorld));
            }
            this.arcLine.geometry.dispose();
            this.arcLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        }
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

             if (this.pivotGroup) {
            this.pivotGroup.rotation.z = 0;
            this.pivotGroup.rotation.x = this.state.angleRad;
        }

        if (this.shadowBlob) {
            const lenWorld = this.state.lengthCm * this.visualScale;
            this.shadowBlob.position.x = 0;
            this.shadowBlob.position.z = -Math.sin(this.state.angleRad) * lenWorld;
        }
    }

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

    onControlChange(id, value) {
        if (id === "lengthCm") {
            this.state.lengthCm = Number(value);
            this.applyGeometryLengths();
            triggerLabHaptic(6);
            this.needsUISync = true;
        } else if (id === "initialAngleDeg") {
            this.state.initialAngleDeg = Number(value);
            if (!this.state.isSwinging) {
                this.state.angleRad = (this.state.initialAngleDeg * Math.PI) / 180;
                this.state.angularVel = 0;
            }
            this.applyGeometryLengths();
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
        this.applyGeometryLengths();
               if (this.pivotGroup) {
            this.pivotGroup.rotation.z = 0;
            this.pivotGroup.rotation.x = this.state.angleRad;
        }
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
        this.rootGroup.traverse(obj => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
                else obj.material.dispose();
            }
        });
        if (this.scene && this.rootGroup.parent) {
            this.scene.remove(this.rootGroup);
        }
        this.rootGroup = null;
    }
}
