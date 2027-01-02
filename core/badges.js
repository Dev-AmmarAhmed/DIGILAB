/**
 * DIGILAB Monthly Seasonal Badges Engine
 * Supports automatic monthly resets (YYYY-MM), green progress tracking,
 * mandatory Claim step, and permanent month-wise archive for Student Profile.
 * Stored locally per UID to protect Firebase Spark Plan quotas.
 */

const BADGE_STORAGE_PREFIX = "digilab_badges_state_v1_";

export const BADGE_DEFINITIONS = [
    // Time-Based Badges (Monthly Active Lab & Study Time in Seconds)
    {
        id: "time_first_spark",
        category: "time",
        categoryLabel: "Time-Based",
        name: "First Spark",
        description: "Complete 10 minutes of active lab time",
        tier: "bronze",
        target: 600,
        unit: "min",
        formatValue: (val) => `${Math.floor(val / 60)} / 10 min`
    },
    {
        id: "time_focused_learner",
        category: "time",
        categoryLabel: "Time-Based",
        name: "Focused Learner",
        description: "Complete 1 hour of active time",
        tier: "silver",
        target: 3600,
        unit: "min",
        formatValue: (val) => `${Math.floor(val / 60)} / 60 min`
    },
    {
        id: "time_lab_explorer",
        category: "time",
        categoryLabel: "Time-Based",
        name: "Lab Explorer",
        description: "Complete 5 hours of active time",
        tier: "gold",
        target: 18000,
        unit: "hr",
        formatValue: (val) => `${(val / 3600).toFixed(1)} / 5 hr`
    },
    {
        id: "time_master",
        category: "time",
        categoryLabel: "Time-Based",
        name: "Time Master",
        description: "Complete 15 hours of active time",
        tier: "platinum",
        target: 54000,
        unit: "hr",
        formatValue: (val) => `${(val / 3600).toFixed(1)} / 15 hr`
    },
    {
        id: "time_dedicated_scientist",
        category: "time",
        categoryLabel: "Time-Based",
        name: "Dedicated Scientist",
        description: "Complete 40 hours of active time",
        tier: "diamond",
        target: 144000,
        unit: "hr",
        formatValue: (val) => `${(val / 3600).toFixed(1)} / 40 hr`
    },

    // Streak-Based Badges (Monthly Consecutive Active Days)
    {
        id: "streak_daily_starter",
        category: "streak",
        categoryLabel: "Streak-Based",
        name: "Daily Starter",
        description: "3-day consecutive active streak",
        tier: "bronze",
        target: 3,
        unit: "days",
        formatValue: (val) => `${val} / 3 days`
    },
    {
        id: "streak_week_warrior",
        category: "streak",
        categoryLabel: "Streak-Based",
        name: "Week Warrior",
        description: "7-day consecutive active streak",
        tier: "silver",
        target: 7,
        unit: "days",
        formatValue: (val) => `${val} / 7 days`
    },
    {
        id: "streak_fortnight_force",
        category: "streak",
        categoryLabel: "Streak-Based",
        name: "Fortnight Force",
        description: "14-day consecutive active streak",
        tier: "gold",
        target: 14,
        unit: "days",
        formatValue: (val) => `${val} / 14 days`
    },
    {
        id: "streak_consistent_mind",
        category: "streak",
        categoryLabel: "Streak-Based",
        name: "Consistent Mind",
        description: "30-day consecutive active streak",
        tier: "platinum",
        target: 30,
        unit: "days",
        formatValue: (val) => `${val} / 30 days`
    },

    // Quiz-Based Badges (Monthly Attempts, Scores & Mastery)
    {
        id: "quiz_rookie",
        category: "quiz",
        categoryLabel: "Quiz-Based",
        name: "Quiz Rookie",
        description: "Complete your first quiz this month",
        tier: "bronze",
        target: 1,
        unit: "quiz",
        formatValue: (val) => `${val} / 1 quiz`
    },
    {
        id: "quiz_sharp_shooter",
        category: "quiz",
        categoryLabel: "Quiz-Based",
        name: "Sharp Shooter",
        description: "Score 90% or above on any quiz",
        tier: "silver",
        target: 1,
        unit: "score",
        formatValue: (val) => `${val} / 1 quiz (90%+)`
    },
    {
        id: "quiz_perfect_100",
        category: "quiz",
        categoryLabel: "Quiz-Based",
        name: "Perfect 100",
        description: "Score 100% on a quiz submitted to Admin",
        tier: "gold",
        target: 1,
        unit: "score",
        formatValue: (val) => `${val} / 1 perfect`
    },
    {
        id: "quiz_century_solver",
        category: "quiz",
        categoryLabel: "Quiz-Based",
        name: "Century Solver",
        description: "Solve 100 quiz questions this month",
        tier: "gold",
        target: 100,
        unit: "qs",
        formatValue: (val) => `${val} / 100 Qs`
    },
    {
        id: "quiz_champion",
        category: "quiz",
        categoryLabel: "Quiz-Based",
        name: "Quiz Champion",
        description: "Complete 15 quiz attempts this month",
        tier: "platinum",
        target: 15,
        unit: "attempts",
        formatValue: (val) => `${val} / 15 attempts`
    },
    {
        id: "quiz_mastery_elite",
        category: "quiz",
        categoryLabel: "Quiz-Based",
        name: "Mastery Elite",
        description: "85%+ Mastery Score (min 50 submitted Qs)",
        tier: "diamond",
        target: 85,
        unit: "%",
        formatValue: (val, meta) => {
            const subQs = meta?.submittedTotalQuestions || 0;
            return subQs < 50 ? `${subQs} / 50 submitted Qs` : `${val}% / 85%`;
        }
    }
];

