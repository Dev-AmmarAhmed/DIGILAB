import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import {
    firebaseConfig,
    auth,
    db,
    rtdb,
    SUPER_ADMIN_UID,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    collection,
    getDocs,
    query,
    where,
    ref,
    set,
    remove,
    onDisconnect,
    serverTimestamp
} from "./firebase.js";
import { DigiLabEngine } from "./engine.js";
import { DigiLabUIManager } from "./ui-manager.js";
import {
    showNativeAlert,
    showNativeConfirm,
    openNativeDatePicker,
    openNativeTimePicker,
    updateNativeDateTrigger,
    updateNativeTimeTrigger
} from "./native-ui.js";

class DigiLabApp {
    constructor() {
        this.currentUser = null;
        this.userRole = null;
        this.userData = null;
        this.currentLang = localStorage.getItem('digilab_lang') || 'en';
        this.selectedSubject = 'Science 1';

        this.engine = null;
        this.uiManager = null;
        this.activeSimExperiment = null;
        this.activeExpConfig = null;
        this.activeRenderMode = '2d';
        this.registeredCatalog = [];
        this.selectedSubjectTitle = 'Science Part 1';
        this.isHandlingPopState = false;

                      // Dynamically loaded ONLY after verifying SUPER_ADMIN or admin role
        this.adminControls = null;
        this.activeExpLangPolicy = 'both';

          
              // Session audit state (RTDB live token + Firestore permanent log + local foreground heartbeat)
        this.activeSession = null;
        this.sessionStorageKey = 'digilab_active_session';
        this.isFlushingSession = false;
        this.sessionHeartbeatId = null;
        this.activeExperimentTracker = null;

                // Live countdown interval reference for suspended account screen
        this.suspensionTimerId = null;

        // Shared in-app native UI helpers (available to dynamically loaded modules)
        this.nativeUI = {
            alert: showNativeAlert,
            confirm: showNativeConfirm,
            openDatePicker: openNativeDatePicker,
            openTimePicker: openNativeTimePicker,
            updateDateTrigger: updateNativeDateTrigger,
            updateTimeTrigger: updateNativeTimeTrigger
        };

        this.labSettings = this.loadLabSettings();

        this.initDOMElements();
        this.initTheme();
        this.initCustomSelectors();
        this.initNavigationHistory();
        this.bindEvents();
        this.initSimulationInfrastructure();
        this.applyLabSettings();
        this.bootstrapApp();
    }


    initDOMElements() {
               this.dom = {
            loadingOverlay: document.getElementById('appLoadingOverlay'),
            practicalLoadingOverlay: document.getElementById('practicalLoadingOverlay'),
            offlineBlockerOverlay: document.getElementById('offlineBlockerOverlay'),
            offlineStatusText: document.getElementById('offlineStatusText'),
            btnRetryNetwork: document.getElementById('btnRetryNetwork'),
            btnCloseOfflineApp: document.getElementById('btnCloseOfflineApp'),
            authSection: document.getElementById('authSection'),
     adminView: document.getElementById('adminDashboardView'),
            teacherView: document.getElementById('teacherDashboardView'),
            studentView: document.getElementById('studentDashboardView'),
            simWorkspaceView: document.getElementById('simulationWorkspaceView'),

                        // Authentication & Password Reset
            loginForm: document.getElementById('loginForm'),
            loginIdentifier: document.getElementById('loginIdentifier'),
            loginPassword: document.getElementById('loginPassword'),
            loginSubmitBtn: document.getElementById('loginSubmitBtn'),
            authErrorMessage: document.getElementById('authErrorMessage'),
            btnShowForgotPassword: document.getElementById('btnShowForgotPassword'),
            forgotPasswordBox: document.getElementById('forgotPasswordBox'),
            resetEmailInput: document.getElementById('resetEmailInput'),
            resetStatusMessage: document.getElementById('resetStatusMessage'),
            btnSendResetLink: document.getElementById('btnSendResetLink'),
            btnCancelForgotPassword: document.getElementById('btnCancelForgotPassword'),

            // Header & Kebab Menu
            userProfileBadge: document.getElementById('userProfileBadge'),
            userRoleTag: document.getElementById('userRoleTag'),
            userNameDisplay: document.getElementById('userNameDisplay'),
            userMenuBtn: document.getElementById('userMenuBtn'),
            userDropdownMenu: document.getElementById('userDropdownMenu'),
                        themePillButtons: document.querySelectorAll('.theme-pill-btn'),
            openSettingsModalBtn: document.getElementById('openSettingsModalBtn'),
            logoutBtn: document.getElementById('logoutBtn'),

            // Laboratory Settings Modal
            modalLabSettings: document.getElementById('modalLabSettings'),
            settingsGraphicsDesc: document.getElementById('settingsGraphicsDesc'),
            gfxChoiceButtons: document.querySelectorAll('.gfx-choice-btn'),
                       toggleFpsBadgeInput: document.getElementById('toggleFpsBadgeInput'),
            toggleTelemetryInput: document.getElementById('toggleTelemetryInput'),
            toggleGridOverlayInput: document.getElementById('toggleGridOverlayInput'),
            toggleHapticsInput: document.getElementById('toggleHapticsInput'),
            btnResetLabSettings: document.getElementById('btnResetLabSettings'),
            btnDoneLabSettings: document.getElementById('btnDoneLabSettings'),

            // Admin Drawer & Sections
            adminHamburgerBtn: document.getElementById('adminHamburgerBtn'),
            adminNavDrawerOverlay: document.getElementById('adminNavDrawerOverlay'),
            btnCloseAdminDrawer: document.getElementById('btnCloseAdminDrawer'),
                                 btnAdminNavUsers: document.getElementById('btnAdminNavUsers'),
            btnAdminNavAccessLab: document.getElementById('btnAdminNavAccessLab'),
            btnAdminNavUsersDirectory: document.getElementById('btnAdminNavUsersDirectory'),
            btnAdminNavLogs: document.getElementById('btnAdminNavLogs'),
            adminUsersManagementSection: document.getElementById('adminUsersManagementSection'),
            adminAccessLabSection: document.getElementById('adminAccessLabSection'),
            adminUsersDirectorySection: document.getElementById('adminUsersDirectorySection'),
            adminLogsSection: document.getElementById('adminLogsSection'),

            // Admin Session Logs & Analytics View
            logsCacheStatusBadge: document.getElementById('logsCacheStatusBadge'),
            btnSyncLogsNow: document.getElementById('btnSyncLogsNow'),
            logsProfilesListView: document.getElementById('logsProfilesListView'),
            logsSearchInput: document.getElementById('logsSearchInput'),
            logsClassFilter: document.getElementById('logsClassFilter'),
            logsDateFilter: document.getElementById('logsDateFilter'),
            btnClearLogsFilters: document.getElementById('btnClearLogsFilters'),
            logsResultsMeta: document.getElementById('logsResultsMeta'),
            logsStudentListContainer: document.getElementById('logsStudentListContainer'),
            logsStudentDetailView: document.getElementById('logsStudentDetailView'),
            btnBackToLogsList: document.getElementById('btnBackToLogsList'),
            btnOpenSpecificDateModal: document.getElementById('btnOpenSpecificDateModal'),
            logsDetailAvatar: document.getElementById('logsDetailAvatar'),
            logsDetailName: document.getElementById('logsDetailName'),
            logsDetailUserId: document.getElementById('logsDetailUserId'),
            logsDetailClass: document.getElementById('logsDetailClass'),
            logsDetailLastSeen: document.getElementById('logsDetailLastSeen'),
            logsDetailTotalSessions: document.getElementById('logsDetailTotalSessions'),
            logsDetailTotalDuration: document.getElementById('logsDetailTotalDuration'),
            logsDetailTotalExperiments: document.getElementById('logsDetailTotalExperiments'),
            logsChartSubtitle: document.getElementById('logsChartSubtitle'),
            studentActivityChart: document.getElementById('studentActivityChart'),
                      modalSpecificDateLogs: document.getElementById('modalSpecificDateLogs'),
            specificModalTitle: document.getElementById('specificModalTitle'),
            specificDateInput: document.getElementById('specificDateInput'),
            btnShowAllStudentLogs: document.getElementById('btnShowAllStudentLogs'),
            specificDateLogsTableBody: document.getElementById('specificDateLogsTableBody'),

                    // Admin Users Directory & Profile Detail View
            usersDirCountBadge: document.getElementById('usersDirCountBadge'),
            btnRefreshUsersDir: document.getElementById('btnRefreshUsersDir'),
            btnNewRegistration: document.getElementById('btnNewRegistration'),
            newRegistrationMenu: document.getElementById('newRegistrationMenu'),
            btnRegOptionTeacher: document.getElementById('btnRegOptionTeacher'),
            btnRegOptionStudent: document.getElementById('btnRegOptionStudent'),
            usersDirListView: document.getElementById('usersDirListView'),
            btnDirTabTeachers: document.getElementById('btnDirTabTeachers'),
            btnDirTabStudents: document.getElementById('btnDirTabStudents'),
            usersDirSearchInput: document.getElementById('usersDirSearchInput'),
            btnClearUsersDirSearch: document.getElementById('btnClearUsersDirSearch'),
            usersDirCardsContainer: document.getElementById('usersDirCardsContainer'),
            usersDirProfileView: document.getElementById('usersDirProfileView'),
            btnBackToUsersDirList: document.getElementById('btnBackToUsersDirList'),
            btnEditSelectedProfile: document.getElementById('btnEditSelectedProfile'),
            usersDirProfileAvatar: document.getElementById('usersDirProfileAvatar'),
            usersDirProfileName: document.getElementById('usersDirProfileName'),
            usersDirProfileRoleBadge: document.getElementById('usersDirProfileRoleBadge'),
            usersDirProfileStatusBadge: document.getElementById('usersDirProfileStatusBadge'),
            usersDirProfileUsername: document.getElementById('usersDirProfileUsername'),
            usersDirProfileClassLabel: document.getElementById('usersDirProfileClassLabel'),
            usersDirProfileClass: document.getElementById('usersDirProfileClass'),
            usersDirProfilePhone: document.getElementById('usersDirProfilePhone'),
            usersDirProfileEmail: document.getElementById('usersDirProfileEmail'),
                        usersDirProfileLastSeen: document.getElementById('usersDirProfileLastSeen'),
            usersDirProfileTotalExps: document.getElementById('usersDirProfileTotalExps'),
            usersDirProfileActiveMins: document.getElementById('usersDirProfileActiveMins'),

            // User Actions & Timed Suspension Modals (Admin Profile Page)
            btnOpenUserActionsModal: document.getElementById('btnOpenUserActionsModal'),
            modalUserActions: document.getElementById('modalUserActions'),
            userActionsModalTitle: document.getElementById('userActionsModalTitle'),
            btnActionBlockUser: document.getElementById('btnActionBlockUser'),
            btnActionSuspendUser: document.getElementById('btnActionSuspendUser'),
            btnActionResetUser: document.getElementById('btnActionResetUser'),
            btnActionDeleteUser: document.getElementById('btnActionDeleteUser'),
            modalSuspendUser: document.getElementById('modalSuspendUser'),
            suspendModalTitle: document.getElementById('suspendModalTitle'),
            formSuspendUser: document.getElementById('formSuspendUser'),
            suspendUntilDate: document.getElementById('suspendUntilDate'),
            suspendUntilTime: document.getElementById('suspendUntilTime'),
            suspendUserError: document.getElementById('suspendUserError'),
            btnConfirmSuspendUser: document.getElementById('btnConfirmSuspendUser'),

            // Account Suspended Full-Screen View
            suspendedAccountView: document.getElementById('suspendedAccountView'),
            suspendedMenuBtn: document.getElementById('suspendedMenuBtn'),
            suspendedDropdownMenu: document.getElementById('suspendedDropdownMenu'),
            btnSuspendedLogout: document.getElementById('btnSuspendedLogout'),
            suspendedCountdownTimer: document.getElementById('suspendedCountdownTimer'),
            suspendedUntilDisplay: document.getElementById('suspendedUntilDisplay'),
            btnSuspendedRetryLogin: document.getElementById('btnSuspendedRetryLogin'),

            // Admin Controls & Directories
            openRegisterTeacherModalBtn: document.getElementById('openRegisterTeacherModalBtn'),
            openRegisterStudentModalBtn: document.getElementById('openRegisterStudentModalBtn'),
            modalRegisterTeacher: document.getElementById('modalRegisterTeacher'),
            modalRegisterStudent: document.getElementById('modalRegisterStudent'),
            formRegisterTeacher: document.getElementById('formRegisterTeacher'),
            formRegisterStudent: document.getElementById('formRegisterStudent'),
                        // Registration Auto-Password Inputs
            teacherRegName: document.getElementById('teacherRegName'),
            teacherRegPhone: document.getElementById('teacherRegPhone'),
            teacherRegPassword: document.getElementById('teacherRegPassword'),
            studentRegName: document.getElementById('studentRegName'),
            studentRegPhone: document.getElementById('studentRegPhone'),
            studentRegPassword: document.getElementById('studentRegPassword'),
            teacherRegError: document.getElementById('teacherRegError'),
            studentRegError: document.getElementById('studentRegError'),

            // Edit User Modal (Teacher / Student)
            modalEditUser: document.getElementById('modalEditUser'),
            editUserModalTitle: document.getElementById('editUserModalTitle'),
            formEditUser: document.getElementById('formEditUser'),
            editUserUid: document.getElementById('editUserUid'),
            editUserRole: document.getElementById('editUserRole'),
            editUserIdDisplay: document.getElementById('editUserIdDisplay'),
            editUserPhone: document.getElementById('editUserPhone'),
            editUserName: document.getElementById('editUserName'),
            editUserEmail: document.getElementById('editUserEmail'),
            editStudentClassGroup: document.getElementById('editStudentClassGroup'),
            editStudentClassSelect: document.getElementById('editStudentClassSelect'),
            editTeacherClassesGroup: document.getElementById('editTeacherClassesGroup'),
            editUserError: document.getElementById('editUserError'),
            btnSubmitEditUser: document.getElementById('btnSubmitEditUser'),

            adminClassSelector: document.getElementById('adminClassSelector'),
adminExpCountBadge: document.getElementById('adminExpCountBadge'),
            adminExamLockBar: document.getElementById('adminExamLockBar'),
            adminExamLockToggle: document.getElementById('adminExamLockToggle'),
            adminExpSearchInput: document.getElementById('adminExpSearchInput'),
            adminExpSubjectFilter: document.getElementById('adminExpSubjectFilter'),
            btnBulkUnlockAll: document.getElementById('btnBulkUnlockAll'),
            btnBulkLockAll: document.getElementById('btnBulkLockAll'),
            btnBulkHideAll: document.getElementById('btnBulkHideAll'),
            experimentsTableBody: document.getElementById('experimentsTableBody'),
teachersTableBody: document.getElementById('teachersTableBody'),
            studentsTableBody: document.getElementById('studentsTableBody'),
            adminTabs: document.querySelectorAll('.admin-tab-btn'),
            adminTabContents: document.querySelectorAll('.admin-tab-content'),
            modalCloseButtons: document.querySelectorAll('.btn-close-modal'),

            // Admin Direct Lab Explorer
            adminLabClassSelector: document.getElementById('adminLabClassSelector'),
            adminLabStandardBar: document.getElementById('adminLabStandardBar'),
            adminLabSubjectsView: document.getElementById('adminLabSubjectsView'),
            adminLabExperimentsView: document.getElementById('adminLabExperimentsView'),
            adminExperimentCardsDeck: document.getElementById('adminExperimentCardsDeck'),
            adminLabBreadcrumbContainer: document.getElementById('adminLabBreadcrumbContainer'),
            btnAdminBackToSubjects: document.getElementById('btnAdminBackToSubjects'),
            adminSelectedSubjectTitle: document.getElementById('adminSelectedSubjectTitle'),
            adminSelectedSubjectSub: document.getElementById('adminSelectedSubjectSub'),

            // Teacher Console
            teacherAssignedDisplay: document.getElementById('teacherAssignedClassesDisplay'),
            teacherClassSelector: document.getElementById('teacherClassSelector'),
            teacherClassCustomSelect: document.getElementById('teacherClassCustomSelect'),
            teacherClassCustomOptions: document.getElementById('teacherClassCustomOptions'),
            teacherExperimentsTableBody: document.getElementById('teacherExperimentsTableBody'),
            teacherStudentsTableBody: document.getElementById('teacherStudentsTableBody'),
            teacherTabs: document.querySelectorAll('.teacher-tab-btn'),
            teacherTabContents: document.querySelectorAll('.teacher-tab-content'),

            // Student Station
            studentClassDisplay: document.getElementById('studentClassDisplay'),
            studentSubjectsView: document.getElementById('studentSubjectsView'),
            studentExperimentsView: document.getElementById('studentExperimentsView'),
            studentExperimentCardsDeck: document.getElementById('studentExperimentCardsDeck'),
            studentBreadcrumbContainer: document.getElementById('studentBreadcrumbContainer'),
            btnBackToSubjects: document.getElementById('btnBackToSubjects'),
            currentSelectedSubjectTitle: document.getElementById('currentSelectedSubjectTitle'),
            currentSelectedSubjectSub: document.getElementById('currentSelectedSubjectSub'),

            // Simulation Workspace
            container3D: document.getElementById('digiLab3DContainer'),
            simCanvas: document.getElementById('digiLabCanvas'),
            fpsBadge: document.getElementById('fpsCounter'),
            simExperimentMeta: document.getElementById('simExperimentMeta'),
            simExperimentTitle: document.getElementById('simExperimentTitle'),
            simDynamicControlsContainer: document.getElementById('simDynamicControlsContainer'),
                        adminRenderModeSwitcher: document.getElementById('adminRenderModeSwitcher'),
            btnMode2D: document.getElementById('btnMode2D'),
            btnMode3D: document.getElementById('btnMode3D'),
            btnExitSimulation: document.getElementById('btnExitSimulation'),
            btnResetSimulation: document.getElementById('btnResetSimulation'),
            btnToggleFullscreen: document.getElementById('btnToggleFullscreen'),
            iconEnterFS: document.getElementById('iconEnterFS'),
            iconExitFS: document.getElementById('iconExitFS'),
            btnLangEN: document.getElementById('btnLangEN'),
            btnLangUR: document.getElementById('btnLangUR'),
            zoomRangeSlider: document.getElementById('zoomRangeSlider'),
            zoomPercentDisplay: document.getElementById('zoomPercentDisplay'),
            btnZoomIn: document.getElementById('btnZoomIn'),
            btnZoomOut: document.getElementById('btnZoomOut'),

            // Popovers & Drawers
            stageNoteCard: document.getElementById('stageNoteCard'),
            stageNoteTitle: document.getElementById('stageNoteTitle'),
            stageNoteBody: document.getElementById('stageNoteBody'),
            btnCloseStageNote: document.getElementById('btnCloseStageNote'),
            instrumentPopover: document.getElementById('instrumentPopover'),
            popoverInstrumentName: document.getElementById('popoverInstrumentName'),
            btnPopoverInfo: document.getElementById('btnPopoverInfo'),
            btnClosePopover: document.getElementById('btnClosePopover'),
            btnTopInfoDrawer: document.getElementById('btnTopInfoDrawer'),
            apparatusDrawerOverlay: document.getElementById('apparatusDrawerOverlay'),
            btnCloseApparatusDrawer: document.getElementById('btnCloseApparatusDrawer'),
            drawerApparatusList: document.getElementById('drawerApparatusList')
        };
    }

