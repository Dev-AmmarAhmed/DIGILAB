/**
 * DIGILAB Central Quiz Registry
 * Dynamically loads modular chapter/practical quiz files without touching core app logic.
 * Total question counts are automatically derived from each quiz's questions array.
 */

export const REGISTERED_QUIZZES = [
    // Class 10 • Science 1 • Chapter 6: Refraction of Light
    "./10/science-1/06-refraction-of-light.js",

    // Class 10 • Science 1 • Chapter 5: Heat (Hope's Apparatus)
    // "../quiz/10/science-1/05-heat.js",
];

let cachedQuizzes = null; let lastLoadErrors = [];  export function getQuizLoadErrors() {     return lastLoadErrors; }

/**
 * Validates a quiz module against the standard DIGILAB Quiz Contract.
 * Prevents broken or malformed quiz files from crashing the student runner.
 */
function normalizeQuizModule(mod, modulePath) {
    const raw = mod?.quiz || mod?.default;
    if (!raw || !raw.id || !Array.isArray(raw.questions) || raw.questions.length === 0) {
        console.warn(`[QuizRegistry] Skipped invalid quiz module: ${modulePath}`);
        return null;
    }

        const allowedDifficulties = new Set(["easy", "moderate", "hard"]);

    const sanitizedQuestions = raw.questions
        .filter((q) => q && q.question && Array.isArray(q.options) && q.options.length >= 2)
        .map((q, index) => {
            const rawDiff = String(q.difficulty || "moderate").trim().toLowerCase();
            const difficulty = allowedDifficulties.has(rawDiff) ? rawDiff : "moderate";

            return {
                id: q.id || `${raw.id}_q${index + 1}`,
                difficulty,
                question: String(q.question),
                questionUrdu: q.questionUrdu ? String(q.questionUrdu) : String(q.question),
                options: q.options.map((opt) => String(opt)),
                optionsUrdu: Array.isArray(q.optionsUrdu) && q.optionsUrdu.length === q.options.length
                    ? q.optionsUrdu.map((opt) => String(opt))
                    : q.options.map((opt) => String(opt)),
                correctIndex: Math.max(0, Math.min(q.options.length - 1, Number(q.correctIndex) || 0)),
                explanation: q.explanation ? String(q.explanation) : "",
                explanationUrdu: q.explanationUrdu ? String(q.explanationUrdu) : (q.explanation ? String(q.explanation) : ""),
            };
        });

    if (sanitizedQuestions.length === 0) {
        console.warn(`[QuizRegistry] Quiz has no valid questions: ${modulePath}`);
        return null;
    }

    const counts = { easy: 0, moderate: 0, hard: 0 };
    sanitizedQuestions.forEach((q) => {
        counts[q.difficulty] = (counts[q.difficulty] || 0) + 1;
    });

    return {
        id: String(raw.id),
        experimentId: raw.experimentId ? String(raw.experimentId) : null,
        class: Number(raw.class) || 10,
        standard: String(raw.standard || raw.class || "10"),
        subject: String(raw.subject || "Science 1"),
        chapter: String(raw.chapter || "General"),
        title: String(raw.title || "Untitled Quiz"),
        titleUrdu: raw.titleUrdu ? String(raw.titleUrdu) : String(raw.title || "Untitled Quiz"),
        passingPercent: Math.min(100, Math.max(1, Number(raw.passingPercent) || 60)),
        timeLimitSec: Math.max(0, Number(raw.timeLimitSec) || 0),
        totalQuestions: sanitizedQuestions.length,
               counts,
        questions: sanitizedQuestions,
        modulePath,
    };
}

/**
 * Loads all registered quizzes once and caches them in memory.
 */
export async function loadAllQuizzes(forceReload = false) {
if (cachedQuizzes && !forceReload) {
        return cachedQuizzes;
    }

    const loaded = [];
    lastLoadErrors = [];

    for (const path of REGISTERED_QUIZZES) {
        let resolvedUrl = path;
        try {
            resolvedUrl = new URL(path, import.meta.url).href;
            const mod = await import(resolvedUrl);
            const normalized = normalizeQuizModule(mod, resolvedUrl);
            if (normalized) {
                loaded.push(normalized);
            } else {
                lastLoadErrors.push(`Invalid quiz format at: ${path}`);
            }
        } catch (err) {
            console.error(`[QuizRegistry] Failed to load quiz at ${resolvedUrl}:`, err);
            lastLoadErrors.push(`${path} -> ${err?.message || String(err)}`);
        }
    }

    cachedQuizzes = loaded;
    return loaded;
}


/**
 * Returns quizzes filtered by student standard/class (and optionally subject).
 */
export async function getQuizzesForClass(standard, subject = null) {
    const all = await loadAllQuizzes();
    const targetStd = String(standard);
    return all.filter((q) => {
        const classMatch = String(q.standard) === targetStd || String(q.class) === targetStd;
        const subjectMatch = !subject || q.subject.toLowerCase() === String(subject).toLowerCase();
        return classMatch && subjectMatch;
    });
}

/**
 * Returns a single quiz by its unique ID.
 */
export async function getQuizById(quizId) {
    const all = await loadAllQuizzes();
    return all.find((q) => q.id === quizId) || null;
}

/**
 * Returns a quiz linked to a specific unified experiment metadata.id.
 */
export async function getQuizByExperimentId(experimentId) {
    const all = await loadAllQuizzes();
    return all.find((q) => q.experimentId === experimentId) || null;
}

/**
 * In-place Fisher-Yates shuffle on a shallow copy of the array.
 */
function shuffleQuestions(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = copy[i];
        copy[i] = copy[j];
        copy[j] = temp;
    }
    return copy;
}

/**
 * Builds a tailored quiz session object filtered by difficulty, language, and requested count.
 * Guarantees totalQuestions matches the actual sliced session length.
 */
export function buildQuizSession(quiz, options = {}) {
    if (!quiz || !Array.isArray(quiz.questions)) {
        return null;
    }

    const rawDifficulty = String(options.difficulty || "all").trim().toLowerCase();
    const difficulty = ["all", "easy", "moderate", "hard"].includes(rawDifficulty)
        ? rawDifficulty
        : "all";
    const language = options.language === "ur" ? "ur" : "en";
    const shouldShuffle = options.shuffle !== false;

    const pool = difficulty === "all"
        ? quiz.questions
        : quiz.questions.filter((q) => q.difficulty === difficulty);

    const ordered = shouldShuffle ? shuffleQuestions(pool) : pool.slice();
    const requestedCount = Number(options.count);
    const limit = Number.isFinite(requestedCount) && requestedCount > 0
        ? Math.min(ordered.length, Math.floor(requestedCount))
        : ordered.length;

    const selectedQuestions = ordered.slice(0, limit);

    return {
        ...quiz,
        selectedDifficulty: difficulty,
        selectedLanguage: language,
        totalQuestions: selectedQuestions.length,
                availablePoolCount: pool.length,
        questions: selectedQuestions,
    };
}

