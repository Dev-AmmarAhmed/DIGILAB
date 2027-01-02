/**
 * DIGILAB Isolated Admin Controls Module
 * Security Rule: This module MUST only be dynamically imported inside app.js
 * AFTER verifying that the authenticated user is SUPER_ADMIN or has role === "admin".
 */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import {
    firebaseConfig,
    auth,
    db,
    rtdb,
    signOut,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    collection,
    getDocs,
    query,
    where,
    ref,
    get
} from "./firebase.js";

import { saveLogsToCache, getAllLogsFromCache, getLastLogsSyncTimestamp, setLastLogsSyncTimestamp, clearLogsCache } from "./logs-cache.js";
import { loadAllQuizzes, getQuizzesForClass, getQuizLoadErrors, buildQuizSession } from "../quiz/registry.js";
import { populateCustomSubjectSelect } from "./subjects.js";


// Secondary Auth Instance prevents Admin session from dropping while creating new users
const secondaryApp = getApps().find((a) => a.name === "SecondaryProvisioner")
    || initializeApp(firebaseConfig, "SecondaryProvisioner");
const secondaryAuth = getAuth(secondaryApp);

export class AdminControlsManager {
    constructor(appContext) {
        this.app = appContext;
        this.dom = appContext.dom;
        this.eventsBound = false;

        // Experiment controls state
        this.adminExpSearchQuery = "";
        this.adminExpSubjectFilter = "all";
        this.adminCachedClassControls = {};

        // Registration auto-password override flags
        this.teacherPasswordManuallyEdited = false;
        this.studentPasswordManuallyEdited = false;

                // Session logs & analytics cache state
        this.cachedLogs = [];
        this.groupedProfiles = [];
        this.selectedProfile = null;
        this.logsSearchQuery = "";
        this.logsClassFilter = "all";
        this.logsDateFilter = "";
        this.isSyncingLogs = false;
        this.liveRtdbSessions = {};

              // Users Directory & Profile Page state
        this.usersDirRole = "teacher";
        this.usersDirSearchQuery = "";
        this.usersDirCache = { teacher: [], student: [] };
        this.userQuizStatsCache = new Map();
        this.selectedDirUser = null;

             // Admin Quizzes Center state
        this.allQuizzesCache = [];
        this.activeQuizSubtab = "list";
        this.setupQuizTarget = null;
        this.activeQuizOptions = {
            language: "en",
            difficulty: "all",
            count: 10
        };
              this.activeQuiz = null;
        this.activeQuizIndex = 0;
        this.activeQuizAnswers = {};
        this.activeQuizSubmitted = false;

        // Admin Quiz Records state (Submitted Student Results)
        this.quizRecordsCache = [];
        this.quizRecordsFilter = "all";
        this.quizRecordsSearchQuery = "";
        this.quizRecordsLoadedOnce = false;
    }




       /**
     * Ensures Admin Home DOM references exist even if app.js initDOMElements() is missing them.
     */
    ensureHomeDomRefs() {
        const homeIds = [
            "btnAdminNavHome",
            "adminHomeSection",
            "homeCacheStatusBadge",
            "btnHomeSyncNow",
            "homeLoginsToday",
            "homeMinutesToday",
            "homeAvgToday",
            "homeMinutesWeek",
            "homeAvgWeek",
            "homeTopExpSubtitle",
            "adminWeeklyTopExpChart",
            "adminWeeklyTopExpList"
        ];
        homeIds.forEach((id) => {
            if (!this.dom[id]) {
                this.dom[id] = document.getElementById(id);
            }
        });
    }

    /**
     * Initializes Admin UI bindings and triggers initial data + delta log sync.
     */
     ensureQuizDomRefs() {
        const quizIds = [
            "btnAdminNavQuizzes",
                        "adminQuizzesSection",
            "adminQuizSubtabsBar",
            "adminQuizCountBadge",
                        "btnQuizSubtabList",
            "btnQuizSubtabConduct",
            "btnQuizSubtabRecords",
            "adminQuizListPane",
            "adminQuizConductPane",
            "adminQuizRecordsPane",
            "adminQuizListClassSelector",
            "adminQuizListSubjectSelector",
            "adminQuizListContainer",
            "adminQuizConductHeaderBar",
            "adminQuizConductClassBar",
            "adminQuizConductClassSelector",
            "btnAdminQuizBackToSubjects",
            "adminQuizConductSubjectsView",
            "adminQuizRunnerContainer",
            "adminQuizRecordsClassSelector",
                     "btnRefreshQuizRecords",
            "adminQuizRecordsSearchInput",
            "btnClearQuizRecordsSearch",
            "adminQuizRecordsFilterCards",
   "quizRecCountAll",
            "quizRecCountAbove90",
            "quizRecCountAbove60",
            "quizRecCountBelow60",
            "adminQuizRecordsListContainer"
        ];

        quizIds.forEach((id) => {
            if (!this.dom[id]) {
                this.dom[id] = document.getElementById(id);
            }
        });
    }

      init() {
        this.ensureHomeDomRefs();
        this.ensureQuizDomRefs();
        this.bindAdminEvents();

        const expClass = this.dom.adminClassSelector?.value || "10";
        populateCustomSubjectSelect("adminExpSubjectCustomSelect", "adminExpSubjectFilter", expClass, {
            includeAll: true,
            allLabel: "All Subjects"
        });
        this.adminExpSubjectFilter = this.dom.adminExpSubjectFilter?.value || "all";

        const quizClass = this.dom.adminQuizListClassSelector?.value || "10";
        populateCustomSubjectSelect("adminQuizListSubjectCustomSelect", "adminQuizListSubjectSelector", quizClass, {
            includeAll: true,
            allLabel: "All Subjects"
        });

        this.switchAdminSection("home", true);
        this.loadExperimentsForClass(expClass);
        this.initializeLogsCacheAndSync();
    }




    /**
     * Clears Admin-only IndexedDB cache when Admin signs out.
     */
        async cleanupOnLogout() {
        this.cachedLogs = [];
        this.groupedProfiles = [];
        this.selectedProfile = null;
             this.liveRtdbSessions = {};
        this.usersDirCache = { teacher: [], student: [] };
        this.userQuizStatsCache.clear();
        this.selectedDirUser = null;
   try {
            await clearLogsCache();
        } catch (err) {
            console.warn("Unable to clear digilabstore on logout:", err.message);
        }
    }



