/**
 * DIGILAB Admin-Only IndexedDB Cache Manager
 * Database Name: digilabstore
 * Purpose: Stores session_logs locally for Admin delta sync to minimize Firestore reads
 * and protect Firebase Spark Plan quotas.
 */

const DB_NAME = "digilabstore";
const DB_VERSION = 1;
const STORE_LOGS = "session_logs";
const STORE_META = "sync_meta";
const LAST_SYNC_KEY = "session_logs_last_sync";

function openDigiLabDB() {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
            reject(new Error("IndexedDB is not supported in this browser."));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains(STORE_LOGS)) {
                const logsStore = db.createObjectStore(STORE_LOGS, { keyPath: "token" });
                logsStore.createIndex("uid", "uid", { unique: false });
                logsStore.createIndex("standard", "standard", { unique: false });
                logsStore.createIndex("lastSeenTimestamp", "lastSeenTimestamp", { unique: false });
            }

            if (!db.objectStoreNames.contains(STORE_META)) {
                db.createObjectStore(STORE_META, { keyPath: "key" });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("Failed to open digilabstore."));
    });
}

/**
 * Inserts or updates an array of session log records in digilabstore.
 */
export async function saveLogsToCache(logsArray) {
    if (!Array.isArray(logsArray) || logsArray.length === 0) return;

    const db = await openDigiLabDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_LOGS, "readwrite");
        const store = tx.objectStore(STORE_LOGS);

        logsArray.forEach((log) => {
            if (log && log.token) {
                store.put(log);
            }
        });

        tx.oncomplete = () => {
            db.close();
            resolve(true);
        };
        tx.onerror = () => {
            db.close();
            reject(tx.error || new Error("Failed to save logs to digilabstore."));
        };
    });
}

/**
 * Retrieves all cached session logs from digilabstore.
 */
export async function getAllLogsFromCache() {
    const db = await openDigiLabDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_LOGS, "readonly");
        const store = tx.objectStore(STORE_LOGS);
        const request = store.getAll();

        request.onsuccess = () => {
            db.close();
            resolve(Array.isArray(request.result) ? request.result : []);
        };
        request.onerror = () => {
            db.close();
            reject(request.error || new Error("Failed to read logs from digilabstore."));
        };
    });
}

/**
 * Reads the last successful delta sync timestamp (ms).
 */
export async function getLastLogsSyncTimestamp() {
    const db = await openDigiLabDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_META, "readonly");
        const store = tx.objectStore(STORE_META);
        const request = store.get(LAST_SYNC_KEY);

        request.onsuccess = () => {
            db.close();
            resolve(request.result ? Number(request.result.value) || 0 : 0);
        };
        request.onerror = () => {
            db.close();
            reject(request.error || new Error("Failed to read last sync timestamp."));
        };
    });
}

/**
 * Persists the latest delta sync timestamp (ms).
 */
export async function setLastLogsSyncTimestamp(timestampMs) {
    const db = await openDigiLabDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_META, "readwrite");
        const store = tx.objectStore(STORE_META);
        store.put({
            key: LAST_SYNC_KEY,
            value: Number(timestampMs) || 0
        });

        tx.oncomplete = () => {
            db.close();
            resolve(true);
        };
        tx.onerror = () => {
            db.close();
            reject(tx.error || new Error("Failed to save last sync timestamp."));
        };
    });
}

/**
 * Clears all admin cached logs and sync metadata (called safely on logout).
 */
export async function clearLogsCache() {
    const db = await openDigiLabDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction([STORE_LOGS, STORE_META], "readwrite");
        tx.objectStore(STORE_LOGS).clear();
        tx.objectStore(STORE_META).clear();

        tx.oncomplete = () => {
            db.close();
            resolve(true);
        };
        tx.onerror = () => {
            db.close();
            reject(tx.error || new Error("Failed to clear digilabstore."));
        };
    });
}
