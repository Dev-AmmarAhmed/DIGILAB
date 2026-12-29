/**
 * DIGILAB Master Controls Catalog (Classes 10, 11 & 12)
 * Reusable control schemas for experiments to bind and activate on demand.
 * Includes full 0-85 deg theta slider support for teacher demonstrations.
 */

function pickText(lang, en, ur) {
    return lang === "ur" ? ur : en;
}

function bindChange(handlers, id, fallbackType = "change") {
    const fn = handlers?.[id] || handlers?.onChange;
    if (typeof fn !== "function") return undefined;
    return (val) => fn(id, val, fallbackType);
}

function bindClick(handlers, id) {
    const fn = handlers?.[id] || handlers?.onClick || handlers?.onChange;
    if (typeof fn !== "function") return undefined;
    return () => fn(id, true, "click");
}

export const CONTROL_DEFINITIONS = {
    // Common Mechanics & Kinematics (Classes 10 - 12)
    thetaSlider85: (lang = "en", value = 10, handlers = {}) => ({
        id: "initialAngleDeg",
        type: "slider",
        label: pickText(lang, "Release Angle (θ)", "زاویہ (θ)"),
        labelUrdu: "زاویہ (θ)",
        min: 0,
        max: 85,
        step: 1,
        unit: "°",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "initialAngleDeg", "slider")
    }),
        lengthCmSlider: (lang = "en", value = 100, handlers = {}) => ({
        id: "lengthCm",
        type: "slider",
        label: pickText(lang, "Effective Length (L)", "مؤثر لمبائی (L)"),
        labelUrdu: "مؤثر لمبائی (L)",
        min: 20,
        max: 120,
        step: 5,
        unit: "cm",
        value: Math.min(120, Math.max(20, value)),
        defaultValue: Math.min(120, Math.max(20, value)),
        onChange: bindChange(handlers, "lengthCm", "slider")
    }),

    massGramsSlider: (lang = "en", value = 100, handlers = {}) => ({
        id: "massGrams",
        type: "slider",
        label: pickText(lang, "Mass (m)", "کمیت (m)"),
        labelUrdu: "کمیت (m)",
        min: 10,
        max: 1000,
        step: 10,
        unit: "g",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "massGrams", "slider")
    }),
    velocitySlider: (lang = "en", value = 15, handlers = {}) => ({
        id: "velocityMs",
        type: "slider",
        label: pickText(lang, "Initial Velocity (v₀)", "ابتدائی رفتار (v₀)"),
        labelUrdu: "ابتدائی رفتار (v₀)",
        min: 0,
        max: 60,
        step: 1,
        unit: "m/s",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "velocityMs", "slider")
    }),
    frictionSlider: (lang = "en", value = 0.25, handlers = {}) => ({
        id: "frictionCoeff",
        type: "slider",
        label: pickText(lang, "Coefficient of Friction (μ)", "رگڑ کا ضریب (μ)"),
        labelUrdu: "رگڑ کا ضریب (μ)",
        min: 0,
        max: 1,
        step: 0.05,
        unit: "",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "frictionCoeff", "slider")
    }),
    gravitySegmented: (lang = "en", value = "9.81", handlers = {}) => ({
        id: "gravity",
        type: "segmented",
        label: pickText(lang, "Gravity Environment", "کششِ ثقل کا ماحول"),
        labelUrdu: "کششِ ثقل کا ماحول",
        value: String(value),
        defaultValue: String(value),
        options: [
            { label: "Earth (9.81)", labelUrdu: "زمین (9.81)", value: "9.81" },
            { label: "Moon (1.62)", labelUrdu: "چاند (1.62)", value: "1.62" },
            { label: "Mars (3.71)", labelUrdu: "مریخ (3.71)", value: "3.71" }
        ],
        onChange: bindChange(handlers, "gravity", "segmented")
    }),

    // Electricity & Magnetism (Classes 10 & 12)
    voltageSlider: (lang = "en", value = 6, handlers = {}) => ({
        id: "voltageV",
        type: "slider",
        label: pickText(lang, "Supply Voltage (V)", "وولٹیج (V)"),
        labelUrdu: "وولٹیج (V)",
        min: 0,
        max: 24,
        step: 0.5,
        unit: "V",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "voltageV", "slider")
    }),
    resistanceSlider: (lang = "en", value = 10, handlers = {}) => ({
        id: "resistanceOhm",
        type: "slider",
        label: pickText(lang, "Resistance (R)", "مزاحمت (R)"),
        labelUrdu: "مزاحمت (R)",
        min: 1,
        max: 100,
        step: 1,
        unit: "Ω",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "resistanceOhm", "slider")
    }),
    capacitanceSlider: (lang = "en", value = 100, handlers = {}) => ({
        id: "capacitanceUf",
        type: "slider",
        label: pickText(lang, "Capacitance (C)", "گنجائش (C)"),
        labelUrdu: "گنجائش (C)",
        min: 10,
        max: 1000,
        step: 10,
        unit: "μF",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "capacitanceUf", "slider")
    }),
    inductanceSlider: (lang = "en", value = 50, handlers = {}) => ({
        id: "inductanceMh",
        type: "slider",
        label: pickText(lang, "Inductance (L)", "انڈکٹنس (L)"),
        labelUrdu: "انڈکٹنس (L)",
        min: 5,
        max: 500,
        step: 5,
        unit: "mH",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "inductanceMh", "slider")
    }),
    magneticFieldSlider: (lang = "en", value = 0.5, handlers = {}) => ({
        id: "magneticFieldT",
        type: "slider",
        label: pickText(lang, "Magnetic Field (B)", "مقناطیسی میدان (B)"),
        labelUrdu: "مقناطیسی میدان (B)",
        min: 0,
        max: 2.5,
        step: 0.05,
        unit: "T",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "magneticFieldT", "slider")
    }),
    frequencySlider: (lang = "en", value = 50, handlers = {}) => ({
        id: "frequencyHz",
        type: "slider",
        label: pickText(lang, "Frequency (f)", "تعدد (f)"),
        labelUrdu: "تعدد (f)",
        min: 1,
        max: 1000,
        step: 1,
        unit: "Hz",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "frequencyHz", "slider")
    }),
    circuitKeyToggle: (lang = "en", value = false, handlers = {}) => ({
        id: "circuitKey",
        type: "toggle",
        label: pickText(lang, "Circuit Key Switch", "سرکٹ سوئچ"),
        labelUrdu: "سرکٹ سوئچ",
        value: Boolean(value),
        defaultValue: Boolean(value),
        onChange: bindChange(handlers, "circuitKey", "toggle")
    }),

    // Optics & Waves (Classes 10 & 12)
    incidenceAngleSlider85: (lang = "en", value = 30, handlers = {}) => ({
        id: "incidenceAngleDeg",
        type: "slider",
        label: pickText(lang, "Angle of Incidence (θᵢ)", "زاویہ وقوع (θᵢ)"),
        labelUrdu: "زاویہ وقوع (θᵢ)",
        min: 0,
        max: 85,
        step: 1,
        unit: "°",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "incidenceAngleDeg", "slider")
    }),
    refractiveIndexSlider: (lang = "en", value = 1.5, handlers = {}) => ({
        id: "refractiveIndex",
        type: "slider",
        label: pickText(lang, "Refractive Index (n)", "انعطافی اشاریہ (n)"),
        labelUrdu: "انعطافی اشاریہ (n)",
        min: 1,
        max: 2.5,
        step: 0.02,
        unit: "",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "refractiveIndex", "slider")
    }),
    focalLengthSlider: (lang = "en", value = 15, handlers = {}) => ({
        id: "focalLengthCm",
        type: "slider",
        label: pickText(lang, "Focal Length (f)", "فوکل لمبائی (f)"),
        labelUrdu: "فوکل لمبائی (f)",
        min: -50,
        max: 50,
        step: 1,
        unit: "cm",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "focalLengthCm", "slider")
    }),
    wavelengthSlider: (lang = "en", value = 550, handlers = {}) => ({
        id: "wavelengthNm",
        type: "slider",
        label: pickText(lang, "Wavelength (λ)", "طولِ موج (λ)"),
        labelUrdu: "طولِ موج (λ)",
        min: 380,
        max: 750,
        step: 5,
        unit: "nm",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "wavelengthNm", "slider")
    }),

    // Chemistry & Thermodynamics (Classes 10, 11 & 12)
    temperatureSlider: (lang = "en", value = 298, handlers = {}) => ({
        id: "temperatureK",
        type: "slider",
        label: pickText(lang, "Temperature (T)", "درجہ حرارت (T)"),
        labelUrdu: "درجہ حرارت (T)",
        min: 200,
        max: 1000,
        step: 5,
        unit: "K",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "temperatureK", "slider")
    }),
    pressureSlider: (lang = "en", value = 1, handlers = {}) => ({
        id: "pressureAtm",
        type: "slider",
        label: pickText(lang, "Pressure (P)", "دباؤ (P)"),
        labelUrdu: "دباؤ (P)",
        min: 0.1,
        max: 10,
        step: 0.1,
        unit: "atm",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "pressureAtm", "slider")
    }),
    molaritySlider: (lang = "en", value = 0.1, handlers = {}) => ({
        id: "molarityM",
        type: "slider",
        label: pickText(lang, "Molarity (M)", "مولیرٹی (M)"),
        labelUrdu: "مولیرٹی (M)",
        min: 0.01,
        max: 2,
        step: 0.01,
        unit: "M",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "molarityM", "slider")
    }),
    volumeMlSlider: (lang = "en", value = 25, handlers = {}) => ({
        id: "volumeMl",
        type: "slider",
        label: pickText(lang, "Volume (V)", "حجم (V)"),
        labelUrdu: "حجم (V)",
        min: 0,
        max: 100,
        step: 0.5,
        unit: "mL",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "volumeMl", "slider")
    }),
    phSlider: (lang = "en", value = 7, handlers = {}) => ({
        id: "phValue",
        type: "slider",
        label: pickText(lang, "pH Level", "پی ایچ سطح"),
        labelUrdu: "پی ایچ سطح",
        min: 0,
        max: 14,
        step: 0.1,
        unit: "pH",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "phValue", "slider")
    }),
    burnerToggle: (lang = "en", value = false, handlers = {}) => ({
        id: "burnerFlame",
        type: "toggle",
        label: pickText(lang, "Bunsen Burner", "بنسن برنر"),
        labelUrdu: "بنسن برنر",
        value: Boolean(value),
        defaultValue: Boolean(value),
        onChange: bindChange(handlers, "burnerFlame", "toggle")
    }),

       // Biology & Lab Operations (Classes 1 - 12)
    magnificationSegmented: (lang = "en", value = "40x", handlers = {}) => ({
        id: "magnification",
        type: "segmented",
        label: pickText(lang, "Objective Magnification", "عدسہ تکبیر"),
        labelUrdu: "عدسہ تکبیر",
        value,
        defaultValue: value,
        options: [
            { label: "4x", labelUrdu: "4x", value: "4x" },
            { label: "10x", labelUrdu: "10x", value: "10x" },
            { label: "40x", labelUrdu: "40x", value: "40x" },
            { label: "100x", labelUrdu: "100x", value: "100x" }
        ],
        onChange: bindChange(handlers, "magnification", "segmented")
    }),
    focusSlider: (lang = "en", value = 50, handlers = {}) => ({
        id: "microscopeFocus",
        type: "slider",
        label: pickText(lang, "Fine Focus", "باریک فوکس"),
        labelUrdu: "باریک فوکس",
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
        value,
        defaultValue: value,
        onChange: bindChange(handlers, "microscopeFocus", "slider")
    }),
    swingToggle: (lang = "en", value = false, handlers = {}) => ({
        id: "toggleSwing",
        type: "toggle",
        label: pickText(lang, "Pendulum Motion", "پینڈولم کی حرکت"),
        labelUrdu: "پینڈولم کی حرکت",
        value: Boolean(value),
        defaultValue: Boolean(value),
        onChange: bindChange(handlers, "toggleSwing", "toggle")
    }),
    stopwatchToggle: (lang = "en", value = false, handlers = {}) => ({
        id: "toggleStopwatch",
        type: "toggle",
        label: pickText(lang, "Digital Stopwatch", "ڈیجیٹل اسٹاپ واچ"),
        labelUrdu: "ڈیجیٹل اسٹاپ واچ",
        value: Boolean(value),
        defaultValue: Boolean(value),
        onChange: bindChange(handlers, "toggleStopwatch", "toggle")
    }),
    recordReadingButton: (lang = "en", handlers = {}) => ({
        id: "recordReading",
        type: "button",
        label: pickText(lang, "Record Reading", "ریڈنگ محفوظ کریں"),
        labelUrdu: "ریڈنگ محفوظ کریں",
        variant: "accent",
        onClick: bindClick(handlers, "recordReading"),
        onChange: bindClick(handlers, "recordReading")
    }),
    readout: (id, labelEn, labelUr, value = "--") => ({
        id,
        type: "readout",
        label: pickText("en", labelEn, labelUr),
        labelUrdu: labelUr,
        value
    }),
    observationTable: (id, labelEn, labelUr, headers, getData) => ({
        id,
        type: "table",
        label: pickText("en", labelEn, labelUr),
        labelUrdu: labelUr,
        headers,
        getData
    })
};

