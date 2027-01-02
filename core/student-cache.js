/**
 * DIGILAB Student IndexedDB Cache Engine
 * Stores student quiz history locally in `digilab_student_cache` to protect
 * Firebase Spark Plan read quotas. Cleared automatically on logout.
 */

const DB_NAME = "digilab_student_cache";
const DB_VERSION = 1;
const STORE_HISTORY = "quiz_history";
const STORE_META = "cache_meta";

let dbInstancePromise = null;

function openStudentCacheDB() {
    if (typeof indexedDB === "undefined") {
        return Promise.reject(new Error("IndexedDB is not supported in this browser."));
    }

    if (dbInstancePromise) {
        return dbInstancePromise;
    }

    dbInstancePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains(STORE_HISTORY)) {
                const historyStore = db.createObjectStore(STORE_HISTORY, { keyPath: "entryId" });
                historyStore.createIndex("uid", "uid", { unique: false });
                historyStore.createIndex("quizId", "quizId", { unique: false });
                historyStore.createIndex("timestamp", "timestamp", { unique: false });
            }

            if (!db.objectStoreNames.contains(STORE_META)) {
                db.createObjectStore(STORE_META, { keyPath: "key" });
            }
        };

        request.onsuccess = (event) => {
            const db = event.target.result;
            db.onclose = () => {
                dbInstancePromise = null;
            };
            resolve(db);
        };

        request.onerror = () => {
            dbInstancePromise = null;
            reject(request.error || new Error("Failed to open student cache database."));
        };
    });

    return dbInstancePromise;
}

/**
 * Saves or updates a single quiz attempt entry in local IndexedDB cache.
 */
export async function saveStudentQuizHistory(entry) {
    if (!entry || !entry.uid || !entry.quizId) return null;

    const nowTs = Number(entry.timestamp) || Date.now();
    const record = {
        entryId: entry.entryId || `${entry.uid}_${entry.quizId}_${entry.attemptNumber || nowTs}`,
        uid: String(entry.uid),
        quizId: String(entry.quizId),
        quizTitle: String(entry.quizTitle || "Untitled Quiz"),
        subject: String(entry.subject || "General"),
        standard: String(entry.standard || "10"),
        attemptNumber: Math.max(1, Number(entry.attemptNumber) || 1),
        percentage: Math.max(0, Math.min(100, Number(entry.percentage) || 0)),
        correctCount: Math.max(0, Number(entry.correctCount) || 0),
        wrongCount: Math.max(0, Number(entry.wrongCount) || 0),
        totalQuestions: Math.max(0, Number(entry.totalQuestions) || 0),
        submittedToAdmin: Boolean(entry.submittedToAdmin),
        language: entry.language === "ur" ? "ur" : "en",
        difficulty: String(entry.difficulty || "all"),
        timestamp: nowTs
    };

    try {
        const db = await openStudentCacheDB();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_HISTORY, "readwrite");
            tx.objectStore(STORE_HISTORY).put(record);
            tx.oncomplete = () => resolve(record);
            tx.onerror = () => reject(tx.error || new Error("Failed to write quiz history."));
        });
    } catch (err) {
        console.warn("[StudentCache] saveStudentQuizHistory warning:", err.message);
        return null;
    }
}

/**
 * Bulk-inserts multiple quiz history records (used during one-time cloud hydration).
 */