        // ========================================================
    // LABORATORY SETTINGS PERSISTENCE & HARDWARE SYNC
    // ========================================================

        loadLabSettings() {
        const defaults = {
            graphics: 'high',
            showFps: false,
            showTelemetry: true,
            showGrid: true,
            haptics: true
        };

        try {
            const raw = localStorage.getItem('digilab_settings');
            if (!raw) return defaults;
            return { ...defaults, ...JSON.parse(raw) };
        } catch (err) {
            return defaults;
        }
    }

    saveLabSettings() {
        try {
            localStorage.setItem('digilab_settings', JSON.stringify(this.labSettings));
        } catch (err) {
            console.warn("Unable to persist lab settings:", err);
        }
    }

    triggerHaptic(ms = 10) {
        if (!this.labSettings?.haptics) return;
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try {
                navigator.vibrate(ms);
            } catch (err) {}
        }
    }

    syncSettingsModalUI() {
        const gfx = this.labSettings.graphics || 'high';
        this.dom.gfxChoiceButtons?.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.gfx === gfx);
        });

        if (this.dom.settingsGraphicsDesc) {
            const descMap = {
                low: "Low • 1x Battery Saver (60 FPS)",
                medium: "Medium • 1.5x Balanced Render",
                high: "High • Ultra Crisp 2x Render"
            };
            this.dom.settingsGraphicsDesc.textContent = descMap[gfx] || descMap.high;
        }

                if (this.dom.toggleFpsBadgeInput) {
            this.dom.toggleFpsBadgeInput.checked = Boolean(this.labSettings.showFps);
        }
        if (this.dom.toggleTelemetryInput) {
            this.dom.toggleTelemetryInput.checked = this.labSettings.showTelemetry !== false;
        }
        if (this.dom.toggleGridOverlayInput) {
            this.dom.toggleGridOverlayInput.checked = Boolean(this.labSettings.showGrid);
        }

        if (this.dom.toggleHapticsInput) {
            this.dom.toggleHapticsInput.checked = Boolean(this.labSettings.haptics);
        }
    }

    applyLabSettings() {
        this.syncSettingsModalUI();

        if (this.dom.fpsBadge) {
            this.dom.fpsBadge.classList.toggle('hidden', !this.labSettings.showFps);
        }

        if (this.engine) {
            if (typeof this.engine.setGraphicsQuality === 'function') {
                this.engine.setGraphicsQuality(this.labSettings.graphics);
            }
            if (typeof this.engine.setGridVisible === 'function') {
                this.engine.setGridVisible(this.labSettings.showGrid);
            }
        }
    }

    // ========================================================
    // THEME & CUSTOM NATIVE DROPDOWNS
    // ========================================================

    initTheme() {
        const savedTheme = localStorage.getItem('digilab_theme') || 'dark';
        this.applyTheme(savedTheme);
    }

        applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('digilab_theme', theme);
        this.dom.themePillButtons?.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.themeVal === theme);
        });
        if (this.engine && typeof this.engine.sync3DTheme === 'function') {
            this.engine.sync3DTheme();
        }
    }

    initCustomSelectors() {
        document.querySelectorAll('.custom-select-wrapper').forEach(wrapper => {
            const trigger = wrapper.querySelector('.custom-select-trigger');
            const optionsBox = wrapper.querySelector('.custom-select-options');
            const hiddenInput = wrapper.querySelector('input[type="hidden"]');
            if (!trigger || !optionsBox || !hiddenInput) return;

            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                document.querySelectorAll('.custom-select-wrapper').forEach(other => {
                    if (other !== wrapper) {
                        other.classList.remove('open');
                        other.querySelector('.custom-select-options')?.classList.add('hidden');
                    }
                });
                wrapper.classList.toggle('open');
                optionsBox.classList.toggle('hidden');
            });

            optionsBox.querySelectorAll('.custom-option').forEach(opt => {
                opt.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const val = opt.dataset.value;
                    hiddenInput.value = val;
                    trigger.dataset.value = val;
                    const labelSpan = trigger.querySelector('span');
                    if (labelSpan) labelSpan.textContent = opt.textContent;
                    else trigger.textContent = opt.textContent;

                    optionsBox.querySelectorAll('.custom-option').forEach(o => o.classList.remove('selected'));
                    opt.classList.add('selected');

                    wrapper.classList.remove('open');
                    optionsBox.classList.add('hidden');
                    hiddenInput.dispatchEvent(new Event('change'));
                });
            });
        });

                   document.addEventListener('click', () => {
            document.querySelectorAll('.custom-select-wrapper').forEach(wrapper => {
                wrapper.classList.remove('open');
                wrapper.querySelector('.custom-select-options')?.classList.add('hidden');
            });
            this.dom.userDropdownMenu?.classList.add('hidden');
            this.dom.suspendedDropdownMenu?.classList.add('hidden');
            this.dom.newRegistrationMenu?.classList.add('hidden');
            this.dom.btnNewRegistration?.setAttribute('aria-expanded', 'false');
        });


    }

    // ========================================================
    // MULTI-STEP PHONE BACK BUTTON & HISTORY STACK ENGINE
    // ========================================================

    initNavigationHistory() {
        if (!window.history.state || !window.history.state.digilabRoute) {
            window.history.replaceState({ digilabRoute: 'root' }, '');
        }

        window.addEventListener('popstate', (e) => {
            const state = e.state || { digilabRoute: 'root' };
            this.isHandlingPopState = true;

            try {
                // Close any open drawers or modals first
                if (this.dom.apparatusDrawerOverlay && !this.dom.apparatusDrawerOverlay.classList.contains('hidden')) {
                    this.closeApparatusDrawer();
                }
                if (this.dom.adminNavDrawerOverlay && !this.dom.adminNavDrawerOverlay.classList.contains('hidden')) {
                    this.dom.adminNavDrawerOverlay.classList.add('hidden');
                }

                // If currently inside Simulation Workspace, exit cleanly back to subject practicals
                if (document.body.classList.contains('in-simulation')) {
                    this.exitSimulation(true);
                    return;
                }

                              if (state.digilabRoute === 'practicals') {
                    if (this.isAdminUser() && this.adminControls) {
                        this.adminControls.openAdminLabExperiments(
                            state.subjectId || this.selectedSubject,
                            state.subjectTitle || this.selectedSubjectTitle,
                            true
                        );
                    } else if (this.userRole === 'student') {
                        this.openSubjectExperiments(
                            state.subjectId || this.selectedSubject,
                            state.subjectTitle || this.selectedSubjectTitle,
                            true
                        );
                    }
                } else if (state.digilabRoute === 'subjects') {
                    if (this.isAdminUser() && this.adminControls) {
                        this.adminControls.showAdminLabSubjectsView(true);
                    } else if (this.userRole === 'student') {
                        this.showStudentSubjectsView(true);
                    }
                } else {
                                     // Root route reached: return to default dashboard root (next back exits to phone home)
                    if (this.isAdminUser() && this.adminControls) {
                        this.adminControls.switchAdminSection('home', true);
                    } else if (this.userRole === 'student') {
                        this.showStudentSubjectsView(true);
                    }

                }

            } finally {
                this.isHandlingPopState = false;
            }
        });
    }

    pushNavRoute(route, payload = {}) {
        if (this.isHandlingPopState) return;
        const current = window.history.state;
        if (
            current &&
            current.digilabRoute === route &&
            current.subjectId === payload.subjectId &&
            current.expId === payload.expId
        ) {
            return;
        }
        window.history.pushState({ digilabRoute: route, ...payload }, '');
    }

    // ========================================================
    // BOOTSTRAP & LIGHTWEIGHT REGISTRY CATALOG
    // ========================================================

       async bootstrapApp() {
        const isOnline = await this.checkInternetConnectivity();
        if (!isOnline) {
            this.hideLoader();
            this.showOfflineBlocker(true);
            return;
        }

        this.showOfflineBlocker(false);

        setTimeout(() => {
            if (this.dom.loadingOverlay && !this.dom.loadingOverlay.classList.contains('hidden')) {
                this.hideLoader();
            }
        }, 2500);

        try {
            await this.loadRegistryCatalog();
        } catch (err) {
            console.warn("Catalog indexing warning:", err);
        } finally {
            this.initSessionLifecycleListeners();
            this.initAuthListener();
        }
    }

    /**
     * Checks active internet connectivity with a single lightweight ping (no polling).
     */
    async checkInternetConnectivity() {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return false;
        }

        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), 3500) : null;

        try {
            await fetch(`${firebaseConfig.databaseURL}/.json?shallow=true`, {
                method: 'GET',
                cache: 'no-store',
                mode: 'no-cors',
                signal: controller ? controller.signal : undefined
            });
            return true;
        } catch (err) {
            return false;
        } finally {
            if (timeoutId) clearTimeout(timeoutId);
        }
    }

    showOfflineBlocker(visible, hintMessage = '') {
        if (!this.dom.offlineBlockerOverlay) return;
        this.dom.offlineBlockerOverlay.classList.toggle('hidden', !visible);

        if (this.dom.offlineStatusText) {
            if (hintMessage) {
                this.dom.offlineStatusText.textContent = hintMessage;
                this.dom.offlineStatusText.classList.remove('hidden');
            } else {
                this.dom.offlineStatusText.textContent = '';
                this.dom.offlineStatusText.classList.add('hidden');
            }
        }
    }

    // ========================================================
    // ZERO-POLLING SESSION AUDIT (RTDB TOKEN + FIRESTORE LOG)
    // ========================================================

       initSessionLifecycleListeners() {
        // Flush duration & experiments when app is hidden; resume local heartbeat & active experiment timer when visible
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden' && this.activeSession) {
                this.pauseActiveExperimentTimer();
                this.stopSessionHeartbeat();
                this.flushSessionToFirestore(false);
            } else if (document.visibilityState === 'visible' && this.activeSession) {
                this.resumeActiveExperimentTimer();
                this.saveSessionBackup();
                this.startSessionHeartbeat();
            }
        });

        window.addEventListener('pagehide', () => {
            this.pauseActiveExperimentTimer();
            this.stopSessionHeartbeat();
            if (this.activeSession) {
                this.flushSessionToFirestore(true);
            }
        });
    }


      startSessionHeartbeat() {
        this.stopSessionHeartbeat();
        if (!this.activeSession) return;

        // Local-only foreground heartbeat: 0 RTDB writes and 0 Firestore writes during active usage
        this.sessionHeartbeatId = setInterval(() => {
            if (!this.activeSession || document.visibilityState !== 'visible') return;
            this.activeSession.lastSeenTimestamp = Date.now();
            this.saveSessionBackup();
        }, 60000);
    }


    stopSessionHeartbeat() {
        if (this.sessionHeartbeatId) {
            clearInterval(this.sessionHeartbeatId);
            this.sessionHeartbeatId = null;
        }
    }


    generateSessionToken() {
        const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `SESS_${Date.now()}_${rand}`;
    }

        async getReadableDeviceName() {
        const ua = navigator.userAgent || '';
        const platform = navigator.userAgentData?.platform || '';

        // 1. Prefer modern Client Hints API (recovers real model in Chrome/Edge despite UA reduction)
        if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
            try {
                const hints = await navigator.userAgentData.getHighEntropyValues(['model', 'platform']);
                const hintModel = (hints.model || '').trim();
                const hintPlatform = (hints.platform || platform || '').trim();
                if (hintModel && hintModel.toLowerCase() !== 'k') {
                    const label = /android/i.test(hintPlatform) ? 'Android' : (hintPlatform || 'Device');
                    return `${label} (${hintModel})`;
                }
            } catch (err) {
                // Fall back to User-Agent parsing if hints are blocked
            }
        }

        // 2. Fallback: Legacy User-Agent parsing (works in Acode/WebView, ignores reduced "K" & "wv")
        const androidMatch = ua.match(/Android\s[\d.]+;\s([^;)]+)/i);
        if (androidMatch && androidMatch[1]) {
            const rawModel = androidMatch[1].replace(/\s*Build\/.*$/i, '').trim();
            const lowerModel = rawModel.toLowerCase();
            if (rawModel && lowerModel !== 'wv' && lowerModel !== 'k') {
                return `Android (${rawModel})`;
            }
            return 'Android Device';
        }
        if (/iPhone/i.test(ua)) return 'Apple iPhone';
        if (/iPad/i.test(ua)) return 'Apple iPad';
        if (/Windows/i.test(ua) || /Windows/i.test(platform)) return 'Windows PC';
        if (/Macintosh|Mac OS/i.test(ua)) return 'macOS Device';
        if (/Linux/i.test(ua)) return 'Linux Device';
        return 'Web Browser Device';
    }


    formatDuration(totalSeconds) {
        const secs = Math.max(0, Math.floor(totalSeconds));
        const hours = Math.floor(secs / 3600);
        const mins = Math.floor((secs % 3600) / 60);
        const remSecs = secs % 60;

        if (hours > 0) return `${hours}h ${mins}m ${remSecs}s`;
        if (mins > 0) return `${mins}m ${remSecs}s`;
        return `${remSecs}s`;
    }

    saveSessionBackup() {
        if (!this.activeSession) return;
        try {
            localStorage.setItem(this.sessionStorageKey, JSON.stringify({
                ...this.activeSession,
                lastSeenTimestamp: Date.now()
            }));
        } catch (err) {
            console.warn("Unable to save session backup:", err);
        }
    }

    async flushPendingRecoveredSession() {
        let raw = null;
        try {
            raw = localStorage.getItem(this.sessionStorageKey);
        } catch (err) {
            return;
        }
        if (!raw) return;

        try {
            const prev = JSON.parse(raw);
            if (!prev || !prev.token) return;

            const endTs = prev.lastSeenTimestamp || Date.now();
            const durationSeconds = Math.max(0, Math.floor((endTs - prev.loginTimestamp) / 1000));

            await updateDoc(doc(db, "session_logs", prev.token), {
                lastSeenTimestamp: endTs,
                logoutTime: new Date(endTs).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: true
                }),
                durationSeconds,
                durationFormatted: this.formatDuration(durationSeconds),
                experiments: Array.isArray(prev.experiments) ? prev.experiments : [],
                status: 'ended'
            });
        } catch (err) {
            console.warn("Previous session recovery skipped:", err.message);
        } finally {
            try {
                localStorage.removeItem(this.sessionStorageKey);
            } catch (err) {}
        }
    }

    async startUserSession(user, profileData, role) {
        // Recover and close any previous unclosed session (e.g. Android WebView force-kill)
        await this.flushPendingRecoveredSession();

        const now = new Date();
        const nowTs = now.getTime();
        const token = this.generateSessionToken();
        const deviceName = await this.getReadableDeviceName();

        const formattedDate = now.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
        const formattedDay = now.toLocaleDateString('en-IN', { weekday: 'long' });
        const formattedTime = now.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });

        this.activeSession = {
            token,
            uid: user.uid,
            userId: profileData?.userId || (role === 'super_admin' ? 'SUPER-ADMIN' : '-'),
            name: profileData?.name || (role === 'super_admin' ? 'Master Admin' : 'User'),
            role,
            standard: profileData?.standard ? String(profileData.standard) : '',
            date: formattedDate,
            day: formattedDay,
            loginTime: formattedTime,
            loginTimestamp: nowTs,
            lastSeenTimestamp: nowTs,
            deviceName,
            experiments: []
        };

        this.saveSessionBackup();

              // 1. Write live active token to RTDB with automatic disconnect cleanup
        try {
            const rtdbSessionRef = ref(rtdb, `active_sessions/${user.uid}/${token}`);
            await set(rtdbSessionRef, {
                token,
                startedAt: serverTimestamp(),
                lastSeenTimestamp: nowTs,
                deviceName,
                role
            });
            onDisconnect(rtdbSessionRef).remove();
        } catch (err) {
            console.warn("RTDB session token warning:", err.message);
        }

        // 2. Write permanent initial audit record to Firestore
        try {
            await setDoc(doc(db, "session_logs", token), {
                token,
                uid: user.uid,
                userId: this.activeSession.userId,
                name: this.activeSession.name,
                role,
                standard: this.activeSession.standard,
                date: formattedDate,
                day: formattedDay,
                loginTime: formattedTime,
                loginTimestamp: nowTs,
                lastSeenTimestamp: nowTs,
                logoutTime: '',
                durationSeconds: 0,
                durationFormatted: '0s',
                deviceName,
                status: 'active',
                experiments: []
            });
        } catch (err) {
            console.warn("Firestore session log init warning:", err.message);
        }

        // 3. Start lightweight foreground heartbeat (0 Firestore writes)
        this.startSessionHeartbeat();
    }


       /**
     * Records an opened experiment in memory & localStorage only (zero extra Firestore writes)
     * and begins foreground duration tracking.
     */
    recordSessionExperiment(expConfig, mode) {
        if (!this.activeSession || !expConfig) return;

        this.commitActiveExperimentTimer();

        const openedAt = new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });

        const entry = {
            id: expConfig.id || 'unknown',
            title: expConfig.metadata?.title || expConfig.title || 'Untitled',
            mode: mode || '2d',
            openedAt,
            durationSeconds: 0,
            durationFormatted: '0s'
        };

        this.activeSession.experiments.push(entry);
        this.activeExperimentTracker = {
            index: this.activeSession.experiments.length - 1,
            startedAtMs: document.visibilityState === 'visible' ? Date.now() : null
        };
        this.activeSession.lastSeenTimestamp = Date.now();
        this.saveSessionBackup();
    }

    /**
     * Pauses the active experiment timer and commits elapsed foreground seconds to localStorage.
     */
    pauseActiveExperimentTimer() {
        if (!this.activeSession || !this.activeExperimentTracker) return;
        const { index, startedAtMs } = this.activeExperimentTracker;
        if (!startedAtMs) return;

        const targetExp = this.activeSession.experiments[index];
        if (targetExp) {
            // Cap a single foreground chunk to 4 hours (14400s) to guard against clock/sleep spikes
            const elapsedSecs = Math.min(14400, Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));
            const nextTotal = (Number(targetExp.durationSeconds) || 0) + elapsedSecs;
            targetExp.durationSeconds = nextTotal;
            targetExp.durationFormatted = this.formatDuration(nextTotal);
        }

        this.activeExperimentTracker.startedAtMs = null;
        this.activeSession.lastSeenTimestamp = Date.now();
        this.saveSessionBackup();
    }

    /**
     * Resumes the active experiment timer when returning to the foreground.
     */
    resumeActiveExperimentTimer() {
        if (!this.activeSession || !this.activeExperimentTracker) return;
        if (this.activeExperimentTracker.startedAtMs) return;
        if (document.visibilityState === 'visible') {
            this.activeExperimentTracker.startedAtMs = Date.now();
        }
    }

    /**
     * Finalizes and clears the active experiment timer on experiment exit, switch, or logout.
     */
    commitActiveExperimentTimer() {
        this.pauseActiveExperimentTimer();
        this.activeExperimentTracker = null;
    }

    /**
     * Flushes session duration and per-experiment durations to Firestore in a single write.
     */
    async flushSessionToFirestore(markEnded = false) {
        if (!this.activeSession || this.isFlushingSession) return;
        this.isFlushingSession = true;

        this.pauseActiveExperimentTimer();

        const nowTs = Date.now();
        const durationSeconds = Math.max(0, Math.floor((nowTs - this.activeSession.loginTimestamp) / 1000));
        this.activeSession.lastSeenTimestamp = nowTs;
        this.saveSessionBackup();

        const payload = {
            lastSeenTimestamp: nowTs,
            durationSeconds,
            durationFormatted: this.formatDuration(durationSeconds),
            experiments: this.activeSession.experiments
        };

        if (markEnded) {
            payload.status = 'ended';
            payload.logoutTime = new Date(nowTs).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            });
        }

        try {
            await updateDoc(doc(db, "session_logs", this.activeSession.token), payload);
        } catch (err) {
            console.warn("Firestore session flush warning:", err.message);
        } finally {
            this.isFlushingSession = false;
        }
    }

    /**
     * Ends session cleanly on logout: commits active experiment duration, deletes RTDB token, keeps Firestore log.
     */
    async endUserSessionOnLogout() {
        if (!this.activeSession) return;
        this.commitActiveExperimentTimer();
        this.stopSessionHeartbeat();
        const { uid, token } = this.activeSession;

        await this.flushSessionToFirestore(true);

        try {
            await remove(ref(rtdb, `active_sessions/${uid}/${token}`));
        } catch (err) {
            console.warn("RTDB session remove warning:", err.message);
        }

        try {
            localStorage.removeItem(this.sessionStorageKey);
        } catch (err) {}

        this.activeSession = null;
    }



    async loadRegistryCatalog() {
        let registryPaths = [];

        try {
            const registryModule = await import("../experiments/registry.js");
            if (registryModule && Array.isArray(registryModule.REGISTERED_EXPERIMENTS)) {
                registryPaths = registryModule.REGISTERED_EXPERIMENTS;
            }
        } catch (err) {
            console.warn("experiments/registry.js not loaded:", err.message);
        }

                this.registeredCatalog = [];
        const catalogMap = new Map();

        for (const path of registryPaths) {
            const match = path.match(/\/experiments\/(\d+)\/([^/]+)\/(.+)\.js$/);
            if (!match) continue;

            const standard = match[1].toString();
            const rawSubject = match[2].toLowerCase();
            const rawFileSlug = match[3];

            // Detect 2d- or 3d- dual-file prefix (e.g., 2d-01Pendulum.js / 3d-01Pendulum.js)
            let fileMode = 'default';
            let baseSlug = rawFileSlug;
            const prefixMatch = rawFileSlug.match(/^(2d|3d)-(.+)$/i);
            if (prefixMatch) {
                fileMode = prefixMatch[1].toLowerCase();
                baseSlug = prefixMatch[2];
            }

            let cleanSubject = "Science 1";
            if (rawSubject.includes("physics")) cleanSubject = "Physics";
            else if (rawSubject.includes("chem")) cleanSubject = "Chemistry";
            else if (rawSubject.includes("bio")) cleanSubject = "Biology";
            else if (rawSubject.includes("math")) cleanSubject = "Mathematics";
            else if (rawSubject.includes("2")) cleanSubject = "Science 2";

            // Human-friendly title from slug (handles both camelCase and kebab-case)
            const spacedSlug = baseSlug
                .replace(/^\d+[-_]?/, '')
                .replace(/([a-z])([A-Z])/g, '$1 $2')
                .replace(/[-_]+/g, ' ')
                .trim();
            const generatedTitle = spacedSlug
                ? spacedSlug.charAt(0).toUpperCase() + spacedSlug.slice(1)
                : baseSlug;

            const expId = `exp_${standard}_${baseSlug.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
            const mapKey = `${standard}::${cleanSubject}::${expId}`;

            if (!catalogMap.has(mapKey)) {
                catalogMap.set(mapKey, {
                    id: expId,
                    standard,
                    subject: cleanSubject,
                    title: generatedTitle,
                    filePath2D: null,
                    filePath3D: null,
                    filePathDefault: null,
                    modules: { '2d': null, '3d': null, default: null },
                    metadata: null
                });
            }

            const entry = catalogMap.get(mapKey);
            if (fileMode === '2d') entry.filePath2D = path;
            else if (fileMode === '3d') entry.filePath3D = path;
            else entry.filePathDefault = path;
        }

               this.registeredCatalog = Array.from(catalogMap.values());
    }

    normalizeSubjectKey(str) {

        if (!str) return '';
        return str.toLowerCase().replace(/part\s*/g, '').replace(/[-\s]/g, '');
    }

    isSubjectMatch(expSubject, targetSubjectId) {
        if (targetSubjectId === "General Science" || expSubject === "General Science") return true;
        return this.normalizeSubjectKey(expSubject) === this.normalizeSubjectKey(targetSubjectId);
    }

    // ========================================================
    // EVENT BINDINGS & SIMULATION INFRASTRUCTURE
    // ========================================================

    initSimulationInfrastructure() {
        if (!this.dom.simCanvas) return;
        this.engine = new DigiLabEngine(this.dom.simCanvas, this.dom.fpsBadge, this.dom.container3D);
        this.uiManager = new DigiLabUIManager(this.dom.simDynamicControlsContainer, this.currentLang);

        this.uiManager.onDockResize = () => {
            if (this.engine) this.engine.resize();
        };

        this.engine.onZoomChange = (percent) => {
            if (this.dom.zoomRangeSlider) this.dom.zoomRangeSlider.value = percent;
            if (this.dom.zoomPercentDisplay) this.dom.zoomPercentDisplay.textContent = `${percent}%`;
            this.hideInstrumentPopover();
        };

        this.engine.onViewTransform = () => {
            this.hideInstrumentPopover();
        };

              this.engine.onExperimentSync = () => {
            if (this.uiManager && this.activeSimExperiment) {
                this.uiManager.syncFromExperiment();
            }
        };

    }

    bindEvents() {
        // Kebab Menu & Theme Switching
        this.dom.userMenuBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.dom.userDropdownMenu?.classList.toggle('hidden');
        });

                this.dom.themePillButtons?.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.applyTheme(btn.dataset.themeVal);
                this.triggerHaptic(10);
            });
        });

        // Laboratory Settings Modal & Controls
        this.dom.openSettingsModalBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.dom.userDropdownMenu?.classList.add('hidden');
            this.syncSettingsModalUI();
            this.dom.modalLabSettings?.classList.remove('hidden');
            this.triggerHaptic(12);
        });

        this.dom.modalLabSettings?.addEventListener('click', (e) => {
            if (e.target === this.dom.modalLabSettings) {
                this.dom.modalLabSettings.classList.add('hidden');
            }
        });

        this.dom.btnDoneLabSettings?.addEventListener('click', () => {
            this.dom.modalLabSettings?.classList.add('hidden');
            this.triggerHaptic(10);
        });

        this.dom.gfxChoiceButtons?.forEach(btn => {
            btn.addEventListener('click', () => {
                const chosen = btn.dataset.gfx;
                if (!chosen) return;
                this.labSettings.graphics = chosen;
                this.saveLabSettings();
                this.applyLabSettings();
                this.triggerHaptic(14);
            });
        });

                this.dom.toggleFpsBadgeInput?.addEventListener('change', (e) => {
            this.labSettings.showFps = e.target.checked;
            this.saveLabSettings();
            this.applyLabSettings();
            this.triggerHaptic(10);
        });

        this.dom.toggleTelemetryInput?.addEventListener('change', (e) => {
            this.labSettings.showTelemetry = e.target.checked;
            this.saveLabSettings();
            this.applyLabSettings();
            this.triggerHaptic(10);
        });

        this.dom.toggleGridOverlayInput?.addEventListener('change', (e) => {
            this.labSettings.showGrid = e.target.checked;
            this.saveLabSettings();
            this.applyLabSettings();
            this.triggerHaptic(10);
        });

        this.dom.toggleHapticsInput?.addEventListener('change', (e) => {
            this.labSettings.haptics = e.target.checked;
            this.saveLabSettings();
            this.triggerHaptic(15);
        });

               this.dom.btnResetLabSettings?.addEventListener('click', () => {
            this.labSettings = {
                graphics: 'high',
                showFps: false,
                showTelemetry: true,
                showGrid: true,
                haptics: true
            };
            this.saveLabSettings();
            this.applyLabSettings();
            this.triggerHaptic(18);
        });


               // Auth Form & Forgot Password Flow
        this.dom.loginForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleLogin();
        });

        this.dom.btnShowForgotPassword?.addEventListener('click', () => {
            this.toggleForgotPasswordBox(true);
        });

        this.dom.btnCancelForgotPassword?.addEventListener('click', () => {
            this.toggleForgotPasswordBox(false);
        });

        this.dom.btnSendResetLink?.addEventListener('click', async () => {
            await this.handleForgotPasswordSubmit();
        });

             // Offline Blocker Actions
        this.dom.btnRetryNetwork?.addEventListener('click', async () => {
            if (this.dom.btnRetryNetwork) {
                this.dom.btnRetryNetwork.disabled = true;
                this.dom.btnRetryNetwork.textContent = "Checking...";
            }
            const online = await this.checkInternetConnectivity();
            if (this.dom.btnRetryNetwork) {
                this.dom.btnRetryNetwork.disabled = false;
                this.dom.btnRetryNetwork.textContent = "Retry Connection";
            }
            if (online) {
                this.showOfflineBlocker(false);
                window.location.reload();
            } else {
                this.showOfflineBlocker(true, "Still offline. Please check your Wi-Fi or mobile data.");
            }
        });

        this.dom.btnCloseOfflineApp?.addEventListener('click', () => {
            try {
                window.close();
            } catch (err) {}
            this.showOfflineBlocker(true, "Please close this window or app manually and reconnect to the internet.");
        });

                  this.dom.logoutBtn?.addEventListener('click', async () => {
            this.exitSimulation();
            this.stopSuspensionCountdown();
            await this.endUserSessionOnLogout();
            if (this.adminControls) {
                await this.adminControls.cleanupOnLogout();
                this.adminControls = null;
            }
            await signOut(auth);
            this.resetToAuthView();
        });

        // Suspended Screen Three-Dot Menu (Logout Only) & Expired Retry
        this.dom.suspendedMenuBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.dom.suspendedDropdownMenu?.classList.toggle('hidden');
        });

        this.dom.btnSuspendedLogout?.addEventListener('click', async () => {
            this.stopSuspensionCountdown();
            this.dom.suspendedDropdownMenu?.classList.add('hidden');
            await signOut(auth);
            this.resetToAuthView();
        });

        this.dom.btnSuspendedRetryLogin?.addEventListener('click', async () => {
            this.stopSuspensionCountdown();
            if (this.currentUser) {
                await this.resolveRoleAndRoute(this.currentUser);
            } else {
                this.resetToAuthView();
            }
        });


        // Shared modal close handler (Admin events are bound inside admincontrols.js)
        this.dom.modalCloseButtons?.forEach(btn => {
            btn.addEventListener('click', () => {
                const modalId = btn.dataset.modal;
                document.getElementById(modalId)?.classList.add('hidden');
            });
        });


        // Teacher Tabs & Selector
        this.dom.teacherTabs?.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.tab;
                this.dom.teacherTabs.forEach(b => b.classList.remove('active'));
                this.dom.teacherTabContents.forEach(c => {
                    c.classList.remove('active');
                    c.classList.add('hidden');
                });
                btn.classList.add('active');
                const targetEl = document.getElementById(targetId);
                if (targetEl) {
                    targetEl.classList.remove('hidden');
                    targetEl.classList.add('active');
                }
            });
        });

        this.dom.teacherClassSelector?.addEventListener('change', () => {
            const cls = this.dom.teacherClassSelector.value;
            this.loadTeacherExperiments(cls);
            this.loadTeacherStudents(cls);
        });

        // Student Breadcrumb
        this.dom.btnBackToSubjects?.addEventListener('click', () => {
            this.showStudentSubjectsView();
        });

                       // Simulation Controls & Workspace Events
        this.dom.btnMode2D?.addEventListener('click', () => this.switchRenderMode('2d'));
        this.dom.btnMode3D?.addEventListener('click', () => this.switchRenderMode('3d'));
        this.dom.btnExitSimulation?.addEventListener('click', () => this.handleSimExitButton());
        this.dom.btnResetSimulation?.addEventListener('click', () => {
            if (this.uiManager) this.uiManager.reset();
            if (this.engine) this.engine.resetView();
        });
        this.dom.btnToggleFullscreen?.addEventListener('click', () => this.toggleLabFullscreen());

        document.addEventListener('fullscreenchange', () => {
            const isFS = Boolean(document.fullscreenElement);
            document.body.classList.toggle('lab-fullscreen', isFS);
            this.dom.iconEnterFS?.classList.toggle('hidden', isFS);
            this.dom.iconExitFS?.classList.toggle('hidden', !isFS);
            setTimeout(() => {
                if (this.engine) this.engine.resize();
            }, 80);
        });

        this.dom.btnLangEN?.addEventListener('click', () => this.switchLanguage('en'));
        this.dom.btnLangUR?.addEventListener('click', () => this.switchLanguage('ur'));

        this.dom.zoomRangeSlider?.addEventListener('input', (e) => {
            this.applyEngineZoom(parseInt(e.target.value, 10));
        });
        this.dom.btnZoomIn?.addEventListener('click', () => {
            const next = Math.min(200, (parseInt(this.dom.zoomRangeSlider?.value || '100', 10)) + 10);
            if (this.dom.zoomRangeSlider) this.dom.zoomRangeSlider.value = next;
            this.applyEngineZoom(next);
        });
        this.dom.btnZoomOut?.addEventListener('click', () => {
            const next = Math.max(50, (parseInt(this.dom.zoomRangeSlider?.value || '100', 10)) - 10);
            if (this.dom.zoomRangeSlider) this.dom.zoomRangeSlider.value = next;
            this.applyEngineZoom(next);
        });

        this.dom.simCanvas?.addEventListener('click', (e) => {
            if (this.engine && this.engine.dragMovedDistance > 6) return;
            this.handleCanvasSingleTap(e);
        });

        this.dom.btnClosePopover?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.hideInstrumentPopover();
        });

        this.dom.btnCloseStageNote?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.hideStageNote();
        });

        this.dom.btnTopInfoDrawer?.addEventListener('click', () => this.openApparatusDrawer());
        this.dom.btnPopoverInfo?.addEventListener('click', () => this.openApparatusDrawer());
        this.dom.btnCloseApparatusDrawer?.addEventListener('click', () => this.closeApparatusDrawer());
        this.dom.apparatusDrawerOverlay?.addEventListener('click', (e) => {
            if (e.target === this.dom.apparatusDrawerOverlay) {
                this.closeApparatusDrawer();
            }
        });
    }

    // ========================================================
    // AUTHENTICATION & ROLE ROUTING
    // ========================================================

    async handleLogin() {
        const rawIdentifier = this.dom.loginIdentifier.value.trim();
        const password = this.dom.loginPassword.value;
        this.showAuthError(null);
        this.setButtonLoading(true);

        try {
            let authEmail = rawIdentifier;

            if (!rawIdentifier.includes('@')) {
                let userSnap = await getDocs(query(collection(db, "users"), where("userId", "==", rawIdentifier.toUpperCase())));
                if (userSnap.empty) {
                    userSnap = await getDocs(query(collection(db, "users"), where("phone", "==", rawIdentifier)));
                }
                if (userSnap.empty) {
                    this.setButtonLoading(false);
                    this.showAuthError("No registered account found with this User ID or Mobile number.");
                    return;
                }
                authEmail = userSnap.docs[0].data().email;
            }

            await signInWithEmailAndPassword(auth, authEmail, password);
        } catch (error) {
            this.setButtonLoading(false);
            let message = "Authentication failed. Check credentials.";
            if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                message = "Invalid identifier or access key.";
            } else if (error.code === 'auth/too-many-requests') {
                message = "Account temporarily locked due to failed attempts.";
            }
            this.showAuthError(message);
        }
    }

    setButtonLoading(isLoading) {
        if (!this.dom.loginSubmitBtn) return;
        this.dom.loginSubmitBtn.disabled = isLoading;
        const span = this.dom.loginSubmitBtn.querySelector('span');
        if (span) span.textContent = isLoading ? "Verifying..." : "Authenticate";
    }

       showAuthError(message) {
        if (!this.dom.authErrorMessage) return;
        if (!message) {
            this.dom.authErrorMessage.classList.add('hidden');
            this.dom.authErrorMessage.textContent = '';
        } else {
            this.dom.authErrorMessage.classList.remove('hidden');
            this.dom.authErrorMessage.textContent = message;
        }
    }

    /**
     * Switches between the primary Sign In form and the Password Reset box.
     */
    toggleForgotPasswordBox(showReset) {
        if (!this.dom.forgotPasswordBox || !this.dom.loginForm) return;
        this.showAuthError(null);
        this.showResetStatus(null, false);

        if (showReset) {
            this.dom.loginForm.classList.add('hidden');
            this.dom.forgotPasswordBox.classList.remove('hidden');
            const currentId = this.dom.loginIdentifier?.value.trim() || '';
            if (currentId.includes('@') && this.dom.resetEmailInput) {
                this.dom.resetEmailInput.value = currentId;
            }
            this.dom.resetEmailInput?.focus();
        } else {
            this.dom.forgotPasswordBox.classList.add('hidden');
            this.dom.loginForm.classList.remove('hidden');
        }
    }

    showResetStatus(message, isSuccess = false) {
        const el = this.dom.resetStatusMessage;
        if (!el) return;
        if (!message) {
            el.classList.add('hidden');
            el.textContent = '';
            return;
        }
        el.className = isSuccess ? 'form-success' : 'form-error';
        el.textContent = message;
        el.classList.remove('hidden');
    }

    /**
     * Sends a Firebase password reset email from the login screen.
     */
    async handleForgotPasswordSubmit() {
        const email = this.dom.resetEmailInput?.value.trim() || '';
        this.showResetStatus(null);

        if (!email || !email.includes('@')) {
            this.showResetStatus("Please enter a valid registered email address.", false);
            return;
        }

        if (this.dom.btnSendResetLink) {
            this.dom.btnSendResetLink.disabled = true;
            this.dom.btnSendResetLink.textContent = "Sending...";
        }

        try {
            await sendPasswordResetEmail(auth, email);
            this.showResetStatus(
                "Password reset link sent! Please check your inbox and spam folder.",
                true
            );
            this.triggerHaptic(14);
        } catch (err) {
            let msg = "Unable to send reset link. Please verify the email address.";
            if (err.code === 'auth/invalid-email') {
                msg = "Invalid email address format.";
            } else if (err.code === 'auth/too-many-requests') {
                msg = "Too many requests. Please wait a few minutes and try again.";
            }
            this.showResetStatus(msg, false);
        } finally {
            if (this.dom.btnSendResetLink) {
                this.dom.btnSendResetLink.disabled = false;
                this.dom.btnSendResetLink.textContent = "Send Reset Link";
            }
        }
    }


    initAuthListener() {
        onAuthStateChanged(auth, async (user) => {
            if (user) {
                this.currentUser = user;
                await this.resolveRoleAndRoute(user);
            } else {
                this.currentUser = null;
                this.userRole = null;
                this.userData = null;
                this.resetToAuthView();
            }
            this.hideLoader();
        });
    }

           /**
     * Dynamically imports and initializes the isolated AdminControlsManager module.
     * Must only be invoked after verifying SUPER_ADMIN_UID or role === 'admin'.
     */
    async mountAdminControls() {
        if (!this.isAdminUser()) {
            console.warn("Blocked unauthorized attempt to load admincontrols.js");
            return;
        }
        try {
            if (!this.adminControls) {
                const { AdminControlsManager } = await import("./admincontrols.js");
                this.adminControls = new AdminControlsManager(this);
            }
            this.adminControls.init();
              } catch (err) {
            console.error("Failed to dynamically load admincontrols.js:", err);
            await showNativeAlert(
                "Module Load Error",
                "Unable to initialize Admin Panel module: " + err.message,
                "danger"
            );
        }

    }

    async resolveRoleAndRoute(user) {
        if (user.uid === SUPER_ADMIN_UID) {
            this.userRole = 'super_admin';
            this.userData = { name: "Master Admin", email: user.email };
            this.renderRoleBadge("SUPER ADMIN", "Administrator");
            this.dom.adminHamburgerBtn?.classList.remove('hidden');
            this.switchView(this.dom.adminView);
            this.startUserSession(user, this.userData, 'super_admin');
            await this.mountAdminControls();
            return;
        }



        try {
            const userSnap = await getDoc(doc(db, "users", user.uid));
            if (!userSnap.exists()) {
                await signOut(auth);
                this.showAuthError("Access denied: User profile not registered in DIGILAB.");
                return;
            }

            const data = userSnap.data();
            this.userData = data;

                       if (data.status === 'blocked' || data.isBlocked === true) {
                await signOut(auth);
                this.showAuthError("Account has been blocked by administration.");
                return;
            }

            // Enforce timed account suspension with live countdown screen
            const suspendedUntilMs = Number(data.suspendedUntil || 0);
            if (data.status === 'suspended' && suspendedUntilMs > Date.now()) {
                this.showSuspendedScreen(suspendedUntilMs);
                return;
            }


                                 if (data.role === 'admin') {
                this.userRole = 'admin';
                this.renderRoleBadge("ADMIN", data.name || "Administrator");
                this.dom.adminHamburgerBtn?.classList.remove('hidden');
                this.switchView(this.dom.adminView);
                this.startUserSession(user, data, 'admin');
                await this.mountAdminControls();
            } else if (data.role === 'teacher') {
  this.userRole = 'teacher';
                this.dom.adminHamburgerBtn?.classList.add('hidden');
                const classes = data.assignedClasses || [];
                this.dom.teacherAssignedDisplay.textContent = `Assigned Classes: ${classes.join(', ') || 'None'}`;
                this.renderRoleBadge("TEACHER", data.name || "Faculty");
                this.switchView(this.dom.teacherView);
                this.startUserSession(user, data, 'teacher');
                this.populateTeacherClasses(classes);
            } else if (data.role === 'student') {
                this.userRole = 'student';
                this.dom.adminHamburgerBtn?.classList.add('hidden');
                const std = (data.standard || '10').toString();
                this.dom.studentClassDisplay.textContent = `Class ${std}`;
                this.renderRoleBadge("STUDENT", data.name || "Student");
                this.switchView(this.dom.studentView);
                this.startUserSession(user, data, 'student');
                this.showStudentSubjectsView();
            } else {

                await signOut(auth);
                this.showAuthError("Unauthorized profile role detected.");
            }
        } catch (error) {
            console.error("Role Check Error:", error);
            await signOut(auth);
            this.showAuthError("Authorization verification error. Please retry.");
        }
    }

    renderRoleBadge(roleLabel, name) {
        if (this.dom.userRoleTag) this.dom.userRoleTag.textContent = roleLabel;
        if (this.dom.userNameDisplay) this.dom.userNameDisplay.textContent = name;
        this.dom.userProfileBadge?.classList.remove('hidden');
    }

       /**
     * Displays the full-screen Account Suspended page with a live countdown timer
     * and exact expiry timestamp.
     */
    showSuspendedScreen(suspendedUntilMs) {
        this.stopSuspensionCountdown();
        this.dom.userProfileBadge?.classList.add('hidden');
        this.dom.adminHamburgerBtn?.classList.add('hidden');
        this.dom.suspendedDropdownMenu?.classList.add('hidden');
        this.dom.btnSuspendedRetryLogin?.classList.add('hidden');

        if (this.dom.suspendedUntilDisplay) {
            const expiryDate = new Date(suspendedUntilMs);
            const dateStr = expiryDate.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
            const timeStr = expiryDate.toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
            this.dom.suspendedUntilDisplay.textContent = `${dateStr} • ${timeStr}`;
        }

        const updateTimer = () => {
            const remainingMs = suspendedUntilMs - Date.now();
            if (remainingMs <= 0) {
                this.stopSuspensionCountdown();
                if (this.dom.suspendedCountdownTimer) {
                    this.dom.suspendedCountdownTimer.textContent = "Suspension Expired";
                }
                this.dom.btnSuspendedRetryLogin?.classList.remove('hidden');
                return;
            }

            const totalSeconds = Math.floor(remainingMs / 1000);
            const days = Math.floor(totalSeconds / 86400);
            const hours = Math.floor((totalSeconds % 86400) / 3600);
            const mins = Math.floor((totalSeconds % 3600) / 60);
            const secs = totalSeconds % 60;

            if (this.dom.suspendedCountdownTimer) {
                this.dom.suspendedCountdownTimer.textContent = `${days} Days ${hours} Hours ${mins} Mins ${secs} Sec`;
            }
        };

        updateTimer();
        this.suspensionTimerId = setInterval(updateTimer, 1000);
        this.switchView(this.dom.suspendedAccountView);
    }

    stopSuspensionCountdown() {
        if (this.suspensionTimerId) {
            clearInterval(this.suspensionTimerId);
            this.suspensionTimerId = null;
        }
    }

    switchView(targetViewElement) {
        [
            this.dom.authSection,
            this.dom.adminView,
            this.dom.teacherView,
            this.dom.studentView,
            this.dom.simWorkspaceView,
            this.dom.suspendedAccountView
        ].forEach(view => {
            if (!view) return;
            view.classList.remove('active');
            view.classList.add('hidden');
        });

        if (targetViewElement) {
            targetViewElement.classList.remove('hidden');
            targetViewElement.classList.add('active');
        }
    }

     resetToAuthView() {
        this.stopSuspensionCountdown();
        this.stopSessionHeartbeat();
        this.dom.userProfileBadge?.classList.add('hidden');
        this.dom.adminHamburgerBtn?.classList.add('hidden');
        if (this.dom.loginIdentifier) this.dom.loginIdentifier.value = '';
        if (this.dom.loginPassword) this.dom.loginPassword.value = '';
        this.toggleForgotPasswordBox(false);
        this.setButtonLoading(false);
        this.switchView(this.dom.authSection);
    }




    hideLoader() {
        if (!this.dom.loadingOverlay) return;
        setTimeout(() => {
            this.dom.loadingOverlay.classList.add('fade-out');
            setTimeout(() => {
                this.dom.loadingOverlay.classList.add('hidden');
            }, 300);
        }, 180);
    }

    // ========================================================
    // ADMIN CONSOLE: USERS, EXPERIMENT CONTROLS & DIRECT LAB
    // ========================================================

        switchAdminSection(section, fromPopState = false) {
        if (section === 'lab') {
            this.dom.adminUsersManagementSection?.classList.add('hidden');
            this.dom.adminAccessLabSection?.classList.remove('hidden');
            this.dom.btnAdminNavUsers?.classList.remove('active');
            this.dom.btnAdminNavAccessLab?.classList.add('active');
            this.showAdminLabSubjectsView(fromPopState);
        } else {
            this.dom.adminAccessLabSection?.classList.add('hidden');
            this.dom.adminUsersManagementSection?.classList.remove('hidden');
            this.dom.btnAdminNavAccessLab?.classList.remove('active');
            this.dom.btnAdminNavUsers?.classList.add('active');
        }
    }


        /**
     * Builds the default password pattern: first 5 uppercase letters of name + "-" + 10-digit phone.
     * Example: "Ammar Shaikh", "9326413621" -> "AMMAR-9326413621"
     */
    generateDefaultPassword(rawName, rawPhone) {
        const cleanName = (rawName || '').replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5);
        const cleanPhone = (rawPhone || '').replace(/\D/g, '').slice(0, 10);
        if (!cleanName && !cleanPhone) return '';
        if (!cleanPhone) return cleanName;
        if (!cleanName) return cleanPhone;
        return `${cleanName}-${cleanPhone}`;
    }

    /**
     * Auto-populates the default password field unless admin manually edited it.
     */
    syncAutoPassword(role) {
        if (role === 'teacher') {
            if (this.teacherPasswordManuallyEdited || !this.dom.teacherRegPassword) return;
            this.dom.teacherRegPassword.value = this.generateDefaultPassword(
                this.dom.teacherRegName?.value,
                this.dom.teacherRegPhone?.value
            );
        } else if (role === 'student') {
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
            const nextNum = (snap.size + 1).toString().padStart(2, '0');
            input.value = `${prefix}${nextNum}`;
        } catch (err) {
            input.value = `${prefix}01`;
        }
    }


    async handleCreateTeacher() {
        const userId = document.getElementById('teacherRegUserId').value.trim();
        const phone = document.getElementById('teacherRegPhone').value.trim();
        const name = document.getElementById('teacherRegName').value.trim();
        const email = document.getElementById('teacherRegEmail').value.trim();
        const password = document.getElementById('teacherRegPassword').value;
        const assigned = Array.from(document.querySelectorAll('input[name="assignedClass"]:checked')).map(cb => cb.value);

        this.dom.teacherRegError.classList.add('hidden');
        if (assigned.length === 0) {
            this.dom.teacherRegError.textContent = "Please assign at least one class.";
            this.dom.teacherRegError.classList.remove('hidden');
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
            this.dom.modalRegisterTeacher.classList.add('hidden');
            this.loadTeachersDirectory();
        } catch (err) {
            this.dom.teacherRegError.textContent = err.message;
            this.dom.teacherRegError.classList.remove('hidden');
        }
    }

    async handleCreateStudent() {
        const userId = document.getElementById('studentRegUserId').value.trim();
        const standard = document.getElementById('studentRegClass').value;
        const name = document.getElementById('studentRegName').value.trim();
        const email = document.getElementById('studentRegEmail').value.trim();
        const phone = document.getElementById('studentRegPhone').value.trim();
        const password = document.getElementById('studentRegPassword').value;

        this.dom.studentRegError.classList.add('hidden');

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
            this.dom.modalRegisterStudent.classList.add('hidden');
            this.loadStudentsDirectory();
        } catch (err) {
            this.dom.studentRegError.textContent = err.message;
            this.dom.studentRegError.classList.remove('hidden');
        }
    }

       /**
     * Opens the unified Edit User modal populated with the selected user's Firestore data.
     */
    openEditUserModal(uid, userData) {
        if (!this.dom.modalEditUser) return;
        const role = userData.role === 'teacher' ? 'teacher' : 'student';

        this.dom.editUserError?.classList.add('hidden');
        this.dom.editUserUid.value = uid;
        this.dom.editUserRole.value = role;
        this.dom.editUserIdDisplay.value = userData.userId || '-';
        this.dom.editUserPhone.value = userData.phone || '';
        this.dom.editUserName.value = userData.name || '';
        this.dom.editUserEmail.value = userData.email || '';

        if (this.dom.editUserModalTitle) {
            this.dom.editUserModalTitle.textContent = role === 'teacher'
                ? 'Edit Faculty Profile'
                : 'Edit Student Profile';
        }

        if (role === 'teacher') {
            this.dom.editStudentClassGroup?.classList.add('hidden');
            this.dom.editTeacherClassesGroup?.classList.remove('hidden');
            const assigned = (userData.assignedClasses || []).map(String);
            document.querySelectorAll('input[name="editAssignedClass"]').forEach(cb => {
                cb.checked = assigned.includes(String(cb.value));
            });
        } else {
            this.dom.editTeacherClassesGroup?.classList.add('hidden');
            this.dom.editStudentClassGroup?.classList.remove('hidden');
            if (this.dom.editStudentClassSelect) {
                this.dom.editStudentClassSelect.value = String(userData.standard || '10');
            }
        }

        this.dom.modalEditUser.classList.remove('hidden');
        this.triggerHaptic(10);
    }

    /**
     * Persists updated user details (name, phone, standard/assignedClasses) to Firestore.
     */
    async handleSaveEditedUser() {
        const uid = this.dom.editUserUid?.value;
        const role = this.dom.editUserRole?.value;
        const name = this.dom.editUserName?.value.trim() || '';
        const phone = this.dom.editUserPhone?.value.trim() || '';

        this.dom.editUserError?.classList.add('hidden');
        if (!uid || !name || !phone) {
            if (this.dom.editUserError) {
                this.dom.editUserError.textContent = "Please fill in all required fields.";
                this.dom.editUserError.classList.remove('hidden');
            }
            return;
        }

        const updatePayload = {
            name,
            phone,
            updatedAt: new Date().toISOString()
        };

        if (role === 'teacher') {
            const assigned = Array.from(document.querySelectorAll('input[name="editAssignedClass"]:checked'))
                .map(cb => cb.value);
            if (assigned.length === 0) {
                if (this.dom.editUserError) {
                    this.dom.editUserError.textContent = "Please assign at least one class.";
                    this.dom.editUserError.classList.remove('hidden');
                }
                return;
            }
            updatePayload.assignedClasses = assigned;
        } else {
            updatePayload.standard = String(this.dom.editStudentClassSelect?.value || '10');
        }

        try {
            if (this.dom.btnSubmitEditUser) {
                this.dom.btnSubmitEditUser.disabled = true;
                this.dom.btnSubmitEditUser.textContent = "Saving...";
            }
            await updateDoc(doc(db, "users", uid), updatePayload);
            this.dom.modalEditUser?.classList.add('hidden');
            this.triggerHaptic(14);
            if (role === 'teacher') {
                this.loadTeachersDirectory();
            } else {
                this.loadStudentsDirectory();
            }
        } catch (err) {
            if (this.dom.editUserError) {
                this.dom.editUserError.textContent = "Update failed: " + err.message;
                this.dom.editUserError.classList.remove('hidden');
            }
        } finally {
            if (this.dom.btnSubmitEditUser) {
                this.dom.btnSubmitEditUser.disabled = false;
                this.dom.btnSubmitEditUser.textContent = "Save Changes";
            }
        }
    }

    /**
     * Triggers Firebase Auth password reset email for a specific user from Admin Panel.
     */
    async sendUserPasswordReset(email, displayName) {
        if (!email) {
            alert("No email address found for this user.");
            return;
        }
        const confirmed = window.confirm(`Send a password reset link to ${displayName} (${email})?`);
        if (!confirmed) return;

        try {
            await sendPasswordResetEmail(auth, email);
            this.triggerHaptic(14);
            alert(`Password reset link sent to ${email}.`);
        } catch (err) {
            alert("Failed to send reset link: " + err.message);
        }
    }

    /**
     * Removes a user's Firestore profile document (immediately blocking app access).
     * Note: Deleting the underlying Firebase Auth account requires a backend Admin SDK.
     */
    async handleDeleteUserProfile(uid, role, displayName) {
        const confirmed = window.confirm(
            `Delete ${displayName}'s profile from DIGILAB?\n\nThey will no longer be able to sign in.`
        );
        if (!confirmed) return;

        try {
            await deleteDoc(doc(db, "users", uid));
            this.triggerHaptic(18);
            if (role === 'teacher') {
                this.loadTeachersDirectory();
            } else {
                this.loadStudentsDirectory();
            }
        } catch (err) {
            alert("Failed to delete user profile: " + err.message);
        }
    }

    async loadTeachersDirectory() {
        if (!this.dom.teachersTableBody) return;
        try {
            const snap = await getDocs(query(collection(db, "users"), where("role", "==", "teacher")));
            this.dom.teachersTableBody.innerHTML = '';
            if (snap.empty) {
                this.dom.teachersTableBody.innerHTML = `<tr><td colspan="6" class="text-center">No faculty members registered yet.</td></tr>`;
                return;
            }
            snap.forEach(docSnap => {
                const t = docSnap.data();
                const isBlocked = t.status === 'blocked';
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><code>${t.userId || '-'}</code></td>
                    <td><strong>${t.name || '-'}</strong></td>
                    <td>${t.email || '-'}</td>
                    <td>${(t.assignedClasses || []).join(', ')}</td>
                    <td><span class="${isBlocked ? 'badge-super-admin' : 'badge-student'}">${isBlocked ? 'BLOCKED' : 'ACTIVE'}</span></td>
                    <td>
                        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                            <button type="button" class="btn-edit-row btn-edit-user">Edit</button>
                            <button type="button" class="btn-reset-row btn-reset-user">Reset</button>
                            <button type="button" class="btn-breadcrumb btn-toggle-user">${isBlocked ? 'Unblock' : 'Block'}</button>
                            <button type="button" class="btn-delete-row btn-delete-user">Delete</button>
                        </div>
                    </td>
                `;

                tr.querySelector('.btn-edit-user').addEventListener('click', () => {
                    this.openEditUserModal(docSnap.id, t);
                });
                tr.querySelector('.btn-reset-user').addEventListener('click', () => {
                    this.sendUserPasswordReset(t.email, t.name || 'Faculty');
                });
                tr.querySelector('.btn-toggle-user').addEventListener('click', async () => {
                    await updateDoc(doc(db, "users", docSnap.id), { status: isBlocked ? 'active' : 'blocked' });
                    this.loadTeachersDirectory();
                });
                tr.querySelector('.btn-delete-user').addEventListener('click', () => {
                    this.handleDeleteUserProfile(docSnap.id, 'teacher', t.name || 'this faculty member');
                });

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
            this.dom.studentsTableBody.innerHTML = '';
            if (snap.empty) {
                this.dom.studentsTableBody.innerHTML = `<tr><td colspan="6" class="text-center">No students enrolled yet.</td></tr>`;
                return;
            }
            snap.forEach(docSnap => {
                const s = docSnap.data();
                const isBlocked = s.status === 'blocked';
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><code>${s.userId || '-'}</code></td>
                    <td><strong>${s.name || '-'}</strong></td>
                    <td>Class ${s.standard || '-'}</td>
                    <td>${s.phone || '-'}</td>
                    <td><span class="${isBlocked ? 'badge-super-admin' : 'badge-student'}">${isBlocked ? 'BLOCKED' : 'ACTIVE'}</span></td>
                    <td>
                        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                            <button type="button" class="btn-edit-row btn-edit-user">Edit</button>
                            <button type="button" class="btn-reset-row btn-reset-user">Reset</button>
                            <button type="button" class="btn-breadcrumb btn-toggle-user">${isBlocked ? 'Unblock' : 'Block'}</button>
                            <button type="button" class="btn-delete-row btn-delete-user">Delete</button>
                        </div>
                    </td>
                `;

                tr.querySelector('.btn-edit-user').addEventListener('click', () => {
                    this.openEditUserModal(docSnap.id, s);
                });
                tr.querySelector('.btn-reset-user').addEventListener('click', () => {
                    this.sendUserPasswordReset(s.email, s.name || 'Student');
                });
                tr.querySelector('.btn-toggle-user').addEventListener('click', async () => {
                    await updateDoc(doc(db, "users", docSnap.id), { status: isBlocked ? 'active' : 'blocked' });
                    this.loadStudentsDirectory();
                });
                tr.querySelector('.btn-delete-user').addEventListener('click', () => {
                    this.handleDeleteUserProfile(docSnap.id, 'student', s.name || 'this student');
                });

                this.dom.studentsTableBody.appendChild(tr);
            });
        } catch (err) {
            console.warn("Students directory load warning:", err);
        }
    }


    async loadStudentsDirectory() {
        if (!this.dom.studentsTableBody) return;
        try {
            const snap = await getDocs(query(collection(db, "users"), where("role", "==", "student")));
            this.dom.studentsTableBody.innerHTML = '';
            if (snap.empty) {
                this.dom.studentsTableBody.innerHTML = `<tr><td colspan="6" class="text-center">No students enrolled yet.</td></tr>`;
                return;
            }
            snap.forEach(docSnap => {
                const s = docSnap.data();
                const isBlocked = s.status === 'blocked';
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><code>${s.userId || '-'}</code></td>
                    <td><strong>${s.name || '-'}</strong></td>
                    <td>Class ${s.standard || '-'}</td>
                    <td>${s.phone || '-'}</td>
                    <td><span class="${isBlocked ? 'badge-super-admin' : 'badge-student'}">${isBlocked ? 'BLOCKED' : 'ACTIVE'}</span></td>
                    <td><button class="btn-breadcrumb btn-toggle-user">${isBlocked ? 'Unblock' : 'Block'}</button></td>
                `;
                tr.querySelector('.btn-toggle-user').addEventListener('click', async () => {
                    await updateDoc(doc(db, "users", docSnap.id), { status: isBlocked ? 'active' : 'blocked' });
                    this.loadStudentsDirectory();
                });
                this.dom.studentsTableBody.appendChild(tr);
            });
        } catch (err) {
            console.warn("Students directory load warning:", err);
        }
    }

        async loadExperimentsForClass(classNum) {
        if (!this.dom.experimentsTableBody) return;
        this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="6" class="text-center">Loading registry records...</td></tr>`;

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
                this.dom.adminExamLockBar.classList.toggle('is-locked', isExamLocked);
            }

            this.renderFilteredAdminExperiments();
        } catch (err) {
            console.error("loadExperimentsForClass error:", err);
            const reason = err?.code || err?.message || "Unknown error";
            this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="6" class="text-center" style="color:var(--accent-red);">Failed to fetch controls: ${reason}</td></tr>`;
        }
    }

    renderFilteredAdminExperiments() {
        if (!this.dom.experimentsTableBody) return;
        const classNum = this.dom.adminClassSelector?.value || "10";
        const allForClass = this.registeredCatalog.filter(e => e.standard === classNum.toString());

        const filtered = allForClass.filter(exp => {
            const matchesSubject =
                this.adminExpSubjectFilter === 'all' ||
                this.isSubjectMatch(exp.subject, this.adminExpSubjectFilter);
            const q = this.adminExpSearchQuery;
            const matchesQuery =
                !q ||
                exp.title.toLowerCase().includes(q) ||
                exp.id.toLowerCase().includes(q) ||
                exp.subject.toLowerCase().includes(q);
            return matchesSubject && matchesQuery;
        });

        if (this.dom.adminExpCountBadge) {
            this.dom.adminExpCountBadge.textContent = `${filtered.length} ${filtered.length === 1 ? 'Module' : 'Modules'}`;
        }

        if (filtered.length === 0) {
            const emptyMsg = allForClass.length === 0
                ? `No compiled modules for Standard ${classNum}.`
                : `No experiments match your current search/filter.`;
            this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="6" class="text-center">${emptyMsg}</td></tr>`;
            return;
        }

        const dbData = this.adminCachedClassControls?.experiments || {};
        this.renderExperimentsTable(classNum, filtered, dbData, this.dom.experimentsTableBody, true);
    }

    renderExperimentsTable(classNum, expList, dbData, targetTbody, isAdminTable = false) {
        targetTbody.innerHTML = '';

                expList.forEach(exp => {
            const remote = dbData[exp.id] || { statusMode: 'hidden' };
            let currentMode = remote.statusMode || 'hidden';
            if (!remote.statusMode) {
                if (remote.isAvailable === false) currentMode = 'hidden';
                else if (remote.isLocked === true) currentMode = 'locked';
            }


            const defaultView = remote.defaultView === '3d' ? '3d' : '2d';
            const langPolicy = ['both', 'en', 'ur'].includes(remote.langPolicy) ? remote.langPolicy : 'both';

            const modeBadgeHtml = currentMode === 'unlocked'
                ? `<span class="badge-student">UNLOCKED</span>`
                : currentMode === 'locked'
                ? `<span class="badge-super-admin">LOCKED</span>`
                : `<span class="badge-teacher">HIDDEN</span>`;

            const extraAdminColsHtml = isAdminTable ? `
                <td>
                    <div class="custom-select-wrapper row-view-select-wrap">
                        <input type="hidden" value="${defaultView}">
                        <div class="custom-select-trigger compact-trigger">
                            <span>${defaultView.toUpperCase()} View</span>
                        </div>
                        <div class="custom-select-options hidden">
                            <div class="custom-option ${defaultView === '2d' ? 'selected' : ''}" data-value="2d">2D View</div>
                            <div class="custom-option ${defaultView === '3d' ? 'selected' : ''}" data-value="3d">3D View</div>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="custom-select-wrapper row-lang-select-wrap">
                        <input type="hidden" value="${langPolicy}">
                        <div class="custom-select-trigger compact-trigger">
                            <span>${langPolicy === 'both' ? 'EN + UR' : langPolicy === 'en' ? 'EN Only' : 'UR Only'}</span>
                        </div>
                        <div class="custom-select-options hidden">
                            <div class="custom-option ${langPolicy === 'both' ? 'selected' : ''}" data-value="both">EN + UR</div>
                            <div class="custom-option ${langPolicy === 'en' ? 'selected' : ''}" data-value="en">EN Only</div>
                            <div class="custom-option ${langPolicy === 'ur' ? 'selected' : ''}" data-value="ur">UR Only</div>
                        </div>
                    </div>
                </td>
            ` : '';

                      // Hide the Experiment Key column only in the Admin table (Teacher table keeps it)
            const expKeyCellHtml = isAdminTable
                ? ''
                : `<td><code style="font-size:0.78rem;">${exp.id}</code></td>`;
            const row = document.createElement('tr');
            row.innerHTML = `
                ${expKeyCellHtml}
                <td><strong style="font-size:0.85rem;">${exp.title}</strong> <small style="color:var(--text-muted);font-size:0.75rem;">(${exp.subject})</small></td>
      <td>
                    <div class="custom-select-wrapper row-mode-select-wrap" style="width:180px;">
                        <input type="hidden" value="${currentMode}">
                        <div class="custom-select-trigger compact-trigger">
                            <span>${currentMode === 'unlocked' ? 'Visible & Unlocked' : currentMode === 'locked' ? 'Visible & Locked' : 'Hidden from Students'}</span>
                        </div>
                        <div class="custom-select-options hidden">
                            <div class="custom-option ${currentMode === 'unlocked' ? 'selected' : ''}" data-value="unlocked">Visible & Unlocked</div>
                            <div class="custom-option ${currentMode === 'locked' ? 'selected' : ''}" data-value="locked">Visible & Locked</div>
                            <div class="custom-option ${currentMode === 'hidden' ? 'selected' : ''}" data-value="hidden">Hidden from Students</div>
                        </div>
                    </div>
                </td>
                ${extraAdminColsHtml}
                <td>${modeBadgeHtml}</td>
            `;

            const bindRowDropdown = (selector, onSelect) => {
                const wrap = row.querySelector(selector);
                if (!wrap) return;
                const trigger = wrap.querySelector('.custom-select-trigger');
                const panel = wrap.querySelector('.custom-select-options');

                trigger.addEventListener('click', (e) => {
                    e.stopPropagation();
                    document.querySelectorAll('.custom-select-wrapper').forEach(other => {
                        if (other !== wrap) {
                            other.classList.remove('open');
                            other.querySelector('.custom-select-options')?.classList.add('hidden');
                        }
                    });
                    wrap.classList.toggle('open');
                    panel.classList.toggle('hidden');
                });

                panel.querySelectorAll('.custom-option').forEach(opt => {
                    opt.addEventListener('click', async (e) => {
                        e.stopPropagation();
                        const newVal = opt.dataset.value;
                        trigger.querySelector('span').textContent = opt.textContent;
                        wrap.classList.remove('open');
                        panel.classList.add('hidden');
                        await onSelect(newVal);
                    });
                });
            };

                       bindRowDropdown('.row-mode-select-wrap', async (newMode) => {
                await this.updateExperimentMode(classNum, exp.id, newMode);
                if (isAdminTable && this.adminControls) {
                    this.adminControls.loadExperimentsForClass(classNum);
                } else {
                    this.loadTeacherExperiments(classNum);
                }
            });

            if (isAdminTable && this.adminControls) {
                bindRowDropdown('.row-view-select-wrap', async (newView) => {
                    await this.updateExperimentField(classNum, exp.id, { defaultView: newView });
                    this.adminControls.loadExperimentsForClass(classNum);
                });

                bindRowDropdown('.row-lang-select-wrap', async (newLang) => {
                    await this.updateExperimentField(classNum, exp.id, { langPolicy: newLang });
                    this.adminControls.loadExperimentsForClass(classNum);
                });
            }


            targetTbody.appendChild(row);
        });
    }

    async updateExperimentMode(classNum, expId, mode) {
        await this.updateExperimentField(classNum, expId, {
            statusMode: mode,
            isAvailable: mode !== 'hidden',
            isLocked: mode === 'locked'
        });
    }

    async updateExperimentField(classNum, expId, fieldsObj) {
        try {
            await setDoc(doc(db, "lab_controls", `class_${classNum}`), {
                standard: classNum.toString(),
                experiments: {
                    [expId]: fieldsObj
                },
                updatedAt: new Date().toISOString()
            }, { merge: true });
            this.triggerHaptic?.(10);
        } catch (err) {
            alert("Failed to update lab control: " + err.message);
        }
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
                this.dom.adminExamLockBar.classList.toggle('is-locked', Boolean(isFrozen));
            }
            this.triggerHaptic?.(15);
        } catch (err) {
            if (this.dom.adminExamLockToggle) {
                this.dom.adminExamLockToggle.checked = !isFrozen;
            }
            alert("Failed to toggle Exam Freeze Mode: " + err.message);
        }
    }

    async applyBulkExperimentMode(classNum, mode) {
        const classExps = this.registeredCatalog.filter(e => e.standard === classNum.toString());
        if (classExps.length === 0) return;

        const label = mode === 'unlocked' ? 'UNLOCK' : mode === 'locked' ? 'LOCK' : 'HIDE';
        const confirmed = window.confirm(
            `Are you sure you want to ${label} all ${classExps.length} experiment(s) for Class ${classNum}?`
        );
        if (!confirmed) return;

        const experimentsPatch = {};
        classExps.forEach(exp => {
            experimentsPatch[exp.id] = {
                statusMode: mode,
                isAvailable: mode !== 'hidden',
                isLocked: mode === 'locked'
            };
        });

        try {
            await setDoc(doc(db, "lab_controls", `class_${classNum}`), {
                standard: classNum.toString(),
                experiments: experimentsPatch,
                updatedAt: new Date().toISOString()
            }, { merge: true });
            this.triggerHaptic?.(18);
            this.loadExperimentsForClass(classNum);
        } catch (err) {
            alert("Bulk action failed: " + err.message);
        }
    }

    // ========================================================
    // ADMIN DIRECT LAB EXPLORER
    // ========================================================

    showAdminLabSubjectsView() {
        const std = this.dom.adminLabClassSelector?.value || "10";
        this.dom.adminLabStandardBar?.classList.remove('hidden');
        this.dom.adminLabBreadcrumbContainer?.classList.add('hidden');
        this.dom.adminLabExperimentsView?.classList.add('hidden');
        this.dom.adminLabSubjectsView?.classList.remove('hidden');
        this.renderAdminLabSubjectCards(std);
    }

    renderAdminLabSubjectCards(standard) {
        if (!this.dom.adminLabSubjectsView) return;
        this.dom.adminLabSubjectsView.innerHTML = '';

        const allPossibleSubjects = [
            { id: "Physics", title: "Physics", icon: "🔭", desc: "Optics, Electrodynamics, Mechanics & Modern Physics Labs" },
            { id: "Chemistry", title: "Chemistry", icon: "🧪", desc: "Volumetric Analysis, Kinetics & Inorganic Qualitative Labs" },
            { id: "Biology", title: "Biology", icon: "🧬", desc: "Physiology, Genetics & Ecological Practicals" },
            { id: "Mathematics", title: "Mathematics", icon: "📐", desc: "Calculus, Vectors & 3D Analytical Geometry Labs" },
            { id: "Science 1", title: "Science Part 1", icon: "⚡", desc: "Physical Sciences, Electrodynamics & Chemical Systems" },
            { id: "Science 2", title: "Science Part 2", icon: "🌿", desc: "Biological & Environmental Sciences Modules" },
            { id: "General Science", title: `Class ${standard} General Science`, icon: "🔬", desc: "Fundamental Practical Curriculum Modules" }
        ];

        const availableSubjects = allPossibleSubjects.filter(sub =>
            this.registeredCatalog.some(e => e.standard === standard.toString() && this.isSubjectMatch(e.subject, sub.id))
        );

        if (availableSubjects.length === 0) {
            this.dom.adminLabSubjectsView.innerHTML = `<div class="admin-placeholder-box"><p>No active laboratory modules compiled for Class ${standard} yet.</p></div>`;
            return;
        }

        availableSubjects.forEach(sub => {
            const card = document.createElement('div');
            card.className = 'subject-card';
            card.innerHTML = `
                <div>
                    <div class="subject-card-icon">${sub.icon}</div>
                    <div class="subject-card-title">${sub.title}</div>
                    <div class="subject-card-desc">${sub.desc}</div>
                </div>
                <button class="btn-primary" style="margin-top:14px;">Open Laboratory →</button>
            `;
            card.addEventListener('click', () => this.openAdminLabExperiments(sub.id, sub.title));
            this.dom.adminLabSubjectsView.appendChild(card);
        });
    }

        openAdminLabExperiments(subjectId, subjectTitle, fromPopState = false) {
        const std = this.dom.adminLabClassSelector?.value || "10";
        this.selectedSubject = subjectId;
        this.selectedSubjectTitle = subjectTitle;
        this.dom.adminLabStandardBar?.classList.add('hidden');
        this.dom.adminLabSubjectsView?.classList.add('hidden');
        this.dom.adminLabBreadcrumbContainer?.classList.remove('hidden');
        this.dom.adminLabExperimentsView?.classList.remove('hidden');
        if (this.dom.adminSelectedSubjectTitle) this.dom.adminSelectedSubjectTitle.textContent = `${subjectTitle} Laboratory`;
        if (this.dom.adminSelectedSubjectSub) this.dom.adminSelectedSubjectSub.textContent = `All compiled practicals for Standard ${std}.`;
        if (!fromPopState) {
            this.pushNavRoute('practicals', { standard: std, subjectId, subjectTitle });
        }
        this.loadAdminExperimentCards(std, subjectId);
    }


    loadAdminExperimentCards(standard, subjectId) {
        if (!this.dom.adminExperimentCardsDeck) return;
        this.dom.adminExperimentCardsDeck.innerHTML = '';

        const matched = this.registeredCatalog.filter(e =>
            e.standard === standard.toString() && this.isSubjectMatch(e.subject, subjectId)
        );

        if (matched.length === 0) {
            this.dom.adminExperimentCardsDeck.innerHTML = `<p>No practicals discovered for this discipline.</p>`;
            return;
        }

        matched.forEach(exp => {
            const card = document.createElement('div');
            card.className = 'experiment-card';
            card.innerHTML = `
                <div>
                    <span class="experiment-card-badge badge-unlocked">UNRESTRICTED ACCESS</span>
                    <div class="experiment-card-title">${exp.title}</div>
                    <div class="experiment-card-desc">Simulated hardware apparatus ready for empirical telemetry.</div>
                </div>
                <button class="btn-launch-exp">Start</button>
            `;
            card.querySelector('.btn-launch-exp').addEventListener('click', () => {
                this.launchExperimentSimulation(exp);
            });
            this.dom.adminExperimentCardsDeck.appendChild(card);
        });
    }

    // ========================================================
    // TEACHER & STUDENT DASHBOARDS
    // ========================================================

    populateTeacherClasses(classes) {
        if (!this.dom.teacherClassCustomOptions) return;
        this.dom.teacherClassCustomOptions.innerHTML = '';
        if (classes.length === 0) return;

        classes.forEach((cls, idx) => {
            const opt = document.createElement('div');
            opt.className = `custom-option ${idx === 0 ? 'selected' : ''}`;
            opt.dataset.value = cls;
            opt.textContent = `Class ${cls}`;
            opt.addEventListener('click', (e) => {
                e.stopPropagation();
                this.dom.teacherClassSelector.value = cls;
                const trigSpan = this.dom.teacherClassCustomSelect?.querySelector('.custom-select-trigger span');
                if (trigSpan) trigSpan.textContent = `Class ${cls}`;
                this.dom.teacherClassCustomSelect?.classList.remove('open');
                this.dom.teacherClassCustomOptions.classList.add('hidden');
                this.loadTeacherExperiments(cls);
                this.loadTeacherStudents(cls);
            });
            this.dom.teacherClassCustomOptions.appendChild(opt);
        });

        const firstCls = classes[0];
        this.dom.teacherClassSelector.value = firstCls;
        const trigSpan = this.dom.teacherClassCustomSelect?.querySelector('.custom-select-trigger span');
        if (trigSpan) trigSpan.textContent = `Class ${firstCls}`;
        this.loadTeacherExperiments(firstCls);
        this.loadTeacherStudents(firstCls);
    }

        async loadTeacherExperiments(classNum) {
        if (!classNum || !this.dom.teacherExperimentsTableBody) return;
        try {
            const actualExps = this.registeredCatalog.filter(e => e.standard === classNum.toString());
            if (actualExps.length === 0) {
                this.dom.teacherExperimentsTableBody.innerHTML = `<tr><td colspan="4" class="text-center">No compiled modules for Standard ${classNum}.</td></tr>`;
                return;
            }
            const docSnap = await getDoc(doc(db, "lab_controls", `class_${classNum}`));
            const dbData = docSnap.exists() ? (docSnap.data().experiments || {}) : {};
            this.renderExperimentsTable(classNum, actualExps, dbData, this.dom.teacherExperimentsTableBody);
        } catch (err) {
            console.error("loadTeacherExperiments error:", err);
            const reason = err?.code || err?.message || "Unknown error";
            this.dom.teacherExperimentsTableBody.innerHTML = `<tr><td colspan="4" class="text-center" style="color:var(--accent-red);">Failed to fetch controls: ${reason}</td></tr>`;
        }
    }


    async loadTeacherStudents(classNum) {
        if (!classNum || !this.dom.teacherStudentsTableBody) return;
        const snap = await getDocs(query(collection(db, "users"), where("role", "==", "student"), where("standard", "==", classNum.toString())));
        this.dom.teacherStudentsTableBody.innerHTML = '';
        if (snap.empty) {
            this.dom.teacherStudentsTableBody.innerHTML = `<tr><td colspan="6" class="text-center">No students enrolled in Class ${classNum}.</td></tr>`;
            return;
        }
        snap.forEach(docSnap => {
            const s = docSnap.data();
            const isBlocked = s.status === 'blocked';
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><code>${s.userId || '-'}</code></td>
                <td><strong>${s.name || '-'}</strong></td>
                <td>Class ${s.standard}</td>
                <td>${s.phone || '-'}</td>
                <td><span class="${isBlocked ? 'badge-super-admin' : 'badge-student'}">${isBlocked ? 'BLOCKED' : 'ACTIVE'}</span></td>
                <td><button class="btn-breadcrumb btn-toggle-st">${isBlocked ? 'Unblock' : 'Block'}</button></td>
            `;
            tr.querySelector('.btn-toggle-st').addEventListener('click', async () => {
                await updateDoc(doc(db, "users", docSnap.id), { status: isBlocked ? 'active' : 'blocked' });
                this.loadTeacherStudents(classNum);
            });
            this.dom.teacherStudentsTableBody.appendChild(tr);
        });
    }

    showStudentSubjectsView() {
        const std = (this.userData?.standard || '10').toString();
        this.dom.studentBreadcrumbContainer?.classList.add('hidden');
        this.dom.studentExperimentsView?.classList.add('hidden');
        this.dom.studentSubjectsView?.classList.remove('hidden');
        this.renderSubjectCards(std);
    }

    renderSubjectCards(standard) {
        if (!this.dom.studentSubjectsView) return;
        this.dom.studentSubjectsView.innerHTML = '';

        const allPossibleSubjects = [
            { id: "Physics", title: "Physics", icon: "🔭", desc: "Optics, Electrodynamics, Mechanics & Modern Physics Labs" },
            { id: "Chemistry", title: "Chemistry", icon: "🧪", desc: "Volumetric Analysis, Kinetics & Inorganic Qualitative Labs" },
            { id: "Biology", title: "Biology", icon: "🧬", desc: "Physiology, Genetics & Ecological Practicals" },
            { id: "Mathematics", title: "Mathematics", icon: "📐", desc: "Calculus, Vectors & 3D Analytical Geometry Labs" },
            { id: "Science 1", title: "Science Part 1", icon: "⚡", desc: "Physics & Chemistry Practicals (Ohm's Law, Circuit Analysis)" },
            { id: "Science 2", title: "Science Part 2", icon: "🌿", desc: "Biology & Environmental Sciences Experiments" },
            { id: "General Science", title: `Class ${standard} General Science`, icon: "🔬", desc: "Fundamental Practical Science Curriculum" }
        ];

        const availableSubjects = allPossibleSubjects.filter(sub =>
            this.registeredCatalog.some(e => e.standard === standard.toString() && this.isSubjectMatch(e.subject, sub.id))
        );

        if (availableSubjects.length === 0) {
            this.dom.studentSubjectsView.innerHTML = `<div class="admin-placeholder-box"><p>No laboratory modules are compiled for Class ${standard} yet.</p></div>`;
            return;
        }

        availableSubjects.forEach(sub => {
            const card = document.createElement('div');
            card.className = 'subject-card';
            card.innerHTML = `
                <div>
                    <div class="subject-card-icon">${sub.icon}</div>
                    <div class="subject-card-title">${sub.title}</div>
                    <div class="subject-card-desc">${sub.desc}</div>
                </div>
                <button class="btn-primary" style="margin-top:16px;">Explore Practicals →</button>
            `;
            card.addEventListener('click', () => this.openSubjectExperiments(sub.id, sub.title));
            this.dom.studentSubjectsView.appendChild(card);
        });
    }

        openSubjectExperiments(subjectId, subjectTitle, fromPopState = false) {
        const std = (this.userData?.standard || '10').toString();
        this.selectedSubject = subjectId;
        this.selectedSubjectTitle = subjectTitle;
        this.dom.studentSubjectsView?.classList.add('hidden');
        this.dom.studentBreadcrumbContainer?.classList.remove('hidden');
        this.dom.studentExperimentsView?.classList.remove('hidden');
        if (this.dom.currentSelectedSubjectTitle) this.dom.currentSelectedSubjectTitle.textContent = `${subjectTitle} Laboratory`;
        if (this.dom.currentSelectedSubjectSub) this.dom.currentSelectedSubjectSub.textContent = `Authorized practical simulations for Class ${std}.`;
        if (!fromPopState) {
            this.pushNavRoute('practicals', { standard: std, subjectId, subjectTitle });
        }
        this.loadStudentExperimentCards(std, subjectId);
    }


    async loadStudentExperimentCards(standard, subjectId) {
        if (!this.dom.studentExperimentCardsDeck) return;
        this.dom.studentExperimentCardsDeck.innerHTML = '';

        const matchedCatalogExps = this.registeredCatalog.filter(e =>
            e.standard === standard.toString() && this.isSubjectMatch(e.subject, subjectId)
        );

        if (matchedCatalogExps.length === 0) {
            this.dom.studentExperimentCardsDeck.innerHTML = `<p>No active experiments configured for this subject.</p>`;
            return;
        }

              try {
            const docSnap = await getDoc(doc(db, "lab_controls", `class_${standard}`));
            const docData = docSnap.exists() ? docSnap.data() : {};
            const dbData = docData.experiments || {};
            const isClassExamLocked = docData.examLock === true;

                     matchedCatalogExps.forEach(exp => {
                // Default to 'hidden' so newly compiled experiments stay invisible until approved
                const remote = dbData[exp.id] || { statusMode: 'hidden' };
                let mode = remote.statusMode || 'hidden';
                if (!remote.statusMode) {
                    if (remote.isAvailable === false) mode = 'hidden';
                    else if (remote.isLocked === true) mode = 'locked';
                }

                if (mode === 'hidden') return;


                const isLocked = isClassExamLocked || mode === 'locked';
                const badgeText = isClassExamLocked
                    ? 'EXAM FREEZE ACTIVE'
                    : (mode === 'locked' ? 'RESTRICTED ACCESS' : 'READY TO COMMENCE');

                const card = document.createElement('div');
                card.className = `experiment-card ${isLocked ? 'locked' : ''}`;
                card.innerHTML = `
                    <div>
                        <span class="experiment-card-badge ${isLocked ? 'badge-locked' : 'badge-unlocked'}">
                            ${badgeText}
                        </span>
                        <div class="experiment-card-title">${exp.title}</div>
                        <div class="experiment-card-desc">Standard curriculum simulation apparatus.</div>
                    </div>
                    <button class="btn-launch-exp" ${isLocked ? 'disabled' : ''}>
                        ${isLocked ? 'Locked' : 'Start'}
                    </button>
                `;

                if (!isLocked) {
                    card.querySelector('.btn-launch-exp').addEventListener('click', () => {
                        this.launchExperimentSimulation(exp, remote.defaultView || null, false, {
                            langPolicy: remote.langPolicy || 'both'
                        });
                    });
                }
                this.dom.studentExperimentCardsDeck.appendChild(card);
            });

        } catch (err) {
            this.dom.studentExperimentCardsDeck.innerHTML = `<p>Error loading modules: ${err.message}</p>`;
        }
    }

    // ========================================================
    // SIMULATION LAUNCHER, POPOVERS & DRAWERS
    // ========================================================

      isAdminUser() {
        return this.userRole === 'super_admin' || this.userRole === 'admin';
    }

    syncAdminModeSwitcherUI(expConfig, activeMode) {
        const switcher = this.dom.adminRenderModeSwitcher;
        if (!switcher) return;

        // Strictly visible ONLY to Admin / Super Admin
        if (!this.isAdminUser()) {
            switcher.classList.add('hidden');
            return;
        }

        const has2D = Boolean(expConfig?.filePath2D);
        const has3D = Boolean(expConfig?.filePath3D);

        switcher.classList.remove('hidden');

        if (this.dom.btnMode2D) {
            this.dom.btnMode2D.disabled = !has2D;
            this.dom.btnMode2D.classList.toggle('active', activeMode === '2d');
        }
        if (this.dom.btnMode3D) {
            this.dom.btnMode3D.disabled = !has3D;
            this.dom.btnMode3D.classList.toggle('active', activeMode === '3d');
        }
    }

    async switchRenderMode(targetMode) {
        // Hard security guard against DevTools bypass by teachers or students
        if (!this.isAdminUser()) {
            console.warn("Unauthorized render mode switch blocked.");
            return;
        }
        if (!this.activeExpConfig) return;

        const mode = targetMode === '3d' ? '3d' : '2d';
        if (mode === '2d' && !this.activeExpConfig.filePath2D) return;
        if (mode === '3d' && !this.activeExpConfig.filePath3D) return;
        if (mode === this.activeRenderMode && this.activeSimExperiment) return;

        await this.launchExperimentSimulation(this.activeExpConfig, mode, true);
    }

        async launchExperimentSimulation(expConfig, preferredMode = null, isModeSwitch = false, accessPolicy = null) {
    if (this.dom.practicalLoadingOverlay) {
            this.dom.practicalLoadingOverlay.classList.remove('hidden');
            this.dom.practicalLoadingOverlay.classList.remove('fade-out');
        }

        try {
            // Choose target mode: prefer 2D if available, else 3D, else legacy default
            let targetMode = preferredMode;
            if (!targetMode) {
                if (expConfig.filePath2D) targetMode = '2d';
                else if (expConfig.filePath3D) targetMode = '3d';
                else targetMode = 'default';
            }

            const targetPath =
                targetMode === '2d' ? expConfig.filePath2D :
                targetMode === '3d' ? expConfig.filePath3D :
                expConfig.filePathDefault;

            if (!targetPath) {
                throw new Error(`No ${targetMode.toUpperCase()} module registered for this experiment.`);
            }

            if (!expConfig.modules[targetMode]) {
                const expModule = await import(targetPath);
                if (!expModule || !expModule.Experiment) {
                    throw new Error("Experiment module structure is invalid.");
                }
                expConfig.modules[targetMode] = {
                    instanceClass: expModule.Experiment,
                    metadata: expModule.metadata || {}
                };
            }

            const modData = expConfig.modules[targetMode];
            const meta = modData.metadata;
            expConfig.metadata = meta;

            // Unmount any previous running experiment cleanly before switching 2D <-> 3D
            if (this.engine) this.engine.stop();
            if (this.activeSimExperiment) {
                this.engine.unmountExperiment();
                this.activeSimExperiment = null;
            }

            this.activeExpConfig = expConfig;
            this.activeRenderMode = targetMode === 'default'
                ? (meta.mode === '3d' ? '3d' : '2d')
                : targetMode;

            document.body.classList.add('in-simulation');
            this.switchView(this.dom.simWorkspaceView);

            if (!isModeSwitch) {
                this.pushNavRoute('simulation', {
                    expId: expConfig.id,
                    subjectId: this.selectedSubject,
                    subjectTitle: this.selectedSubjectTitle
                });
            }

            if (this.dom.simExperimentTitle) {
                this.dom.simExperimentTitle.textContent = meta.title || expConfig.title;
            }

            this.syncAdminModeSwitcherUI(expConfig, this.activeRenderMode);

            const simInstance = new modData.instanceClass(this.dom.simCanvas, this.currentLang);
            simInstance.metadata = meta;
            simInstance.renderMode = this.activeRenderMode;
            simInstance.showNote = (title, body) => this.showStageNote(title, body);
            simInstance.hideNote = () => this.hideStageNote();

            this.activeSimExperiment = simInstance;
            this.hideInstrumentPopover();
            this.hideStageNote();

            if (!isModeSwitch && this.uiManager?.setSheetSnap) {
                this.uiManager.setSheetSnap('split');
            }

                      if (!isModeSwitch) {
                this.activeExpLangPolicy = accessPolicy?.langPolicy || 'both';
                this.recordSessionExperiment(expConfig, this.activeRenderMode);
            }


            let effectiveLang = this.currentLang;
            if (this.activeExpLangPolicy === 'en') effectiveLang = 'en';
            else if (this.activeExpLangPolicy === 'ur') effectiveLang = 'ur';

            if (this.dom.btnLangEN) {
                this.dom.btnLangEN.classList.toggle('hidden', this.activeExpLangPolicy === 'ur');
            }
            if (this.dom.btnLangUR) {
                this.dom.btnLangUR.classList.toggle('hidden', this.activeExpLangPolicy === 'en');
            }

                        simInstance.standard = expConfig.standard || simInstance.standard || '10';
            this.currentLang = effectiveLang;
            localStorage.setItem('digilab_lang', effectiveLang);
            this.dom.btnLangEN?.classList.toggle('active', effectiveLang === 'en');
            this.dom.btnLangUR?.classList.toggle('active', effectiveLang === 'ur');

            await this.engine.mountExperiment(simInstance);
            this.uiManager.lang = effectiveLang;
            if (typeof simInstance.setLanguage === 'function') {
                simInstance.setLanguage(effectiveLang);
            }

            if (typeof simInstance.getControls === 'function') {
                this.uiManager.render(simInstance);
            } else if (typeof this.uiManager.renderCatalogForClass === 'function') {
                this.uiManager.currentExperiment = simInstance;
                this.uiManager.renderCatalogForClass(simInstance.standard, {
                    lang: effectiveLang,
                    values: simInstance.state || {},
                    handlers: {
                        onChange: (id, val) => {
                            if (typeof simInstance.onControlChange === 'function') {
                                simInstance.onControlChange(id, val);
                            }
                            this.uiManager.syncFromExperiment();
                        }
                    }
                });
            }

            this.engine.start();
} catch (err) {
            console.error("Secure mount failed:", err);
            alert(`Unable to initialize practical: ${err.message}`);
        } finally {
            if (this.dom.practicalLoadingOverlay) {
                setTimeout(() => {
                    this.dom.practicalLoadingOverlay.classList.add('fade-out');
                    setTimeout(() => {
                        this.dom.practicalLoadingOverlay.classList.add('hidden');
                    }, 220);
                }, 160);
            }
        }
    }


        switchLanguage(lang) {
        if (this.activeExpLangPolicy === 'en' && lang !== 'en') return;
        if (this.activeExpLangPolicy === 'ur' && lang !== 'ur') return;

        this.currentLang = lang;
        localStorage.setItem('digilab_lang', lang);

        this.dom.btnLangEN?.classList.toggle('active', lang === 'en');
        this.dom.btnLangUR?.classList.toggle('active', lang === 'ur');

        if (this.uiManager) {
            this.uiManager.setLanguage(lang);
        }
    }

            toggleLabFullscreen() {
        const enteringFS = !document.body.classList.contains('lab-fullscreen');
        document.body.classList.toggle('lab-fullscreen', enteringFS);
        this.dom.iconEnterFS?.classList.toggle('hidden', enteringFS);
        this.dom.iconExitFS?.classList.toggle('hidden', !enteringFS);

        const docEl = document.documentElement;
        if (enteringFS) {
            const reqFS = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
            if (!document.fullscreenElement && !document.webkitFullscreenElement && reqFS) {
                Promise.resolve(reqFS.call(docEl)).catch(() => {});
            }
        } else {
            const exitFS = document.exitFullscreen || document.webkitExitFullscreen;
            if ((document.fullscreenElement || document.webkitFullscreenElement) && exitFS) {
                Promise.resolve(exitFS.call(document)).catch(() => {});
            }
        }

        // Resize canvas smoothly before and after fullscreen transition settles
        if (this.engine) this.engine.resize();
        setTimeout(() => {
            if (this.engine) this.engine.resize();
        }, 120);
        setTimeout(() => {
            if (this.engine) this.engine.resize();
        }, 320);
    }


    applyEngineZoom(percent) {
        if (this.dom.zoomPercentDisplay) this.dom.zoomPercentDisplay.textContent = `${percent}%`;
        if (this.engine) this.engine.setZoom(percent / 100);
        this.hideInstrumentPopover();
    }

    handleCanvasSingleTap(e) {
        if (!this.activeSimExperiment || !this.dom.simCanvas) return;

        const rect = this.dom.simCanvas.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;

        let hit = null;
        if (this.engine.renderMode === '3d') {
            hit = this.engine.raycast3D(screenX, screenY);
        }
        if (!hit && this.activeSimExperiment.getInstrumentAtPoint) {
            const worldPt = this.engine.screenToWorld(screenX, screenY);
            hit = this.activeSimExperiment.getInstrumentAtPoint(worldPt.x, worldPt.y, this.engine.width, this.engine.height);
        }

        if (hit && this.dom.instrumentPopover) {
            const clampedX = Math.max(70, Math.min(this.engine.width - 70, screenX));
            const clampedY = Math.max(44, Math.min(this.engine.height - 20, screenY - 12));
            this.dom.popoverInstrumentName.textContent = hit.name;
            this.dom.instrumentPopover.style.left = `${clampedX}px`;
            this.dom.instrumentPopover.style.top = `${clampedY}px`;
            this.dom.instrumentPopover.classList.remove('hidden');
        } else {
            this.hideInstrumentPopover();
        }
    }

    hideInstrumentPopover() {
        this.dom.instrumentPopover?.classList.add('hidden');
    }

    showStageNote(title, body) {
        if (!this.dom.stageNoteCard) return;
        const isUr = this.currentLang === 'ur';
        this.dom.stageNoteTitle.textContent = title || (isUr ? 'مشاہداتی نوٹ' : 'Observation Note');
        this.dom.stageNoteBody.textContent = body || '';
        this.dom.stageNoteTitle.classList.toggle('is-urdu', isUr);
        this.dom.stageNoteBody.classList.toggle('is-urdu', isUr);
        this.dom.stageNoteCard.classList.remove('hidden');
    }

    hideStageNote() {
        this.dom.stageNoteCard?.classList.add('hidden');
    }

    openApparatusDrawer() {
        this.hideInstrumentPopover();
        const meta = this.activeSimExperiment?.metadata;
        if (!meta || !this.dom.drawerApparatusList) return;

        const isUr = this.currentLang === 'ur';
        this.dom.drawerApparatusList.innerHTML = '';

        if (meta.apparatusList && meta.apparatusList.length > 0) {
            meta.apparatusList.forEach(app => {
                const item = document.createElement('div');
                item.className = 'drawer-apparatus-item';
                item.innerHTML = `
                    <div class="drawer-apparatus-name ${isUr ? 'is-urdu' : ''}">${isUr ? app.nameUrdu : app.name}</div>
                    <div class="drawer-apparatus-desc ${isUr ? 'is-urdu' : ''}">${isUr ? app.descUrdu : app.desc}</div>
                `;
                this.dom.drawerApparatusList.appendChild(item);
            });
        }

        const summary = document.createElement('div');
        summary.className = 'drawer-exp-summary';
        summary.innerHTML = `
            <h4>${isUr ? 'تجرباتی اصول' : 'Scientific Principle'}</h4>
            <p class="${isUr ? 'is-urdu' : ''}">${isUr ? (meta.descriptionUrdu || meta.description) : meta.description}</p>
        `;
        this.dom.drawerApparatusList.appendChild(summary);

        this.dom.apparatusDrawerOverlay?.classList.remove('hidden');
    }

    closeApparatusDrawer() {
        this.dom.apparatusDrawerOverlay?.classList.add('hidden');
    }

        handleSimExitButton() {
        if (window.history.state && window.history.state.digilabRoute === 'simulation') {
            window.history.back();
        } else {
            this.exitSimulation(false);
        }
    }

    exitSimulation(fromPopState = false) {
        this.hideInstrumentPopover();
        this.hideStageNote();
        this.commitActiveExperimentTimer();
        if (this.engine) this.engine.stop();
        if (this.activeSimExperiment) {
            this.engine.unmountExperiment();
            this.activeSimExperiment = null;
        }
        this.activeExpConfig = null;

        this.dom.adminRenderModeSwitcher?.classList.add('hidden');
        document.body.classList.remove('in-simulation');
document.body.classList.remove('lab-fullscreen');
        this.dom.iconExitFS?.classList.add('hidden');
        this.dom.iconEnterFS?.classList.remove('hidden');
        if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
        }

               if (this.currentUser) {
            if (this.isAdminUser()) {
                this.switchView(this.dom.adminView);
                if (this.adminControls && !this.dom.adminAccessLabSection?.classList.contains('hidden')) {
                    this.adminControls.openAdminLabExperiments(
                        this.selectedSubject || 'Physics',
                        this.selectedSubjectTitle || 'Physics',
                        true
                    );
                }
            } else if (this.userRole === 'teacher') {
 this.switchView(this.dom.teacherView);
            } else {
                this.switchView(this.dom.studentView);
                this.openSubjectExperiments(
                    this.selectedSubject || 'Science 1',
                    this.selectedSubjectTitle || 'Science Part 1',
                    true
                );
            }
        } else {
            this.switchView(this.dom.authSection);
        }
    }

}

document.addEventListener('DOMContentLoaded', () => {
    new DigiLabApp();
});