function getStorageKey(uid) {
    return `${BADGE_STORAGE_PREFIX}${uid}`;
}

export function getCurrentSeasonKey(dateObj = new Date()) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
}

export function getLocalDateString(dateObj = new Date()) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

/**
 * Converts "2027-02" into "Feb 2027" for clean UI display.
 */
export function formatSeasonLabel(seasonKey, short = true) {
    const parts = String(seasonKey || "").split("-");
    if (parts.length !== 2) return String(seasonKey || "Season");
    const year = Number(parts[0]);
    const monthIdx = Number(parts[1]) - 1;
    if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11) return String(seasonKey);
    const d = new Date(year, monthIdx, 1);
    return d.toLocaleDateString("en-IN", {
        month: short ? "short" : "long",
        year: "numeric"
    });
}

function getDefaultBadgeState() {
    return {
        seasons: {},
        claimedBySeason: {}
    };
}

export function loadBadgeState(uid) {
    if (!uid) return getDefaultBadgeState();
    try {
        const raw = localStorage.getItem(getStorageKey(uid));
        if (!raw) return getDefaultBadgeState();
        const parsed = JSON.parse(raw);
        return {
            seasons: parsed && typeof parsed.seasons === "object" ? parsed.seasons : {},
            claimedBySeason: parsed && typeof parsed.claimedBySeason === "object" ? parsed.claimedBySeason : {}
        };
    } catch (err) {
        return getDefaultBadgeState();
    }
}

function saveBadgeState(uid, state) {
    if (!uid) return;
    try {
        localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
    } catch (err) {
        console.warn("[Badges] Unable to save local badge state:", err.message);
    }
}

function ensureSeasonBucket(state, seasonKey) {
    if (!state.seasons[seasonKey]) {
        state.seasons[seasonKey] = {
            activeSeconds: 0,
            currentStreak: 0,
            bestStreak: 0,
            lastActiveDate: ""
        };
    }
    return state.seasons[seasonKey];
}

/**
 * Adds active foreground seconds to the student's current monthly season.
 */
export function addStudentSeasonDuration(uid, secondsToAdd) {
    const secs = Math.max(0, Math.floor(Number(secondsToAdd) || 0));
    if (!uid || secs <= 0) return;

    const seasonKey = getCurrentSeasonKey();
    const state = loadBadgeState(uid);
    const bucket = ensureSeasonBucket(state, seasonKey);
    bucket.activeSeconds = (Number(bucket.activeSeconds) || 0) + secs;
    saveBadgeState(uid, state);
}

/**
 * Records today's login/activity for the current month's consecutive streak.
 */