export const CLASS_CONTROL_BUNDLES = {
    "1": [
        "lengthCmSlider",
        "thetaSlider85",
        "volumeMlSlider",
        "magnificationSegmented",
        "recordReadingButton"
    ],
    "2": [
        "lengthCmSlider",
        "thetaSlider85",
        "volumeMlSlider",
        "temperatureSlider",
        "recordReadingButton"
    ],
    "3": [
        "lengthCmSlider",
        "massGramsSlider",
        "thetaSlider85",
        "volumeMlSlider",
        "recordReadingButton"
    ],
    "4": [
        "lengthCmSlider",
        "massGramsSlider",
        "thetaSlider85",
        "temperatureSlider",
        "recordReadingButton"
    ],
    "5": [
        "lengthCmSlider",
        "massGramsSlider",
        "thetaSlider85",
        "gravitySegmented",
        "burnerToggle",
        "recordReadingButton"
    ],
    "6": [
        "lengthCmSlider",
        "massGramsSlider",
        "frictionSlider",
        "thetaSlider85",
        "volumeMlSlider",
        "magnificationSegmented",
        "recordReadingButton"
    ],
    "7": [
        "temperatureSlider",
        "pressureSlider",
        "phSlider",
        "incidenceAngleSlider85",
        "thetaSlider85",
        "burnerToggle",
        "recordReadingButton"
    ],
    "8": [
        "voltageSlider",
        "resistanceSlider",
        "circuitKeyToggle",
        "magneticFieldSlider",
        "thetaSlider85",
        "phSlider",
        "recordReadingButton"
    ],
    "9": [
        "massGramsSlider",
        "velocitySlider",
        "frictionSlider",
        "thetaSlider85",
        "gravitySegmented",
        "volumeMlSlider",
        "stopwatchToggle",
        "recordReadingButton"
    ],
    "10": [
        "lengthCmSlider",
        "thetaSlider85",
        "gravitySegmented",
        "voltageSlider",
        "resistanceSlider",
        "circuitKeyToggle",
        "incidenceAngleSlider85",
        "refractiveIndexSlider",
        "focalLengthSlider",
        "phSlider",
        "burnerToggle",
        "swingToggle",
        "stopwatchToggle",
        "recordReadingButton"
    ],
    "11": [
        "massGramsSlider",
        "velocitySlider",
        "frictionSlider",
        "thetaSlider85",
        "gravitySegmented",
        "temperatureSlider",
        "pressureSlider",
        "volumeMlSlider",
        "molaritySlider",
        "magnificationSegmented",
        "focusSlider",
        "recordReadingButton"
    ],
    "12": [
        "voltageSlider",
        "resistanceSlider",
        "capacitanceSlider",
        "inductanceSlider",
        "magneticFieldSlider",
        "frequencySlider",
        "circuitKeyToggle",
        "incidenceAngleSlider85",
        "refractiveIndexSlider",
        "wavelengthSlider",
        "molaritySlider",
        "phSlider",
        "magnificationSegmented",
        "recordReadingButton"
    ]
};

