/**
 * DIGILAB Unified In-App Native UI Engine
 * Replaces browser default alert(), confirm(), <input type="date">, and <input type="time">
 * with theme-aware, accessible, Promise-based modals.
 */

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const SHORT_MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

function pad2(num) {
    return String(num).padStart(2, "0");
}

function getTodayISO() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a readable label (e.g. "20 Dec 2026").
 */
export function formatDisplayDate(isoDate) {
    if (!isoDate || typeof isoDate !== "string") return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day) || !SHORT_MONTHS[month]) {
        return isoDate;
    }
    return `${pad2(day)} ${SHORT_MONTHS[month]} ${year}`;
}

/**
 * Formats a 24-hour time string (HH:MM) into a 12-hour AM/PM label (e.g. "02:30 PM").
 */
export function formatDisplayTime(time24) {
    if (!time24 || typeof time24 !== "string") return "";
    const parts = time24.split(":");
    if (parts.length < 2) return time24;
    let hour = Number(parts[0]);
    const min = Number(parts[1]);
    if (Number.isNaN(hour) || Number.isNaN(min)) return time24;
    const period = hour >= 12 ? "PM" : "AM";
    hour = hour % 12;
    if (hour === 0) hour = 12;
    return `${pad2(hour)}:${pad2(min)} ${period}`;
}

/**
 * Updates a date trigger button's visible label and hidden input value.
 */
export function updateNativeDateTrigger(inputId, triggerId, isoValue, placeholder = "Select Date") {
    const hiddenInput = document.getElementById(inputId);
    const triggerBtn = document.getElementById(triggerId);
    if (hiddenInput) hiddenInput.value = isoValue || "";
    if (!triggerBtn) return;

    const textEl = triggerBtn.querySelector(".native-picker-text");
    if (!textEl) return;

    if (isoValue) {
        textEl.textContent = formatDisplayDate(isoValue);
        textEl.classList.remove("is-placeholder");
    } else {
        textEl.textContent = placeholder;
        textEl.classList.add("is-placeholder");
    }
}

/**
 * Updates a time trigger button's visible label and hidden input value.
 */
export function updateNativeTimeTrigger(inputId, triggerId, time24Value, placeholder = "Select Time") {
    const hiddenInput = document.getElementById(inputId);
    const triggerBtn = document.getElementById(triggerId);
    if (hiddenInput) hiddenInput.value = time24Value || "";
    if (!triggerBtn) return;

    const textEl = triggerBtn.querySelector(".native-picker-text");
    if (!textEl) return;

    if (time24Value) {
        textEl.textContent = formatDisplayTime(time24Value);
        textEl.classList.remove("is-placeholder");
    } else {
        textEl.textContent = placeholder;
        textEl.classList.add("is-placeholder");
    }
}

