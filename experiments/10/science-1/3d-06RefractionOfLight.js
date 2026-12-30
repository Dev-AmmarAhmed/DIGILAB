export const metadata = {
    id: "exp_10_refraction_of_light",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Refraction of Light",
    title: "Refraction of Light",
    titleUrdu: "روشنی کا انعطاف",
    mode: "3d",
    description:
        "Study the refraction of light passing through a rectangular glass slab in 3D, verify Snell's law (n = sin i / sin r), compare angle of incidence (i) with angle of emergence (e), and measure lateral displacement (d).",
    descriptionUrdu:
        "مستطیل شیشے کی سلیب سے گزرتی ہوئی روشنی کے انعطاف کا 3D میں مطالعہ کریں، سنیل کے قانون (n = sin i / sin r) کی تصدیق کریں، زاویہ وقوع (i) اور زاویہ اخراج (e) کا موازنہ کریں اور جانبی ہٹاؤ (d) کی پیمائش کریں۔",
    apparatusList: [
        {
            name: "Rectangular Glass Slab",
            nameUrdu: "مستطیل شیشے کی سلیب",
            desc: "Transparent 3D optical block with parallel refracting surfaces (default n = 1.50).",
            descUrdu: "متوازی انعطافی سطحوں والا شفاف 3D شیشے کا بلاک (n = 1.50)۔"
        },
        {
            name: "Monochromatic Ray Source (Laser)",
            nameUrdu: "یک رنگی شعاع کا ماخذ (لیزر)",
            desc: "Adjustable 3D laser emitter rotating across 0° to 85° angle of incidence.",
            descUrdu: "0° سے 85° زاویہ وقوع تک گھومنے والا 3D لیزر ماخذ۔"
        },
        {
            name: "Normals & Undeviated Reference",
            nameUrdu: "عمود اور اصل راستے کی لکیر",
            desc: "Perpendicular reference guides showing bending toward and away from the normal.",
            descUrdu: "شعاع کے عمود کی طرف اور اس سے دور مڑنے کی نشاندہی کرنے والی لکیریں۔"
        },
        {
            name: "Lateral Displacement Marker",
            nameUrdu: "جانبی ہٹاؤ کی پیمائش",
            desc: "Shows the perpendicular distance (d) between the emergent ray and the original path.",
            descUrdu: "خارج ہونے والی شعاع اور اصل سیدھے راستے کے درمیان عمودی فاصلہ (d)۔"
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
        this.renderMode = "3d";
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

        this.THREE = null;
        this.scene = null;
        this.camera = null;
        this.rootGroup = null;
        this.themeObserver = null;

        this.slabMesh = null;
        this.slabEdges = null;
        this.baseMesh = null;
        this.laserGroup = null;
        this.laserTipMat = null;
        this.rayIncident = null;
        this.rayRefracted = null;
        this.rayEmergent = null;
        this.entryDot = null;
        this.exitDot = null;
        this.normal1Line = null;
        this.normal2Line = null;
        this.extensionLine = null;
        this.shiftLine = null;

               // 3D animated photon tracking
        this.photonPhase = 0;
        this.photonSegments = [];
        this.photonMeshes = [];

        // 3D angle arcs & camera-facing labels group
        this.overlaysGroup = null;

        this.cmToWorld = 0.30;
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
                this.state.angleR = iDeg;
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

        this.updateGeometry3D();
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
                    this.updateGeometry3D();
                    this.vibrate(10);
                }
            },
            {
                id: "showGuides",
                type: "toggle",
                label: isUr ? "عمود اور رہنما لکیریں" : "Show Normals & Shift Guide",
                labelUrdu: "عمود اور رہنما لکیریں",
                value: this.state.showGuides,
                defaultValue: true,
                onChange: (val) => {
                    this.state.showGuides = Boolean(val);
                    this.updateGeometry3D();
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

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
        dirLight.position.set(4, 7, 5);
        this.rootGroup.add(dirLight);

        const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
        rimLight.position.set(-4, 3, -4);
        this.rootGroup.add(rimLight);

        // Drawing board base platform
        const baseGeo = new THREE.BoxGeometry(6.8, 0.14, 5.2);
        const baseMat = new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.85,
            metalness: 0.08
        });
        this.baseMesh = new THREE.Mesh(baseGeo, baseMat);
        this.baseMesh.position.set(0, -0.07, 0);
        this.baseMesh.userData = { name: "Optical Drawing Board" };
        this.rootGroup.add(this.baseMesh);

        // Rectangular Glass Slab (scaled dynamically along Z by thicknessCm)
        const slabGeo = new THREE.BoxGeometry(4.2, 0.9, 1);
        const slabMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.34,
            roughness: 0.12,
            metalness: 0.1,
            depthWrite: false
        });
        this.slabMesh = new THREE.Mesh(slabGeo, slabMat);
        this.slabMesh.position.set(0, 0.45, 0);
        this.slabMesh.userData = { name: "Rectangular Glass Slab" };
        this.rootGroup.add(this.slabMesh);

        const edgesGeo = new THREE.EdgesGeometry(slabGeo);
        const edgesMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc });
        this.slabEdges = new THREE.LineSegments(edgesGeo, edgesMat);
        this.slabMesh.add(this.slabEdges);

        // Laser Pointer Group
        this.laserGroup = new THREE.Group();
        const bodyGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.65, 20);
        bodyGeo.rotateX(Math.PI / 2);
        const bodyMat = new THREE.MeshStandardMaterial({
            color: 0x334155,
            metalness: 0.65,
            roughness: 0.32
        });
        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        bodyMesh.userData = { name: "Monochromatic Laser Source" };
        this.laserGroup.add(bodyMesh);

        const tipGeo = new THREE.SphereGeometry(0.065, 16, 16);
        this.laserTipMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
        const tipMesh = new THREE.Mesh(tipGeo, this.laserTipMat);
        tipMesh.position.set(0, 0, 0.33);
        this.laserGroup.add(tipMesh);
        this.rootGroup.add(this.laserGroup);

              // 3D Ray Beam Cylinders (individual materials for dynamic TIR/Critical colors)
        const unitCyl = new THREE.CylinderGeometry(0.028, 0.028, 1, 12);
        this.rayIncident = new THREE.Mesh(unitCyl, new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
        this.rayRefracted = new THREE.Mesh(unitCyl, new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
        this.rayEmergent = new THREE.Mesh(unitCyl, new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
        this.rootGroup.add(this.rayIncident, this.rayRefracted, this.rayEmergent);

        // Animated 3D photon spheres traveling along active ray segments (up to 3 segments x 2 photons)
        const photonGeo = new THREE.SphereGeometry(0.052, 10, 10);
        const photonMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.photonMeshes = [];
        for (let i = 0; i < 6; i++) {
            const pMesh = new THREE.Mesh(photonGeo, photonMat);
            pMesh.visible = false;
            this.rootGroup.add(pMesh);
            this.photonMeshes.push(pMesh);
        }

        // Entry & Exit point markers
        const dotGeo = new THREE.SphereGeometry(0.055, 14, 14);
        const dotMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        this.entryDot = new THREE.Mesh(dotGeo, dotMat);
        this.exitDot = new THREE.Mesh(dotGeo, dotMat);
        this.rootGroup.add(this.entryDot, this.exitDot);

        // Normal, Extension & Lateral Shift dashed lines
        const normalMat = new THREE.LineDashedMaterial({ color: 0xe2e8f0, dashSize: 0.12, gapSize: 0.08 });
        this.normal1Line = new THREE.Line(new THREE.BufferGeometry(), normalMat);
        this.normal2Line = new THREE.Line(new THREE.BufferGeometry(), normalMat);

        const extMat = new THREE.LineDashedMaterial({ color: 0xfb7185, dashSize: 0.1, gapSize: 0.1, transparent: true, opacity: 0.55 });
        this.extensionLine = new THREE.Line(new THREE.BufferGeometry(), extMat);

        const shiftMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
        this.shiftLine = new THREE.Line(new THREE.BufferGeometry(), shiftMat);
        this.rootGroup.add(this.normal1Line, this.normal2Line, this.extensionLine, this.shiftLine);

        // Dynamic container for 3D angle arcs & diagram text sprites
        this.overlaysGroup = new THREE.Group();
        this.rootGroup.add(this.overlaysGroup);

        if (this.camera) {

            this.camera.position.set(0.8, 5.2, 5.0);
            this.camera.lookAt(0, 0.35, 0);
        }

        this.applyThemeColors3D();
        this.updateGeometry3D();

        if (typeof MutationObserver !== "undefined") {
            this.themeObserver = new MutationObserver(() => this.applyThemeColors3D());
            this.themeObserver.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["data-theme"]
            });
        }
    }

    applyThemeColors3D() {
        if (!this.baseMesh || !this.slabMesh) return;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";

        this.baseMesh.material.color.setHex(isDark ? 0x1e293b : 0xe2e8f0);
        this.slabEdges.material.color.setHex(isDark ? 0x7dd3fc : 0x0284c7);
        if (this.normal1Line?.material) {
            this.normal1Line.material.color.setHex(isDark ? 0xcbd5e1 : 0x334155);
        }
             if (this.shiftLine?.material) {
            this.shiftLine.material.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
        }
        this.updateOverlays3D();
    }

    clearOverlays3D() {
        if (!this.overlaysGroup) return;
        while (this.overlaysGroup.children.length > 0) {
            const child = this.overlaysGroup.children[0];
            this.overlaysGroup.remove(child);
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (child.material.map) child.material.map.dispose();
                child.material.dispose();
            }
        }
    }

    createTextSprite(text, colorHex, scaleY = 0.30) {
        if (!this.THREE) return null;
        const THREE = this.THREE;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const fontSize = 36;
        ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const textWidth = ctx.measureText(text).width;

        const padX = 24;
        const padY = 14;
        canvas.width = Math.max(64, Math.ceil(textWidth + padX * 2));
        canvas.height = Math.ceil(fontSize + padY * 2);

        // Rounded translucent pill background for legibility over glass slab
        ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.80)" : "rgba(255, 255, 255, 0.88)";
        ctx.strokeStyle = colorHex;
        ctx.lineWidth = 3;
        const r = 12;
        ctx.beginPath();
        ctx.moveTo(r, 2);
        ctx.lineTo(canvas.width - r, 2);
        ctx.quadraticCurveTo(canvas.width - 2, 2, canvas.width - 2, r);
        ctx.lineTo(canvas.width - 2, canvas.height - r);
        ctx.quadraticCurveTo(canvas.width - 2, canvas.height - 2, canvas.width - r, canvas.height - 2);
        ctx.lineTo(r, canvas.height - 2);
        ctx.quadraticCurveTo(2, canvas.height - 2, 2, canvas.height - r);
        ctx.lineTo(2, r);
        ctx.quadraticCurveTo(2, 2, r, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = colorHex;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;

        const material = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthTest: false
        });
        const sprite = new THREE.Sprite(material);
        const aspect = canvas.width / canvas.height;
        sprite.scale.set(scaleY * aspect, scaleY, 1);
        sprite.renderOrder = 20;
        return sprite;
    }

    addAngleArc3D(cx, cy, cz, radius, startAngle, endAngle, colorHex) {
        if (!this.THREE || !this.overlaysGroup) return;
        const THREE = this.THREE;
        const segments = 24;
        const pts = [];
        for (let k = 0; k <= segments; k++) {
            const a = startAngle + ((endAngle - startAngle) * k) / segments;
            pts.push(new THREE.Vector3(cx + Math.sin(a) * radius, cy, cz + Math.cos(a) * radius));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({ color: colorHex, linewidth: 2 });
        const arc = new THREE.Line(geo, mat);
        this.overlaysGroup.add(arc);
    }

    updateOverlays3D() {
        if (!this.overlaysGroup || !this.THREE) return;
        this.clearOverlays3D();

        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        const textMuted = isDark ? "#cbd5e1" : "#334155";
        const amber = "#f59e0b";
        const green = isDark ? "#4ade80" : "#16a34a";
        const cyan = isDark ? "#22d3ee" : "#0891b2";
        const yellow = isDark ? "#facc15" : "#ca8a04";
        const blue = isDark ? "#38bdf8" : "#0284c7";

        const rayY = 0.50;
        const labelY = 0.68;
        const iRad = (this.state.angleI * Math.PI) / 180;
        const rRad = (this.state.angleR * Math.PI) / 180;
        const showGuides = Boolean(this.state.showGuides);
        const showRay = Boolean(this.state.rayOn);

        const addLabel = (text, x, y, z, color, scaleY = 0.28) => {
            const sp = this.createTextSprite(text, color, scaleY);
            if (!sp) return;
            sp.position.set(x, y, z);
            this.overlaysGroup.add(sp);
        };

              if (this.state.rayMode === "tir") {
            if (showGuides) {

                addLabel("N", 0, labelY, -1.95, textMuted, 0.24);
                addLabel("N'", 0, labelY, 1.95, textMuted, 0.24);

                if (showRay && this.state.angleI > 0) {
                    // Angle of incidence i (inside denser medium, +Z toward -X)
                    this.addAngleArc3D(0, rayY, 0, 0.68, 0, -iRad, 0xf59e0b);
                    addLabel(
                        `i = ${this.state.angleI.toFixed(0)}°`,
                        -Math.sin(iRad / 2) * 1.02,
                        labelY,
                        Math.cos(iRad / 2) * 1.02,
                        amber,
                        0.26
                    );

                    if (this.state.isTIR) {
                        // Reflected angle r (inside denser medium, +Z toward +X)
                        this.addAngleArc3D(0, rayY, 0, 0.62, 0, iRad, 0x22d3ee);
                        addLabel(
                            `r = ${this.state.angleR.toFixed(1)}°`,
                            Math.sin(iRad / 2) * 1.02,
                            labelY,
                            Math.cos(iRad / 2) * 1.02,
                            cyan,
                            0.26
                        );
                        addLabel("TOTAL INTERNAL REFLECTION", 0, 1.12, -0.35, cyan, 0.28);
                    } else if (this.state.isCritical) {
                        this.addAngleArc3D(0, rayY, 0, 0.62, Math.PI / 2, Math.PI, 0xfacc15);
                        addLabel(
                            `CRITICAL (i_c = ${this.state.criticalAngle.toFixed(1)}°)`,
                            0,
                            1.12,
                            -0.35,
                            yellow,
                            0.28
                        );
                    } else {
                        // Refracted angle r (in air, -Z toward +X)
                        this.addAngleArc3D(0, rayY, 0, 0.62, Math.PI, Math.PI - rRad, 0x4ade80);
                        addLabel(
                            `r = ${this.state.angleR.toFixed(1)}°`,
                            Math.sin(rRad / 2) * 1.0,
                            labelY,
                            -Math.cos(rRad / 2) * 1.0,
                            green,
                            0.26
                        );
                    }
                }
            }
            return;
        }

        // Standard Glass Slab Mode (Air -> Glass -> Air)
        const tWorld = this.state.thicknessCm * this.cmToWorld;
        const halfT = tWorld / 2;
        const entryX = -0.65;
        const entryZ = -halfT;
        const exitX = entryX + Math.tan(rRad) * tWorld;
        const exitZ = halfT;

        if (showGuides) {
            addLabel("N₁", entryX, labelY, entryZ - 0.98, textMuted, 0.23);
            addLabel("N₂", exitX, labelY, exitZ + 0.98, textMuted, 0.23);

            if (showRay && this.state.angleI > 0) {
                // Incident angle i (above top surface, -Z toward -X)
                this.addAngleArc3D(entryX, rayY, entryZ, 0.62, Math.PI, Math.PI + iRad, 0xf59e0b);
                addLabel(
                    `i = ${this.state.angleI.toFixed(0)}°`,
                    entryX - Math.sin(iRad / 2) * 0.96,
                    labelY,
                    entryZ - Math.cos(iRad / 2) * 0.96,
                    amber,
                    0.25
                );

                // Refracted angle r (inside slab, +Z toward +X)
                this.addAngleArc3D(entryX, rayY, entryZ, 0.56, 0, rRad, 0x4ade80);
                addLabel(
                    `r = ${this.state.angleR.toFixed(1)}°`,
                    entryX + Math.sin(rRad / 2) * 0.88,
                    labelY,
                    entryZ + Math.cos(rRad / 2) * 0.88,
                    green,
                    0.24
                );

                // Emergent angle e (below bottom surface, +Z toward +X)
                this.addAngleArc3D(exitX, rayY, exitZ, 0.56, 0, iRad, 0xf59e0b);
                addLabel(
                    `e = ${this.state.angleE.toFixed(0)}°`,
                    exitX + Math.sin(iRad / 2) * 0.92,
                    labelY,
                    exitZ + Math.cos(iRad / 2) * 0.92,
                    amber,
                    0.25
                );

                // Lateral shift label
                const emLen = 1.55;
                const projX = exitX + Math.sin(iRad) * (emLen * 0.6);
                const projZ = exitZ + Math.cos(iRad) * (emLen * 0.6);
                const shiftWorld = this.state.lateralShiftCm * this.cmToWorld;
                if (shiftWorld > 0.08) {
                    addLabel(
                        `d = ${this.state.lateralShiftCm.toFixed(2)} cm`,
                        projX + Math.cos(iRad) * (shiftWorld + 0.55),
                        labelY,
                        projZ - Math.sin(iRad) * (shiftWorld + 0.55),
                        blue,
                        0.23
                    );
                }
            }
        }
    }

    orientCylinderBetween(mesh, start, end) {
     if (!mesh || !this.THREE) return;
        const THREE = this.THREE;
        const dir = new THREE.Vector3().subVectors(end, start);
        const len = dir.length();
        if (len < 0.0001) {
            mesh.visible = false;
            return;
        }
        mesh.scale.set(1, len, 1);
        mesh.position.copy(start).addScaledVector(dir, 0.5);
        const up = new THREE.Vector3(0, 1, 0);
        mesh.quaternion.setFromUnitVectors(up, dir.normalize());
    }

        updateGeometry3D() {
        if (!this.slabMesh || !this.THREE) return;
        const THREE = this.THREE;
        const showRay = Boolean(this.state.rayOn);
        const showGuides = Boolean(this.state.showGuides);
        const iRad = (this.state.angleI * Math.PI) / 180;
        const rayY = 0.48;

        this.photonSegments = [];
        this.slabMesh.material.opacity = Math.min(0.55, 0.22 + (this.state.refractiveIndex - 1.0) * 0.2);

        if (this.state.rayMode === "tir") {
            // Place denser block across the back half (z > 0), Air in front half (z < 0)
            const blockDepth = 2.2;
            this.slabMesh.scale.set(1.4, 1, blockDepth);
            this.slabMesh.position.set(0, 0.45, blockDepth / 2);

            const pEntry = new THREE.Vector3(0, rayY, 0);
            const rayLen = 2.05;
            const pLaser = new THREE.Vector3(
                -Math.sin(iRad) * rayLen,
                rayY,
                Math.cos(iRad) * rayLen
            );

            if (this.laserGroup) {
                this.laserGroup.position.copy(pLaser);
                this.laserGroup.lookAt(pEntry);
            }
            if (this.laserTipMat) {
                this.laserTipMat.color.setHex(showRay ? 0xfb7185 : 0x64748b);
            }

            this.rayIncident.visible = showRay;
            this.rayRefracted.visible = showRay;
            this.rayEmergent.visible = false;
            this.entryDot.visible = showRay;
            this.exitDot.visible = false;

            if (showRay) {
                this.rayIncident.material.color.setHex(0xfb7185);
                this.orientCylinderBetween(this.rayIncident, pLaser, pEntry);
                this.entryDot.position.copy(pEntry);

                let pOut;
                if (this.state.isTIR) {
                    pOut = new THREE.Vector3(Math.sin(iRad) * rayLen, rayY, Math.cos(iRad) * rayLen);
                    this.rayRefracted.material.color.setHex(0x22d3ee);
                } else if (this.state.isCritical) {
                    pOut = new THREE.Vector3(rayLen, rayY, 0);
                    this.rayRefracted.material.color.setHex(0xfacc15);
                } else {
                    const rRad = (this.state.angleR * Math.PI) / 180;
                    pOut = new THREE.Vector3(Math.sin(rRad) * rayLen, rayY, -Math.cos(rRad) * rayLen);
                    this.rayRefracted.material.color.setHex(0x4ade80);
                }

                this.orientCylinderBetween(this.rayRefracted, pEntry, pOut);
                this.photonSegments.push([pLaser, pEntry], [pEntry, pOut]);
            }

            this.normal1Line.visible = showGuides;
            this.normal2Line.visible = false;
            this.extensionLine.visible = showGuides && showRay && !this.state.isTIR && !this.state.isCritical;
            this.shiftLine.visible = false;

            if (showGuides) {
                this.normal1Line.geometry.dispose();
                this.normal1Line.geometry = new THREE.BufferGeometry().setFromPoints([
                    new THREE.Vector3(0, rayY, -2.1),
                    new THREE.Vector3(0, rayY, 2.1)
                ]);
                this.normal1Line.computeLineDistances();

                if (this.extensionLine.visible) {
                    const pRefDash = new THREE.Vector3(
                        Math.sin(iRad) * (rayLen * 0.85),
                        rayY,
                        Math.cos(iRad) * (rayLen * 0.85)
                    );
                                       this.extensionLine.geometry.dispose();
                    this.extensionLine.geometry = new THREE.BufferGeometry().setFromPoints([pEntry, pRefDash]);
                    this.extensionLine.computeLineDistances();
                }
            }
            this.updateOverlays3D();
            return;
        }


        // Standard Glass Slab Mode (Air -> Glass -> Air)
        const tWorld = this.state.thicknessCm * this.cmToWorld;
        const halfT = tWorld / 2;
        const entryX = -0.65;
        const entryZ = -halfT;

        this.slabMesh.scale.set(1, 1, tWorld);
        this.slabMesh.position.set(0, 0.45, 0);

        const rRad = (this.state.angleR * Math.PI) / 180;
        const incLen = 1.65;
        const emLen = 1.55;

        const pLaser = new THREE.Vector3(
            entryX - Math.sin(iRad) * incLen,
            rayY,
            entryZ - Math.cos(iRad) * incLen
        );
        const pEntry = new THREE.Vector3(entryX, rayY, entryZ);
        const pExit = new THREE.Vector3(
            entryX + Math.tan(rRad) * tWorld,
            rayY,
            halfT
        );
        const pEnd = new THREE.Vector3(
            pExit.x + Math.sin(iRad) * emLen,
            rayY,
            pExit.z + Math.cos(iRad) * emLen
        );

        if (this.laserGroup) {
            this.laserGroup.position.copy(pLaser);
            this.laserGroup.lookAt(pEntry);
        }
        if (this.laserTipMat) {
            this.laserTipMat.color.setHex(showRay ? 0xfb7185 : 0x64748b);
        }

        this.rayIncident.visible = showRay;
        this.rayRefracted.visible = showRay;
        this.rayEmergent.visible = showRay;
        this.entryDot.visible = showRay;
        this.exitDot.visible = showRay;

        if (showRay) {
            this.rayIncident.material.color.setHex(0xfb7185);
            this.rayRefracted.material.color.setHex(0xfb7185);
            this.rayEmergent.material.color.setHex(0xfb7185);
            this.orientCylinderBetween(this.rayIncident, pLaser, pEntry);
            this.orientCylinderBetween(this.rayRefracted, pEntry, pExit);
            this.orientCylinderBetween(this.rayEmergent, pExit, pEnd);
            this.entryDot.position.copy(pEntry);
            this.exitDot.position.copy(pExit);
            this.photonSegments.push([pLaser, pEntry], [pEntry, pExit], [pExit, pEnd]);
        }

        this.normal1Line.visible = showGuides;
        this.normal2Line.visible = showGuides;
        this.extensionLine.visible = showGuides && showRay && this.state.angleI > 0;
        this.shiftLine.visible = showGuides && showRay && this.state.angleI > 0;

        if (showGuides) {
            this.normal1Line.geometry.dispose();
            this.normal1Line.geometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(entryX, rayY, entryZ - 1.05),
                new THREE.Vector3(entryX, rayY, entryZ + 1.05)
            ]);
            this.normal1Line.computeLineDistances();

            this.normal2Line.geometry.dispose();
            this.normal2Line.geometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(pExit.x, rayY, pExit.z - 0.9),
                new THREE.Vector3(pExit.x, rayY, pExit.z + 1.1)
            ]);
            this.normal2Line.computeLineDistances();

            if (showRay && this.state.angleI > 0) {
                const extLen = tWorld / Math.max(0.08, Math.cos(iRad)) + emLen;
                const pExtEnd = new THREE.Vector3(
                    entryX + Math.sin(iRad) * extLen,
                    rayY,
                    entryZ + Math.cos(iRad) * extLen
                );
                this.extensionLine.geometry.dispose();
                this.extensionLine.geometry = new THREE.BufferGeometry().setFromPoints([pEntry, pExtEnd]);
                this.extensionLine.computeLineDistances();

                const proj = new THREE.Vector3(
                    pExit.x + Math.sin(iRad) * (emLen * 0.6),
                    rayY,
                    pExit.z + Math.cos(iRad) * (emLen * 0.6)
                );
                const shiftWorld = this.state.lateralShiftCm * this.cmToWorld;
                const perp = new THREE.Vector3(
                    proj.x + Math.cos(iRad) * shiftWorld,
                    rayY,
                    proj.z - Math.sin(iRad) * shiftWorld
                );
                              this.shiftLine.geometry.dispose();
                this.shiftLine.geometry = new THREE.BufferGeometry().setFromPoints([proj, perp]);
            }
        }
        this.updateOverlays3D();
    }

    update(delta = 0.016) {

        if (!this.photonMeshes || this.photonMeshes.length === 0) return;

        if (!this.state.rayOn || this.photonSegments.length === 0) {
            this.photonMeshes.forEach((m) => { m.visible = false; });
            return;
        }

        const dt = Math.min(0.05, Math.max(0.001, Number(delta) || 0.016));
        this.photonPhase = (this.photonPhase + dt * 1.15) % 1;

        let idx = 0;
        for (let s = 0; s < this.photonSegments.length; s++) {
            const [start, end] = this.photonSegments[s];
            for (let k = 0; k < 2; k++) {
                const mesh = this.photonMeshes[idx++];
                if (!mesh) break;
                const t = (this.photonPhase + k * 0.5) % 1;
                mesh.visible = true;
                mesh.position.lerpVectors(start, end, t);
            }
        }
        for (; idx < this.photonMeshes.length; idx++) {
            this.photonMeshes[idx].visible = false;
        }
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
        ctx.fillText(isUr ? "ٹیلی میٹری • انعطاف (3D)" : "TELEMETRY • 3D OPTICS", x + 12, y + 18);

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

       dispose() {
        if (this.themeObserver) {
            this.themeObserver.disconnect();
            this.themeObserver = null;
        }
        this.clearOverlays3D();
        if (this.rootGroup) {

            this.rootGroup.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) {
                    if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
                    else obj.material.dispose();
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