    bindAdminEvents() {
        if (this.eventsBound) return;
        this.eventsBound = true;

        // Admin Sidebar Drawer Navigation
        this.dom.adminHamburgerBtn?.addEventListener("click", () => {
            this.dom.adminNavDrawerOverlay?.classList.remove("hidden");
        });
        this.dom.btnCloseAdminDrawer?.addEventListener("click", () => {
            this.dom.adminNavDrawerOverlay?.classList.add("hidden");
        });
        this.dom.adminNavDrawerOverlay?.addEventListener("click", (e) => {
            if (e.target === this.dom.adminNavDrawerOverlay) {
                this.dom.adminNavDrawerOverlay.classList.add("hidden");
            }
        });

                this.dom.btnAdminNavHome?.addEventListener("click", () => {
            this.switchAdminSection("home");
            this.dom.adminNavDrawerOverlay?.classList.add("hidden");
        });

        this.dom.btnAdminNavUsers?.addEventListener("click", () => {
            this.switchAdminSection("users");
            this.dom.adminNavDrawerOverlay?.classList.add("hidden");
        });


        this.dom.btnAdminNavAccessLab?.addEventListener("click", () => {
            this.switchAdminSection("lab");
            this.dom.adminNavDrawerOverlay?.classList.add("hidden");
        });

                this.dom.btnAdminNavUsersDirectory?.addEventListener("click", () => {
            this.switchAdminSection("usersDir");
            this.dom.adminNavDrawerOverlay?.classList.add("hidden");
        });

        this.dom.btnAdminNavLogs?.addEventListener("click", () => {
            this.switchAdminSection("logs");
            this.dom.adminNavDrawerOverlay?.classList.add("hidden");
        });


        // Admin Management Tabs
        this.dom.adminTabs?.forEach((btn) => {
            btn.addEventListener("click", () => {
                const targetId = btn.dataset.tab;
                this.dom.adminTabs.forEach((b) => b.classList.remove("active"));
                this.dom.adminTabContents.forEach((c) => {
                    c.classList.remove("active");
                    c.classList.add("hidden");
                });
                btn.classList.add("active");
                const targetEl = document.getElementById(targetId);
                if (targetEl) {
                    targetEl.classList.remove("hidden");
                    targetEl.classList.add("active");
                }
            });
        });

               // Expanded Experiment Controls Toolbar
        this.dom.adminClassSelector?.addEventListener("change", () => {
            const cls = this.dom.adminClassSelector.value || "10";
            populateCustomSubjectSelect("adminExpSubjectCustomSelect", "adminExpSubjectFilter", cls, {
                includeAll: true,
                allLabel: "All Subjects"
            });
            this.adminExpSubjectFilter = this.dom.adminExpSubjectFilter?.value || "all";
            this.loadExperimentsForClass(cls);
        });


        this.dom.adminExamLockToggle?.addEventListener("change", async (e) => {
            const cls = this.dom.adminClassSelector?.value || "10";
            await this.toggleClassExamLock(cls, e.target.checked);
        });

        this.dom.adminExpSearchInput?.addEventListener("input", (e) => {
            this.adminExpSearchQuery = (e.target.value || "").trim().toLowerCase();
            this.renderFilteredAdminExperiments();
        });

        this.dom.adminExpSubjectFilter?.addEventListener("change", (e) => {
            this.adminExpSubjectFilter = e.target.value || "all";
            this.renderFilteredAdminExperiments();
        });

        this.dom.btnBulkUnlockAll?.addEventListener("click", () => {
            this.applyBulkExperimentMode(this.dom.adminClassSelector?.value || "10", "unlocked");
        });
        this.dom.btnBulkLockAll?.addEventListener("click", () => {
            this.applyBulkExperimentMode(this.dom.adminClassSelector?.value || "10", "locked");
        });
        this.dom.btnBulkHideAll?.addEventListener("click", () => {
            this.applyBulkExperimentMode(this.dom.adminClassSelector?.value || "10", "hidden");
        });

        // Direct Lab Explorer
        this.dom.adminLabClassSelector?.addEventListener("change", () => {
            this.showAdminLabSubjectsView();
        });
        this.dom.btnAdminBackToSubjects?.addEventListener("click", () => {
            this.showAdminLabSubjectsView();
        });

             // Users Directory: New Registration Dropdown & Modal Triggers
        this.dom.btnNewRegistration?.addEventListener("click", (e) => {
            e.stopPropagation();
            if (!this.dom.newRegistrationMenu) return;
            const willOpen = this.dom.newRegistrationMenu.classList.contains("hidden");
            this.dom.newRegistrationMenu.classList.toggle("hidden", !willOpen);
            this.dom.btnNewRegistration.setAttribute("aria-expanded", String(willOpen));
        });

        this.dom.btnRegOptionTeacher?.addEventListener("click", async (e) => {
            e.stopPropagation();
            this.dom.newRegistrationMenu?.classList.add("hidden");
            this.dom.btnNewRegistration?.setAttribute("aria-expanded", "false");
            this.teacherPasswordManuallyEdited = false;
            this.dom.formRegisterTeacher?.reset();
            this.dom.teacherRegError?.classList.add("hidden");
            this.dom.modalRegisterTeacher?.classList.remove("hidden");
            await this.prepareNextUserId("teacher", "teacherRegUserId", "DIGI-T");
        });

        this.dom.btnRegOptionStudent?.addEventListener("click", async (e) => {
            e.stopPropagation();
            this.dom.newRegistrationMenu?.classList.add("hidden");
            this.dom.btnNewRegistration?.setAttribute("aria-expanded", "false");
            this.studentPasswordManuallyEdited = false;
            this.dom.formRegisterStudent?.reset();
            this.dom.studentRegError?.classList.add("hidden");
            this.dom.modalRegisterStudent?.classList.remove("hidden");
            await this.prepareNextUserId("student", "studentRegUserId", "DIGI-S");
        });


        this.dom.teacherRegPassword?.addEventListener("input", () => {
            this.teacherPasswordManuallyEdited = true;
        });
        this.dom.studentRegPassword?.addEventListener("input", () => {
            this.studentPasswordManuallyEdited = true;
        });
        this.dom.teacherRegName?.addEventListener("input", () => this.syncAutoPassword("teacher"));
        this.dom.teacherRegPhone?.addEventListener("input", () => this.syncAutoPassword("teacher"));
        this.dom.studentRegName?.addEventListener("input", () => this.syncAutoPassword("student"));
        this.dom.studentRegPhone?.addEventListener("input", () => this.syncAutoPassword("student"));

        this.dom.formRegisterTeacher?.addEventListener("submit", async (e) => {
            e.preventDefault();
            await this.handleCreateTeacher();
        });

        this.dom.formRegisterStudent?.addEventListener("submit", async (e) => {
            e.preventDefault();
            await this.handleCreateStudent();
        });

        // Edit User Profile Modal
        this.dom.formEditUser?.addEventListener("submit", async (e) => {
            e.preventDefault();
            await this.handleSaveEditedUser();
        });

               // Admin Home & Session Logs Analytics Listeners
        this.dom.btnHomeSyncNow?.addEventListener("click", () => {
            this.syncSessionLogsDelta(true);
        });

        this.dom.btnSyncLogsNow?.addEventListener("click", () => {
            this.syncSessionLogsDelta(true);
        });


        this.dom.logsSearchInput?.addEventListener("input", (e) => {
            this.logsSearchQuery = (e.target.value || "").trim().toLowerCase();
            this.renderFilteredLogsProfiles();
        });

               this.dom.logsClassFilter?.addEventListener("change", (e) => {
            this.logsClassFilter = e.target.value || "all";
            this.renderFilteredLogsProfiles();
        });

        document.getElementById("btnLogsDateTrigger")?.addEventListener("click", async () => {
            if (!this.app.nativeUI) return;
            const picked = await this.app.nativeUI.openDatePicker({
                value: this.logsDateFilter || "",
                allowClear: true
            });
            if (picked === null) return;
            this.logsDateFilter = picked;
            this.app.nativeUI.updateDateTrigger("logsDateFilter", "btnLogsDateTrigger", picked, "Filter Date");
            this.renderFilteredLogsProfiles();
        });

        this.dom.btnClearLogsFilters?.addEventListener("click", () => {
            this.logsSearchQuery = "";
            this.logsClassFilter = "all";
            this.logsDateFilter = "";
            if (this.dom.logsSearchInput) this.dom.logsSearchInput.value = "";
            if (this.dom.logsClassFilter) this.dom.logsClassFilter.value = "all";

            const logsClassWrap = document.getElementById("logsClassCustomSelect");
            if (logsClassWrap) {
                const trigger = logsClassWrap.querySelector(".custom-select-trigger");
                const labelSpan = trigger?.querySelector("span");
                if (trigger) trigger.setAttribute("data-value", "all");
                if (labelSpan) labelSpan.textContent = "All Classes (1–12)";
                logsClassWrap.querySelectorAll(".custom-option").forEach((opt) => {
                    opt.classList.toggle("selected", opt.getAttribute("data-value") === "all");
                });
            }

            this.app.nativeUI?.updateDateTrigger("logsDateFilter", "btnLogsDateTrigger", "", "Filter Date");
            this.renderFilteredLogsProfiles();
        });

        this.dom.btnBackToLogsList?.addEventListener("click", () => {
            this.showLogsProfilesList();
        });

        this.dom.btnOpenSpecificDateModal?.addEventListener("click", () => {
            this.openSpecificDateModal();
        });

        document.getElementById("btnSpecificDateTrigger")?.addEventListener("click", async () => {
            if (!this.app.nativeUI) return;
            const currentVal = this.dom.specificDateInput?.value || "";
            const picked = await this.app.nativeUI.openDatePicker({
                value: currentVal,
                allowClear: true
            });
            if (picked === null) return;
            this.app.nativeUI.updateDateTrigger("specificDateInput", "btnSpecificDateTrigger", picked, "Choose Date");
            this.renderSpecificDateLogsTable(picked);
        });

               this.dom.btnShowAllStudentLogs?.addEventListener("click", () => {
            if (this.dom.specificDateInput) this.dom.specificDateInput.value = "";
            this.renderSpecificDateLogsTable("");
        });

        // Admin Quizzes Drawer & SubTabs Listeners
        this.dom.btnAdminNavQuizzes?.addEventListener("click", () => {
            this.switchAdminSection("quizzes");
            this.dom.adminNavDrawerOverlay?.classList.add("hidden");
        });

                    this.app.bindSlidingSubtabBar?.(
            this.dom.adminQuizSubtabsBar,
            (idx) => {
                const keys = ["list", "conduct", "records"];
                this.switchQuizSubtab(keys[idx] || "list");
            },
            {
                panes: [
                    this.dom.adminQuizListPane,
                    this.dom.adminQuizConductPane,
                    this.dom.adminQuizRecordsPane
                ]
            }
        );

        this.dom.adminQuizRecordsClassSelector?.addEventListener("change", () => {
            this.renderAdminQuizRecords();
        });

        this.dom.btnRefreshQuizRecords?.addEventListener("click", () => {
            this.loadAdminQuizRecords(true);
        });

            this.dom.adminQuizRecordsSearchInput?.addEventListener("input", (e) => {
            const val = e.target.value || "";
            this.quizRecordsSearchQuery = val.trim().toLowerCase();
            this.dom.btnClearQuizRecordsSearch?.classList.toggle("hidden", val.length === 0);
            this.renderAdminQuizRecords();
        });

        this.dom.btnClearQuizRecordsSearch?.addEventListener("click", () => {
            this.quizRecordsSearchQuery = "";
            if (this.dom.adminQuizRecordsSearchInput) {
                this.dom.adminQuizRecordsSearchInput.value = "";
            }
            this.dom.btnClearQuizRecordsSearch?.classList.add("hidden");
            this.renderAdminQuizRecords();
        });

        this.dom.adminQuizRecordsFilterCards?.querySelectorAll(".quiz-filter-card").forEach((card) => {
            card.addEventListener("click", () => {
                this.quizRecordsFilter = card.getAttribute("data-record-filter") || "all";
                this.dom.adminQuizRecordsFilterCards?.querySelectorAll(".quiz-filter-card").forEach((c) => {
                    c.classList.toggle("active", c === card);
                });
                this.renderAdminQuizRecords();
            });
        });



                this.dom.adminQuizListClassSelector?.addEventListener("change", () => {
            const cls = this.dom.adminQuizListClassSelector.value || "10";
            populateCustomSubjectSelect("adminQuizListSubjectCustomSelect", "adminQuizListSubjectSelector", cls, {
                includeAll: true,
                allLabel: "All Subjects"
            });
            this.renderAdminQuizList();
        });

        this.dom.adminQuizListSubjectSelector?.addEventListener("change", () => {
            this.renderAdminQuizList();
        });


        this.dom.adminQuizConductClassSelector?.addEventListener("change", () => {
            this.activeQuiz = null;
            this.renderAdminQuizConductSubjects();
        });

                this.dom.btnAdminQuizBackToSubjects?.addEventListener("click", () => {
            this.activeQuiz = null;
            this.dom.adminQuizRunnerContainer?.classList.add("hidden");
            this.dom.adminQuizConductSubjectsView?.classList.remove("hidden");
            this.dom.adminQuizConductClassBar?.classList.remove("hidden");
            this.dom.btnAdminQuizBackToSubjects?.classList.add("hidden");
            this.renderAdminQuizConductSubjects();
        });

        // Native Date & Time Picker Triggers inside Suspend Account Modal
        document.getElementById("btnSuspendDateTrigger")?.addEventListener("click", async () => {

          if (!this.app.nativeUI) return;
            const currentVal = this.dom.suspendUntilDate?.value || "";
            const picked = await this.app.nativeUI.openDatePicker({
                value: currentVal,
                minDate: this.toISODateKey(Date.now()),
                allowClear: false
            });
            if (picked === null) return;
            this.app.nativeUI.updateDateTrigger("suspendUntilDate", "btnSuspendDateTrigger", picked, "Select Date");
        });

        document.getElementById("btnSuspendTimeTrigger")?.addEventListener("click", async () => {
            if (!this.app.nativeUI) return;
            const currentVal = this.dom.suspendUntilTime?.value || "12:00";
            const picked = await this.app.nativeUI.openTimePicker({ value: currentVal });
            if (picked === null) return;
            this.app.nativeUI.updateTimeTrigger("suspendUntilTime", "btnSuspendTimeTrigger", picked, "Select Time");
        });


        // Users Directory & Profile Page Listeners
        this.dom.btnRefreshUsersDir?.addEventListener("click", () => {
            this.loadUsersDirectoryList(true);
        });

        this.dom.btnDirTabTeachers?.addEventListener("click", () => {
            this.switchUsersDirRole("teacher");
        });

        this.dom.btnDirTabStudents?.addEventListener("click", () => {
            this.switchUsersDirRole("student");
        });

        this.dom.usersDirSearchInput?.addEventListener("input", (e) => {
            const val = e.target.value || "";
            this.usersDirSearchQuery = val.trim().toLowerCase();
            this.dom.btnClearUsersDirSearch?.classList.toggle("hidden", val.length === 0);
            this.renderUsersDirectoryCards();
        });

        this.dom.btnClearUsersDirSearch?.addEventListener("click", () => {
            this.usersDirSearchQuery = "";
            if (this.dom.usersDirSearchInput) this.dom.usersDirSearchInput.value = "";
            this.dom.btnClearUsersDirSearch?.classList.add("hidden");
            this.renderUsersDirectoryCards();
        });

        this.dom.btnBackToUsersDirList?.addEventListener("click", () => {
            this.showUsersDirectoryList();
        });

            this.dom.btnEditSelectedProfile?.addEventListener("click", () => {
            if (!this.selectedDirUser) return;
            this.openEditUserModal(this.selectedDirUser.uid, this.selectedDirUser);
        });

        // Profile Actions Icon Button & Action Modal Buttons
        this.dom.btnOpenUserActionsModal?.addEventListener("click", () => {
            this.openUserActionsModal();
        });

        this.dom.btnActionBlockUser?.addEventListener("click", async () => {
            await this.handleToggleBlockSelectedUser();
        });

        this.dom.btnActionSuspendUser?.addEventListener("click", async () => {
            await this.handleSuspendActionClick();
        });

        this.dom.btnActionResetUser?.addEventListener("click", () => {
            if (!this.selectedDirUser) return;
            this.dom.modalUserActions?.classList.add("hidden");
            this.sendUserPasswordReset(this.selectedDirUser.email, this.selectedDirUser.name || "User");
        });

        this.dom.btnActionDeleteUser?.addEventListener("click", () => {
            if (!this.selectedDirUser) return;
            this.dom.modalUserActions?.classList.add("hidden");
            this.handleDeleteUserProfile(
                this.selectedDirUser.uid,
                this.selectedDirUser.role,
                this.selectedDirUser.name || "this user"
            );
        });

        this.dom.formSuspendUser?.addEventListener("submit", async (e) => {
            e.preventDefault();
            await this.handleConfirmSuspendUser();
        });
    }


    // ========================================================
    // ADMIN SECTION NAVIGATION
    // ========================================================

        switchAdminSection(section, fromPopState = false) {
        this.dom.adminHomeSection?.classList.add("hidden");
        this.dom.adminUsersManagementSection?.classList.add("hidden");
        this.dom.adminAccessLabSection?.classList.add("hidden");
        this.dom.adminUsersDirectorySection?.classList.add("hidden");
        this.dom.adminLogsSection?.classList.add("hidden");
        this.dom.adminQuizzesSection?.classList.add("hidden");

        this.dom.btnAdminNavHome?.classList.remove("active");
        this.dom.btnAdminNavUsers?.classList.remove("active");
        this.dom.btnAdminNavAccessLab?.classList.remove("active");
        this.dom.btnAdminNavUsersDirectory?.classList.remove("active");
        this.dom.btnAdminNavLogs?.classList.remove("active");
        this.dom.btnAdminNavQuizzes?.classList.remove("active");

        if (section === "lab") {
            this.dom.adminAccessLabSection?.classList.remove("hidden");
            this.dom.btnAdminNavAccessLab?.classList.add("active");
            this.showAdminLabSubjectsView(fromPopState);
        } else if (section === "usersDir") {
            this.dom.adminUsersDirectorySection?.classList.remove("hidden");
            this.dom.btnAdminNavUsersDirectory?.classList.add("active");
            this.showUsersDirectoryList();
            this.loadUsersDirectoryList(false);
        } else if (section === "logs") {
            this.dom.adminLogsSection?.classList.remove("hidden");
            this.dom.btnAdminNavLogs?.classList.add("active");
            this.showLogsProfilesList();
            this.renderFilteredLogsProfiles();
        } else if (section === "quizzes") {
            this.dom.adminQuizzesSection?.classList.remove("hidden");
            this.dom.btnAdminNavQuizzes?.classList.add("active");
            this.loadAndRenderAdminQuizzes();
        } else if (section === "users") {
            this.dom.adminUsersManagementSection?.classList.remove("hidden");
            this.dom.btnAdminNavUsers?.classList.add("active");
        } else {
            this.dom.adminHomeSection?.classList.remove("hidden");
            this.dom.btnAdminNavHome?.classList.add("active");
            this.renderAdminHomeAnalytics();
        }
    }

    // ========================================================
    // ADMIN QUIZZES CENTER (LIST & CONDUCT)
    // ========================================================

    escapeQuizHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

      switchQuizSubtab(subtab) {
        const nextTab = ["list", "conduct", "records"].includes(subtab) ? subtab : "list";
        this.activeQuizSubtab = nextTab;

        const tabIndex = nextTab === "conduct" ? 1 : (nextTab === "records" ? 2 : 0);
        this.dom.adminQuizSubtabsBar?.setAttribute("data-active-index", String(tabIndex));

        this.dom.btnQuizSubtabList?.classList.toggle("active", nextTab === "list");
        this.dom.btnQuizSubtabConduct?.classList.toggle("active", nextTab === "conduct");
        this.dom.btnQuizSubtabRecords?.classList.toggle("active", nextTab === "records");

        this.dom.btnQuizSubtabList?.setAttribute("aria-selected", String(nextTab === "list"));
        this.dom.btnQuizSubtabConduct?.setAttribute("aria-selected", String(nextTab === "conduct"));
        this.dom.btnQuizSubtabRecords?.setAttribute("aria-selected", String(nextTab === "records"));

        this.dom.adminQuizListPane?.classList.toggle("hidden", nextTab !== "list");
        this.dom.adminQuizConductPane?.classList.toggle("hidden", nextTab !== "conduct");
        this.dom.adminQuizRecordsPane?.classList.toggle("hidden", nextTab !== "records");

        if (nextTab === "conduct") {
            this.dom.adminQuizRunnerContainer?.classList.add("hidden");
            this.dom.adminQuizConductSubjectsView?.classList.remove("hidden");
            this.dom.adminQuizConductClassBar?.classList.remove("hidden");
            this.dom.btnAdminQuizBackToSubjects?.classList.add("hidden");
            this.renderAdminQuizConductSubjects();
        } else if (nextTab === "records") {
            this.loadAdminQuizRecords(false);
        } else {
            this.renderAdminQuizList();
        }
    }

    async loadAdminQuizRecords(forceRefresh = false) {
        const container = this.dom.adminQuizRecordsListContainer;
        if (!container) return;

        if (!forceRefresh && this.quizRecordsLoadedOnce) {
            this.renderAdminQuizRecords();
            return;
        }

        container.innerHTML = `<div class="admin-placeholder-box"><p>Loading submitted quiz records...</p></div>`;

        try {
            const snap = await getDocs(collection(db, "quiz_results"));
            const records = [];
            snap.forEach((docSnap) => {
                const d = docSnap.data();
                // Show ONLY records that were actually submitted to Admin
                if (typeof d.percentage === "number") {
                    records.push({ id: docSnap.id, ...d });
                }
            });
            records.sort((a, b) => Number(b.lastSubmittedAt || 0) - Number(a.lastSubmittedAt || 0));
            this.quizRecordsCache = records;
            this.quizRecordsLoadedOnce = true;
            this.renderAdminQuizRecords();
        } catch (err) {
            console.error("[AdminQuizRecords] Load error:", err);
            container.innerHTML = `<div class="admin-placeholder-box"><p style="color:var(--accent-red);">Failed to load quiz records: ${this.escapeQuizHtml(err.message)}</p></div>`;
        }
    }