function getPopupIconSVG(type) {
    if (type === "success") {
        return `<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    }
    if (type === "warning" || type === "danger") {
        return `<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
}

/**
 * Displays a custom in-app alert dialog.
 * @param {string} title
 * @param {string} message
 * @param {"info"|"success"|"warning"|"danger"} [type="info"]
 * @returns {Promise<void>}
 */
export function showNativeAlert(title, message, type = "info") {
    const overlay = document.getElementById("modalNativePopup");
    const card = document.getElementById("nativePopupCard");
    const iconEl = document.getElementById("nativePopupIcon");
    const titleEl = document.getElementById("nativePopupTitle");
    const msgEl = document.getElementById("nativePopupMessage");
    const cancelBtn = document.getElementById("btnNativePopupCancel");
    const confirmBtn = document.getElementById("btnNativePopupConfirm");

    if (!overlay || !card || !titleEl || !msgEl || !confirmBtn) {
        return Promise.resolve();
    }

    card.classList.remove("is-success", "is-warning", "is-danger");
    if (type === "success") card.classList.add("is-success");
    if (type === "warning") card.classList.add("is-warning");
    if (type === "danger") card.classList.add("is-danger");

    if (iconEl) iconEl.innerHTML = getPopupIconSVG(type);
    titleEl.textContent = title || "Notice";
    msgEl.textContent = message || "";
    cancelBtn?.classList.add("hidden");
    confirmBtn.textContent = "OK";
    overlay.classList.remove("hidden");

    return new Promise((resolve) => {
        const cleanup = () => {
            overlay.classList.add("hidden");
            confirmBtn.removeEventListener("click", onConfirm);
            document.removeEventListener("keydown", onKeyDown);
            resolve();
        };

        const onConfirm = () => cleanup();
        const onKeyDown = (e) => {
            if (e.key === "Escape" || e.key === "Enter") cleanup();
        };

        confirmBtn.addEventListener("click", onConfirm);
        document.addEventListener("keydown", onKeyDown);
    });
}

/**
 * Displays a custom in-app confirmation dialog.
 * @param {string} title
 * @param {string} message
 * @param {{ confirmText?: string, cancelText?: string, type?: "info"|"success"|"warning"|"danger" }} [options]
 * @returns {Promise<boolean>}
 */
export function showNativeConfirm(title, message, options = {}) {
    const {
        confirmText = "Confirm",
        cancelText = "Cancel",
        type = "warning"
    } = options;

    const overlay = document.getElementById("modalNativePopup");
    const card = document.getElementById("nativePopupCard");
    const iconEl = document.getElementById("nativePopupIcon");
    const titleEl = document.getElementById("nativePopupTitle");
    const msgEl = document.getElementById("nativePopupMessage");
    const cancelBtn = document.getElementById("btnNativePopupCancel");
    const confirmBtn = document.getElementById("btnNativePopupConfirm");

    if (!overlay || !card || !titleEl || !msgEl || !cancelBtn || !confirmBtn) {
        return Promise.resolve(false);
    }

    card.classList.remove("is-success", "is-warning", "is-danger");
    if (type === "success") card.classList.add("is-success");
    if (type === "warning") card.classList.add("is-warning");
    if (type === "danger") card.classList.add("is-danger");

    if (iconEl) iconEl.innerHTML = getPopupIconSVG(type);
    titleEl.textContent = title || "Confirm Action";
    msgEl.textContent = message || "";
    cancelBtn.textContent = cancelText;
    cancelBtn.classList.remove("hidden");
    confirmBtn.textContent = confirmText;
    overlay.classList.remove("hidden");

    return new Promise((resolve) => {
        const cleanup = (result) => {
            overlay.classList.add("hidden");
            confirmBtn.removeEventListener("click", onConfirm);
            cancelBtn.removeEventListener("click", onCancel);
            document.removeEventListener("keydown", onKeyDown);
            resolve(result);
        };

        const onConfirm = () => cleanup(true);
        const onCancel = () => cleanup(false);
        const onKeyDown = (e) => {
            if (e.key === "Escape") cleanup(false);
        };

        confirmBtn.addEventListener("click", onConfirm);
        cancelBtn.addEventListener("click", onCancel);
        document.addEventListener("keydown", onKeyDown);
    });
}

/**
 * Opens the custom Calendar Date Picker modal.
 * Resolves to:
 *  - "YYYY-MM-DD" when a date is picked
 *  - "" when Clear is clicked
 *  - null when cancelled/dismissed
 */
export function openNativeDatePicker(options = {}) {
    const {
        value = "",
        minDate = "",
        allowClear = true
    } = options;

       const overlay = document.getElementById("modalNativeDatePicker");
    const monthLabel = document.getElementById("nativeDateMonthLabel");
    const yearToggleBtn = document.getElementById("btnDateYearToggle");
    const weekdaysRow = document.getElementById("nativeDateWeekdays");
    const daysGrid = document.getElementById("nativeDateDaysGrid");
    const yearsGrid = document.getElementById("nativeDateYearsGrid");
    const prevBtn = document.getElementById("btnDatePrevMonth");
    const nextBtn = document.getElementById("btnDateNextMonth");
    const clearBtn = document.getElementById("btnDateClear");
    const todayBtn = document.getElementById("btnDateToday");
    const cancelBtn = document.getElementById("btnDateCancel");

    if (!overlay || !monthLabel || !yearToggleBtn || !weekdaysRow || !daysGrid || !yearsGrid || !prevBtn || !nextBtn || !clearBtn || !todayBtn || !cancelBtn) {
        return Promise.resolve(null);
    }

    const todayISO = getTodayISO();
    const minYear = minDate && /^\d{4}-\d{2}-\d{2}$/.test(minDate) ? Number(minDate.slice(0, 4)) : null;
    const initialDateObj = value && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00`)
        : new Date();

    let viewYear = initialDateObj.getFullYear();
    let viewMonth = initialDateObj.getMonth();
    let mode = "days";
    let yearPageStart = viewYear - 4;

    clearBtn.classList.toggle("hidden", !allowClear);

    return new Promise((resolve) => {
        const cleanup = (result) => {
            overlay.classList.add("hidden");
            yearToggleBtn.removeEventListener("click", onToggleYearMode);
            prevBtn.removeEventListener("click", onPrev);
            nextBtn.removeEventListener("click", onNext);
            clearBtn.removeEventListener("click", onClear);
            todayBtn.removeEventListener("click", onToday);
            cancelBtn.removeEventListener("click", onCancel);
            overlay.removeEventListener("click", onOverlayClick);
            document.removeEventListener("keydown", onKeyDown);
            resolve(result);
        };

        const renderYears = () => {
            const pageEnd = yearPageStart + 11;
            monthLabel.textContent = "Year";
            yearToggleBtn.textContent = `${yearPageStart}–${pageEnd}`;
            yearToggleBtn.classList.add("is-active");
            weekdaysRow.classList.add("hidden");
            daysGrid.classList.add("hidden");
            yearsGrid.classList.remove("hidden");
            yearsGrid.innerHTML = "";

            for (let y = yearPageStart; y <= pageEnd; y++) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "native-cal-year-item";
                btn.textContent = String(y);

                if (y === viewYear) btn.classList.add("is-selected");
                if (minYear !== null && y < minYear) {
                    btn.disabled = true;
                } else {
                    btn.addEventListener("click", () => {
                        viewYear = y;
                        mode = "days";
                        renderCalendar();
                    });
                }

                yearsGrid.appendChild(btn);
            }
        };

        const renderCalendar = () => {
            monthLabel.textContent = MONTH_NAMES[viewMonth];
            yearToggleBtn.textContent = String(viewYear);
            yearToggleBtn.classList.remove("is-active");
            yearsGrid.classList.add("hidden");
            weekdaysRow.classList.remove("hidden");
            daysGrid.classList.remove("hidden");
            daysGrid.innerHTML = "";

            const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
            const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

            for (let i = 0; i < firstDayOfWeek; i++) {
                const spacer = document.createElement("div");
                spacer.className = "native-cal-day is-empty";
                daysGrid.appendChild(spacer);
            }

            for (let day = 1; day <= daysInMonth; day++) {
                const iso = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "native-cal-day";
                btn.textContent = String(day);

                if (iso === todayISO) btn.classList.add("is-today");
                if (iso === value) btn.classList.add("is-selected");
                if (minDate && iso < minDate) {
                    btn.disabled = true;
                } else {
                    btn.addEventListener("click", () => cleanup(iso));
                }

                daysGrid.appendChild(btn);
            }
        };

        const onToggleYearMode = () => {
            if (mode === "days") {
                mode = "years";
                yearPageStart = viewYear - 4;
                renderYears();
            } else {
                mode = "days";
                renderCalendar();
            }
        };

        const onPrev = () => {
            if (mode === "years") {
                yearPageStart -= 12;
                renderYears();
                return;
            }
            viewMonth -= 1;
            if (viewMonth < 0) {
                viewMonth = 11;
                viewYear -= 1;
            }
            renderCalendar();
        };

        const onNext = () => {
            if (mode === "years") {
                yearPageStart += 12;
                renderYears();
                return;
            }
            viewMonth += 1;
            if (viewMonth > 11) {
                viewMonth = 0;
                viewYear += 1;
            }
            renderCalendar();
        };

        const onClear = () => cleanup("");
        const onToday = () => {
            if (minDate && todayISO < minDate) return;
            cleanup(todayISO);
        };
        const onCancel = () => cleanup(null);
        const onOverlayClick = (e) => {
            if (e.target === overlay) cleanup(null);
        };
        const onKeyDown = (e) => {
            if (e.key === "Escape") cleanup(null);
        };

        yearToggleBtn.addEventListener("click", onToggleYearMode);
        prevBtn.addEventListener("click", onPrev);
        nextBtn.addEventListener("click", onNext);
        clearBtn.addEventListener("click", onClear);
        todayBtn.addEventListener("click", onToday);
        cancelBtn.addEventListener("click", onCancel);
        overlay.addEventListener("click", onOverlayClick);
        document.addEventListener("keydown", onKeyDown);

        renderCalendar();
        overlay.classList.remove("hidden");
    });

}

/**
 * Opens the custom Hour / Minute / AM-PM Time Picker modal.
 * Resolves to "HH:MM" (24-hour format) on Done, or null on Cancel.
 */
export function openNativeTimePicker(options = {}) {
    const { value = "12:00" } = options;

    const overlay = document.getElementById("modalNativeTimePicker");
    const previewEl = document.getElementById("nativeTimePreview");
    const hourValEl = document.getElementById("nativeTimeHourVal");
    const minValEl = document.getElementById("nativeTimeMinVal");
    const hourUpBtn = document.getElementById("btnTimeHourUp");
    const hourDownBtn = document.getElementById("btnTimeHourDown");
    const minUpBtn = document.getElementById("btnTimeMinUp");
    const minDownBtn = document.getElementById("btnTimeMinDown");
    const amBtn = document.getElementById("btnTimeAM");
    const pmBtn = document.getElementById("btnTimePM");
    const doneBtn = document.getElementById("btnTimeDone");
    const cancelBtn = document.getElementById("btnTimeCancel");
    const closeXBtn = document.getElementById("btnTimeCloseX");

    if (!overlay || !previewEl || !hourValEl || !minValEl || !doneBtn || !cancelBtn) {
        return Promise.resolve(null);
    }

    let initialH24 = 12;
    let initialMin = 0;
    if (value && /^\d{1,2}:\d{2}$/.test(value)) {
        const [h, m] = value.split(":").map(Number);
        if (!Number.isNaN(h) && !Number.isNaN(m)) {
            initialH24 = Math.max(0, Math.min(23, h));
            initialMin = Math.max(0, Math.min(59, m));
        }
    }

    let period = initialH24 >= 12 ? "PM" : "AM";
    let hour12 = initialH24 % 12;
    if (hour12 === 0) hour12 = 12;
    let minute = initialMin;

    const syncUI = () => {
        hourValEl.textContent = pad2(hour12);
        minValEl.textContent = pad2(minute);
        previewEl.textContent = `${pad2(hour12)}:${pad2(minute)} ${period}`;
        amBtn?.classList.toggle("active", period === "AM");
        pmBtn?.classList.toggle("active", period === "PM");
    };

    const to24Hour = () => {
        let h24 = hour12 % 12;
        if (period === "PM") h24 += 12;
        return `${pad2(h24)}:${pad2(minute)}`;
    };

    return new Promise((resolve) => {
        const cleanup = (result) => {
            overlay.classList.add("hidden");
            hourUpBtn?.removeEventListener("click", onHourUp);
            hourDownBtn?.removeEventListener("click", onHourDown);
            minUpBtn?.removeEventListener("click", onMinUp);
            minDownBtn?.removeEventListener("click", onMinDown);
            amBtn?.removeEventListener("click", onAM);
            pmBtn?.removeEventListener("click", onPM);
            doneBtn.removeEventListener("click", onDone);
            cancelBtn.removeEventListener("click", onCancel);
            closeXBtn?.removeEventListener("click", onCancel);
            overlay.removeEventListener("click", onOverlayClick);
            document.removeEventListener("keydown", onKeyDown);
            resolve(result);
        };

        const onHourUp = () => {
            hour12 = hour12 >= 12 ? 1 : hour12 + 1;
            syncUI();
        };
        const onHourDown = () => {
            hour12 = hour12 <= 1 ? 12 : hour12 - 1;
            syncUI();
        };
        const onMinUp = () => {
            minute = minute >= 59 ? 0 : minute + 1;
            syncUI();
        };
        const onMinDown = () => {
            minute = minute <= 0 ? 59 : minute - 1;
            syncUI();
        };
        const onAM = () => {
            period = "AM";
            syncUI();
        };
        const onPM = () => {
            period = "PM";
            syncUI();
        };
        const onDone = () => cleanup(to24Hour());
        const onCancel = () => cleanup(null);
        const onOverlayClick = (e) => {
            if (e.target === overlay) cleanup(null);
        };
        const onKeyDown = (e) => {
            if (e.key === "Escape") cleanup(null);
        };

        hourUpBtn?.addEventListener("click", onHourUp);
        hourDownBtn?.addEventListener("click", onHourDown);
        minUpBtn?.addEventListener("click", onMinUp);
        minDownBtn?.addEventListener("click", onMinDown);
        amBtn?.addEventListener("click", onAM);
        pmBtn?.addEventListener("click", onPM);
        doneBtn.addEventListener("click", onDone);
        cancelBtn.addEventListener("click", onCancel);
        closeXBtn?.addEventListener("click", onCancel);
        overlay.addEventListener("click", onOverlayClick);
        document.addEventListener("keydown", onKeyDown);

        syncUI();
        overlay.classList.remove("hidden");
    });
}
