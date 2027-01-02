export const metadata = {
    id: "exp_10_lenses",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Lenses",
    title: "Lenses",
    titleUrdu: "عدسے",
    mode: "3d",
    description:
        "Explore 3D image formation by Convex and Concave lenses on an optical bench. Verify the thin lens formula (1/f = 1/v - 1/u), calculate magnification (m = v/u), and compute lens power (P = 1/f).",
    descriptionUrdu:
        "بصری بینچ پر محدب اور مقعر عدسوں کے ذریعے بننے والی 3D شبیہوں کا مطالعہ کریں۔ عدسے کے ضابطے (1/f = 1/v - 1/u)، تکبیر (m = v/u) اور عدسے کی طاقت (P = 1/f) کی تصدیق کریں۔",
    apparatusList: [
        {
            name: "Convex Lens (Converging)",
            nameUrdu: "محدب عدسہ (تقاربی)",
            desc: "Biconvex 3D glass lens thicker at the center; converges parallel rays to a real focus (f > 0).",
            descUrdu: "درمیان میں موٹا 3D شیشے کا عدسہ؛ متوازی شعاعوں کو حقیقی ماسکے (f > 0) پر مرکوز کرتا ہے۔"
        },
        {
            name: "Concave Lens (Diverging)",
            nameUrdu: "مقعر عدسہ (تباعدی)",
            desc: "Diverging 3D glass lens thicker at the edges; spreads rays outward from a virtual focus (f < 0).",
            descUrdu: "کناروں پر موٹا 3D شیشے کا عدسہ؛ شعاعوں کو مجازی ماسکے (f < 0) سے منتشر کرتا ہے۔"
        },
        {
            name: "Illuminated Object",
            nameUrdu: "روشن جسم",
            desc: "Upright luminous 3D arrow placed along the principal axis at object distance u.",
            descUrdu: "محور اصلی پر فاصلہ u پر رکھا ہوا سیدھا روشن 3D تیر۔"
        },
        {
            name: "Optical Bench",
            nameUrdu: "بصری بینچ",
            desc: "Calibrated 3D rail measuring object and image distances from the optical center (O).",
            descUrdu: "بصری مرکز (O) سے فاصلے ناپنے والی 3D پٹری۔"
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

        this.THREE = null;
        this.scene = null;
        this.camera = null;
        this.rootGroup = null;
        this.themeObserver = null;

        // 3D apparatus references
        this.benchMesh = null;
        this.axisLine = null;
        this.convexLensMesh = null;
        this.concaveLensGroup = null;
        this.objectGroup = null;
        this.imageGroup = null;
        this.objectShaft = null;
        this.objectHead = null;
        this.imageShaft = null;
        this.imageHead = null;
        this.raysGroup = null;
        this.guidesGroup = null;

        // Animated 3D photon spheres
        this.photonPhase = 0;
        this.photonSegments = [];
        this.photonMeshes = [];

                  this.cmToWorld = 0.085;
        this.heightScale = 0.14;
        this.axisY = 1.48;

        this.lensStandGroup = null;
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
            this.updateGeometry3D();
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

        this.updateGeometry3D();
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
                    this.updateGeometry3D();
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
                    this.updateGeometry3D();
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
                headers: ["u (cm)", "f (cm)", "v (cm)", "m", "P (D)"],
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
        rimLight.position.set(-5, 3, -3);
        this.rootGroup.add(rimLight);

               // Minimal Bottom Lens Holder Stand (no side ring so lens curvature stays clearly visible)
        this.lensStandGroup = new THREE.Group();
        const standMat = new THREE.MeshStandardMaterial({
            color: 0x334155,
            roughness: 0.55,
            metalness: 0.35
        });

              const stemGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.36, 16);
        const stemMesh = new THREE.Mesh(stemGeo, standMat);
        stemMesh.position.set(0, this.axisY - 1.62, 0);
        stemMesh.userData = { name: "Lens Holder Stand" };

        const footGeo = new THREE.CylinderGeometry(0.38, 0.46, 0.09, 24);
        const footMesh = new THREE.Mesh(footGeo, standMat);
        footMesh.position.set(0, this.axisY - 1.82, 0);
        footMesh.userData = { name: "Lens Holder Stand" };

        this.benchMesh = footMesh;
        this.lensStandGroup.add(stemMesh, footMesh);
        this.rootGroup.add(this.lensStandGroup);



        // Principal Axis dashed line
        const axisGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-5.6, this.axisY, 0),
            new THREE.Vector3(5.6, this.axisY, 0)
        ]);
        const axisMat = new THREE.LineDashedMaterial({
            color: 0x94a3b8,
            dashSize: 0.14,
            gapSize: 0.08
        });
        this.axisLine = new THREE.Line(axisGeo, axisMat);
        this.axisLine.computeLineDistances();
        this.rootGroup.add(this.axisLine);

        // Shared translucent glass material
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.36,
            roughness: 0.12,
            metalness: 0.1,
            depthWrite: false
        });

            // 1. Convex Lens (tall aperture so max object height rays always hit inside lens)
        const convexGeo = new THREE.SphereGeometry(1.0, 28, 28);
        convexGeo.scale(0.18, 1.45, 1.05);
        this.convexLensMesh = new THREE.Mesh(convexGeo, glassMat);
        this.convexLensMesh.position.set(0, this.axisY, 0);
        this.convexLensMesh.userData = { name: "Convex Lens (Converging)" };
        this.rootGroup.add(this.convexLensMesh);

        // 2. Concave Lens (matching tall hourglass aperture)
        this.concaveLensGroup = new THREE.Group();
        const shape = new THREE.Shape();
        const hh = 1.45;
        const ew = 0.18;
        const waist = 0.05;

        shape.moveTo(-ew, -hh);
        shape.lineTo(ew, -hh);
        shape.quadraticCurveTo(waist, 0, ew, hh);
        shape.lineTo(-ew, hh);
        shape.quadraticCurveTo(-waist, 0, -ew, -hh);
        const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
            depth: 1.15,
            bevelEnabled: false
        });
        extrudeGeo.center();
        const concaveMesh = new THREE.Mesh(extrudeGeo, glassMat.clone());
        concaveMesh.userData = { name: "Concave Lens (Diverging)" };
        this.concaveLensGroup.add(concaveMesh);
        this.concaveLensGroup.position.set(0, this.axisY, 0);
        this.rootGroup.add(this.concaveLensGroup);

                // Object Arrow Group (thick high-contrast green)
        this.objectGroup = new THREE.Group();
        const objMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
        this.objectShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1, 14), objMat);
        this.objectHead = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.22, 16), objMat);
        this.objectShaft.userData = { name: "Illuminated Object" };
        this.objectHead.userData = { name: "Illuminated Object" };
        this.objectGroup.add(this.objectShaft, this.objectHead);
        this.rootGroup.add(this.objectGroup);

        // Image Arrow Group (bright magenta for Real, bright cyan for Virtual)
        this.imageGroup = new THREE.Group();
        const imgMat = new THREE.MeshBasicMaterial({
            color: 0xe879f9,
            transparent: true,
            opacity: 0.98
        });
        this.imageShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 14), imgMat);
        this.imageHead = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 16), imgMat);
        this.imageShaft.userData = { name: "Image" };
        this.imageHead.userData = { name: "Image" };
        this.imageGroup.add(this.imageShaft, this.imageHead);
        this.rootGroup.add(this.imageGroup);

        // Dynamic Groups for Rays & Focal Guides
        this.raysGroup = new THREE.Group();
        this.guidesGroup = new THREE.Group();
        this.rootGroup.add(this.raysGroup, this.guidesGroup);

        // Animated 3D photon spheres
        const photonGeo = new THREE.SphereGeometry(0.048, 10, 10);
        const photonMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.photonMeshes = [];
        for (let i = 0; i < 8; i++) {
            const p = new THREE.Mesh(photonGeo, photonMat);
            p.visible = false;
            this.rootGroup.add(p);
            this.photonMeshes.push(p);
        }

                  if (this.camera) {
            this.camera.position.set(0.0, 2.4, 9.0);
            this.camera.lookAt(0, this.axisY, 0);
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
        if (!this.benchMesh) return;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        this.benchMesh.material.color.setHex(isDark ? 0x334155 : 0x94a3b8);
        if (this.axisLine?.material) {
            this.axisLine.material.color.setHex(isDark ? 0x94a3b8 : 0x475569);
        }
        this.updateGeometry3D();
    }


    clearGroup(group) {
        if (!group) return;
        while (group.children.length > 0) {
            const child = group.children[0];
            group.remove(child);
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (child.material.map) child.material.map.dispose();
                child.material.dispose();
            }
        }
    }

    createTextSprite(text, colorHex, scaleY = 0.24) {
        if (!this.THREE) return null;
        const THREE = this.THREE;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const fontSize = 34;
        ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const w = ctx.measureText(text).width;
        canvas.width = Math.max(52, Math.ceil(w + 28));
        canvas.height = Math.ceil(fontSize + 20);

        ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.78)" : "rgba(255, 255, 255, 0.88)";
        ctx.strokeStyle = colorHex;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const r = 10;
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
        const mat = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthTest: false
        });
        const sp = new THREE.Sprite(mat);
        sp.scale.set(scaleY * (canvas.width / canvas.height), scaleY, 1);
        sp.renderOrder = 20;
        return sp;
    }

    addCylinderRay(start, end, colorHex, radius = 0.022) {
        if (!this.THREE || !this.raysGroup) return;
        const THREE = this.THREE;
        const dir = new THREE.Vector3().subVectors(end, start);
        const len = dir.length();
        if (len < 0.001) return;

        const geo = new THREE.CylinderGeometry(radius, radius, len, 10);
        const mat = new THREE.MeshBasicMaterial({ color: colorHex });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(start).addScaledVector(dir, 0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        this.raysGroup.add(mesh);
    }

    addDashedLine(start, end, colorHex) {
        if (!this.THREE || !this.raysGroup) return;
        const THREE = this.THREE;
        const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
        const mat = new THREE.LineDashedMaterial({
            color: colorHex,
            dashSize: 0.12,
            gapSize: 0.1,
            transparent: true,
            opacity: 0.7
        });
        const line = new THREE.Line(geo, mat);
        line.computeLineDistances();
        this.raysGroup.add(line);
    }

    setArrowTransform(group, shaft, head, x, hVal, isVirtual = false) {
        const absH = Math.max(0.18, Math.min(2.2, Math.abs(hVal)));
        const dir = hVal >= 0 ? 1 : -1;
        const headH = Math.min(0.2, absH * 0.35);
        const shaftH = Math.max(0.05, absH - headH);

        group.position.set(x, this.axisY, 0);
        shaft.scale.set(1, shaftH, 1);
        shaft.position.set(0, dir * (shaftH / 2), 0);

        head.scale.set(1, headH / 0.18, 1);
        head.rotation.z = dir > 0 ? 0 : Math.PI;
        head.position.set(0, dir * (shaftH + headH / 2), 0);

        if (shaft.material) {
            shaft.material.opacity = isVirtual ? 0.62 : 0.96;
        }
    }

    updateGeometry3D() {
        if (!this.convexLensMesh || !this.concaveLensGroup || !this.THREE) return;
        const THREE = this.THREE;
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";

                const isConvex = this.state.lensType === "convex";
        this.convexLensMesh.visible = isConvex;
        this.concaveLensGroup.visible = !isConvex;

        // Scale lens thickness dynamically with focal length (smaller f -> thicker, higher power)
        const fNorm = (25 - this.state.focalMagCm) / 15; // 0 at f=25 (thin), 1 at f=10 (thick)
        const thicknessScale = 0.68 + fNorm * 1.18;
        this.convexLensMesh.scale.set(thicknessScale, 1, 1);
        this.concaveLensGroup.scale.set(thicknessScale, 1, 1);

        const fWorld = this.state.focalMagCm * this.cmToWorld;
        const objX = this.state.uCm * this.cmToWorld;
        const objH = this.state.objectHeightCm * this.heightScale;
        const objTopY = this.axisY + objH;

        // Object arrow
        this.setArrowTransform(this.objectGroup, this.objectShaft, this.objectHead, objX, objH, false);

              // Image arrow (bright high-contrast Real Magenta / Virtual Cyan)
        const showImage = !this.state.isAtInfinity && Math.abs(this.state.vCm * this.cmToWorld) <= 6.2;
        this.imageGroup.visible = showImage;
        const imgX = this.state.isAtInfinity ? 8 : this.state.vCm * this.cmToWorld;
        const imgH = this.state.isAtInfinity ? 0 : this.state.imageHeightCm * this.heightScale;
        const imgTopY = this.axisY + imgH;

        if (showImage) {
            const imgColor = this.state.isVirtual ? 0x22d3ee : 0xe879f9;
            this.imageShaft.material.color.setHex(imgColor);
            this.imageHead.material.color.setHex(imgColor);
            this.imageShaft.userData = { name: this.state.isVirtual ? "Virtual Image" : "Real Image" };
            this.imageHead.userData = { name: this.state.isVirtual ? "Virtual Image" : "Real Image" };
            this.setArrowTransform(this.imageGroup, this.imageShaft, this.imageHead, imgX, imgH, this.state.isVirtual);
        }

        // Focal Guides (math points only: 2F₁, F₁, O, F₂, 2F₂)
        this.clearGroup(this.guidesGroup);
        this.axisLine.visible = Boolean(this.state.showGuides);
        if (this.state.showGuides) {
            const markColor = isDark ? "#38bdf8" : "#0284c7";
            const marks = [
                { x: -2 * fWorld, label: "2F₁" },
                { x: -fWorld, label: "F₁" },
                { x: 0, label: "O" },
                { x: fWorld, label: "F₂" },
                { x: 2 * fWorld, label: "2F₂" }
            ];
            const dotGeo = new THREE.SphereGeometry(0.055, 12, 12);
            const dotMat = new THREE.MeshBasicMaterial({ color: isDark ? 0x38bdf8 : 0x0284c7 });
            marks.forEach((m) => {
                if (Math.abs(m.x) > 5.2) return;
                const dot = new THREE.Mesh(dotGeo, dotMat.clone());
                dot.position.set(m.x, this.axisY, 0);
                this.guidesGroup.add(dot);

                const sp = this.createTextSprite(m.label, markColor, 0.22);
                if (sp) {
                    sp.position.set(m.x, this.axisY - 0.34, 0.08);
                    this.guidesGroup.add(sp);
                }
            });
        }

        // Principal Light Rays + Photon Segments
        this.clearGroup(this.raysGroup);
        this.photonSegments = [];
        if (!this.state.rayOn) return;

        const pObjTop = new THREE.Vector3(objX, objTopY, 0);
        const pLensHit = new THREE.Vector3(0, objTopY, 0);
        const pOrigin = new THREE.Vector3(0, this.axisY, 0);

        const ray1Color = 0xfb7185;
        const ray2Color = 0xfbbf24;

        // Ray 1: Object -> Lens parallel to axis
        this.addCylinderRay(pObjTop, pLensHit, ray1Color);
        this.photonSegments.push([pObjTop, pLensHit]);

        if (isConvex) {
            const slope = (this.axisY - objTopY) / fWorld;
            const endX = 5.4;
            const endY = objTopY + slope * endX;
            const pEnd1 = new THREE.Vector3(endX, Math.max(-1.8, Math.min(3.8, endY)), 0);
            this.addCylinderRay(pLensHit, pEnd1, ray1Color);
            this.photonSegments.push([pLensHit, pEnd1]);

            if (this.state.isVirtual && showImage) {
                this.addDashedLine(pLensHit, new THREE.Vector3(imgX, imgTopY, 0), ray1Color);
            }
        } else {
            const slope = (objTopY - this.axisY) / fWorld;
            const endX = 5.4;
            const endY = objTopY + slope * endX;
            const pEnd1 = new THREE.Vector3(endX, Math.max(-1.8, Math.min(3.8, endY)), 0);
            this.addCylinderRay(pLensHit, pEnd1, ray1Color);
            this.photonSegments.push([pLensHit, pEnd1]);
            this.addDashedLine(pLensHit, new THREE.Vector3(-fWorld, this.axisY, 0), ray1Color);
        }

              // Ray 2: Straight through optical center O
        const slopeO = (this.axisY - objTopY) / (0 - objX);
        const endOX = 5.4;
        const endOY = objTopY + slopeO * (endOX - objX);
        const pEndO = new THREE.Vector3(endOX, Math.max(-1.8, Math.min(3.8, endOY)), 0);
        this.addCylinderRay(pObjTop, pEndO, ray2Color);
        this.photonSegments.push([pObjTop, pOrigin], [pOrigin, pEndO]);

        // Highlight exact Real or Imaginary (Virtual) Image Tip Intersection Point
        if (showImage) {
            const pImgTip = new THREE.Vector3(imgX, imgTopY, 0);
            const tipMarkerGeo = new THREE.SphereGeometry(0.085, 16, 16);
            const tipMarkerMat = new THREE.MeshBasicMaterial({
                color: this.state.isVirtual ? 0x22d3ee : 0xe879f9
            });
            const tipMarker = new THREE.Mesh(tipMarkerGeo, tipMarkerMat);
            tipMarker.position.copy(pImgTip);
            this.raysGroup.add(tipMarker);

            if (this.state.isVirtual) {
                this.addDashedLine(pObjTop, pImgTip, ray2Color);
                this.addDashedLine(pLensHit, pImgTip, ray1Color);

                // Extra visual ring at the virtual focus F₁ for concave / convex virtual case
                const vFocusGeo = new THREE.RingGeometry(0.08, 0.13, 24);
                const vFocusMat = new THREE.MeshBasicMaterial({
                    color: 0xfacc15,
                    side: THREE.DoubleSide
                });
                const vFocusRing = new THREE.Mesh(vFocusGeo, vFocusMat);
                vFocusRing.position.set(-fWorld, this.axisY, 0.02);
                this.raysGroup.add(vFocusRing);
            }
        }
    }

    update(delta = 0.016) {
        if (!this.photonMeshes || this.photonMeshes.length === 0) return;
        if (!this.state.rayOn || this.photonSegments.length === 0) {
            this.photonMeshes.forEach((m) => { m.visible = false; });
            return;
        }

        const dt = Math.min(0.05, Math.max(0.001, Number(delta) || 0.016));
        this.photonPhase = (this.photonPhase + dt * 0.85) % 1;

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
        ctx.fillText(isUr ? "ٹیلی میٹری • عدسے (3D)" : "TELEMETRY • 3D LENSES", x + 12, y + 18);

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

    dispose() {
        if (this.themeObserver) {
            this.themeObserver.disconnect();
            this.themeObserver = null;
        }
        this.clearGroup(this.raysGroup);
        this.clearGroup(this.guidesGroup);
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
