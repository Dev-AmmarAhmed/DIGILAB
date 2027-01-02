/**
 * DIGILAB Centralized Subject Registry & Custom Dropdown Helper
 * Single source of truth for Class 1-12 subject lists and matching logic.
 */

export const SUBJECTS_BY_CLASS_GROUP = {
    primaryAndMiddle: [
        "Maths",
        "Science"
    ],
    secondary: [
        "Science 1",
        "Science 2",
        "Maths 1",
        "Maths 2",
        "History",
        "Geography",
        "Urdu",
        "English",
        "Marathi",
        "Hindi"
    ],
    higherSecondary: [
        "Physics",
        "Chemistry",
        "Maths",
        "Biology"
    ]
};

/**
 * Returns the exact subject list for a given class (1-12),
 * or a unique combined list when standard is "all".
 */
export function getSubjectsForClass(standard) {
    const raw = String(standard ?? "").trim().toLowerCase();
    if (raw === "all") {
        return getAllUniqueSubjects();
    }

    const num = Number(raw);
    if (num >= 1 && num <= 8) {
        return [...SUBJECTS_BY_CLASS_GROUP.primaryAndMiddle];
    }
    if (num === 9 || num === 10) {
        return [...SUBJECTS_BY_CLASS_GROUP.secondary];
    }
    if (num === 11 || num === 12) {
        return [...SUBJECTS_BY_CLASS_GROUP.higherSecondary];
    }

    return [...SUBJECTS_BY_CLASS_GROUP.secondary];
}

/**
 * Returns all unique subjects across Class 1-12 in display order.
 */
export function getAllUniqueSubjects() {
    const seen = new Set();
    const list = [];
    [
        ...SUBJECTS_BY_CLASS_GROUP.primaryAndMiddle,
        ...SUBJECTS_BY_CLASS_GROUP.secondary,
        ...SUBJECTS_BY_CLASS_GROUP.higherSecondary
    ].forEach((sub) => {
        const key = normalizeSubjectKey(sub);
        if (!seen.has(key)) {
            seen.add(key);
            list.push(sub);
        }
    });
    return list;
}

/**
 * Normalizes subject strings for reliable matching (e.g. "Science Part 1" -> "science1").
 */
export function normalizeSubjectKey(str) {
    if (!str) return "";
    return String(str)
        .toLowerCase()
        .replace(/part\s*/g, "")
        .replace(/mathematics/g, "maths")
        .replace(/general\s*science/g, "science")
        .replace(/[^a-z0-9]/g, "");
}

/**
 * Checks whether an experiment/quiz subject matches the selected filter value.
 */
export function isSubjectMatch(expSubject, targetSubjectId) {
    if (!targetSubjectId || targetSubjectId === "all") return true;
    const normExp = normalizeSubjectKey(expSubject);
    const normTarget = normalizeSubjectKey(targetSubjectId);
    if (normExp === normTarget) return true;
    if (normTarget === "science" && (normExp === "science" || normExp === "generalscience")) return true;
    if (normExp === "generalscience" && normTarget === "science") return true;
    return false;
}

/**
 * Dynamically rebuilds options inside a custom-select-wrapper dropdown
 * for the given class, preserving "All Subjects" when includeAll is true.
 */
export function populateCustomSubjectSelect(wrapperId, hiddenInputId, standard, options = {}) {
    const includeAll = options.includeAll !== false;
    const allLabel = options.allLabel || "All Subjects";
    const wrapper = typeof wrapperId === "string" ? document.getElementById(wrapperId) : wrapperId;
    const hiddenInput = typeof hiddenInputId === "string" ? document.getElementById(hiddenInputId) : hiddenInputId;
    if (!wrapper || !hiddenInput) return;

    const trigger = wrapper.querySelector(".custom-select-trigger");
    const optionsBox = wrapper.querySelector(".custom-select-options");
    if (!trigger || !optionsBox) return;

    const subjects = getSubjectsForClass(standard);
    const items = includeAll
        ? [{ value: "all", label: allLabel }, ...subjects.map((s) => ({ value: s, label: s }))]
        : subjects.map((s) => ({ value: s, label: s }));

    const currentVal = hiddenInput.value;
    const validMatch = items.find((i) => i.value === currentVal) || items[0];

    optionsBox.innerHTML = "";
    items.forEach((item) => {
        const opt = document.createElement("div");
        opt.className = `custom-option${item.value === validMatch.value ? " selected" : ""}`;
        opt.dataset.value = item.value;
        opt.textContent = item.label;

        opt.addEventListener("click", (e) => {
            e.stopPropagation();
            hiddenInput.value = item.value;
            trigger.dataset.value = item.value;
            const labelSpan = trigger.querySelector("span");
            if (labelSpan) labelSpan.textContent = item.label;
            else trigger.textContent = item.label;

            optionsBox.querySelectorAll(".custom-option").forEach((o) => o.classList.remove("selected"));
            opt.classList.add("selected");

            wrapper.classList.remove("open");
            optionsBox.classList.add("hidden");
            hiddenInput.dispatchEvent(new Event("change"));
        });

        optionsBox.appendChild(opt);
    });

    hiddenInput.value = validMatch.value;
    trigger.dataset.value = validMatch.value;
    const labelSpan = trigger.querySelector("span");
    if (labelSpan) labelSpan.textContent = validMatch.label;
    else trigger.textContent = validMatch.label;
}