export function recordStudentDailyStreak(uid) {
    if (!uid) return;

    const now = new Date();
    const seasonKey = getCurrentSeasonKey(now);
    const todayStr = getLocalDateString(now);

    const state = loadBadgeState(uid);
    const bucket = ensureSeasonBucket(state, seasonKey);

    if (bucket.lastActiveDate === todayStr) {
        return;
    }

    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);
    const yesterdaySeason = getCurrentSeasonKey(yesterday);

    if (bucket.lastActiveDate === yesterdayStr && yesterdaySeason === seasonKey) {
        bucket.currentStreak = (Number(bucket.currentStreak) || 0) + 1;
    } else {
        bucket.currentStreak = 1;
    }

    bucket.bestStreak = Math.max(Number(bucket.bestStreak) || 0, bucket.currentStreak);
    bucket.lastActiveDate = todayStr;
    saveBadgeState(uid, state);
}

/**
 * Computes monthly quiz metrics from cached student quiz history entries.
 */
export function computeSeasonQuizMetrics(historyEntries = [], seasonKey = getCurrentSeasonKey()) {
    const seasonItems = (Array.isArray(historyEntries) ? historyEntries : []).filter((item) => {
        const ts = Number(item?.timestamp || 0);
        if (!ts) return false;
        return getCurrentSeasonKey(new Date(ts)) === seasonKey;
    });

    const attempts = seasonItems.length;
    let totalQuestions = 0;
    let highScoreCount = 0;
    let perfectSubmittedCount = 0;
    let submittedCorrect = 0;
    let submittedTotalQuestions = 0;

    seasonItems.forEach((item) => {
        const qCount = Math.max(0, Number(item.totalQuestions) || 0);
        const pct = Math.max(0, Math.min(100, Number(item.percentage) || 0));
        totalQuestions += qCount;

        if (pct >= 90) {
            highScoreCount++;
        }

        if (item.submittedToAdmin) {
            submittedCorrect += Math.max(0, Number(item.correctCount) || 0);
            submittedTotalQuestions += qCount;
            if (pct === 100) {
                perfectSubmittedCount++;
            }
        }
    });

    const masteryPercent = submittedTotalQuestions > 0
        ? Math.round((submittedCorrect / submittedTotalQuestions) * 100)
        : 0;

    return {
        attempts,
        totalQuestions,
        highScoreCount,
        perfectSubmittedCount,
        submittedTotalQuestions,
        masteryPercent
    };
}

/**
 * Evaluates all badges for the specified monthly season (defaults to current month).
 */
export function evaluateBadgesForSeason(uid, historyEntries = [], seasonKey = getCurrentSeasonKey()) {
    const state = loadBadgeState(uid);
    const bucket = state.seasons[seasonKey] || {
        activeSeconds: 0,
        currentStreak: 0,
        bestStreak: 0
    };
    const claimedList = Array.isArray(state.claimedBySeason[seasonKey])
        ? state.claimedBySeason[seasonKey]
        : [];
    const claimedIds = new Set(claimedList.map((b) => b.id));

    const quizStats = computeSeasonQuizMetrics(historyEntries, seasonKey);
    const streakVal = Math.max(Number(bucket.bestStreak) || 0, Number(bucket.currentStreak) || 0);
    const activeSeconds = Math.max(0, Number(bucket.activeSeconds) || 0);

    return BADGE_DEFINITIONS.map((def) => {
        let rawVal = 0;
        let isCompleted = false;

        if (def.category === "time") {
            rawVal = activeSeconds;
            isCompleted = rawVal >= def.target;
        } else if (def.category === "streak") {
            rawVal = streakVal;
            isCompleted = rawVal >= def.target;
        } else if (def.id === "quiz_rookie") {
            rawVal = quizStats.attempts;
            isCompleted = rawVal >= def.target;
        } else if (def.id === "quiz_sharp_shooter") {
            rawVal = quizStats.highScoreCount;
            isCompleted = rawVal >= def.target;
        } else if (def.id === "quiz_perfect_100") {
            rawVal = quizStats.perfectSubmittedCount;
            isCompleted = rawVal >= def.target;
        } else if (def.id === "quiz_century_solver") {
            rawVal = quizStats.totalQuestions;
            isCompleted = rawVal >= def.target;
        } else if (def.id === "quiz_champion") {
            rawVal = quizStats.attempts;
            isCompleted = rawVal >= def.target;
        } else if (def.id === "quiz_mastery_elite") {
            rawVal = quizStats.masteryPercent;
            isCompleted = quizStats.submittedTotalQuestions >= 50 && rawVal >= def.target;
        }

        const clampedPercent = def.id === "quiz_mastery_elite" && quizStats.submittedTotalQuestions < 50
            ? Math.min(100, Math.round((quizStats.submittedTotalQuestions / 50) * 100))
            : Math.min(100, Math.round((rawVal / Math.max(1, def.target)) * 100));

        const claimed = claimedIds.has(def.id);

        return {
            ...def,
            seasonKey,
            currentValue: rawVal,
            progressPercent: clampedPercent,
            progressLabel: def.formatValue(rawVal, quizStats),
            completed: isCompleted,
            claimed,
            claimable: isCompleted && !claimed
        };
    });
}