    renderAdminQuizRecords() {
        const container = this.dom.adminQuizRecordsListContainer;
        if (!container) return;

        const selectedClass = this.dom.adminQuizRecordsClassSelector?.value || "all";
        const q = this.quizRecordsSearchQuery || "";

        // Base list filtered by Class & Search (drives the live counts on the 4 filter cards)
        const baseFiltered = this.quizRecordsCache.filter((rec) => {
            const classMatch = selectedClass === "all" || String(rec.standard) === String(selectedClass);
            if (!classMatch) return false;
            if (!q) return true;
            return (
                String(rec.name || "").toLowerCase().includes(q) ||
                String(rec.userId || "").toLowerCase().includes(q) ||
                String(rec.quizTitle || "").toLowerCase().includes(q) ||
                String(rec.subject || "").toLowerCase().includes(q)
            );
        });

        const countAll = baseFiltered.length;
        const countAbove90 = baseFiltered.filter((r) => Number(r.percentage) >= 90).length;
        const countAbove60 = baseFiltered.filter((r) => Number(r.percentage) >= 60).length;
        const countBelow60 = baseFiltered.filter((r) => Number(r.percentage) < 60).length;

        if (this.dom.quizRecCountAll) this.dom.quizRecCountAll.textContent = String(countAll);
        if (this.dom.quizRecCountAbove90) this.dom.quizRecCountAbove90.textContent = String(countAbove90);
        if (this.dom.quizRecCountAbove60) this.dom.quizRecCountAbove60.textContent = String(countAbove60);
        if (this.dom.quizRecCountBelow60) this.dom.quizRecCountBelow60.textContent = String(countBelow60);

        const activeFilter = this.quizRecordsFilter || "all";
        const finalRows = baseFiltered.filter((r) => {
            const pct = Number(r.percentage);
            if (activeFilter === "above90") return pct >= 90;
            if (activeFilter === "above60") return pct >= 60;
            if (activeFilter === "below60") return pct < 60;
            return true;
        });

        if (finalRows.length === 0) {
            container.innerHTML = `<div class="admin-placeholder-box"><p>No matching submitted quiz records found.</p></div>`;
            return;
        }

        container.innerHTML = finalRows.map((rec) => {
            const pct = Number(rec.percentage);
            const scoreClass = pct >= 90
                ? "quiz-score-high"
                : (pct >= 60 ? "quiz-score-mid" : "quiz-score-low");
            const dateStr = rec.lastSubmittedAt
                ? new Date(Number(rec.lastSubmittedAt)).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                : "-";

            return `
                <div class="quiz-record-card">
                    <div class="quiz-record-main">
                        <span class="quiz-list-title">${this.escapeQuizHtml(rec.name || "Student")} <small style="color:var(--text-muted);font-weight:600;">(${this.escapeQuizHtml(rec.userId || "-")})</small></span>
                        <span class="quiz-list-meta">Class ${this.escapeQuizHtml(rec.standard || "-")} • ${this.escapeQuizHtml(rec.quizTitle || "Quiz")}</span>
                        <span class="quiz-list-meta">Attempt #${rec.submittedAttemptNumber || rec.totalAttempts || 1} (Total: ${rec.totalAttempts || 1}) • Correct: ${rec.correctCount || 0} • Wrong: ${rec.wrongCount || 0} • ${dateStr}</span>
                    </div>
                    <div class="quiz-record-side">
                        <span class="quiz-score-pill ${scoreClass}">${pct}%</span>
                    </div>
                </div>
            `;
        }).join("");
    }


       async loadAndRenderAdminQuizzes() {
        this.ensureQuizDomRefs();
        try {
            this.allQuizzesCache = await loadAllQuizzes(true);
        } catch (err) {
            console.error("[AdminQuizzes] Failed to load registry:", err);
            this.allQuizzesCache = [];
            if (this.dom.adminQuizListContainer) {
                this.dom.adminQuizListContainer.innerHTML = `<div class="admin-placeholder-box"><p style="color:var(--accent-red);">Failed to load quiz registry: ${this.escapeQuizHtml(err.message)}</p></div>`;
            }
        }

        if (this.dom.adminQuizCountBadge) {
            const count = this.allQuizzesCache.length;
            this.dom.adminQuizCountBadge.textContent = `${count} ${count === 1 ? "Quiz" : "Quizzes"}`;
        }

        this.switchQuizSubtab(this.activeQuizSubtab || "list");
    }


    renderAdminQuizList() {
        const container = this.dom.adminQuizListContainer;
        if (!container) return;

             const selectedClass = this.dom.adminQuizListClassSelector?.value || "10";
        const selectedSubject = this.dom.adminQuizListSubjectSelector?.value || "all";
        const filtered = this.allQuizzesCache.filter((q) => {
            const classMatch = selectedClass === "all"
                || String(q.standard) === String(selectedClass)
                || String(q.class) === String(selectedClass);
            const subjectMatch = selectedSubject === "all"
                || this.app.isSubjectMatch(q.subject || "", selectedSubject);
            return classMatch && subjectMatch;
        });


                if (filtered.length === 0) {
            const loadErrors = getQuizLoadErrors();
            if (loadErrors.length > 0) {
                const errLines = loadErrors
                    .map((e) => `<div style="font-size:0.76rem;word-break:break-all;margin-top:6px;">${this.escapeQuizHtml(e)}</div>`)
                    .join("");
                container.innerHTML = `<div class="admin-placeholder-box" style="border-color:var(--accent-red);"><p style="color:var(--accent-red);font-weight:700;">Quiz failed to load:</p>${errLines}</div>`;
                return;
            }
            container.innerHTML = `<div class="admin-placeholder-box"><p>No quizzes registered for Class ${this.escapeQuizHtml(selectedClass)} yet.</p></div>`;
            return;
        }


        // Group quizzes by Subject
        const grouped = new Map();
        filtered.forEach((quiz) => {
            const subject = quiz.subject || "General";
            if (!grouped.has(subject)) grouped.set(subject, []);
            grouped.get(subject).push(quiz);
        });

        let html = "";
        grouped.forEach((quizzes, subject) => {
            html += `<div class="quiz-subject-group">`;
            html += `
                <div class="quiz-subject-header">
                    <h3>${this.escapeQuizHtml(subject)}</h3>
                    <span class="admin-count-pill">${quizzes.length} ${quizzes.length === 1 ? "Quiz" : "Quizzes"}</span>
                </div>
                <div class="quiz-list-items">
            `;

                       quizzes.forEach((quiz) => {
                const mins = quiz.timeLimitSec > 0 ? `${Math.round(quiz.timeLimitSec / 60)} min` : "No Limit";
                const c = quiz.counts || { easy: 0, moderate: 0, hard: 0 };
                html += `
                    <div class="quiz-list-row">
                        <div class="quiz-list-info">
                            <span class="quiz-list-title">${this.escapeQuizHtml(quiz.title)}</span>
                            <span class="quiz-list-meta">Class ${this.escapeQuizHtml(quiz.standard)} • ${this.escapeQuizHtml(quiz.chapter)} • ${quiz.totalQuestions} Qs (E:${c.easy} / M:${c.moderate} / H:${c.hard}) • Pass ${quiz.passingPercent}% • ${mins}</span>
                        </div>
                        <button type="button" class="btn-action btn-admin-preview-quiz" data-quiz-id="${this.escapeQuizHtml(quiz.id)}">
                            Take Test
                        </button>
                    </div>
                `;
            });

            html += `</div></div>`;
        });

        container.innerHTML = html;

        container.querySelectorAll(".btn-admin-preview-quiz").forEach((btn) => {
            btn.addEventListener("click", () => {
                const quizId = btn.getAttribute("data-quiz-id");
                const found = this.allQuizzesCache.find((q) => q.id === quizId);
                if (found) {
                    this.switchQuizSubtab("conduct");
                    this.openAdminQuizSetup(found);
                }
            });
        });

    }

    async renderAdminQuizConductSubjects() {
        const grid = this.dom.adminQuizConductSubjectsView;
        if (!grid) return;

        const std = this.dom.adminQuizConductClassSelector?.value || "10";
        let classQuizzes = [];
        try {
            classQuizzes = await getQuizzesForClass(std);
        } catch (err) {
            classQuizzes = this.allQuizzesCache.filter(
                (q) => String(q.standard) === String(std) || String(q.class) === String(std)
            );
        }

        if (classQuizzes.length === 0) {
            grid.innerHTML = `<div class="admin-placeholder-box" style="grid-column: 1 / -1;"><p>No quizzes available to conduct for Class ${this.escapeQuizHtml(std)}.</p></div>`;
            return;
        }

        // Group by subject so admin picks a subject card and starts the test
        const bySubject = new Map();
        classQuizzes.forEach((quiz) => {
            const sub = quiz.subject || "General";
            if (!bySubject.has(sub)) bySubject.set(sub, []);
            bySubject.get(sub).push(quiz);
        });

               let html = "";
        bySubject.forEach((quizzes, subject) => {
            const totalQs = quizzes.reduce((acc, q) => acc + q.totalQuestions, 0);
            const firstQuiz = quizzes[0];
            html += `
                <div class="experiment-card btn-conduct-subject-card" data-subject="${this.escapeQuizHtml(subject)}" style="cursor:pointer;">
                    <div>
                        <span class="experiment-card-badge badge-unlocked">CLASS ${this.escapeQuizHtml(std)} • ${quizzes.length} ${quizzes.length === 1 ? "TEST" : "TESTS"}</span>
                        <div class="experiment-card-title">${this.escapeQuizHtml(subject)}</div>
                        <div class="experiment-card-desc">${this.escapeQuizHtml(firstQuiz.title)} • ${totalQs} Total Questions</div>
                    </div>
                    <button type="button" class="btn-launch-exp btn-conduct-subject-start" data-subject="${this.escapeQuizHtml(subject)}">
                        Start Test
                    </button>
                </div>
            `;
        });

        grid.innerHTML = html;

               grid.querySelectorAll(".btn-conduct-subject-card").forEach((card) => {
            card.addEventListener("click", () => {
                const sub = card.getAttribute("data-subject");
                const matching = classQuizzes.filter((q) => (q.subject || "General") === sub);
                if (matching.length > 0) {
                    this.openAdminQuizSetup(matching[0]);
                }
            });
        });
    }

    openAdminQuizSetup(quizObj) {
        this.setupQuizTarget = quizObj;
        const c = quizObj.counts || { easy: 0, moderate: 0, hard: 0 };
        const defaultCount = Math.min(10, quizObj.totalQuestions);

        this.activeQuizOptions = {
            language: this.activeQuizOptions?.language || "en",
            difficulty: "all",
            count: defaultCount
        };

        this.dom.adminQuizConductSubjectsView?.classList.add("hidden");
        this.dom.adminQuizConductClassBar?.classList.add("hidden");
        this.dom.btnAdminQuizBackToSubjects?.classList.remove("hidden");
        this.dom.adminQuizRunnerContainer?.classList.remove("hidden");

        this.renderAdminQuizSetupView(c);
    }

    renderAdminQuizSetupView(countsOverride = null) {
        const container = this.dom.adminQuizRunnerContainer;
        const quiz = this.setupQuizTarget;
        if (!container || !quiz) return;

        const c = countsOverride || quiz.counts || { easy: 0, moderate: 0, hard: 0 };
        const opts = this.activeQuizOptions;
        const availableForDiff = opts.difficulty === "all"
            ? quiz.totalQuestions
            : (c[opts.difficulty] || 0);

        const countPresets = [10, 20, 30, 50, 100];
        if (opts.count !== "all" && opts.count > availableForDiff) {
            opts.count = availableForDiff;
        }

        const diffButtonsHtml = [
            { id: "all", label: `All (${quiz.totalQuestions})`, count: quiz.totalQuestions },
            { id: "easy", label: `Easy (${c.easy})`, count: c.easy },
            { id: "moderate", label: `Moderate (${c.moderate})`, count: c.moderate },
            { id: "hard", label: `Hard (${c.hard})`, count: c.hard }
        ].map((item) => `
            <button type="button" class="quiz-pill-btn btn-setup-diff ${opts.difficulty === item.id ? "active" : ""}" data-diff="${item.id}" ${item.count === 0 ? "disabled" : ""}>
                ${item.label}
            </button>
        `).join("");

        const countButtonsHtml = countPresets.map((n) => `
            <button type="button" class="quiz-pill-btn btn-setup-count ${opts.count === n ? "active" : ""}" data-count="${n}" ${availableForDiff < n ? "disabled" : ""}>
                ${n}
            </button>
        `).join("") + `
            <button type="button" class="quiz-pill-btn btn-setup-count ${opts.count === "all" || opts.count === availableForDiff ? "active" : ""}" data-count="all" ${availableForDiff === 0 ? "disabled" : ""}>
                All (${availableForDiff})
            </button>
        `;

        container.innerHTML = `
            <div class="quiz-setup-card">
                <div class="quiz-setup-header">
                    <span class="experiment-card-badge badge-unlocked">CLASS ${this.escapeQuizHtml(quiz.standard)} • ${this.escapeQuizHtml(quiz.subject)}</span>
                    <h3>${this.escapeQuizHtml(opts.language === "ur" ? quiz.titleUrdu : quiz.title)}</h3>
                    <span class="quiz-list-meta">Total Pool: ${quiz.totalQuestions} Questions • Passing: ${quiz.passingPercent}%</span>
                </div>

                <div class="quiz-setup-group">
                    <span class="quiz-setup-label">Language</span>
                    <div class="quiz-setup-pills">
                        <button type="button" class="quiz-pill-btn btn-setup-lang ${opts.language === "en" ? "active" : ""}" data-lang="en">English</button>
                        <button type="button" class="quiz-pill-btn btn-setup-lang ${opts.language === "ur" ? "active" : ""}" data-lang="ur">اردو (Urdu)</button>
                    </div>
                </div>

                <div class="quiz-setup-group">
                    <span class="quiz-setup-label">Difficulty</span>
                    <div class="quiz-setup-pills">${diffButtonsHtml}</div>
                </div>

                <div class="quiz-setup-group">
                    <span class="quiz-setup-label">Number of Questions</span>
                    <div class="quiz-setup-pills">${countButtonsHtml}</div>
                </div>

                <div class="quiz-runner-actions" style="justify-content:flex-end;margin-top:4px;">
                    <button type="button" class="btn-action" id="btnStartConfiguredQuiz" ${availableForDiff === 0 ? "disabled" : ""}>
                        Start Test
                    </button>
                </div>
            </div>
        `;

        container.querySelectorAll(".btn-setup-lang").forEach((btn) => {
            btn.addEventListener("click", () => {
                this.activeQuizOptions.language = btn.getAttribute("data-lang") === "ur" ? "ur" : "en";
                this.renderAdminQuizSetupView(c);
            });
        });

        container.querySelectorAll(".btn-setup-diff").forEach((btn) => {
            btn.addEventListener("click", () => {
                this.activeQuizOptions.difficulty = btn.getAttribute("data-diff") || "all";
                this.renderAdminQuizSetupView(c);
            });
        });

        container.querySelectorAll(".btn-setup-count").forEach((btn) => {
            btn.addEventListener("click", () => {
                const raw = btn.getAttribute("data-count");
                this.activeQuizOptions.count = raw === "all" ? "all" : Number(raw);
                this.renderAdminQuizSetupView(c);
            });
        });

        container.querySelector("#btnStartConfiguredQuiz")?.addEventListener("click", () => {
            const desiredCount = this.activeQuizOptions.count === "all"
                ? availableForDiff
                : this.activeQuizOptions.count;
            const session = buildQuizSession(quiz, {
                language: this.activeQuizOptions.language,
                difficulty: this.activeQuizOptions.difficulty,
                count: desiredCount,
                shuffle: true
            });
            if (session && session.questions.length > 0) {
                this.startAdminQuizRunner(session);
            }
        });
    }