export const EXPERIMENT_CONTROL_KEYS = {
    pendulum: ["lengthCmSlider", "thetaSlider85", "gravitySegmented", "swingToggle", "stopwatchToggle", "recordReadingButton"],
    ohms_law: ["voltageSlider", "resistanceSlider", "circuitKeyToggle", "recordReadingButton"],
    refraction: ["incidenceAngleSlider85", "refractiveIndexSlider", "focalLengthSlider", "recordReadingButton"],
    ph_scale: ["phSlider", "volumeMlSlider", "molaritySlider", "recordReadingButton"],
    titration: ["molaritySlider", "volumeMlSlider", "phSlider", "recordReadingButton"],
    thermodynamics: ["temperatureSlider", "pressureSlider", "volumeMlSlider", "burnerToggle", "recordReadingButton"],
    rlc_circuit: ["voltageSlider", "resistanceSlider", "capacitanceSlider", "inductanceSlider", "frequencySlider", "circuitKeyToggle", "recordReadingButton"],
    electromagnetism: ["magneticFieldSlider", "voltageSlider", "circuitKeyToggle", "recordReadingButton"],
    optics_wave: ["wavelengthSlider", "incidenceAngleSlider85", "refractiveIndexSlider", "recordReadingButton"],
    microscopy: ["magnificationSegmented", "focusSlider", "recordReadingButton"],
    mechanics: ["massGramsSlider", "velocitySlider", "frictionSlider", "thetaSlider85", "gravitySegmented", "recordReadingButton"]
};

