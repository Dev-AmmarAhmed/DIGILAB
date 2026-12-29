import * as THREE_DEFAULT from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { CONTROL_DEFINITIONS } from "../../../core/controls-catalog.js";

export const metadata = {
    id: "exp_10_03keplerslaws",
    standard: 10,
    subject: "Science 1",
    chapter: 1,
    mode: "3d",
    title: "Kepler's Laws of Planetary Motion (1st, 2nd & 3rd)",
    titleUrdu: "کیپلر کے سیاروی حرکت کے قوانین (اول، دوم اور سوم)",
    description: "Verify Kepler's three laws in 3D using an exact Newton-Raphson orbital solver: elliptical orbits with the Sun at one focus (F1), equal areas swept in equal time intervals via Vis-Viva velocity, and the harmonic law T² / a³ = 1 in AU and years.",
    descriptionUrdu: "تھری ڈی منظر میں کیپلر کے تینوں قوانین کی تصدیق کریں: بیضوی مدار جس کے ایک فوکس پر سورج ہے، مساوی وقت میں مساوی رقبہ، اور دورانیہ کے مربع اور نیم محورِ کبیر کے مکعب کا تناسب (T² / a³ = 1)۔",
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
            name: "Orbiting Planet & Radius Vector",
            nameUrdu: "گردش کرتا ہوا سیارہ اور رداسی سمتیہ",
            desc: "Instantaneous speed follows the Vis-Viva equation, peaking at perihelion and minimizing at aphelion.",
            descUrdu: "سیارے کی فوری رفتار جو حضیض (Perihelion) پر تیز ترین اور اوج (Aphelion) پر سست ترین ہوتی ہے۔"
        },
        {
            name: "3D Equal-Area Sweep Sectors",
            nameUrdu: "مساوی رقبے کے قطعے",
            desc: "Shaded 3D wedges swept out over identical Δt intervals demonstrating A₁ = A₂ across all eccentricities.",
            descUrdu: "مساوی وقت میں طے کیے گئے شیڈڈ رقبے جو قانونِ دوم کی تصدیق کرتے ہیں۔"
        }
    ]
};