    startAdminQuizRunner(quizObj) {
        this.activeQuiz = quizObj;
        this.activeQuizIndex = 0;
        this.activeQuizAnswers = {};
        this.activeQuizSubmitted = false;

        this.dom.adminQuizConductSubjectsView?.classList.add("hidden");
        this.dom.adminQuizConductClassBar?.classList.add("hidden");
        this.dom.btnAdminQuizBackToSubjects?.classList.remove("hidden");
        this.dom.adminQuizRunnerContainer?.classList.remove("hidden");

        this.renderAdminQuizRunnerView();
    }

    renderAdminQuizRunnerView() {
        const container = this.dom.adminQuizRunnerContainer;
        const quiz = this.activeQuiz;
        if (!container || !quiz) return;

        const isUr = quiz.selectedLanguage === "ur";
        const dirAttr = isUr ? 'dir="rtl"' : 'dir="ltr"';
        const displayTitle = isUr ? (quiz.titleUrdu || quiz.title) : quiz.title;

        if (this.activeQuizSubmitted) {
            let correctCount = 0;
            quiz.questions.forEach((q) => {
                if (this.activeQuizAnswers[q.id] === q.correctIndex) {
                    correctCount++;
                }
            });
            const percent = Math.round((correctCount / quiz.totalQuestions) * 100);
            const passed = percent >= quiz.passingPercent;

            let reviewHtml = "";
            quiz.questions.forEach((q, idx) => {
                const chosen = this.activeQuizAnswers[q.id];
                const isRight = chosen === q.correctIndex;
                const qText = isUr ? (q.questionUrdu || q.question) : q.question;
                const optsList = isUr && Array.isArray(q.optionsUrdu) ? q.optionsUrdu : q.options;
                const chosenText = chosen !== undefined ? optsList[chosen] : (isUr ? "جواب نہیں دیا" : "Not Answered");
                const correctText = optsList[q.correctIndex];
                const expText = isUr ? (q.explanationUrdu || q.explanation) : q.explanation;

                reviewHtml += `
                    <div class="quiz-list-row" style="text-align:${isUr ? "right" : "left"};" ${dirAttr}>
                        <div class="quiz-list-info" style="width:100%;">
                            <span class="quiz-list-title">${idx + 1}. ${this.escapeQuizHtml(qText)}</span>
                            <span class="quiz-list-meta" style="color:${isRight ? "var(--accent-green)" : "var(--accent-red)"};">
                                ${isUr ? "آپ کا جواب" : "Your Answer"}: ${this.escapeQuizHtml(chosenText)} ${isRight ? "✓" : `• ${isUr ? "درست جواب" : "Correct"}: ${this.escapeQuizHtml(correctText)}`}
                            </span>
                            ${expText ? `<span class="quiz-list-meta">${this.escapeQuizHtml(expText)}</span>` : ""}
                        </div>
                    </div>
                `;
            });

            container.innerHTML = `
                <div class="quiz-result-card">
                    <span class="experiment-card-badge ${passed ? "badge-unlocked" : "badge-locked"}">
                        ${passed ? "PASSED (ADMIN PREVIEW)" : "NEEDS REVIEW (ADMIN PREVIEW)"}
                    </span>
                    <div class="quiz-score-big">${correctCount} / ${quiz.totalQuestions} (${percent}%)</div>
                    <p class="quiz-list-meta" style="margin-bottom:14px;">${this.escapeQuizHtml(displayTitle)} • Passing: ${quiz.passingPercent}%</p>
                    <div class="quiz-list-items" style="margin-bottom:16px;">${reviewHtml}</div>
                    <div class="quiz-runner-actions" style="justify-content:center;gap:10px;">
                        <button type="button" class="btn-secondary-outline" id="btnAdminQuizChangeSetup">Change Options</button>
                        <button type="button" class="btn-action" id="btnAdminQuizRetake">Retake Test</button>
                    </div>
                </div>
            `;

            container.querySelector("#btnAdminQuizChangeSetup")?.addEventListener("click", () => {
                if (this.setupQuizTarget) {
                    this.openAdminQuizSetup(this.setupQuizTarget);
                }
            });

            container.querySelector("#btnAdminQuizRetake")?.addEventListener("click", () => {
                this.startAdminQuizRunner(quiz);
            });
            return;
        }

        const q = quiz.questions[this.activeQuizIndex];
        const selectedOpt = this.activeQuizAnswers[q.id];
        const isLast = this.activeQuizIndex === quiz.totalQuestions - 1;
        const diffClass = `quiz-diff-${q.difficulty || "moderate"}`;
        const qText = isUr ? (q.questionUrdu || q.question) : q.question;
        const optsList = isUr && Array.isArray(q.optionsUrdu) ? q.optionsUrdu : q.options;

        let optionsHtml = "";
        optsList.forEach((optText, oIdx) => {
            const isSelected = selectedOpt === oIdx;
            optionsHtml += `
                <button type="button" class="quiz-option-btn ${isSelected ? "selected" : ""}" data-opt-index="${oIdx}" style="text-align:${isUr ? "right" : "left"};" ${dirAttr}>
                    ${String.fromCharCode(65 + oIdx)}. ${this.escapeQuizHtml(optText)}
                </button>
            `;
        });

        container.innerHTML = `
            <div class="quiz-runner-progress">
                <span>${this.escapeQuizHtml(displayTitle)} <span class="quiz-diff-badge ${diffClass}">${this.escapeQuizHtml(q.difficulty || "moderate")}</span></span>
                <span>Question ${this.activeQuizIndex + 1} / ${quiz.totalQuestions}</span>
            </div>
            <h3 class="quiz-runner-question" style="text-align:${isUr ? "right" : "left"};" ${dirAttr}>${this.escapeQuizHtml(qText)}</h3>
            <div class="quiz-options-grid">${optionsHtml}</div>
            <div class="quiz-runner-actions">
                <button type="button" class="btn-secondary-outline" id="btnAdminQuizPrev" ${this.activeQuizIndex === 0 ? "disabled" : ""}>Previous</button>
                <button type="button" class="btn-action" id="btnAdminQuizNext">${isLast ? "Submit Test" : "Next Question"}</button>
            </div>
        `;

        container.querySelectorAll(".quiz-option-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                const idx = Number(btn.getAttribute("data-opt-index"));
                this.activeQuizAnswers[q.id] = idx;
                this.renderAdminQuizRunnerView();
            });
        });

        container.querySelector("#btnAdminQuizPrev")?.addEventListener("click", () => {
            if (this.activeQuizIndex > 0) {
                this.activeQuizIndex--;
                this.renderAdminQuizRunnerView();
            }
        });

        container.querySelector("#btnAdminQuizNext")?.addEventListener("click", () => {
            if (isLast) {
                this.activeQuizSubmitted = true;
            } else {
                this.activeQuizIndex++;
            }
            this.renderAdminQuizRunnerView();
        });
    }



    // ========================================================
    // USERS DIRECTORY (TEACHERS / STUDENTS) & PROFILE PAGE
    // ========================================================

    switchUsersDirRole(role) {
        this.usersDirRole = role === "student" ? "student" : "teacher";
        this.dom.btnDirTabTeachers?.classList.toggle("active", this.usersDirRole === "teacher");
        this.dom.btnDirTabStudents?.classList.toggle("active", this.usersDirRole === "student");
        this.showUsersDirectoryList();
        this.loadUsersDirectoryList(false);
    }

    async loadUsersDirectoryList(forceRefresh = false) {
        const role = this.usersDirRole;
        const container = this.dom.usersDirCardsContainer;
        if (!container) return;

        if (!forceRefresh && this.usersDirCache[role].length > 0) {
            this.renderUsersDirectoryCards();
            return;
        }

        container.innerHTML = `<div class="admin-placeholder-box"><p>Loading ${role === "teacher" ? "teachers" : "students"}...</p></div>`;

        try {
            const snap = await getDocs(query(collection(db, "users"), where("role", "==", role)));
            const list = [];
            snap.forEach((docSnap) => {
                list.push({
                    ...docSnap.data(),
                    uid: docSnap.id,
                    role
                });
            });
            list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
            this.usersDirCache[role] = list;
            this.renderUsersDirectoryCards();
        } catch (err) {
            console.error("loadUsersDirectoryList error:", err);
            container.innerHTML = `<div class="admin-placeholder-box"><p style="color:var(--accent-red);">Failed to load users: ${err.message}</p></div>`;
        }
    }

    renderUsersDirectoryCards() {
        const container = this.dom.usersDirCardsContainer;
        if (!container) return;

        const role = this.usersDirRole;
        const source = this.usersDirCache[role] || [];
        const q = this.usersDirSearchQuery;

        const filtered = source.filter((u) => {
            if (!q) return true;
            return (
                (u.name || "").toLowerCase().includes(q) ||
                (u.userId || "").toLowerCase().includes(q)
            );
        });

        if (this.dom.usersDirCountBadge) {
            const label = filtered.length === 1 ? "Profile" : "Profiles";
            this.dom.usersDirCountBadge.textContent = `${filtered.length} ${label}`;
        }

        container.innerHTML = "";
        if (filtered.length === 0) {
            container.innerHTML = `<div class="admin-placeholder-box"><p>No matching ${role === "teacher" ? "teacher" : "student"} profiles found.</p></div>`;
            return;
        }

             filtered.forEach((userObj) => {
            const isBlocked = userObj.status === "blocked" || userObj.isBlocked === true;
            const isSuspended = userObj.status === "suspended" && Number(userObj.suspendedUntil || 0) > Date.now();
            const statusText = isBlocked ? "BLOCKED" : (isSuspended ? "SUSPENDED" : "ACTIVE");
            const statusBadgeClass = (isBlocked || isSuspended) ? "badge-super-admin" : "badge-student";

            const classText = role === "teacher"
                ? ((userObj.assignedClasses || []).length > 0 ? `Classes: ${(userObj.assignedClasses || []).join(", ")}` : "No classes")
                : `Class ${userObj.standard || "-"}`;

            const card = document.createElement("div");
            card.className = "logs-profile-row";
            card.innerHTML = `
                <div class="logs-avatar">${this.getInitials(userObj.name)}</div>
                <div class="logs-profile-main">
                    <div class="logs-profile-name">${userObj.name || "Unnamed User"}</div>
                    <div class="logs-profile-sub">
                        <code>${userObj.userId || "-"}</code>
                        <span>•</span>
                        <span>${classText}</span>
                    </div>
                </div>
                <div class="logs-profile-stats">
                    <span class="${statusBadgeClass}">${statusText}</span>
                </div>
            `;

            card.addEventListener("click", () => {
                this.openUserProfileDetail(userObj);
            });

            container.appendChild(card);
        });

    }

    showUsersDirectoryList() {
        this.selectedDirUser = null;
        this.dom.usersDirProfileView?.classList.add("hidden");
        this.dom.usersDirListView?.classList.remove("hidden");
    }

    /**
     * Opens the User Profile Detail Page and computes Total Experiments & Active Time (mins)
     * strictly from the local digilabstore IndexedDB cache (0 extra Firestore reads).
     */
    openUserProfileDetail(userObj) {
        if (!userObj) return;
        this.selectedDirUser = userObj;

        this.dom.usersDirListView?.classList.add("hidden");
        this.dom.usersDirProfileView?.classList.remove("hidden");

                const isTeacher = userObj.role === "teacher";
        const isBlocked = userObj.status === "blocked" || userObj.isBlocked === true;
        const isSuspended = userObj.status === "suspended" && Number(userObj.suspendedUntil || 0) > Date.now();
        const statusText = isBlocked ? "BLOCKED" : (isSuspended ? "SUSPENDED" : "ACTIVE");
        const statusBadgeClass = (isBlocked || isSuspended) ? "badge-super-admin" : "badge-student";

        if (this.dom.usersDirProfileAvatar) {
            this.dom.usersDirProfileAvatar.textContent = this.getInitials(userObj.name);
        }
        if (this.dom.usersDirProfileName) {
            this.dom.usersDirProfileName.textContent = userObj.name || "Unnamed User";
        }
        if (this.dom.usersDirProfileRoleBadge) {
            this.dom.usersDirProfileRoleBadge.textContent = isTeacher ? "TEACHER" : "STUDENT";
            this.dom.usersDirProfileRoleBadge.className = isTeacher ? "badge-teacher" : "badge-student";
        }
        if (this.dom.usersDirProfileStatusBadge) {
            this.dom.usersDirProfileStatusBadge.textContent = statusText;
            this.dom.usersDirProfileStatusBadge.className = statusBadgeClass;
        }

        if (this.dom.usersDirProfileUsername) {
            this.dom.usersDirProfileUsername.textContent = userObj.userId || "-";
        }
        if (this.dom.usersDirProfileClassLabel) {
            this.dom.usersDirProfileClassLabel.textContent = isTeacher ? "Assigned Classes" : "Class";
        }
        if (this.dom.usersDirProfileClass) {
            this.dom.usersDirProfileClass.textContent = isTeacher
                ? ((userObj.assignedClasses || []).join(", ") || "None")
                : `Class ${userObj.standard || "-"}`;
        }
        if (this.dom.usersDirProfilePhone) {
            this.dom.usersDirProfilePhone.textContent = userObj.phone || "-";
        }
        if (this.dom.usersDirProfileEmail) {
            this.dom.usersDirProfileEmail.textContent = userObj.email || "-";
        }

              // Compute activity metrics from cached session_logs in digilabstore
        const userLogs = this.cachedLogs.filter((log) => log.uid === userObj.uid);
        let lastSeenTimestamp = 0;
        let totalExperiments = 0;
        let totalDurationSeconds = 0;

        userLogs.forEach((log) => {
            const seenTs = Number(log.lastSeenTimestamp || log.loginTimestamp || 0);
            if (seenTs > lastSeenTimestamp) {
                lastSeenTimestamp = seenTs;
            }
            totalDurationSeconds += Number(log.durationSeconds || 0);
            if (Array.isArray(log.experiments)) {
                totalExperiments += log.experiments.length;
            }
        });

             if (this.dom.usersDirProfileLastSeen) {
            this.dom.usersDirProfileLastSeen.textContent = lastSeenTimestamp > 0
                ? this.formatLastSeen(lastSeenTimestamp)
                : "Never";
        }
        if (this.dom.usersDirProfileTotalExps) {
            this.dom.usersDirProfileTotalExps.textContent = String(totalExperiments);
        }
        if (this.dom.usersDirProfileActiveMins) {
            this.dom.usersDirProfileActiveMins.textContent = this.formatDuration(totalDurationSeconds);
        }

        const attemptsEl = this.dom.usersDirProfileQuizAttempts || document.getElementById("usersDirProfileQuizAttempts");
        const questionsEl = this.dom.usersDirProfileTotalQuestions || document.getElementById("usersDirProfileTotalQuestions");

        if (isTeacher) {
            if (attemptsEl) attemptsEl.textContent = "0";
            if (questionsEl) questionsEl.textContent = "0";
        } else {
            this.loadUserQuizStats(userObj.uid, attemptsEl, questionsEl);
        }
    }

    /**
     * Fetches total quiz attempts and total submitted questions for a single student
     * with in-memory caching to protect Firebase Spark Plan read quotas.
     */
    async loadUserQuizStats(uid, attemptsEl, questionsEl) {
        if (!uid) return;

        if (this.userQuizStatsCache.has(uid)) {
            const cached = this.userQuizStatsCache.get(uid);
            if (attemptsEl) attemptsEl.textContent = String(cached.totalAttempts);
            if (questionsEl) questionsEl.textContent = String(cached.totalQuestions);
            return;
        }

        if (attemptsEl) attemptsEl.textContent = "...";
        if (questionsEl) questionsEl.textContent = "...";

        try {
            const q = query(collection(db, "quiz_results"), where("uid", "==", uid));
            const snap = await getDocs(q);

            let totalAttempts = 0;
            let totalQuestions = 0;

            snap.forEach((docSnap) => {
                const d = docSnap.data();
                totalAttempts += Math.max(0, Number(d.totalAttempts) || 0);
                if (typeof d.totalQuestions === "number") {
                    totalQuestions += Math.max(0, d.totalQuestions);
                }
            });

            const stats = { totalAttempts, totalQuestions };
            this.userQuizStatsCache.set(uid, stats);

            // Only update DOM if this student's profile is still open
            if (this.selectedDirUser?.uid === uid) {
                if (attemptsEl) attemptsEl.textContent = String(totalAttempts);
                if (questionsEl) questionsEl.textContent = String(totalQuestions);
            }
        } catch (err) {
            console.warn("[AdminUsersDir] Failed to load student quiz stats:", err.message);
            if (this.selectedDirUser?.uid === uid) {
                if (attemptsEl) attemptsEl.textContent = "0";
                if (questionsEl) questionsEl.textContent = "0";
            }
        }
    }

    /**
     * Checks whether the given user currently has an active timed suspension.
     */
    isUserCurrentlySuspended(userObj) {
        return Boolean(
            userObj &&
            userObj.status === "suspended" &&
            Number(userObj.suspendedUntil || 0) > Date.now()
        );
    }

    /**
     * Syncs a user status/profile patch into the in-memory Users Directory cache and active UI.
     */
    syncUpdatedUserInDirectory(uid, role, patch) {
        const roleCache = this.usersDirCache[role] || [];
        const cachedIdx = roleCache.findIndex((u) => u.uid === uid);
        if (cachedIdx !== -1) {
            roleCache[cachedIdx] = { ...roleCache[cachedIdx], ...patch };
        }
        if (this.selectedDirUser && this.selectedDirUser.uid === uid) {
            this.selectedDirUser = { ...this.selectedDirUser, ...patch };
            this.openUserProfileDetail(this.selectedDirUser);
        }
        if (!this.dom.usersDirListView?.classList.contains("hidden")) {
            this.renderUsersDirectoryCards();
        }
    }

    /**
     * Opens the User Actions modal with dynamic Block/Unblock and Suspend/Unsuspend labels.
     */
    openUserActionsModal() {
        const userObj = this.selectedDirUser;
        if (!userObj || !this.dom.modalUserActions) return;

        const isBlocked = userObj.status === "blocked" || userObj.isBlocked === true;
        const isSuspended = this.isUserCurrentlySuspended(userObj);

        if (this.dom.userActionsModalTitle) {
            this.dom.userActionsModalTitle.textContent = userObj.name || "Account Actions";
        }
        if (this.dom.btnActionBlockUser) {
            this.dom.btnActionBlockUser.textContent = isBlocked ? "Unblock User" : "Block User";
        }
        if (this.dom.btnActionSuspendUser) {
            this.dom.btnActionSuspendUser.textContent = isSuspended ? "Unsuspend Account" : "Suspend User";
            this.dom.btnActionSuspendUser.classList.toggle("action-unsuspend", isSuspended);
            this.dom.btnActionSuspendUser.classList.toggle("action-suspend", !isSuspended);
        }

        this.dom.modalUserActions.classList.remove("hidden");
        this.app.triggerHaptic?.(10);
    }

    /**
     * Blocks or unblocks the currently selected user.
     */
    async handleToggleBlockSelectedUser() {
        const userObj = this.selectedDirUser;
        if (!userObj) return;

        const isBlocked = userObj.status === "blocked" || userObj.isBlocked === true;
        const nextStatus = isBlocked ? "active" : "blocked";
        const patch = {
            status: nextStatus,
            isBlocked: !isBlocked,
            suspendedUntil: null,
            updatedAt: new Date().toISOString()
        };

               try {
            await updateDoc(doc(db, "users", userObj.uid), patch);
            this.dom.modalUserActions?.classList.add("hidden");
            this.syncUpdatedUserInDirectory(userObj.uid, userObj.role, patch);
            this.app.triggerHaptic?.(14);
        } catch (err) {
            await this.app.nativeUI?.alert(
                "Update Failed",
                "Failed to update block status: " + err.message,
                "danger"
            );
        }

    }

    /**
     * If suspended, lifts the suspension immediately (Unsuspend).
     * Otherwise opens the Date & Time suspension modal.
     */
    async handleSuspendActionClick() {
        const userObj = this.selectedDirUser;
        if (!userObj) return;

        this.dom.modalUserActions?.classList.add("hidden");

              if (this.isUserCurrentlySuspended(userObj)) {
            const confirmed = await this.app.nativeUI?.confirm(
                "Unsuspend Account",
                `Unsuspend ${userObj.name || "this user"}'s account now?`,
                { confirmText: "Unsuspend", cancelText: "Cancel", type: "warning" }
            );
            if (!confirmed) return;

            const patch = {
                status: "active",
                isBlocked: false,
                suspendedUntil: null,
                updatedAt: new Date().toISOString()
            };

            try {
                await updateDoc(doc(db, "users", userObj.uid), patch);
                this.syncUpdatedUserInDirectory(userObj.uid, userObj.role, patch);
                this.app.triggerHaptic?.(14);
                await this.app.nativeUI?.alert(
                    "Account Active",
                    "Account unsuspended successfully.",
                    "success"
                );
            } catch (err) {
                await this.app.nativeUI?.alert(
                    "Unsuspend Failed",
                    "Failed to unsuspend account: " + err.message,
                    "danger"
                );
            }
            return;
        }


        this.openSuspendUserModal(userObj);
    }

    openSuspendUserModal(userObj) {
        if (!this.dom.modalSuspendUser) return;

        this.dom.suspendUserError?.classList.add("hidden");
        if (this.dom.suspendModalTitle) {
            this.dom.suspendModalTitle.textContent = `Suspend ${userObj.name || "Account"}`;
        }

        // Pre-fill default date/time to tomorrow at current hour
        const defaultDate = new Date(Date.now() + 86400000);
        const yyyy = defaultDate.getFullYear();
        const mm = String(defaultDate.getMonth() + 1).padStart(2, "0");
        const dd = String(defaultDate.getDate()).padStart(2, "0");
        const hh = String(defaultDate.getHours()).padStart(2, "0");
        const min = String(defaultDate.getMinutes()).padStart(2, "0");

              this.app.nativeUI?.updateDateTrigger(
            "suspendUntilDate",
            "btnSuspendDateTrigger",
            `${yyyy}-${mm}-${dd}`,
            "Select Date"
        );
        this.app.nativeUI?.updateTimeTrigger(
            "suspendUntilTime",
            "btnSuspendTimeTrigger",
            `${hh}:${min}`,
            "Select Time"
        );


        this.dom.modalSuspendUser.classList.remove("hidden");
        this.app.triggerHaptic?.(10);
    }

    /**
     * Validates selected future Date & Time and writes timed suspension to Firestore.
     */
    async handleConfirmSuspendUser() {
        const userObj = this.selectedDirUser;
        if (!userObj) return;

        const dateVal = this.dom.suspendUntilDate?.value || "";
        const timeVal = this.dom.suspendUntilTime?.value || "";
        this.dom.suspendUserError?.classList.add("hidden");

        if (!dateVal || !timeVal) {
            if (this.dom.suspendUserError) {
                this.dom.suspendUserError.textContent = "Please select both date and time.";
                this.dom.suspendUserError.classList.remove("hidden");
            }
            return;
        }

        const suspendUntilMs = new Date(`${dateVal}T${timeVal}:00`).getTime();
        if (Number.isNaN(suspendUntilMs) || suspendUntilMs <= Date.now()) {
            if (this.dom.suspendUserError) {
                this.dom.suspendUserError.textContent = "Please select a future date and time.";
                this.dom.suspendUserError.classList.remove("hidden");
            }
            return;
        }

        const patch = {
            status: "suspended",
            isBlocked: false,
            suspendedUntil: suspendUntilMs,
            updatedAt: new Date().toISOString()
        };

        try {
            if (this.dom.btnConfirmSuspendUser) {
                this.dom.btnConfirmSuspendUser.disabled = true;
                this.dom.btnConfirmSuspendUser.textContent = "Suspending...";
            }
            await updateDoc(doc(db, "users", userObj.uid), patch);
            this.dom.modalSuspendUser?.classList.add("hidden");
            this.syncUpdatedUserInDirectory(userObj.uid, userObj.role, patch);
            this.app.triggerHaptic?.(16);
        } catch (err) {
            if (this.dom.suspendUserError) {
                this.dom.suspendUserError.textContent = "Suspension failed: " + err.message;
                this.dom.suspendUserError.classList.remove("hidden");
            }
                } finally {
            if (this.dom.btnConfirmSuspendUser) {
                this.dom.btnConfirmSuspendUser.disabled = false;
                this.dom.btnConfirmSuspendUser.textContent = "Suspend Account";
            }
        }
    }

    // ========================================================
    // INDEXEDDB (digilabstore) DELTA SYNC & LOGS ANALYTICS
    // ========================================================

       async initializeLogsCacheAndSync() {
        try {
            this.cachedLogs = await getAllLogsFromCache();
            this.updateLogsCacheBadge();
            this.renderAdminHomeAnalytics();
            this.renderFilteredLogsProfiles();
        } catch (err) {
            console.warn("IndexedDB initial read warning:", err.message);
        }

        // Automatically fetch only latest/updated session documents after Admin login
        await this.syncSessionLogsDelta(false);
    }

    updateLogsCacheBadge(statusOverride = null) {
        const count = this.cachedLogs.length;
        const text = statusOverride || `digilabstore • ${count} ${count === 1 ? "Log" : "Logs"}`;
        if (this.dom.logsCacheStatusBadge) {
            this.dom.logsCacheStatusBadge.textContent = text;
        }
        if (this.dom.homeCacheStatusBadge) {
            this.dom.homeCacheStatusBadge.textContent = statusOverride || `Analytics Ready • ${count} ${count === 1 ? "Log" : "Logs"}`;
        }
    }

    async syncSessionLogsDelta(manual = false) {
        if (this.isSyncingLogs) return;
        this.isSyncingLogs = true;

        if (this.dom.btnSyncLogsNow) {
            this.dom.btnSyncLogsNow.disabled = true;
        }
        if (this.dom.btnHomeSyncNow) {
            this.dom.btnHomeSyncNow.disabled = true;
        }
        this.updateLogsCacheBadge("Syncing latest logs...");

               try {
            // Cross-check live presence tokens from RTDB in a single lightweight read (no polling)
            try {
                const rtdbSnap = await get(ref(rtdb, "active_sessions"));
                this.liveRtdbSessions = rtdbSnap.exists() ? (rtdbSnap.val() || {}) : {};
            } catch (rtdbErr) {
                console.warn("RTDB live sessions check warning:", rtdbErr.message);
                this.liveRtdbSessions = {};
            }

            const lastSync = await getLastLogsSyncTimestamp();
            const logsRef = collection(db, "session_logs");
            const deltaQuery = lastSync > 0
                ? query(logsRef, where("lastSeenTimestamp", ">", lastSync))
                : logsRef;

            const snap = await getDocs(deltaQuery);

            const incoming = [];
            let maxSeen = lastSync;

            snap.forEach((docSnap) => {
                const data = docSnap.data();
                const token = data.token || docSnap.id;
                const record = { ...data, token };
                incoming.push(record);

                const ts = Number(record.lastSeenTimestamp || record.loginTimestamp || 0);
                if (ts > maxSeen) maxSeen = ts;
            });

            if (incoming.length > 0) {
                await saveLogsToCache(incoming);
                await setLastLogsSyncTimestamp(maxSeen);
                this.cachedLogs = await getAllLogsFromCache();
            }

                       this.renderAdminHomeAnalytics();
            this.renderFilteredLogsProfiles();
            if (this.selectedProfile) {
                const refreshed = this.groupedProfiles.find((p) => p.uid === this.selectedProfile.uid);
                if (refreshed) {
                    this.selectedProfile = refreshed;
                    this.renderStudentDetailView(refreshed);
                }
            }

            this.updateLogsCacheBadge(
                incoming.length > 0
                    ? `Synced +${incoming.length} • ${this.cachedLogs.length} Cached`
                    : `Up to Date • ${this.cachedLogs.length} Cached`
            );

            if (manual) {
                this.app.triggerHaptic?.(12);
            }
        } catch (err) {
            console.error("Session logs delta sync failed:", err);
            this.updateLogsCacheBadge("Sync failed • Showing cache");
        } finally {
            this.isSyncingLogs = false;
            if (this.dom.btnSyncLogsNow) {
                this.dom.btnSyncLogsNow.disabled = false;
            }
            if (this.dom.btnHomeSyncNow) {
                this.dom.btnHomeSyncNow.disabled = false;
            }
        }
    }

    /**
     * Computes Admin Home KPIs and Weekly Top 5 Experiments strictly from digilabstore cache.
     */
    renderAdminHomeAnalytics() {
        const logs = Array.isArray(this.cachedLogs) ? this.cachedLogs : [];
        const now = new Date();
        const todayKey = this.toISODateKey(now.getTime());

        // Start of rolling 7-day window (today + previous 6 days)
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const weekStartMs = startOfToday - (6 * 86400000);

        let loginsToday = 0;
        let secondsToday = 0;
        const usersToday = new Set();

        let secondsWeek = 0;
        const usersWeek = new Set();
        const weeklyExpDurationMap = new Map();

               logs.forEach((log) => {
            const role = String(log.role || "").toLowerCase();
            if (role === "super_admin" || role === "admin") return;

            const loginTs = Number(log.loginTimestamp || log.lastSeenTimestamp || 0);
            if (!loginTs) return;

            const logDateKey = this.toISODateKey(loginTs);
            const durSecs = Math.max(0, Number(log.durationSeconds || 0));
            const uid = log.uid || log.userId || "unknown";

            if (logDateKey === todayKey) {
                loginsToday += 1;
                secondsToday += durSecs;
                usersToday.add(uid);
            }

            if (loginTs >= weekStartMs) {
                secondsWeek += durSecs;
                usersWeek.add(uid);

                if (Array.isArray(log.experiments)) {
                    log.experiments.forEach((exp) => {
                        const title = (exp.title || exp.id || "Experiment").trim();
                        const expSecs = Math.max(0, Number(exp.durationSeconds || 0));
                        weeklyExpDurationMap.set(title, (weeklyExpDurationMap.get(title) || 0) + expSecs);
                    });
                }
            }
        });

        const totalMinutesToday = secondsToday / 60;
        const avgToday = usersToday.size > 0 ? totalMinutesToday / usersToday.size : 0;

        const totalMinutesWeek = secondsWeek / 60;
        const avgWeek = usersWeek.size > 0 ? totalMinutesWeek / usersWeek.size : 0;

        if (this.dom.homeLoginsToday) {
            this.dom.homeLoginsToday.textContent = String(loginsToday);
        }
        if (this.dom.homeMinutesToday) {
            this.dom.homeMinutesToday.textContent = `${totalMinutesToday.toFixed(1)} min`;
        }
        if (this.dom.homeAvgToday) {
            this.dom.homeAvgToday.textContent = `Avg: ${avgToday.toFixed(1)} min / user`;
        }
        if (this.dom.homeMinutesWeek) {
            this.dom.homeMinutesWeek.textContent = `${totalMinutesWeek.toFixed(1)} min`;
        }
        if (this.dom.homeAvgWeek) {
            this.dom.homeAvgWeek.textContent = `Avg: ${avgWeek.toFixed(1)} min / user`;
        }

        const top5 = Array.from(weeklyExpDurationMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([title, secs]) => ({
                title,
                seconds: secs,
                minutes: secs / 60
            }));

        if (this.dom.homeTopExpSubtitle) {
            this.dom.homeTopExpSubtitle.textContent = top5.length > 0
                ? `Top ${top5.length} practical(s) by minutes used`
                : "Ranked by total minutes used";
        }

        this.renderWeeklyTopExperimentsList(top5);
        this.drawWeeklyTopExperimentsChart(top5);
    }

    renderWeeklyTopExperimentsList(top5) {
        const listEl = this.dom.adminWeeklyTopExpList;
        if (!listEl) return;

        if (!Array.isArray(top5) || top5.length === 0) {
            listEl.innerHTML = `<p class="settings-hint" style="margin:0;text-align:center;">No experiment usage recorded this week yet.</p>`;
            return;
        }

        listEl.innerHTML = "";
        top5.forEach((item, idx) => {
            const row = document.createElement("div");
            row.className = "admin-top-exp-row";
            row.innerHTML = `
                <div class="admin-top-exp-left">
                    <span class="admin-top-exp-rank">${idx + 1}</span>
                    <span class="admin-top-exp-title"></span>
                </div>
                <span class="admin-top-exp-min">${item.minutes.toFixed(1)} min</span>
            `;
            const titleEl = row.querySelector(".admin-top-exp-title");
            if (titleEl) titleEl.textContent = item.title;
            listEl.appendChild(row);
        });
    }

    /**
     * Renders a crisp theme-aware HTML5 Canvas bar chart for the Top 5 Weekly Experiments.
     */
    drawWeeklyTopExperimentsChart(top5) {
        const canvas = this.dom.adminWeeklyTopExpChart;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";

        const parentW = canvas.parentElement?.clientWidth || 320;
        const height = 210;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = parentW * dpr;
        canvas.height = height * dpr;
        canvas.style.height = `${height}px`;
        ctx.resetTransform?.();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, parentW, height);

        const textColor = isDark ? "#94a3b8" : "#475569";
        const gridColor = isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)";
        const barColorStart = isDark ? "#38bdf8" : "#0284c7";
        const barColorEnd = isDark ? "#8b5cf6" : "#6366f1";

        if (!Array.isArray(top5) || top5.length === 0) {
            ctx.fillStyle = textColor;
            ctx.font = "600 13px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("No weekly experiment duration data yet.", parentW / 2, height / 2);
            return;
        }

        const padLeft = 40;
        const padRight = 16;
        const padTop = 24;
        const padBottom = 50;
        const chartW = Math.max(100, parentW - padLeft - padRight);
        const chartH = Math.max(80, height - padTop - padBottom);
        const maxVal = Math.max(...top5.map((e) => e.minutes), 0.1);

        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        ctx.fillStyle = textColor;
        ctx.font = "600 10px system-ui, sans-serif";
        ctx.textAlign = "right";

        for (let step = 0; step <= 4; step++) {
            const val = (maxVal * step) / 4;
            const y = padTop + chartH - (val / maxVal) * chartH;
            ctx.beginPath();
            ctx.moveTo(padLeft, y);
            ctx.lineTo(parentW - padRight, y);
            ctx.stroke();
            if (step === 0 || step === 2 || step === 4) {
                ctx.fillText(val.toFixed(val < 10 ? 1 : 0), padLeft - 6, y + 3);
            }
        }

        const slotW = chartW / top5.length;
        const barW = Math.min(48, slotW * 0.56);

        top5.forEach((item, idx) => {
            const x = padLeft + idx * slotW + (slotW - barW) / 2;
            const barH = Math.max(6, (item.minutes / maxVal) * chartH);
            const y = padTop + chartH - barH;

            const grad = ctx.createLinearGradient(0, y, 0, padTop + chartH);
            grad.addColorStop(0, barColorStart);
            grad.addColorStop(1, barColorEnd);
            ctx.fillStyle = grad;

            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]);
            } else {
                ctx.rect(x, y, barW, barH);
            }
            ctx.fill();

            ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
            ctx.font = "700 11px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`${item.minutes.toFixed(1)}m`, x + barW / 2, y - 6);

            const shortLabel = item.title.length > 12 ? `${item.title.slice(0, 11)}…` : item.title;
            ctx.fillStyle = textColor;
            ctx.font = "600 10px system-ui, sans-serif";
            ctx.fillText(shortLabel, x + barW / 2, padTop + chartH + 18);
        });
    }


    /**
     * Converts a timestamp (ms) to local YYYY-MM-DD for accurate <input type="date"> matching.
     */
    toISODateKey(timestampMs) {
        if (!timestampMs) return "";
        const d = new Date(Number(timestampMs));
        if (Number.isNaN(d.getTime())) return "";
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        const dd = String(d.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
    }

    getInitials(name) {
        const clean = (name || "User").trim();
        const parts = clean.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return clean.slice(0, 2).toUpperCase();
    }

    formatDuration(totalSeconds) {
        const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
        const hours = Math.floor(secs / 3600);
        const mins = Math.floor((secs % 3600) / 60);
        const remSecs = secs % 60;
        if (hours > 0) return `${hours}h ${mins}m ${remSecs}s`;
        if (mins > 0) return `${mins}m ${remSecs}s`;
        return `${remSecs}s`;
    }

    formatLastSeen(timestampMs) {
        if (!timestampMs) return "-";
        const d = new Date(Number(timestampMs));
        if (Number.isNaN(d.getTime())) return "-";
        return `${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} • ${d.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        })}`;
    }

    /**
     * Builds grouped user profiles strictly from local digilabstore cache (0 Firestore reads).
     */
    renderFilteredLogsProfiles() {
        const container = this.dom.logsStudentListContainer;
        if (!container) return;

        // Filter cached logs first when a specific date is selected
        const dateFilter = this.logsDateFilter;
        const matchingLogs = this.cachedLogs.filter((log) => {
            if (!dateFilter) return true;
            return this.toISODateKey(log.loginTimestamp || log.lastSeenTimestamp) === dateFilter;
        });

        // Group sessions by UID
        const map = new Map();
        matchingLogs.forEach((log) => {
            const uid = log.uid || log.userId || "unknown";
            if (!map.has(uid)) {
                map.set(uid, {
                    uid,
                    userId: log.userId || "-",
                    name: log.name || "Unknown User",
                    role: log.role || "student",
                    standard: log.standard ? String(log.standard) : "",
                    lastSeenTimestamp: 0,
                    totalDurationSeconds: 0,
                    experimentsCount: 0,
                    experimentsMap: {},
                    sessions: []
                });
            }

            const profile = map.get(uid);
            profile.sessions.push(log);
            const seenTs = Number(log.lastSeenTimestamp || log.loginTimestamp || 0);
            if (seenTs > profile.lastSeenTimestamp) {
                profile.lastSeenTimestamp = seenTs;
            }
            profile.totalDurationSeconds += Number(log.durationSeconds || 0);

            if (Array.isArray(log.experiments)) {
                profile.experimentsCount += log.experiments.length;
                log.experiments.forEach((exp) => {
                    const label = exp.title || exp.id || "Experiment";
                    profile.experimentsMap[label] = (profile.experimentsMap[label] || 0) + 1;
                });
            }
        });

        let profiles = Array.from(map.values());

        // Apply Class (1-12) dropdown filter
        if (this.logsClassFilter !== "all") {
            profiles = profiles.filter((p) => p.standard === String(this.logsClassFilter));
        }

        // Apply text search (Name, User ID, Class number like "10", or Role)
        const q = this.logsSearchQuery;
        if (q) {
            profiles = profiles.filter((p) => {
                const classLabel = p.standard ? `class ${p.standard}` : "";
                return (
                    p.name.toLowerCase().includes(q) ||
                    p.userId.toLowerCase().includes(q) ||
                    p.role.toLowerCase().includes(q) ||
                    p.standard === q ||
                    classLabel.includes(q)
                );
            });
        }

        profiles.sort((a, b) => b.lastSeenTimestamp - a.lastSeenTimestamp);
        this.groupedProfiles = profiles;

        if (this.dom.logsResultsMeta) {
            const dateNote = dateFilter ? ` on ${dateFilter}` : "";
            this.dom.logsResultsMeta.textContent = `Showing ${profiles.length} profile(s)${dateNote}`;
        }

        container.innerHTML = "";
        if (profiles.length === 0) {
            container.innerHTML = `<div class="admin-placeholder-box"><p>No matching session profiles found in digilabstore cache.</p></div>`;
            return;
        }

        profiles.forEach((profile) => {
            const row = document.createElement("div");
            row.className = "logs-profile-row";
            const classText = profile.standard ? `Class ${profile.standard}` : profile.role.toUpperCase();

            row.innerHTML = `
                <div class="logs-avatar">${this.getInitials(profile.name)}</div>
                <div class="logs-profile-main">
                    <div class="logs-profile-name">${profile.name}</div>
                    <div class="logs-profile-sub">
                        <code>${profile.userId}</code>
                        <span>•</span>
                        <span>${classText}</span>
                    </div>
                </div>
                <div class="logs-profile-stats">
                    <div class="logs-profile-lastseen">${this.formatLastSeen(profile.lastSeenTimestamp)}</div>
                    <div class="logs-profile-count">${profile.sessions.length} session(s) • ${profile.experimentsCount} exp</div>
                </div>
            `;

            row.addEventListener("click", () => {
                this.openStudentAnalytics(profile);
            });

            container.appendChild(row);
        });
    }

    showLogsProfilesList() {
        this.selectedProfile = null;
        this.dom.logsStudentDetailView?.classList.add("hidden");
        this.dom.logsProfilesListView?.classList.remove("hidden");
    }

    openStudentAnalytics(profile) {
        this.selectedProfile = profile;
        this.dom.logsProfilesListView?.classList.add("hidden");
        this.dom.logsStudentDetailView?.classList.remove("hidden");
        this.renderStudentDetailView(profile);
    }

    renderStudentDetailView(profile) {
        if (!profile) return;

        if (this.dom.logsDetailAvatar) this.dom.logsDetailAvatar.textContent = this.getInitials(profile.name);
        if (this.dom.logsDetailName) this.dom.logsDetailName.textContent = profile.name;
        if (this.dom.logsDetailUserId) this.dom.logsDetailUserId.textContent = profile.userId;
        if (this.dom.logsDetailClass) {
            this.dom.logsDetailClass.textContent = profile.standard
                ? `Class ${profile.standard}`
                : profile.role.toUpperCase();
        }
        if (this.dom.logsDetailLastSeen) {
            this.dom.logsDetailLastSeen.textContent = this.formatLastSeen(profile.lastSeenTimestamp);
        }
        if (this.dom.logsDetailTotalSessions) {
            this.dom.logsDetailTotalSessions.textContent = String(profile.sessions.length);
        }
        if (this.dom.logsDetailTotalDuration) {
            this.dom.logsDetailTotalDuration.textContent = this.formatDuration(profile.totalDurationSeconds);
        }
        if (this.dom.logsDetailTotalExperiments) {
            this.dom.logsDetailTotalExperiments.textContent = String(profile.experimentsCount);
        }

        this.drawStudentActivityChart(profile.experimentsMap || {});
    }

    /**
     * Renders a crisp theme-aware HTML5 Canvas bar chart (no external CDN library required).
     */
    drawStudentActivityChart(experimentsMap) {
        const canvas = this.dom.studentActivityChart;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";

        const entries = Object.entries(experimentsMap).sort((a, b) => b[1] - a[1]).slice(0, 8);
        const parentW = canvas.parentElement?.clientWidth || 320;
        const height = 220;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = parentW * dpr;
        canvas.height = height * dpr;
        canvas.style.height = `${height}px`;
        ctx.resetTransform?.();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, parentW, height);

        const textColor = isDark ? "#94a3b8" : "#475569";
        const gridColor = isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)";
        const barColorStart = isDark ? "#38bdf8" : "#0284c7";
        const barColorEnd = isDark ? "#8b5cf6" : "#6366f1";

        if (entries.length === 0) {
            ctx.fillStyle = textColor;
            ctx.font = "600 13px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("No experiments recorded for this profile yet.", parentW / 2, height / 2);
            if (this.dom.logsChartSubtitle) this.dom.logsChartSubtitle.textContent = "0 Modules Opened";
            return;
        }

        if (this.dom.logsChartSubtitle) {
            this.dom.logsChartSubtitle.textContent = `${entries.length} Unique Module(s)`;
        }

        const padLeft = 36;
        const padRight = 16;
        const padTop = 22;
        const padBottom = 56;
        const chartW = Math.max(100, parentW - padLeft - padRight);
        const chartH = Math.max(80, height - padTop - padBottom);
        const maxVal = Math.max(...entries.map((e) => e[1]), 1);

        // Horizontal reference grid lines
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        ctx.fillStyle = textColor;
        ctx.font = "600 10px system-ui, sans-serif";
        ctx.textAlign = "right";

        for (let step = 0; step <= 4; step++) {
            const val = (maxVal * step) / 4;
            const y = padTop + chartH - (val / maxVal) * chartH;
            ctx.beginPath();
            ctx.moveTo(padLeft, y);
            ctx.lineTo(parentW - padRight, y);
            ctx.stroke();
            if (step === 0 || step === 2 || step === 4) {
                ctx.fillText(String(Math.round(val)), padLeft - 6, y + 3);
            }
        }

        const slotW = chartW / entries.length;
        const barW = Math.min(44, slotW * 0.56);

        entries.forEach(([label, count], idx) => {
            const x = padLeft + idx * slotW + (slotW - barW) / 2;
            const barH = Math.max(6, (count / maxVal) * chartH);
            const y = padTop + chartH - barH;

            const grad = ctx.createLinearGradient(0, y, 0, padTop + chartH);
            grad.addColorStop(0, barColorStart);
            grad.addColorStop(1, barColorEnd);
            ctx.fillStyle = grad;

            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]) : ctx.rect(x, y, barW, barH);
            ctx.fill();

            // Count label above bar
            ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
            ctx.font = "700 11px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(String(count), x + barW / 2, y - 6);

            // Truncated experiment name on X-axis
            const shortLabel = label.length > 12 ? `${label.slice(0, 11)}…` : label;
            ctx.fillStyle = textColor;
            ctx.font = "600 10px system-ui, sans-serif";
            ctx.fillText(shortLabel, x + barW / 2, padTop + chartH + 18);
        });
    }

    openSpecificDateModal() {
        if (!this.selectedProfile || !this.dom.modalSpecificDateLogs) return;

        if (this.dom.specificModalTitle) {
            this.dom.specificModalTitle.textContent = `${this.selectedProfile.name} — Session Records`;
        }

               const initialDate = this.logsDateFilter || "";
        this.app.nativeUI?.updateDateTrigger(
            "specificDateInput",
            "btnSpecificDateTrigger",
            initialDate,
            "Choose Date"
        );


        this.renderSpecificDateLogsTable(initialDate);
        this.dom.modalSpecificDateLogs.classList.remove("hidden");
    }

    renderSpecificDateLogsTable(isoDate) {
        const tbody = this.dom.specificDateLogsTableBody;
        if (!tbody || !this.selectedProfile) return;

        // Pull all cached logs for this user so date switching inside modal works freely
        let userLogs = this.cachedLogs.filter((l) => l.uid === this.selectedProfile.uid);
        if (isoDate) {
            userLogs = userLogs.filter(
                (l) => this.toISODateKey(l.loginTimestamp || l.lastSeenTimestamp) === isoDate
            );
        }

        userLogs.sort((a, b) => Number(b.loginTimestamp || 0) - Number(a.loginTimestamp || 0));

        tbody.innerHTML = "";
        if (userLogs.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center">No session records found for this date.</td></tr>`;
            return;
        }

        userLogs.forEach((log) => {
            const exps = Array.isArray(log.experiments) && log.experiments.length > 0
                ? log.experiments.map((e) => `${e.title || e.id} (${(e.mode || "2d").toUpperCase()})`).join(", ")
                : "None";

                        const rtdbUserSessions = this.liveRtdbSessions?.[log.uid] || null;
            const rtdbEntry = (rtdbUserSessions && log.token) ? rtdbUserSessions[log.token] : null;
            const isTrulyLive = log.status === "active" && Boolean(rtdbEntry);
            const statusBadge = log.status === "active"
                ? (isTrulyLive
                    ? `<span class="badge-student">ACTIVE</span>`
                    : `<span class="badge-super-admin">CLOSED</span>`)
                : `<span class="badge-teacher">ENDED</span>`;

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${log.date || "-"}<br><small style="color:var(--text-muted);">${log.day || ""}</small></td>
                <td>${log.loginTime || "-"}</td>
                <td>${log.logoutTime || "-"}</td>
                <td><strong>${log.durationFormatted || this.formatDuration(log.durationSeconds)}</strong></td>
                <td>${log.deviceName || "-"}</td>
                <td>${statusBadge}</td>
                <td style="min-width:160px;">${exps}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ========================================================
    // USER REGISTRATION, AUTO-PASSWORD & EDIT/DELETE DIRECTORY
    // ========================================================

    generateDefaultPassword(rawName, rawPhone) {
        const cleanName = (rawName || "").replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 5);
        const cleanPhone = (rawPhone || "").replace(/\D/g, "").slice(0, 10);
        if (!cleanName && !cleanPhone) return "";
        if (!cleanPhone) return cleanName;
        if (!cleanName) return cleanPhone;
        return `${cleanName}-${cleanPhone}`;
    }

    syncAutoPassword(role) {
        if (role === "teacher") {
            if (this.teacherPasswordManuallyEdited || !this.dom.teacherRegPassword) return;
            this.dom.teacherRegPassword.value = this.generateDefaultPassword(
                this.dom.teacherRegName?.value,
                this.dom.teacherRegPhone?.value
            );
        } else if (role === "student") {
            if (this.studentPasswordManuallyEdited || !this.dom.studentRegPassword) return;
            this.dom.studentRegPassword.value = this.generateDefaultPassword(
                this.dom.studentRegName?.value,
                this.dom.studentRegPhone?.value
            );
        }
    }

    async prepareNextUserId(role, targetInputId, prefix) {
        const input = document.getElementById(targetInputId);
        if (!input) return;
        input.value = "Fetching...";
        try {
            const snap = await getDocs(query(collection(db, "users"), where("role", "==", role)));
            const nextNum = (snap.size + 1).toString().padStart(2, "0");
            input.value = `${prefix}${nextNum}`;
        } catch (err) {
            input.value = `${prefix}01`;
        }
    }

    async handleCreateTeacher() {
        const userId = document.getElementById("teacherRegUserId").value.trim();
        const phone = document.getElementById("teacherRegPhone").value.trim();
        const name = document.getElementById("teacherRegName").value.trim();
        const email = document.getElementById("teacherRegEmail").value.trim();
        const password = document.getElementById("teacherRegPassword").value;
        const assigned = Array.from(document.querySelectorAll('input[name="assignedClass"]:checked')).map((cb) => cb.value);

        this.dom.teacherRegError.classList.add("hidden");
        if (assigned.length === 0) {
            this.dom.teacherRegError.textContent = "Please assign at least one class.";
            this.dom.teacherRegError.classList.remove("hidden");
            return;
        }

        try {
            const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
            await setDoc(doc(db, "users", cred.user.uid), {
                uid: cred.user.uid,
                userId,
                name,
                email,
                phone,
                role: "teacher",
                assignedClasses: assigned,
                status: "active",
                createdAt: new Date().toISOString()
            });
                        await signOut(secondaryAuth);
            this.dom.formRegisterTeacher.reset();
            this.dom.modalRegisterTeacher.classList.add("hidden");
            this.usersDirCache.teacher = [];
            if (this.usersDirRole === "teacher" && !this.dom.adminUsersDirectorySection?.classList.contains("hidden")) {
                this.loadUsersDirectoryList(true);
            }
} catch (err) {
            this.dom.teacherRegError.textContent = err.message;
            this.dom.teacherRegError.classList.remove("hidden");
        }
    }

    async handleCreateStudent() {
        const userId = document.getElementById("studentRegUserId").value.trim();
        const standard = document.getElementById("studentRegClass").value;
        const name = document.getElementById("studentRegName").value.trim();
        const email = document.getElementById("studentRegEmail").value.trim();
        const phone = document.getElementById("studentRegPhone").value.trim();
        const password = document.getElementById("studentRegPassword").value;

        this.dom.studentRegError.classList.add("hidden");

        try {
            const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
            await setDoc(doc(db, "users", cred.user.uid), {
                uid: cred.user.uid,
                userId,
                name,
                email,
                phone,
                standard,
                role: "student",
                status: "active",
                createdAt: new Date().toISOString()
            });
                        await signOut(secondaryAuth);
            this.dom.formRegisterStudent.reset();
            this.dom.modalRegisterStudent.classList.add("hidden");
            this.usersDirCache.student = [];
            if (this.usersDirRole === "student" && !this.dom.adminUsersDirectorySection?.classList.contains("hidden")) {
                this.loadUsersDirectoryList(true);
            }
            } catch (err) {
            this.dom.studentRegError.textContent = err.message;
            this.dom.studentRegError.classList.remove("hidden");
        }
    }

    openEditUserModal(uid, userData) {
        if (!this.dom.modalEditUser) return;
        const role = userData.role === "teacher" ? "teacher" : "student";

        this.dom.editUserError?.classList.add("hidden");
        this.dom.editUserUid.value = uid;
        this.dom.editUserRole.value = role;
        this.dom.editUserIdDisplay.value = userData.userId || "-";
        this.dom.editUserPhone.value = userData.phone || "";
        this.dom.editUserName.value = userData.name || "";
        this.dom.editUserEmail.value = userData.email || "";

        if (this.dom.editUserModalTitle) {
            this.dom.editUserModalTitle.textContent = role === "teacher"
                ? "Edit Faculty Profile"
                : "Edit Student Profile";
        }

        if (role === "teacher") {
            this.dom.editStudentClassGroup?.classList.add("hidden");
            this.dom.editTeacherClassesGroup?.classList.remove("hidden");
            const assigned = (userData.assignedClasses || []).map(String);
            document.querySelectorAll('input[name="editAssignedClass"]').forEach((cb) => {
                cb.checked = assigned.includes(String(cb.value));
            });
               } else {
            const stdVal = String(userData.standard || "10");
            this.dom.editTeacherClassesGroup?.classList.add("hidden");
            this.dom.editStudentClassGroup?.classList.remove("hidden");
            if (this.dom.editStudentClassSelect) {
                this.dom.editStudentClassSelect.value = stdVal;
            }
            const editClassWrap = document.getElementById("editStudentClassCustomSelect");
            if (editClassWrap) {
                const trigger = editClassWrap.querySelector(".custom-select-trigger");
                const labelSpan = trigger?.querySelector("span");
                if (trigger) trigger.setAttribute("data-value", stdVal);
                if (labelSpan) labelSpan.textContent = `Class ${stdVal}`;
                editClassWrap.querySelectorAll(".custom-option").forEach((opt) => {
                    opt.classList.toggle("selected", opt.getAttribute("data-value") === stdVal);
                });
            }
        }


        this.dom.modalEditUser.classList.remove("hidden");
        this.app.triggerHaptic?.(10);
    }

    async handleSaveEditedUser() {
        const uid = this.dom.editUserUid?.value;
        const role = this.dom.editUserRole?.value;
        const name = this.dom.editUserName?.value.trim() || "";
        const phone = this.dom.editUserPhone?.value.trim() || "";

        this.dom.editUserError?.classList.add("hidden");
        if (!uid || !name || !phone) {
            if (this.dom.editUserError) {
                this.dom.editUserError.textContent = "Please fill in all required fields.";
                this.dom.editUserError.classList.remove("hidden");
            }
            return;
        }

        const updatePayload = {
            name,
            phone,
            updatedAt: new Date().toISOString()
        };

        if (role === "teacher") {
            const assigned = Array.from(document.querySelectorAll('input[name="editAssignedClass"]:checked'))
                .map((cb) => cb.value);
            if (assigned.length === 0) {
                if (this.dom.editUserError) {
                    this.dom.editUserError.textContent = "Please assign at least one class.";
                    this.dom.editUserError.classList.remove("hidden");
                }
                return;
            }
            updatePayload.assignedClasses = assigned;
        } else {
            updatePayload.standard = String(this.dom.editStudentClassSelect?.value || "10");
        }

        try {
            if (this.dom.btnSubmitEditUser) {
                this.dom.btnSubmitEditUser.disabled = true;
                this.dom.btnSubmitEditUser.textContent = "Saving...";
            }
                        await updateDoc(doc(db, "users", uid), updatePayload);
            this.dom.modalEditUser?.classList.add("hidden");
            this.app.triggerHaptic?.(14);

            // Sync updated details in Users Directory cache & active Profile Detail Page
            const roleCache = this.usersDirCache[role] || [];
            const cachedIdx = roleCache.findIndex((u) => u.uid === uid);
            if (cachedIdx !== -1) {
                roleCache[cachedIdx] = { ...roleCache[cachedIdx], ...updatePayload };
            }
            if (this.selectedDirUser && this.selectedDirUser.uid === uid) {
                this.selectedDirUser = { ...this.selectedDirUser, ...updatePayload };
                this.openUserProfileDetail(this.selectedDirUser);
            }
                       if (!this.dom.usersDirListView?.classList.contains("hidden")) {
                this.renderUsersDirectoryCards();
            }



        } catch (err) {
            if (this.dom.editUserError) {
                this.dom.editUserError.textContent = "Update failed: " + err.message;
                this.dom.editUserError.classList.remove("hidden");
            }
        } finally {
            if (this.dom.btnSubmitEditUser) {
                this.dom.btnSubmitEditUser.disabled = false;
                this.dom.btnSubmitEditUser.textContent = "Save Changes";
            }
        }
    }

       async sendUserPasswordReset(email, displayName) {
        if (!email) {
            await this.app.nativeUI?.alert(
                "Missing Email",
                "No email address found for this user.",
                "warning"
            );
            return;
        }
        const confirmed = await this.app.nativeUI?.confirm(
            "Send Password Reset",
            `Send a password reset link to ${displayName} (${email})?`,
            { confirmText: "Send Link", cancelText: "Cancel", type: "info" }
        );
        if (!confirmed) return;

        try {
            await sendPasswordResetEmail(auth, email);
            this.app.triggerHaptic?.(14);
            await this.app.nativeUI?.alert(
                "Reset Link Sent",
                `Password reset link sent to ${email}.`,
                "success"
            );
        } catch (err) {
            await this.app.nativeUI?.alert(
                "Send Failed",
                "Failed to send reset link: " + err.message,
                "danger"
            );
        }
    }

    async handleDeleteUserProfile(uid, role, displayName) {
        const confirmed = await this.app.nativeUI?.confirm(
            "Delete User Profile",
            `Delete ${displayName}'s profile from DIGILAB?\n\nThey will no longer be able to sign in.`,
            { confirmText: "Delete", cancelText: "Cancel", type: "danger" }
        );
        if (!confirmed) return;

        try {
            await deleteDoc(doc(db, "users", uid));
            this.app.triggerHaptic?.(18);

            // Remove user from local cache and return to directory list
            this.usersDirCache[role] = (this.usersDirCache[role] || []).filter((u) => u.uid !== uid);
            if (this.selectedDirUser && this.selectedDirUser.uid === uid) {
                this.showUsersDirectoryList();
            }
            this.renderUsersDirectoryCards();
        } catch (err) {
            await this.app.nativeUI?.alert(
                "Delete Failed",
                "Failed to delete user profile: " + err.message,
                "danger"
            );
        }
    }

    

    async loadTeachersDirectory() {
        if (!this.dom.teachersTableBody) return;
        try {
            const snap = await getDocs(query(collection(db, "users"), where("role", "==", "teacher")));
            this.dom.teachersTableBody.innerHTML = "";
            if (snap.empty) {
                this.dom.teachersTableBody.innerHTML = `<tr><td colspan="6" class="text-center">No faculty members registered yet.</td></tr>`;
                return;
            }
            snap.forEach((docSnap) => {
                const t = docSnap.data();
                const isBlocked = t.status === "blocked";
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td><code>${t.userId || "-"}</code></td>
                    <td><strong>${t.name || "-"}</strong></td>
                    <td>${t.email || "-"}</td>
                    <td>${(t.assignedClasses || []).join(", ")}</td>
                    <td><span class="${isBlocked ? "badge-super-admin" : "badge-student"}">${isBlocked ? "BLOCKED" : "ACTIVE"}</span></td>
                    <td>
                        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                            <button type="button" class="btn-edit-row btn-edit-user">Edit</button>
                            <button type="button" class="btn-reset-row btn-reset-user">Reset</button>
                            <button type="button" class="btn-breadcrumb btn-toggle-user">${isBlocked ? "Unblock" : "Block"}</button>
                            <button type="button" class="btn-delete-row btn-delete-user">Delete</button>
                        </div>
                    </td>
                `;

                tr.querySelector(".btn-edit-user").addEventListener("click", () => this.openEditUserModal(docSnap.id, t));
                tr.querySelector(".btn-reset-user").addEventListener("click", () => this.sendUserPasswordReset(t.email, t.name || "Faculty"));
                tr.querySelector(".btn-toggle-user").addEventListener("click", async () => {
                    await updateDoc(doc(db, "users", docSnap.id), { status: isBlocked ? "active" : "blocked" });
                    this.loadTeachersDirectory();
                });
                tr.querySelector(".btn-delete-user").addEventListener("click", () => this.handleDeleteUserProfile(docSnap.id, "teacher", t.name || "this faculty member"));

                this.dom.teachersTableBody.appendChild(tr);
            });
        } catch (err) {
            console.warn("Teachers directory load warning:", err);
        }
    }

    async loadStudentsDirectory() {
        if (!this.dom.studentsTableBody) return;
        try {
            const snap = await getDocs(query(collection(db, "users"), where("role", "==", "student")));
            this.dom.studentsTableBody.innerHTML = "";
            if (snap.empty) {
                this.dom.studentsTableBody.innerHTML = `<tr><td colspan="6" class="text-center">No students enrolled yet.</td></tr>`;
                return;
            }
            snap.forEach((docSnap) => {
                const s = docSnap.data();
                const isBlocked = s.status === "blocked";
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td><code>${s.userId || "-"}</code></td>
                    <td><strong>${s.name || "-"}</strong></td>
                    <td>Class ${s.standard || "-"}</td>
                    <td>${s.phone || "-"}</td>
                    <td><span class="${isBlocked ? "badge-super-admin" : "badge-student"}">${isBlocked ? "BLOCKED" : "ACTIVE"}</span></td>
                    <td>
                        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                            <button type="button" class="btn-edit-row btn-edit-user">Edit</button>
                            <button type="button" class="btn-reset-row btn-reset-user">Reset</button>
                            <button type="button" class="btn-breadcrumb btn-toggle-user">${isBlocked ? "Unblock" : "Block"}</button>
                            <button type="button" class="btn-delete-row btn-delete-user">Delete</button>
                        </div>
                    </td>
                `;

                tr.querySelector(".btn-edit-user").addEventListener("click", () => this.openEditUserModal(docSnap.id, s));
                tr.querySelector(".btn-reset-user").addEventListener("click", () => this.sendUserPasswordReset(s.email, s.name || "Student"));
                tr.querySelector(".btn-toggle-user").addEventListener("click", async () => {
                    await updateDoc(doc(db, "users", docSnap.id), { status: isBlocked ? "active" : "blocked" });
                    this.loadStudentsDirectory();
                });
                tr.querySelector(".btn-delete-user").addEventListener("click", () => this.handleDeleteUserProfile(docSnap.id, "student", s.name || "this student"));

                this.dom.studentsTableBody.appendChild(tr);
            });
        } catch (err) {
            console.warn("Students directory load warning:", err);
        }
    }

    // ========================================================
    // EXPERIMENT CONTROLS & BULK ACTIONS
    // ========================================================

      async loadExperimentsForClass(classNum) {
        if (!this.dom.experimentsTableBody) return;
        this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="5" class="text-center">Loading registry records...</td></tr>`;

        try {
            const docSnap = await getDoc(doc(db, "lab_controls", `class_${classNum}`));
            const docData = docSnap.exists() ? docSnap.data() : {};
            const dbData = docData.experiments || {};
            const isExamLocked = docData.examLock === true;

            this.adminCachedClassControls = {
                classNum: classNum.toString(),
                examLock: isExamLocked,
                experiments: dbData
            };

            if (this.dom.adminExamLockToggle) {
                this.dom.adminExamLockToggle.checked = isExamLocked;
            }
            if (this.dom.adminExamLockBar) {
                this.dom.adminExamLockBar.classList.toggle("is-locked", isExamLocked);
            }

            this.renderFilteredAdminExperiments();
        } catch (err) {
            console.error("loadExperimentsForClass error:", err);
            const reason = err?.code || err?.message || "Unknown error";
            this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="color:var(--accent-red);">Failed to fetch controls: ${reason}</td></tr>`;
        }
    }


    renderFilteredAdminExperiments() {
        if (!this.dom.experimentsTableBody) return;
        const classNum = this.dom.adminClassSelector?.value || "10";
        const allForClass = this.app.registeredCatalog.filter((e) => e.standard === classNum.toString());

        const filtered = allForClass.filter((exp) => {
            const matchesSubject =
                this.adminExpSubjectFilter === "all" ||
                this.app.isSubjectMatch(exp.subject, this.adminExpSubjectFilter);
            const q = this.adminExpSearchQuery;
            const matchesQuery =
                !q ||
                exp.title.toLowerCase().includes(q) ||
                exp.id.toLowerCase().includes(q) ||
                exp.subject.toLowerCase().includes(q);
            return matchesSubject && matchesQuery;
        });

        if (this.dom.adminExpCountBadge) {
            this.dom.adminExpCountBadge.textContent = `${filtered.length} ${filtered.length === 1 ? "Module" : "Modules"}`;
        }

              if (filtered.length === 0) {
            const emptyMsg = allForClass.length === 0
                ? `No compiled modules for Standard ${classNum}.`
                : `No experiments match your current search/filter.`;
            this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="5" class="text-center">${emptyMsg}</td></tr>`;
            return;
        }


        const dbData = this.adminCachedClassControls?.experiments || {};
        this.app.renderExperimentsTable(classNum, filtered, dbData, this.dom.experimentsTableBody, true);
    }

    async toggleClassExamLock(classNum, isFrozen) {
        try {
            await setDoc(doc(db, "lab_controls", `class_${classNum}`), {
                standard: classNum.toString(),
                examLock: Boolean(isFrozen),
                updatedAt: new Date().toISOString()
            }, { merge: true });
            this.adminCachedClassControls.examLock = Boolean(isFrozen);
            if (this.dom.adminExamLockBar) {
                this.dom.adminExamLockBar.classList.toggle("is-locked", Boolean(isFrozen));
            }
            this.app.triggerHaptic?.(15);
              } catch (err) {
            if (this.dom.adminExamLockToggle) {
                this.dom.adminExamLockToggle.checked = !isFrozen;
            }
            await this.app.nativeUI?.alert(
                "Action Failed",
                "Failed to toggle Exam Freeze Mode: " + err.message,
                "danger"
            );
        }
    }

    async applyBulkExperimentMode(classNum, mode) {
        const classExps = this.app.registeredCatalog.filter((e) => e.standard === classNum.toString());
        if (classExps.length === 0) return;

        const label = mode === "unlocked" ? "UNLOCK" : mode === "locked" ? "LOCK" : "HIDE";
        const confirmed = await this.app.nativeUI?.confirm(
            `Bulk ${label}`,
            `Are you sure you want to ${label} all ${classExps.length} experiment(s) for Class ${classNum}?`,
            { confirmText: label, cancelText: "Cancel", type: mode === "unlocked" ? "info" : "warning" }
        );
        if (!confirmed) return;

        const experimentsPatch = {};
        classExps.forEach((exp) => {
            experimentsPatch[exp.id] = {
                statusMode: mode,
                isAvailable: mode !== "hidden",
                isLocked: mode === "locked"
            };
        });

        try {
            await setDoc(doc(db, "lab_controls", `class_${classNum}`), {
                standard: classNum.toString(),
                experiments: experimentsPatch,
                updatedAt: new Date().toISOString()
            }, { merge: true });
            this.app.triggerHaptic?.(18);
            this.loadExperimentsForClass(classNum);
        } catch (err) {
            await this.app.nativeUI?.alert(
                "Bulk Action Failed",
                "Bulk action failed: " + err.message,
                "danger"
            );
        }
    }


    // ========================================================
    // ADMIN DIRECT LAB EXPLORER
    // ========================================================

    showAdminLabSubjectsView() {
        const std = this.dom.adminLabClassSelector?.value || "10";
        this.dom.adminLabStandardBar?.classList.remove("hidden");
        this.dom.adminLabBreadcrumbContainer?.classList.add("hidden");
        this.dom.adminLabExperimentsView?.classList.add("hidden");
        this.dom.adminLabSubjectsView?.classList.remove("hidden");
        this.renderAdminLabSubjectCards(std);
    }

    renderAdminLabSubjectCards(standard) {
        if (!this.dom.adminLabSubjectsView) return;
        this.dom.adminLabSubjectsView.innerHTML = "";

        const allPossibleSubjects = [
            { id: "Physics", title: "Physics", icon: "🔭", desc: "Optics, Electrodynamics, Mechanics & Modern Physics Labs" },
            { id: "Chemistry", title: "Chemistry", icon: "🧪", desc: "Volumetric Analysis, Kinetics & Inorganic Qualitative Labs" },
            { id: "Biology", title: "Biology", icon: "🧬", desc: "Physiology, Genetics & Ecological Practicals" },
            { id: "Mathematics", title: "Mathematics", icon: "📐", desc: "Calculus, Vectors & 3D Analytical Geometry Labs" },
            { id: "Science 1", title: "Science Part 1", icon: "⚡", desc: "Physical Sciences, Electrodynamics & Chemical Systems" },
            { id: "Science 2", title: "Science Part 2", icon: "🌿", desc: "Biological & Environmental Sciences Modules" },
            { id: "General Science", title: `Class ${standard} General Science`, icon: "🔬", desc: "Fundamental Practical Curriculum Modules" }
        ];

        const availableSubjects = allPossibleSubjects.filter((sub) =>
            this.app.registeredCatalog.some((e) => e.standard === standard.toString() && this.app.isSubjectMatch(e.subject, sub.id))
        );

        if (availableSubjects.length === 0) {
            this.dom.adminLabSubjectsView.innerHTML = `<div class="admin-placeholder-box"><p>No active laboratory modules compiled for Class ${standard} yet.</p></div>`;
            return;
        }

        availableSubjects.forEach((sub) => {
            const card = document.createElement("div");
            card.className = "subject-card";
            card.innerHTML = `
                <div>
                    <div class="subject-card-icon">${sub.icon}</div>
                    <div class="subject-card-title">${sub.title}</div>
                    <div class="subject-card-desc">${sub.desc}</div>
                </div>
                <button class="btn-primary" style="margin-top:14px;">Open Laboratory →</button>
            `;
            card.addEventListener("click", () => this.openAdminLabExperiments(sub.id, sub.title));
            this.dom.adminLabSubjectsView.appendChild(card);
        });
    }

    openAdminLabExperiments(subjectId, subjectTitle, fromPopState = false) {
        const std = this.dom.adminLabClassSelector?.value || "10";
        this.app.selectedSubject = subjectId;
        this.app.selectedSubjectTitle = subjectTitle;
        this.dom.adminLabStandardBar?.classList.add("hidden");
        this.dom.adminLabSubjectsView?.classList.add("hidden");
        this.dom.adminLabBreadcrumbContainer?.classList.remove("hidden");
        this.dom.adminLabExperimentsView?.classList.remove("hidden");
        if (this.dom.adminSelectedSubjectTitle) this.dom.adminSelectedSubjectTitle.textContent = `${subjectTitle} Laboratory`;
        if (this.dom.adminSelectedSubjectSub) this.dom.adminSelectedSubjectSub.textContent = `All compiled practicals for Standard ${std}.`;
        if (!fromPopState) {
            this.app.pushNavRoute("practicals", { standard: std, subjectId, subjectTitle });
        }
        this.loadAdminExperimentCards(std, subjectId);
    }

    loadAdminExperimentCards(standard, subjectId) {
        if (!this.dom.adminExperimentCardsDeck) return;
        this.dom.adminExperimentCardsDeck.innerHTML = "";

        const matched = this.app.registeredCatalog.filter(
            (e) => e.standard === standard.toString() && this.app.isSubjectMatch(e.subject, subjectId)
        );

        if (matched.length === 0) {
            this.dom.adminExperimentCardsDeck.innerHTML = `<p>No practicals discovered for this discipline.</p>`;
            return;
        }

        matched.forEach((exp) => {
            const card = document.createElement("div");
            card.className = "experiment-card";
            card.innerHTML = `
                <div>
                    <span class="experiment-card-badge badge-unlocked">UNRESTRICTED ACCESS</span>
                    <div class="experiment-card-title">${exp.title}</div>
                    <div class="experiment-card-desc">Simulated hardware apparatus ready for empirical telemetry.</div>
                </div>
                <button class="btn-launch-exp">Start</button>
            `;
            card.querySelector(".btn-launch-exp").addEventListener("click", () => {
                this.app.launchExperimentSimulation(exp);
            });
            this.dom.adminExperimentCardsDeck.appendChild(card);
        });
    }
}