export async function saveStudentQuizHistoryBulk(entries = []) {
    if (!Array.isArray(entries) || entries.length === 0) return;

    try {
        const db = await openStudentCacheDB();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_HISTORY, "readwrite");
            const store = tx.objectStore(STORE_HISTORY);

            entries.forEach((entry) => {
                if (!entry || !entry.uid || !entry.quizId) return;
                const ts = Number(entry.timestamp) || Date.now();
                store.put({
                    entryId: entry.entryId || `${entry.uid}_${entry.quizId}_${entry.attemptNumber || ts}`,
                    uid: String(entry.uid),
                    quizId: String(entry.quizId),
                    quizTitle: String(entry.quizTitle || "Untitled Quiz"),
                    subject: String(entry.subject || "General"),
                    standard: String(entry.standard || "10"),
                    attemptNumber: Math.max(1, Number(entry.attemptNumber) || 1),
                    percentage: Math.max(0, Math.min(100, Number(entry.percentage) || 0)),
                    correctCount: Math.max(0, Number(entry.correctCount) || 0),
                    wrongCount: Math.max(0, Number(entry.wrongCount) || 0),
                    totalQuestions: Math.max(0, Number(entry.totalQuestions) || 0),
                    submittedToAdmin: Boolean(entry.submittedToAdmin),
                    language: entry.language === "ur" ? "ur" : "en",
                    difficulty: String(entry.difficulty || "all"),
                    timestamp: ts
                });
            });

            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error || new Error("Bulk history write failed."));
        });
    } catch (err) {
        console.warn("[StudentCache] saveStudentQuizHistoryBulk warning:", err.message);
    }
}

/**
 * Reads all cached quiz history entries for a specific student UID, newest first.
 */
export async function getStudentQuizHistory(uid) {
    if (!uid) return [];

    try {
        const db = await openStudentCacheDB();
        const rows = await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_HISTORY, "readonly");
            const index = tx.objectStore(STORE_HISTORY).index("uid");
            const req = index.getAll(String(uid));
            req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
            req.onerror = () => reject(req.error || new Error("Failed to read quiz history."));
        });

        rows.sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
        return rows;
    } catch (err) {
        console.warn("[StudentCache] getStudentQuizHistory warning:", err.message);
        return [];
    }
}

/**
 * Marks a specific local quiz history entry as submitted to Admin.
 */
export async function markQuizHistorySubmitted(entryId) {
    if (!entryId) return false;

    try {
        const db = await openStudentCacheDB();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_HISTORY, "readwrite");
            const store = tx.objectStore(STORE_HISTORY);
            const getReq = store.get(String(entryId));

            getReq.onsuccess = () => {
                const record = getReq.result;
                if (!record) {
                    resolve(false);
                    return;
                }
                record.submittedToAdmin = true;
                store.put(record);
            };

            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error || new Error("Failed to update submission remark."));
        });
    } catch (err) {
        console.warn("[StudentCache] markQuizHistorySubmitted warning:", err.message);
        return false;
    }
}

/**
 * Tracks whether one-time Firestore hydration has already run for a student UID.
 */
export async function getStudentHistorySynced(uid) {
    if (!uid) return false;

    try {
        const db = await openStudentCacheDB();
        return await new Promise((resolve) => {
            const tx = db.transaction(STORE_META, "readonly");
            const req = tx.objectStore(STORE_META).get(`synced_${uid}`);
            req.onsuccess = () => resolve(Boolean(req.result?.value));
            req.onerror = () => resolve(false);
        });
    } catch (err) {
        return false;
    }
}

export async function setStudentHistorySynced(uid, value = true) {
    if (!uid) return;

    try {
        const db = await openStudentCacheDB();
        await new Promise((resolve) => {
            const tx = db.transaction(STORE_META, "readwrite");
            tx.objectStore(STORE_META).put({
                key: `synced_${uid}`,
                value: Boolean(value),
                updatedAt: Date.now()
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        });
    } catch (err) {
        console.warn("[StudentCache] setStudentHistorySynced warning:", err.message);
    }
}

/**
 * Clears all cached student history & metadata on logout (shared device privacy).
 */
export async function clearStudentCache() {
    try {
        const db = await openStudentCacheDB();
        await new Promise((resolve, reject) => {
            const tx = db.transaction([STORE_HISTORY, STORE_META], "readwrite");
            tx.objectStore(STORE_HISTORY).clear();
            tx.objectStore(STORE_META).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error || new Error("Failed to clear student cache."));
        });
    } catch (err) {
        console.warn("[StudentCache] clearStudentCache warning:", err.message);
    }
}