const PLANET_PRESETS = {
    mercury: { name: "Mercury", a: 0.39, e: 0.21, color: 0x94a3b8 },
    venus:   { name: "Venus",   a: 0.72, e: 0.01, color: 0xeab308 },
    earth:   { name: "Earth",   a: 1.00, e: 0.02, color: 0x38bdf8 },
    mars:    { name: "Mars",    a: 1.52, e: 0.09, color: 0xef4444 },
    jupiter: { name: "Jupiter", a: 2.20, e: 0.05, color: 0xf97316 },
    comet:   { name: "Comet",   a: 1.80, e: 0.65, color: 0x22d3ee }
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
        this.renderMode = "3d";
        this.metadata = metadata;
        this.needsUISync = false;

        this.THREE = THREE_DEFAULT;
        this.scene = null;
        this.camera = null;

        this.state = {
            presetKey: "comet",
            semiMajorA: 1.60,       // AU (0.40 - 2.50)
            eccentricity: 0.55,     // 0.00 - 0.80
            simSpeed: 1.0,
            isRunning: true,
            showSectors: true,
            meanAnomaly: 0.0,
            currentRadiusAU: 0.72,
            currentSpeedKmS: 44.0,
            sectorAngleSpan: 0.45,
            readings: []
        };

        // 3D Scene References
        this.rootGroup = null;
        this.sunMesh = null;
        this.sunHaloMesh = null;
        this.focus2Mesh = null;
        this.planetMesh = null;
        this.orbitLine = null;
        this.radiusLine = null;
        this.axesLine = null;
        this.wedgePeriMesh = null;
        this.wedgeApheMesh = null;
        this.themeObserver = null;

        this.orbitY = 0.65;
        this.worldScale = 1.65; // World units per AU
        this.lastUiSyncTime = 0;

        this.updateOrbitalKinematics();
    }

    getPeriodYears() {
        return Math.pow(this.state.semiMajorA, 1.5);
    }

    getPlanetHex() {
        const preset = PLANET_PRESETS[this.state.presetKey];
        return preset ? preset.color : 0x38bdf8;
    }

    getOrbitalPointAU(M) {
        const a = this.state.semiMajorA;
        const e = this.state.eccentricity;
        const b = a * Math.sqrt(Math.max(0.01, 1 - e * e));
        const E = solveEccentricAnomaly(M, e);
        // Sun is at Focus F1 = (0, 0)
        const x = a * (Math.cos(E) - e);
        const z = b * Math.sin(E);
        const r = a * (1 - e * Math.cos(E));
        return { x, z, r, E };
    }

    updateOrbitalKinematics() {
        const a = this.state.semiMajorA;
        const pt = this.getOrbitalPointAU(this.state.meanAnomaly);
        this.state.currentRadiusAU = pt.r;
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

    getQualityConfig() {
        const q = readLabSettings().graphics || "high";
        if (q === "low") {
            return { sphereSeg: 14, orbitSeg: 64, usePBR: false };
        }
        if (q === "medium") {
            return { sphereSeg: 24, orbitSeg: 96, usePBR: true };
        }
        return { sphereSeg: 36, orbitSeg: 128, usePBR: true };
    }

    applyThemeColors3D() {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";

        if (this.orbitLine?.material) {
            this.orbitLine.material.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
        }
        if (this.radiusLine?.material) {
            this.radiusLine.material.color.setHex(isDark ? 0xfacc15 : 0xd97706);
        }
        if (this.axesLine?.material) {
            this.axesLine.material.color.setHex(isDark ? 0x64748b : 0x475569);
            this.axesLine.material.opacity = isDark ? 0.35 : 0.42;
        }
        if (this.focus2Mesh?.material) {
            this.focus2Mesh.material.color.setHex(isDark ? 0x94a3b8 : 0x475569);
        }
        if (this.wedgePeriMesh?.material) {
            this.wedgePeriMesh.material.color.setHex(isDark ? 0xf97316 : 0xea580c);
            this.wedgePeriMesh.material.opacity = isDark ? 0.36 : 0.28;
        }
        if (this.wedgeApheMesh?.material) {
            this.wedgeApheMesh.material.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
            this.wedgeApheMesh.material.opacity = isDark ? 0.32 : 0.24;
        }
        if (this.planetMesh?.material) {
            this.planetMesh.material.color.setHex(this.getPlanetHex());
            if ("emissive" in this.planetMesh.material) {
                this.planetMesh.material.emissive.setHex(this.getPlanetHex());
                this.planetMesh.material.emissiveIntensity = isDark ? 0.22 : 0.10;
            }
        }
    }

    init3D(THREE_REF, scene, camera) {
        const THREE = THREE_REF || THREE_DEFAULT;
        this.THREE = THREE;
        this.scene = scene;
        this.camera = camera;

        const cfg = this.getQualityConfig();
        this.rootGroup = new THREE.Group();
        this.rootGroup.name = "KeplersOrbitRig";

        // 1. Sun at Focus F1 (Origin shifted to center of ellipse dynamically)
        const sunGeo = new THREE.SphereGeometry(0.28, cfg.sphereSeg, cfg.sphereSeg);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
        this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
        this.sunMesh.userData = { name: "Sun at Focus (F₁)" };
        this.rootGroup.add(this.sunMesh);

        // Subtle glowing halo around Sun
        const haloGeo = new THREE.SphereGeometry(0.42, 24, 24);
        const haloMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.28,
            depthWrite: false
        });
        this.sunHaloMesh = new THREE.Mesh(haloGeo, haloMat);
        this.rootGroup.add(this.sunHaloMesh);

        // 2. Empty Focus F2 Marker
        const f2Geo = new THREE.SphereGeometry(0.08, 16, 16);
        const f2Mat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true });
        this.focus2Mesh = new THREE.Mesh(f2Geo, f2Mat);
        this.focus2Mesh.userData = { name: "Empty Focus (F₂)" };
        this.rootGroup.add(this.focus2Mesh);

        // 3. Orbiting Planet
        const planetGeo = new THREE.SphereGeometry(0.16, cfg.sphereSeg, cfg.sphereSeg);
        const planetMat = cfg.usePBR
            ? new THREE.MeshStandardMaterial({
                color: this.getPlanetHex(),
                roughness: 0.35,
                metalness: 0.25,
                emissive: this.getPlanetHex(),
                emissiveIntensity: 0.20
            })
            : new THREE.MeshLambertMaterial({ color: this.getPlanetHex() });
        this.planetMesh = new THREE.Mesh(planetGeo, planetMat);
        this.planetMesh.userData = { name: "Orbiting Planet" };
        this.rootGroup.add(this.planetMesh);

        // 4. Orbit Ellipse Line
        this.orbitLine = new THREE.Line(
            new THREE.BufferGeometry(),
            new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
        );
        this.rootGroup.add(this.orbitLine);

        // 5. Major & Minor Axes Line
        this.axesLine = new THREE.LineSegments(
            new THREE.BufferGeometry(),
            new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.35 })
        );
        this.rootGroup.add(this.axesLine);

        // 6. Radius Vector Line (Sun -> Planet)
        this.radiusLine = new THREE.Line(
            new THREE.BufferGeometry(),
            new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.90 })
        );
        this.rootGroup.add(this.radiusLine);

        // 7. Equal-Area 3D Wedge Meshes (Perihelion & Aphelion)
        const periMat = new THREE.MeshBasicMaterial({
            color: 0xf97316,
            transparent: true,
            opacity: 0.34,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const apheMat = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.30,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        this.wedgePeriMesh = new THREE.Mesh(new THREE.BufferGeometry(), periMat);
        this.wedgeApheMesh = new THREE.Mesh(new THREE.BufferGeometry(), apheMat);
        this.rootGroup.add(this.wedgePeriMesh);
        this.rootGroup.add(this.wedgeApheMesh);

        if (this.scene) {
            this.scene.add(this.rootGroup);
        }

        this.rebuildOrbitGeometry();
        this.applyThemeColors3D();
        this.syncPlanetPosition3D();

        if (typeof MutationObserver !== "undefined") {
            this.themeObserver = new MutationObserver(() => this.applyThemeColors3D());
            this.themeObserver.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["data-theme"]
            });
        }

        if (this.camera) {
            this.camera.position.set(0, 4.8, 6.2);
            this.camera.lookAt(0, this.orbitY, 0);
        }
    }

    buildWedgeGeometry(sunWorldX, Mstart, Mspan) {
        const THREE = this.THREE || THREE_DEFAULT;
        const steps = 24;
        const positions = [];
        const y = this.orbitY;

        for (let i = 0; i < steps; i++) {
            const M1 = Mstart + (Mspan * i) / steps;
            const M2 = Mstart + (Mspan * (i + 1)) / steps;
            const p1 = this.getOrbitalPointAU(M1);
            const p2 = this.getOrbitalPointAU(M2);

            positions.push(
                sunWorldX, y, 0,
                sunWorldX + p1.x * this.worldScale, y, p1.z * this.worldScale,
                sunWorldX + p2.x * this.worldScale, y, p2.z * this.worldScale
            );
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        geo.computeVertexNormals();
        return geo;
    }

    rebuildOrbitGeometry() {
        const THREE = this.THREE || THREE_DEFAULT;
        if (!this.rootGroup) return;

        const a = this.state.semiMajorA;
        const e = this.state.eccentricity;
        const b = a * Math.sqrt(Math.max(0.01, 1 - e * e));
        const c = a * e;
        const s = this.worldScale;
        const y = this.orbitY;

        // Keep geometric center of ellipse at x = 0; Sun sits at +c*s
        const sunWorldX = c * s;
        const focus2WorldX = -c * s;

        if (this.sunMesh) this.sunMesh.position.set(sunWorldX, y, 0);
        if (this.sunHaloMesh) this.sunHaloMesh.position.set(sunWorldX, y, 0);
        if (this.focus2Mesh) {
            this.focus2Mesh.visible = e > 0.03;
            this.focus2Mesh.position.set(focus2WorldX, y, 0);
        }

        // Rebuild Ellipse Line
        if (this.orbitLine) {
            const pts = [];
            const segs = this.getQualityConfig().orbitSeg;
            for (let i = 0; i <= segs; i++) {
                const theta = (i / segs) * Math.PI * 2;
                pts.push(new THREE.Vector3(Math.cos(theta) * a * s, y, Math.sin(theta) * b * s));
            }
            this.orbitLine.geometry.dispose();
            this.orbitLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        }

        // Rebuild Major & Minor Axes
        if (this.axesLine) {
            const axesPts = [
                new THREE.Vector3(-a * s - 0.35, y, 0),
                new THREE.Vector3(a * s + 0.35, y, 0),
                new THREE.Vector3(0, y, -b * s - 0.35),
                new THREE.Vector3(0, y, b * s + 0.35)
            ];
            this.axesLine.geometry.dispose();
            this.axesLine.geometry = new THREE.BufferGeometry().setFromPoints(axesPts);
        }

        // Rebuild Equal-Area Wedges
        const span = this.state.sectorAngleSpan;
        if (this.wedgePeriMesh) {
            this.wedgePeriMesh.geometry.dispose();
            this.wedgePeriMesh.geometry = this.buildWedgeGeometry(sunWorldX, -span / 2, span);
            this.wedgePeriMesh.visible = this.state.showSectors;
        }
        if (this.wedgeApheMesh) {
            this.wedgeApheMesh.geometry.dispose();
            this.wedgeApheMesh.geometry = this.buildWedgeGeometry(sunWorldX, Math.PI - span / 2, span);
            this.wedgeApheMesh.visible = this.state.showSectors;
        }

        // Scale planet slightly with semi-major axis
        if (this.planetMesh) {
            const pScale = Math.max(0.75, Math.min(1.45, 0.72 + a * 0.25));
            this.planetMesh.scale.set(pScale, pScale, pScale);
        }
    }

    syncPlanetPosition3D() {
        const THREE = this.THREE || THREE_DEFAULT;
        if (!this.planetMesh || !this.sunMesh) return;

        const pt = this.getOrbitalPointAU(this.state.meanAnomaly);
        const sunWorldX = this.state.semiMajorA * this.state.eccentricity * this.worldScale;
        const px = sunWorldX + pt.x * this.worldScale;
        const pz = pt.z * this.worldScale;
        const y = this.orbitY;

        this.planetMesh.position.set(px, y, pz);

        if (this.radiusLine) {
            this.radiusLine.geometry.dispose();
            this.radiusLine.geometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(sunWorldX, y, 0),
                new THREE.Vector3(px, y, pz)
            ]);
        }
    }

    update(delta = 0.016) {
        const dt = Math.min(Math.max(delta, 0), 0.05);
        if (this.state.isRunning && dt > 0) {
            const T = this.getPeriodYears();
            const omegaMean = ((2 * Math.PI) / (T * 6.0)) * this.state.simSpeed;
            this.state.meanAnomaly = (this.state.meanAnomaly + omegaMean * dt) % (2 * Math.PI);
            this.updateOrbitalKinematics();

            const now = performance.now();
            if (now - this.lastUiSyncTime > 120) {
                this.lastUiSyncTime = now;
                this.needsUISync = true;
            }
        }

        this.syncPlanetPosition3D();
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

    onControlChange(id, value) {
        if (id === "planetPreset") {
            const preset = PLANET_PRESETS[value];
            if (preset) {
                this.state.presetKey = value;
                this.state.semiMajorA = preset.a;
                this.state.eccentricity = preset.e;
                this.updateOrbitalKinematics();
                this.rebuildOrbitGeometry();
                this.applyThemeColors3D();
                this.syncPlanetPosition3D();
                triggerLabHaptic(12);
                this.needsUISync = true;
            }
        } else if (id === "semiMajorA") {
            this.state.semiMajorA = Number(value);
            this.updateOrbitalKinematics();
            this.rebuildOrbitGeometry();
            this.syncPlanetPosition3D();
            triggerLabHaptic(6);
            this.needsUISync = true;
        } else if (id === "eccentricity") {
            this.state.eccentricity = Number(value);
            this.updateOrbitalKinematics();
            this.rebuildOrbitGeometry();
            this.syncPlanetPosition3D();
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
            if (this.wedgePeriMesh) this.wedgePeriMesh.visible = this.state.showSectors;
            if (this.wedgeApheMesh) this.wedgeApheMesh.visible = this.state.showSectors;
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
        this.rebuildOrbitGeometry();
        this.applyThemeColors3D();
        this.syncPlanetPosition3D();
        this.needsUISync = true;
        triggerLabHaptic(14);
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
    }
}
