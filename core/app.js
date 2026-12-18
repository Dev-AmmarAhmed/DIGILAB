import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import {
    firebaseConfig,
    auth,
    db,
    SUPER_ADMIN_UID,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    collection,
    getDocs,
    query,
    where
} from "./firebase.js";
import { DigiLabEngine } from "./engine.js";
import { DigiLabUIManager } from "./ui-manager.js";

// Secondary Auth Instance so Super Admin session never drops while registering users
const secondaryApp = getApps().find(a => a.name === "SecondaryProvisioner")
    || initializeApp(firebaseConfig, "SecondaryProvisioner");
const secondaryAuth = getAuth(secondaryApp);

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
        this.registeredCatalog = [];
        this.selectedSubjectTitle = 'Science Part 1';
        this.isHandlingPopState = false;

        this.initDOMElements();
        this.initTheme();
        this.initCustomSelectors();
        this.initNavigationHistory();
        this.bindEvents();
        this.initSimulationInfrastructure();
        this.bootstrapApp();
    }


    initDOMElements() {
        this.dom = {
            loadingOverlay: document.getElementById('appLoadingOverlay'),
            practicalLoadingOverlay: document.getElementById('practicalLoadingOverlay'),
            authSection: document.getElementById('authSection'),
            adminView: document.getElementById('adminDashboardView'),
            teacherView: document.getElementById('teacherDashboardView'),
            studentView: document.getElementById('studentDashboardView'),
            simWorkspaceView: document.getElementById('simulationWorkspaceView'),

            // Auth
            loginForm: document.getElementById('loginForm'),
            loginIdentifier: document.getElementById('loginIdentifier'),
            loginPassword: document.getElementById('loginPassword'),
            loginSubmitBtn: document.getElementById('loginSubmitBtn'),
            authErrorMessage: document.getElementById('authErrorMessage'),

            // Header & Kebab Menu
            userProfileBadge: document.getElementById('userProfileBadge'),
            userRoleTag: document.getElementById('userRoleTag'),
            userNameDisplay: document.getElementById('userNameDisplay'),
            userMenuBtn: document.getElementById('userMenuBtn'),
            userDropdownMenu: document.getElementById('userDropdownMenu'),
            themePillButtons: document.querySelectorAll('.theme-pill-btn'),
            logoutBtn: document.getElementById('logoutBtn'),

            // Admin Drawer & Sections
            adminHamburgerBtn: document.getElementById('adminHamburgerBtn'),
            adminNavDrawerOverlay: document.getElementById('adminNavDrawerOverlay'),
            btnCloseAdminDrawer: document.getElementById('btnCloseAdminDrawer'),
            btnAdminNavUsers: document.getElementById('btnAdminNavUsers'),
            btnAdminNavAccessLab: document.getElementById('btnAdminNavAccessLab'),
            adminUsersManagementSection: document.getElementById('adminUsersManagementSection'),
            adminAccessLabSection: document.getElementById('adminAccessLabSection'),

            // Admin Controls & Directories
            openRegisterTeacherModalBtn: document.getElementById('openRegisterTeacherModalBtn'),
            openRegisterStudentModalBtn: document.getElementById('openRegisterStudentModalBtn'),
            modalRegisterTeacher: document.getElementById('modalRegisterTeacher'),
            modalRegisterStudent: document.getElementById('modalRegisterStudent'),
            formRegisterTeacher: document.getElementById('formRegisterTeacher'),
            formRegisterStudent: document.getElementById('formRegisterStudent'),
            teacherRegError: document.getElementById('teacherRegError'),
            studentRegError: document.getElementById('studentRegError'),
            adminClassSelector: document.getElementById('adminClassSelector'),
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
                    if (this.userRole === 'super_admin' || this.userRole === 'admin') {
                        this.openAdminLabExperiments(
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
                    if (this.userRole === 'super_admin' || this.userRole === 'admin') {
                        this.showAdminLabSubjectsView(true);
                    } else if (this.userRole === 'student') {
                        this.showStudentSubjectsView(true);
                    }
                } else {
                    // Root route reached: return to default dashboard root (next back exits to phone home)
                    if (this.userRole === 'super_admin' || this.userRole === 'admin') {
                        this.switchAdminSection('users', true);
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
            this.initAuthListener();
        }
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

        const baselinePath = "../experiments/10/science-1/04-ohms-law.js";
        if (!registryPaths.includes(baselinePath)) {
            registryPaths.push(baselinePath);
        }

        this.registeredCatalog = [];

        for (const path of registryPaths) {
            const match = path.match(/\/experiments\/(\d+)\/([^/]+)\/(.+)\.js$/);
            if (!match) continue;

            const standard = match[1];
            const rawSubject = match[2].toLowerCase();
            const fileSlug = match[3];

            let cleanSubject = "Science 1";
            if (rawSubject.includes("physics")) cleanSubject = "Physics";
            else if (rawSubject.includes("chem")) cleanSubject = "Chemistry";
            else if (rawSubject.includes("bio")) cleanSubject = "Biology";
            else if (rawSubject.includes("math")) cleanSubject = "Mathematics";
            else if (rawSubject.includes("2")) cleanSubject = "Science 2";

            let generatedTitle = fileSlug.replace(/^\d+-/, '').replace(/[-_]/g, ' ');
            generatedTitle = generatedTitle.charAt(0).toUpperCase() + generatedTitle.slice(1);
            let expId = `exp_${standard}_${fileSlug.replace(/[-]/g, '_')}`;

            if (fileSlug.includes("ohms")) {
                generatedTitle = "Verification of Ohm's Law (V = IR)";
                expId = "exp_10_04";
            } else if (fileSlug.includes("pendulum")) {
                generatedTitle = "Determination of 'g' using Simple Pendulum";
                expId = "exp_10_01";
            } else if (fileSlug.includes("free-fall") || fileSlug.includes("freefall")) {
                generatedTitle = "Study of Free Fall and Kinematic Equations (s = ½gt²)";
                expId = "exp_10_01_freefall";
            } else if (fileSlug.includes("prism")) {
                generatedTitle = "Refraction of Light Through a Glass Prism";
                expId = "exp_10_06_prism";
            } else if (fileSlug.includes("optics")) {
                generatedTitle = "Chapter 9: Complete Ray & Wave Optics Lab";
                expId = "exp_12_phy_09_optics";
            }

            this.registeredCatalog.push({
                id: expId,
                standard: standard.toString(),
                subject: cleanSubject,
                title: generatedTitle,
                filePath: path,
                isLoaded: false,
                instanceClass: null,
                metadata: null
            });
        }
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
            if (this.uiManager) this.uiManager.syncFromExperiment();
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
            });
        });

        // Auth Form
        this.dom.loginForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleLogin();
        });

        this.dom.logoutBtn?.addEventListener('click', async () => {
            this.exitSimulation();
            await signOut(auth);
            this.resetToAuthView();
        });

        // Admin Sidebar Drawer
        this.dom.adminHamburgerBtn?.addEventListener('click', () => {
            this.dom.adminNavDrawerOverlay?.classList.remove('hidden');
        });
        this.dom.btnCloseAdminDrawer?.addEventListener('click', () => {
            this.dom.adminNavDrawerOverlay?.classList.add('hidden');
        });
        this.dom.adminNavDrawerOverlay?.addEventListener('click', (e) => {
            if (e.target === this.dom.adminNavDrawerOverlay) {
                this.dom.adminNavDrawerOverlay.classList.add('hidden');
            }
        });

        this.dom.btnAdminNavUsers?.addEventListener('click', () => {
            this.switchAdminSection('users');
            this.dom.adminNavDrawerOverlay?.classList.add('hidden');
        });

        this.dom.btnAdminNavAccessLab?.addEventListener('click', () => {
            this.switchAdminSection('lab');
            this.dom.adminNavDrawerOverlay?.classList.add('hidden');
        });

        // Admin Tabs
        this.dom.adminTabs?.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.tab;
                this.dom.adminTabs.forEach(b => b.classList.remove('active'));
                this.dom.adminTabContents.forEach(c => {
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

        // Admin Standard Selectors
        this.dom.adminClassSelector?.addEventListener('change', () => {
            this.loadExperimentsForClass(this.dom.adminClassSelector.value);
        });

        this.dom.adminLabClassSelector?.addEventListener('change', () => {
            this.showAdminLabSubjectsView();
        });

        this.dom.btnAdminBackToSubjects?.addEventListener('click', () => {
            this.showAdminLabSubjectsView();
        });

        // Registration Modals
        this.dom.openRegisterTeacherModalBtn?.addEventListener('click', async () => {
            this.dom.modalRegisterTeacher?.classList.remove('hidden');
            await this.prepareNextUserId("teacher", "teacherRegUserId", "DIGI-T");
        });

        this.dom.openRegisterStudentModalBtn?.addEventListener('click', async () => {
            this.dom.modalRegisterStudent?.classList.remove('hidden');
            await this.prepareNextUserId("student", "studentRegUserId", "DIGI-S");
        });

        this.dom.modalCloseButtons?.forEach(btn => {
            btn.addEventListener('click', () => {
                const modalId = btn.dataset.modal;
                document.getElementById(modalId)?.classList.add('hidden');
            });
        });

        this.dom.formRegisterTeacher?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleCreateTeacher();
        });

        this.dom.formRegisterStudent?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleCreateStudent();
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

    async resolveRoleAndRoute(user) {
        if (user.uid === SUPER_ADMIN_UID) {
            this.userRole = 'super_admin';
            this.userData = { name: "Master Admin", email: user.email };
            this.renderRoleBadge("SUPER ADMIN", "Administrator");
            this.dom.adminHamburgerBtn?.classList.remove('hidden');
            this.switchView(this.dom.adminView);
            this.switchAdminSection('users');
            this.loadExperimentsForClass(this.dom.adminClassSelector?.value || "10");
            this.loadTeachersDirectory();
            this.loadStudentsDirectory();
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
                this.showAuthError("Account has been suspended by administration.");
                return;
            }

            if (data.role === 'admin') {
                this.userRole = 'admin';
                this.renderRoleBadge("ADMIN", data.name || "Administrator");
                this.dom.adminHamburgerBtn?.classList.remove('hidden');
                this.switchView(this.dom.adminView);
                this.switchAdminSection('users');
                this.loadExperimentsForClass(this.dom.adminClassSelector?.value || "10");
                this.loadTeachersDirectory();
                this.loadStudentsDirectory();
            } else if (data.role === 'teacher') {
                this.userRole = 'teacher';
                this.dom.adminHamburgerBtn?.classList.add('hidden');
                const classes = data.assignedClasses || [];
                this.dom.teacherAssignedDisplay.textContent = `Assigned Classes: ${classes.join(', ') || 'None'}`;
                this.renderRoleBadge("TEACHER", data.name || "Faculty");
                this.switchView(this.dom.teacherView);
                this.populateTeacherClasses(classes);
            } else if (data.role === 'student') {
                this.userRole = 'student';
                this.dom.adminHamburgerBtn?.classList.add('hidden');
                const std = (data.standard || '10').toString();
                this.dom.studentClassDisplay.textContent = `Class ${std}`;
                this.renderRoleBadge("STUDENT", data.name || "Student");
                this.switchView(this.dom.studentView);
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

    switchView(targetViewElement) {
        [this.dom.authSection, this.dom.adminView, this.dom.teacherView, this.dom.studentView, this.dom.simWorkspaceView]
            .forEach(view => {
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
        this.dom.userProfileBadge?.classList.add('hidden');
        this.dom.adminHamburgerBtn?.classList.add('hidden');
        if (this.dom.loginIdentifier) this.dom.loginIdentifier.value = '';
        if (this.dom.loginPassword) this.dom.loginPassword.value = '';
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
                    <td><button class="btn-breadcrumb btn-toggle-user">${isBlocked ? 'Unblock' : 'Block'}</button></td>
                `;
                tr.querySelector('.btn-toggle-user').addEventListener('click', async () => {
                    await updateDoc(doc(db, "users", docSnap.id), { status: isBlocked ? 'active' : 'blocked' });
                    this.loadTeachersDirectory();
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
        this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="4" class="text-center">Loading registry records...</td></tr>`;

        try {
            const actualExps = this.registeredCatalog.filter(e => e.standard === classNum.toString());
            if (actualExps.length === 0) {
                this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="4" class="text-center">No compiled modules for Standard ${classNum}.</td></tr>`;
                return;
            }

            const docSnap = await getDoc(doc(db, "lab_controls", `class_${classNum}`));
            const dbData = docSnap.exists() ? (docSnap.data().experiments || {}) : {};
            this.renderExperimentsTable(classNum, actualExps, dbData, this.dom.experimentsTableBody);
        } catch (err) {
            this.dom.experimentsTableBody.innerHTML = `<tr><td colspan="4" class="text-center">Failed to fetch controls.</td></tr>`;
        }
    }

    renderExperimentsTable(classNum, expList, dbData, targetTbody) {
        targetTbody.innerHTML = '';

        expList.forEach(exp => {
            const remote = dbData[exp.id] || { statusMode: 'unlocked' };
            let currentMode = remote.statusMode || 'unlocked';
            if (!remote.statusMode) {
                if (remote.isAvailable === false) currentMode = 'hidden';
                else if (remote.isLocked === true) currentMode = 'locked';
            }

            const modeBadgeHtml = currentMode === 'unlocked'
                ? `<span class="badge-student">UNLOCKED</span>`
                : currentMode === 'locked'
                ? `<span class="badge-super-admin">LOCKED</span>`
                : `<span class="badge-teacher">HIDDEN</span>`;

            const row = document.createElement('tr');
            row.innerHTML = `
                <td><code style="font-size:0.78rem;">${exp.id}</code></td>
                <td><strong style="font-size:0.85rem;">${exp.title}</strong> <small style="color:var(--text-muted);font-size:0.75rem;">(${exp.subject})</small></td>
                <td>
                    <div class="custom-select-wrapper row-mode-select-wrap" style="width:180px;">
                        <input type="hidden" value="${currentMode}">
                        <div class="custom-select-trigger compact-trigger">
                            <span>${currentMode === 'unlocked' ? 'Visible & Unlocked' : currentMode === 'locked' ? 'Visible & Locked' : 'Hidden from Students'}</span>
                        </div>
                        <div class="custom-select-options hidden">
                            <div class="custom-option" data-value="unlocked">Visible & Unlocked</div>
                            <div class="custom-option" data-value="locked">Visible & Locked</div>
                            <div class="custom-option" data-value="hidden">Hidden from Students</div>
                        </div>
                    </div>
                </td>
                <td>${modeBadgeHtml}</td>
            `;

            const rowSelect = row.querySelector('.row-mode-select-wrap');
            const rowTrigger = rowSelect.querySelector('.custom-select-trigger');
            const rowPanel = rowSelect.querySelector('.custom-select-options');

            rowTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                rowSelect.classList.toggle('open');
                rowPanel.classList.toggle('hidden');
            });

            rowPanel.querySelectorAll('.custom-option').forEach(opt => {
                opt.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    const newMode = opt.dataset.value;
                    rowTrigger.querySelector('span').textContent = opt.textContent;
                    rowSelect.classList.remove('open');
                    rowPanel.classList.add('hidden');
                    await this.updateExperimentMode(classNum, exp.id, newMode);
                    if (targetTbody === this.dom.experimentsTableBody) {
                        this.loadExperimentsForClass(classNum);
                    } else {
                        this.loadTeacherExperiments(classNum);
                    }
                });
            });

            targetTbody.appendChild(row);
        });
    }

    async updateExperimentMode(classNum, expId, mode) {
        try {
            await setDoc(doc(db, "lab_controls", `class_${classNum}`), {
                standard: classNum.toString(),
                experiments: {
                    [expId]: {
                        statusMode: mode,
                        isAvailable: mode !== 'hidden',
                        isLocked: mode === 'locked'
                    }
                },
                updatedAt: new Date().toISOString()
            }, { merge: true });
        } catch (err) {
            alert("Failed to update access status: " + err.message);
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
        const actualExps = this.registeredCatalog.filter(e => e.standard === classNum.toString());
        if (actualExps.length === 0) {
            this.dom.teacherExperimentsTableBody.innerHTML = `<tr><td colspan="4" class="text-center">No compiled modules for Standard ${classNum}.</td></tr>`;
            return;
        }
        const docSnap = await getDoc(doc(db, "lab_controls", `class_${classNum}`));
        const dbData = docSnap.exists() ? (docSnap.data().experiments || {}) : {};
        this.renderExperimentsTable(classNum, actualExps, dbData, this.dom.teacherExperimentsTableBody);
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
            const dbData = docSnap.exists() ? (docSnap.data().experiments || {}) : {};

            matchedCatalogExps.forEach(exp => {
                const remote = dbData[exp.id] || { statusMode: 'unlocked' };
                let mode = remote.statusMode || 'unlocked';
                if (!remote.statusMode) {
                    if (remote.isAvailable === false) mode = 'hidden';
                    else if (remote.isLocked === true) mode = 'locked';
                }

                if (mode === 'hidden') return;

                const isLocked = mode === 'locked';
                const card = document.createElement('div');
                card.className = `experiment-card ${isLocked ? 'locked' : ''}`;
                card.innerHTML = `
                    <div>
                        <span class="experiment-card-badge ${isLocked ? 'badge-locked' : 'badge-unlocked'}">
                            ${isLocked ? 'RESTRICTED ACCESS' : 'READY TO COMMENCE'}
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
                        this.launchExperimentSimulation(exp);
                    });
                }
                this.dom.studentExperimentCardsDeck.appendChild(card);
            });

            if (this.dom.studentExperimentCardsDeck.children.length === 0) {
                this.dom.studentExperimentCardsDeck.innerHTML = `<p>No authorized experiments currently available.</p>`;
            }
        } catch (err) {
            this.dom.studentExperimentCardsDeck.innerHTML = `<p>Error loading modules: ${err.message}</p>`;
        }
    }

    // ========================================================
    // SIMULATION LAUNCHER, POPOVERS & DRAWERS
    // ========================================================

    async launchExperimentSimulation(expConfig) {
        if (this.dom.practicalLoadingOverlay) {
            this.dom.practicalLoadingOverlay.classList.remove('hidden');
            this.dom.practicalLoadingOverlay.classList.remove('fade-out');
        }

        try {
            if (!expConfig.isLoaded || !expConfig.instanceClass) {
                const expModule = await import(expConfig.filePath);
                if (!expModule || !expModule.Experiment) {
                    throw new Error("Experiment module structure is invalid.");
                }
                expConfig.instanceClass = expModule.Experiment;
                expConfig.metadata = expModule.metadata || {};
                expConfig.isLoaded = true;
            }

                        document.body.classList.add('in-simulation');
            this.switchView(this.dom.simWorkspaceView);
            this.pushNavRoute('simulation', {
                expId: expConfig.id,
                subjectId: this.selectedSubject,
                subjectTitle: this.selectedSubjectTitle
            });

            const meta = expConfig.metadata;
if (this.dom.simExperimentTitle) this.dom.simExperimentTitle.textContent = meta.title || expConfig.title;
            if (this.dom.simExperimentMeta) this.dom.simExperimentMeta.textContent = `Class ${expConfig.standard} • ${expConfig.subject}`;

            const simInstance = new expConfig.instanceClass(this.dom.simCanvas, this.currentLang);
            simInstance.metadata = meta;
            simInstance.showNote = (title, body) => this.showStageNote(title, body);
            simInstance.hideNote = () => this.hideStageNote();

            this.activeSimExperiment = simInstance;
            this.hideInstrumentPopover();
            this.hideStageNote();

            if (this.uiManager?.setSheetSnap) {
                this.uiManager.setSheetSnap('split');
            }

            await this.engine.mountExperiment(simInstance);
            this.uiManager.render(simInstance);
            this.engine.start();
            this.switchLanguage(this.currentLang);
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

        if (enteringFS) {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen?.().catch(() => {});
            }
        } else if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
        }

        setTimeout(() => {
            if (this.engine) this.engine.resize();
        }, 80);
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
        if (this.engine) this.engine.stop();
        if (this.activeSimExperiment) {
            this.engine.unmountExperiment();
            this.activeSimExperiment = null;
        }
        document.body.classList.remove('in-simulation');
        document.body.classList.remove('lab-fullscreen');
        this.dom.iconExitFS?.classList.add('hidden');
        this.dom.iconEnterFS?.classList.remove('hidden');
        if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
        }

        if (this.currentUser) {
            if (this.userRole === 'super_admin' || this.userRole === 'admin') {
                this.switchView(this.dom.adminView);
                if (!this.dom.adminAccessLabSection?.classList.contains('hidden')) {
                    this.openAdminLabExperiments(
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