/**
 * Builds controls for a class (1 - 12) or a custom subset of control keys.
 * @param {string|number} standard
 * @param {{ lang?: string, keys?: string[], values?: Record<string, any>, handlers?: Record<string, Function>, extraControls?: any[] }} options
 */
export function buildClassControls(standard, options = {}) {
    const stdKey = String(standard || "10");
    const lang = options.lang || "en";
    const values = options.values || {};
    const handlers = options.handlers || {};
    const keys = Array.isArray(options.keys) && options.keys.length > 0
        ? options.keys
        : (CLASS_CONTROL_BUNDLES[stdKey] || CLASS_CONTROL_BUNDLES["10"]);

    const controls = keys
        .map((key) => {
            const factory = CONTROL_DEFINITIONS[key];
            if (typeof factory !== "function") return null;

            const valueMap = {
                lengthCmSlider: values.lengthCm ?? 100,
                thetaSlider85: values.initialAngleDeg ?? 10,
                massGramsSlider: values.massGrams ?? 100,
                velocitySlider: values.velocityMs ?? 15,
                frictionSlider: values.frictionCoeff ?? 0.25,
                gravitySegmented: values.gravity ?? "9.81",
                voltageSlider: values.voltageV ?? 6,
                resistanceSlider: values.resistanceOhm ?? 10,
                capacitanceSlider: values.capacitanceUf ?? 100,
                inductanceSlider: values.inductanceMh ?? 50,
                magneticFieldSlider: values.magneticFieldT ?? 0.5,
                frequencySlider: values.frequencyHz ?? 50,
                circuitKeyToggle: values.circuitKey ?? false,
                incidenceAngleSlider85: values.incidenceAngleDeg ?? 30,
                refractiveIndexSlider: values.refractiveIndex ?? 1.5,
                focalLengthSlider: values.focalLengthCm ?? 15,
                wavelengthSlider: values.wavelengthNm ?? 550,
                temperatureSlider: values.temperatureK ?? 298,
                pressureSlider: values.pressureAtm ?? 1,
                molaritySlider: values.molarityM ?? 0.1,
                volumeMlSlider: values.volumeMl ?? 25,
                phSlider: values.phValue ?? 7,
                burnerToggle: values.burnerFlame ?? false,
                magnificationSegmented: values.magnification ?? "40x",
                focusSlider: values.microscopeFocus ?? 50,
                swingToggle: values.toggleSwing ?? false,
                stopwatchToggle: values.toggleStopwatch ?? false
            };

            if (key === "recordReadingButton") {
                return factory(lang, handlers);
            }
            return factory(lang, valueMap[key], handlers);
        })
        .filter(Boolean);

    if (Array.isArray(options.extraControls) && options.extraControls.length > 0) {
        controls.push(...options.extraControls);
    }

    return controls;
}

/**
 * Helper for experiments to activate a specific preset bundle by experiment key.
 * @param {string|number} standard
 * @param {string} experimentKey
 * @param {{ lang?: string, values?: Record<string, any>, handlers?: Record<string, Function>, extraControls?: any[] }} options
 */
export function getExperimentControls(standard, experimentKey, options = {}) {
    const keys = EXPERIMENT_CONTROL_KEYS[experimentKey] || CLASS_CONTROL_BUNDLES[String(standard || "10")];
    return buildClassControls(standard, { ...options, keys });
}