/**
 * Permanently claims a completed badge for the given season and stores it
 * under claimedBySeason[seasonKey] so it always stays in Student Profile.
 */
export function claimStudentBadge(uid, badgeId, historyEntries = [], seasonKey = getCurrentSeasonKey()) {
    if (!uid || !badgeId) return { ok: false, reason: "Invalid request" };

    const evaluated = evaluateBadgesForSeason(uid, historyEntries, seasonKey);
    const targetBadge = evaluated.find((b) => b.id === badgeId);

    if (!targetBadge) return { ok: false, reason: "Badge not found" };
    if (targetBadge.claimed) return { ok: false, reason: "Already claimed" };
    if (!targetBadge.completed) return { ok: false, reason: "Target not completed yet" };

    const state = loadBadgeState(uid);
    if (!Array.isArray(state.claimedBySeason[seasonKey])) {
        state.claimedBySeason[seasonKey] = [];
    }

    const record = {
        id: targetBadge.id,
        name: targetBadge.name,
        category: targetBadge.category,
        categoryLabel: targetBadge.categoryLabel,
        tier: targetBadge.tier,
        seasonKey,
        seasonLabel: formatSeasonLabel(seasonKey, true),
        claimedAt: Date.now()
    };

    state.claimedBySeason[seasonKey].push(record);
    saveBadgeState(uid, state);

    return { ok: true, badge: record };
}

/**
 * Unique SVG icon map for every DIGILAB badge (Lucide-style 24x24 vectors).
 */
const BADGE_ICON_MAP = {
    // Time-Based Badges
    time_first_spark: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>`,
    time_focused_learner: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    time_lab_explorer: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>`,
    time_master: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"></path><path d="M5 2h14"></path><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"></path><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"></path></svg>`,
    time_dedicated_scientist: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.31"></path><path d="M14 9.3V2"></path><path d="M8.5 2h7"></path><path d="M14 9.3a6.5 6.5 0 1 1-4 0"></path><path d="M5.52 16h12.96"></path></svg>`,

    // Streak-Based Badges
    streak_daily_starter: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="M20 12h2"></path><path d="m19.07 4.93-1.41 1.41"></path><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"></path><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"></path></svg>`,
    streak_week_warrior: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path></svg>`,
    streak_fortnight_force: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="m9 16 2 2 4-4"></path></svg>`,
    streak_consistent_mind: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg>`,

    // Quiz-Based Badges
    quiz_rookie: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`,
    quiz_sharp_shooter: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="22" y1="12" x2="18" y2="12"></line><line x1="6" y1="12" x2="2" y2="12"></line><line x1="12" y1="6" x2="12" y2="2"></line><line x1="12" y1="22" x2="12" y2="18"></line></svg>`,
    quiz_perfect_100: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    quiz_century_solver: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>`,
    quiz_champion: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>`,
    quiz_mastery_elite: `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"></path></svg>`
};

const DEFAULT_BADGE_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"></circle><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"></path></svg>`;

/**
 * Returns the unique SVG icon markup for a given badge ID.
 */
export function getBadgeIconSvg(badgeId) {
    return BADGE_ICON_MAP[badgeId] || DEFAULT_BADGE_ICON;
}

/**
 * Returns all permanently claimed badges grouped by season key (newest month first).
 */
export function getClaimedBadgesGroupedBySeason(uid) {
    if (!uid) return [];
    const state = loadBadgeState(uid);
    const seasonKeys = Object.keys(state.claimedBySeason || {}).sort((a, b) => b.localeCompare(a));

    return seasonKeys
        .map((key) => ({
            seasonKey: key,
            seasonLabel: formatSeasonLabel(key, true),
            badges: Array.isArray(state.claimedBySeason[key]) ? state.claimedBySeason[key] : []
        }))
        .filter((group) => group.badges.length > 0);
}
