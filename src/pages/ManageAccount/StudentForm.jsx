// StudentForm.jsx
import React, { useState, useEffect } from 'react';
import { X, Save, User, Mail, Phone, Calendar, Lock, BookOpen, GraduationCap, CreditCard, Eye, EyeOff, Clock } from 'lucide-react';
import { API_BASE_URL } from '../../config';
import './StudentForm.css';

const INDIA_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
    "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
    "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
    "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
];

const COURSE_CONFIG = {
    NEET: {
        coursetype: "NEET",
        courseName: "NEET",
        standards: ["11th", "12th"],
        subjects: ["Physics", "Chemistry", "Botany", "Zoology"]
    },
    JEE: {
        coursetype: "JEE",
        courseName: "JEE",
        standards: ["11th", "12th"],
        subjects: ["Physics", "Chemistry", "Maths"]
    },
    "NEET&JEE": {
        coursetype: "NEET&JEE",
        courseName: "NEET&JEE",
        standards: ["11th", "12th"],
        subjects: ["Physics", "Chemistry", "Botany", "Zoology", "Maths"]
    },
    "Class 6-12": {
        coursetype: "academics",
        courseName: "Class 6-12",
        standards: ["6th", "7th", "8th", "9th", "10th", "11th", "12th"],
        subjects: ["Mathematics", "Science", "Social Studies", "English", "Hindi"]
    },
    "Class 1-5": {
        coursetype: "academics",
        courseName: "Class 1-5",
        standards: ["1st", "2nd", "3rd", "4th", "5th"],
        subjects: ["Mathematics", "Science", "English", "Hindi", "EVS"]
    },
    "Kindergarten": {
        coursetype: "academics",
        courseName: "Kindergarten",
        standards: ["KG1", "KG2"],
        subjects: ["English", "Numbers", "Rhymes", "Drawing"]
    }
};

const TRIAL_PRESETS = [
    { label: '24 hrs', value: 24, unit: 'hours' },
    { label: '2 days', value: 2, unit: 'days' },
    { label: '3 days', value: 3, unit: 'days' },
    { label: '7 days', value: 7, unit: 'days' }
];

const severityOptions = ["Competent (70%)", "Proficient (80%)", "Expert (90%)"];

const deriveCourseType = (keys) => (!keys || keys.length === 0 ? '' : keys.join('&'));
const deriveCourseName = (keys) => (!keys || keys.length === 0 ? '' : keys.join('&'));

const buildSelectedCourse = (keys, standardsMap) => {
    const obj = {};
    keys.forEach(key => {
        obj[key] = standardsMap[key] || COURSE_CONFIG[key]?.standards || [];
    });
    return obj;
};

// "NEET 2027 🚀" -> "neet2027" (same key stored on students)
const planSlug = (title) => (title || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const localDateString = (d) => {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const trialMillis = (value, unit) => Number(value) * (unit === 'hours' ? 3600000 : 86400000);

const formatDateTime = (value) =>
    new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

const addDays = (dateStr, days) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return localDateString(d);
};

// ── Manual packages (admin side only: parents who pay month-wise) ──
const MANUAL_PRESETS = [
    { label: 'Monthly', months: 1 },
    { label: 'Quarterly', months: 3 },
    { label: 'Half Yearly', months: 6 },
    { label: 'Yearly', months: 12 }
];

// 1 -> monthly, 3 -> quarterly, 6 -> halfyearly, 12 -> yearly, anything else -> "2months"
const manualSlug = (n) => {
    const hit = MANUAL_PRESETS.find(p => p.months === n);
    return hit ? hit.label.toLowerCase().replace(/\s/g, '') : `${n}months`;
};

const manualLabel = (n) => {
    const hit = MANUAL_PRESETS.find(p => p.months === n);
    return hit ? `${hit.label} (${n} ${n === 1 ? 'month' : 'months'})` : `${n} ${n === 1 ? 'month' : 'months'}`;
};

// reverse: plan slug -> months (null if it is not a manual package)
const manualMonthsFor = (slug) => {
    const hit = MANUAL_PRESETS.find(p => p.label.toLowerCase().replace(/\s/g, '') === slug);
    if (hit) return hit.months;
    const m = /^(\d+)months?$/.exec(slug || '');
    return m ? Number(m[1]) : null;
};

// calendar months (Jan 31 + 1 month -> Feb 28/29)
const addMonths = (dateStr, months) => {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    const day = d.getDate();
    d.setMonth(d.getMonth() + months);
    if (d.getDate() !== day) d.setDate(0);
    return localDateString(d);
};

// ── Default end date for exam plans ──
// A plan whose name has "NEET" and a year ("NEET 2027 🚀", "NEET 2028") ends on 15 May of that year.
// It is only a default: the End Date field stays editable. To add another exam, e.g. JEE, add a line in EXAM_END_MMDD.
const EXAM_END_MMDD = { neet: '05-15' };

const examEndFor = (label) => {
    const text = String(label || '');
    const year = /(20\d{2})/.exec(text);
    if (!year) return '';
    const exam = Object.keys(EXAM_END_MMDD).find(k => new RegExp(k, 'i').test(text));
    return exam ? `${year[1]}-${EXAM_END_MMDD[exam]}` : '';
};

// only accept a real yyyy-mm-dd date from the plans collection (not text like "NEET 2027 exam")
const validDate = (v) => {
    const m = /^\d{4}-\d{2}-\d{2}/.exec(String(v || ''));
    return m ? m[0] : '';
};

// turn raw database errors into something an admin can act on
const friendlyError = (msg) => {
    const m = String(msg || '');
    if (!/E11000|duplicate key/i.test(m)) return m;
    if (/mobile/i.test(m)) return 'This mobile number is already used by another student. Use a different mobile number, or open that student and renew them with Edit.';
    if (/email/i.test(m)) return 'A student with this email already exists. Open that student and use Edit instead.';
    return 'A student with the same details already exists.';
};

const StudentForm = ({ student, onClose, onSave, mode, prefill }) => {
    const [selectedCourseKeys, setSelectedCourseKeys] = useState(['NEET']);
    const [standardsMap, setStandardsMap] = useState({ NEET: ["11th", "12th"] });
    const [subjectsMap, setSubjectsMap] = useState({ NEET: [] });
    const [showPassword, setShowPassword] = useState(false);

    // plans from the "plans" collection
    const [dbPlans, setDbPlans] = useState([]); // [{ value, label, price }]

    // free trial
    const [trialOn, setTrialOn] = useState(false);
    const [trialValue, setTrialValue] = useState(24);
    const [trialUnit, setTrialUnit] = useState('hours');

    // end date is auto-calculated for old fixed-day plans until the admin edits it
    const [endAuto, setEndAuto] = useState(mode !== 'edit');

    // plan source: "plan" = website plan from the database, "manual" = admin-only month package
    const [planMode, setPlanMode] = useState('plan');
    const [manualMonths, setManualMonths] = useState(1);

    const [formData, setFormData] = useState({
        firstname: '',
        lastname: '',
        email: '',
        password: '',
        mobile: '',
        dob: '',
        gender: '',
        city: '',
        state: '',
        plan: '',
        startDate: localDateString(new Date()),
        endDate: '',
        paymentId: '',
        paymentMethod: 'Razorpay',
        amountPaid: '',
        payerId: '',
        couponUsed: 'NONE',
        discountPercentage: '0',
        discountAmount: '0',
        comfortableDailyHours: 4,
        severity: 'Competent (70%)',
        paymentHistory: [],
        _class: 'com.padmasiniAdmin.padmasiniAdmin_1.manageUser.UserModel'
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // ── Load plans from DB ──────────────────────────────────────────────────
    // Fresh every time the form opens, when the tab regains focus, or when "Reload" is clicked.
    const [plansInfo, setPlansInfo] = useState({ loading: true, categories: 0, plans: 0, errors: [] });

    const loadPlans = async () => {
        const errors = [];
        try {
            const get = async (path) => {
                const res = await fetch(`${API_BASE_URL}${path}`, { credentials: 'include', cache: 'no-store' });
                if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`);
                return res.json();
            };

            const cats = await get('/plans/categories');
            const catList = Array.isArray(cats) ? cats : [];

            // one failing category must not hide the others
            const lists = await Promise.all(
                catList.map(c =>
                    get(`/plans?categoryId=${encodeURIComponent(c.id)}`)
                        .then(ps => ({ cat: c, plans: Array.isArray(ps) ? ps : [] }))
                        .catch(err => { errors.push(err.message); return { cat: c, plans: [] }; })
                )
            );

            const list = [];
            lists.forEach(({ cat, plans }) =>
                plans.forEach(p =>
                    list.push({
                        value: planSlug(p.title),
                        label: p.title,
                        price: p.price,
                        priceUnit: p.priceUnit,
                        category: cat.name,
                        active: p.active !== false,
                        durationDays: p.durationDays ? Number(p.durationDays) : null,
                        validUntil: p.validUntil || ''
                    })
                )
            );
            setDbPlans(list);
            setPlansInfo({ loading: false, categories: catList.length, plans: list.length, errors });
        } catch (e) {
            console.error('Could not load plans:', e);
            setPlansInfo({ loading: false, categories: 0, plans: 0, errors: [e.message] });
        }
    };

    useEffect(() => {
        loadPlans();
        window.addEventListener('focus', loadPlans);
        return () => window.removeEventListener('focus', loadPlans);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── Load student data when editing ──────────────────────────────────────
    useEffect(() => {
        if (mode === 'edit' && student) {
            let keys = [];
            let stdMap = {};
            let subjMap = {};

            if (student.selectedCourse && typeof student.selectedCourse === 'object') {
                const validKeys = Object.keys(student.selectedCourse).filter(k => COURSE_CONFIG[k]);
                if (validKeys.length > 0) {
                    keys = validKeys;
                    validKeys.forEach(k => {
                        stdMap[k] = Array.isArray(student.selectedCourse[k])
                            ? student.selectedCourse[k]
                            : COURSE_CONFIG[k].standards;
                        subjMap[k] = [];
                    });
                }
            }

            if (keys.length === 0 && student.courseName) {
                const parts = student.courseName.split('&').map(s => s.trim()).filter(p => COURSE_CONFIG[p]);
                if (parts.length > 0) {
                    keys = parts;
                    parts.forEach(p => {
                        stdMap[p] = student.selectedStandard?.length
                            ? student.selectedStandard
                            : COURSE_CONFIG[p].standards;
                        subjMap[p] = [];
                    });
                }
            }

            if (keys.length === 0) {
                keys = ['NEET'];
                stdMap = { NEET: ["11th", "12th"] };
                subjMap = { NEET: [] };
            }

            setSelectedCourseKeys(keys);
            setStandardsMap(stdMap);
            setSubjectsMap(subjMap);

            // trial still running?
            const trialRunning = !!student.trialEndsAt && new Date(student.trialEndsAt).getTime() > Date.now();
            if (trialRunning) {
                setTrialOn(true);
                setTrialValue(student.trial?.value || 24);
                setTrialUnit(student.trial?.unit || 'hours');
            }

            // the real paid plan (the old "trial" marker is not a paid plan)
            const paidPlan = student.plan && student.plan !== 'trial' ? student.plan : '';

            // monthly / quarterly / half yearly / yearly / "2months" => manual package
            const mm = manualMonthsFor(paidPlan) ?? (student.planType === 'manual' ? Number(student.packageMonths) || null : null);
            if (mm) {
                setPlanMode('manual');
                setManualMonths(mm);
            }

            setFormData({
                firstname: student.firstname || '',
                lastname: student.lastname || '',
                email: student.email || '',
                password: student.password || '',
                mobile: student.mobile || '',
                dob: student.dob || '',
                gender: student.gender || '',
                city: student.city || '',
                state: student.state || '',
                plan: paidPlan,
                startDate: student.startDate || localDateString(new Date()),
                endDate: paidPlan ? (student.endDate || '') : '',
                paymentId: student.paymentId || '',
                paymentMethod: student.paymentMethod || 'Razorpay',
                amountPaid: student.totalPaid ? String(student.totalPaid) : (student.amountPaid || ''),
                payerId: student.payerId || '',
                couponUsed: student.couponUsed || 'NONE',
                discountPercentage: student.discountPercentage || '0',
                discountAmount: student.discountAmount || '0',
                comfortableDailyHours: student.comfortableDailyHours || 4,
                severity: student.severity || 'Competent (70%)',
                paymentHistory: student.paymentHistory || [],
                _class: 'com.padmasiniAdmin.padmasiniAdmin_1.manageUser.UserModel'
            });
            setEndAuto(false);
        }
    }, [student, mode]);

    // ── Apply a paid payment request (Create login / renewal) ───────────────
    // MUST stay below the "Load student data when editing" effect: it runs after it,
    // so the paid details are written on top of the student's old data.
    useEffect(() => {
        if (!prefill) return;
        const parts = (prefill.name || '').trim().split(/\s+/);
        const months = Number(prefill.months) || 1;

        setPlanMode('manual');
        setManualMonths(months);
        setEndAuto(true);
        setFormData(f => {
            // renewal of a student whose plan is still running: continue from the old end date
            const paid = prefill.paidDate || f.startDate;
            const start = mode === 'edit' && f.endDate && f.endDate > paid ? f.endDate : paid;
            return {
                ...f,
                ...(mode === 'add' ? {
                    firstname: parts[0] || '',
                    lastname: parts.slice(1).join(' '),
                    email: prefill.email || '',
                    mobile: prefill.mobile || ''
                } : {}),
                plan: manualSlug(months),
                startDate: start,
                endDate: '',
                amountPaid: String(prefill.amount ?? ''),
                paymentId: prefill.paymentId || '',
                paymentMethod: 'Razorpay'
            };
        });
    }, [prefill, mode]);

    // ── Course handlers ──────────────────────────────────────────────────────
    const handleCourseKeyToggle = (key) => {
        setSelectedCourseKeys(prev => {
            if (prev.includes(key)) {
                if (prev.length === 1) return prev;
                const updated = prev.filter(k => k !== key);
                setStandardsMap(sm => { const n = { ...sm }; delete n[key]; return n; });
                setSubjectsMap(sj => { const n = { ...sj }; delete n[key]; return n; });
                return updated;
            } else {
                setStandardsMap(sm => ({ ...sm, [key]: COURSE_CONFIG[key].standards }));
                setSubjectsMap(sj => ({ ...sj, [key]: [] }));
                return [...prev, key];
            }
        });
    };

    const handleStandardChange = (courseKey, std) => {
        setStandardsMap(prev => {
            const cur = prev[courseKey] || [];
            return { ...prev, [courseKey]: cur.includes(std) ? cur.filter(s => s !== std) : [...cur, std] };
        });
    };

    const handleSubjectChange = (courseKey, subject) => {
        setSubjectsMap(prev => {
            const cur = prev[courseKey] || [];
            return { ...prev, [courseKey]: cur.includes(subject) ? cur.filter(s => s !== subject) : [...cur, subject] };
        });
    };

    const allSelectedStandards = [...new Set(selectedCourseKeys.flatMap(k => standardsMap[k] || []))];
    const previewCoursetype = deriveCourseType(selectedCourseKeys);
    const previewCourseName = deriveCourseName(selectedCourseKeys);

    // ── Trial / plan helpers ─────────────────────────────────────────────────
    const dbPlan = dbPlans.find(p => p.value === formData.plan) || null;
    const knownPlan = !!dbPlan;
    // how the end date is worked out for the selected plan (from the plans collection)
    const planDef = planMode === 'manual'
        ? (Number(manualMonths) > 0 ? { months: Math.floor(Number(manualMonths)) } : null)
        : dbPlan
            ? { days: dbPlan.durationDays, validUntil: dbPlan.validUntil, examEnd: examEndFor(dbPlan.label) }
            : null;

    const switchPlanMode = (next) => {
        setPlanMode(next);
        setEndAuto(true);
        if (next === 'manual') {
            const n = Math.floor(Number(manualMonths)) || 1;
            setManualMonths(n);
            setFormData(f => ({ ...f, plan: manualSlug(n), endDate: '' }));
        } else {
            setFormData(f => ({ ...f, plan: '', endDate: '' }));
        }
    };

    const pickManualMonths = (value) => {
        setManualMonths(value);
        const n = Math.floor(Number(value));
        setFormData(f => ({ ...f, plan: n > 0 ? manualSlug(n) : '', endDate: '' }));
        setEndAuto(true);
    };
    const trialOnly = trialOn && !formData.plan; // free trial, no paid plan yet

    // an unchanged, still-running trial keeps its original times; anything else starts now
    const getTrialWindow = () => {
        const val = Number(trialValue);
        const unchanged =
            mode === 'edit' && student?.trialEndsAt && student?.trial &&
            new Date(student.trialEndsAt).getTime() > Date.now() &&
            Number(student.trial.value) === val && student.trial.unit === trialUnit;

        if (unchanged) {
            return { startedAt: new Date(student.trial.startedAt || Date.now()), endsAt: new Date(student.trialEndsAt) };
        }
        const startedAt = new Date();
        return { startedAt, endsAt: new Date(startedAt.getTime() + trialMillis(val, trialUnit)) };
    };

    const trialValid = Number(trialValue) > 0;
    const trialWindow = trialOn && trialValid ? getTrialWindow() : null;

    // the paid plan starts when the trial ends (or on the chosen start date when there is no trial)
    const effectiveStart = trialOn && trialWindow ? localDateString(trialWindow.endsAt) : formData.startDate;

    // plan's own end date: fixed "valid until" date, else start date + duration days
    const autoEnd = planDef
        ? (planDef.months
            ? addMonths(effectiveStart, planDef.months)
            : (validDate(planDef.validUntil) || (planDef.days ? addDays(effectiveStart, planDef.days) : '') || planDef.examEnd || ''))
        : '';

    const effectiveEnd = trialOnly
        ? (trialWindow ? localDateString(trialWindow.endsAt) : '')
        : (endAuto && autoEnd ? autoEnd : formData.endDate);

    // ── Submit ────────────────────────────────────────────────────────────────
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (trialOn && !trialValid) { setError('Enter a valid trial duration'); return; }
        if (!trialOn && !formData.plan) { setError(planMode === 'manual' ? 'Please choose the package months' : 'Please choose a plan'); return; }
        if (planMode === 'manual' && formData.plan) {
            const m = Number(manualMonths);
            if (!Number.isInteger(m) || m < 1 || m > 60) { setError('Package months must be a whole number from 1 to 60'); return; }
        }
        if (!trialOnly && !effectiveEnd) { setError('Please set the end date of the plan'); return; }
        if (!trialOnly && effectiveEnd < effectiveStart) { setError('End date cannot be before the start date'); return; }

        setLoading(true);

        try {
            const selectedCourseObj = buildSelectedCourse(selectedCourseKeys, standardsMap);
            const combinedCoursetype = deriveCourseType(selectedCourseKeys);
            const combinedCourseName = deriveCourseName(selectedCourseKeys);
            const today = localDateString(new Date());

            const win = trialOn ? getTrialWindow() : null;
            const trialChanged =
                trialOn && (
                    mode === 'add' ||
                    !student?.trialEndsAt ||
                    win.endsAt.getTime() !== new Date(student.trialEndsAt).getTime()
                );

            const paidPlan = trialOnly ? 'trial' : formData.plan;
            // human-readable name saved with the student so the View screen needs no lookup
            const paidPlanLabel = trialOnly
                ? 'Free Trial'
                : planMode === 'manual'
                    ? manualLabel(Math.floor(Number(manualMonths)))
                    : (dbPlan?.label || paidPlan);
            const amount = trialOnly ? '0' : (formData.amountPaid || '0');

            // a login created later for a payment that was already made keeps the REAL payment date + invoice number
            const fromPayment = !!prefill && !!prefill.paymentId && formData.paymentId === prefill.paymentId;
            const paymentDate = fromPayment && prefill.paidDate ? prefill.paidDate : today;

            const historyEntries = [];

            if (trialChanged) {
                historyEntries.push({
                    date: today,
                    amountPaid: '0',
                    paymentId: `TRIAL_${Date.now()}`,
                    action: 'TRIAL_ACTIVATION',
                    plan: 'trial',
                    planLabel: 'Free Trial',
                    discountPercentage: '0',
                    couponUsed: 'NONE',
                    payerId: '',
                    discountAmount: '0'
                });
            }

            const paymentChanged = mode === 'add'
                ? !trialOnly
                : (
                    !trialOnly && (
                        formData.amountPaid !== (student.totalPaid ? String(student.totalPaid) : (student.amountPaid || '')) ||
                        formData.plan !== (student.plan || '') ||
                        effectiveStart !== (student.startDate || '') ||
                        effectiveEnd !== (student.endDate || '') ||
                        formData.paymentId !== (student.paymentId || '') ||
                        formData.couponUsed !== (student.couponUsed || 'NONE')
                    )
                );

            const paymentId = trialOnly
                ? (historyEntries[0]?.paymentId || student?.paymentId || `TRIAL_${Date.now()}`)
                : (formData.paymentId || `PAY-${Date.now()}`);

            if (paymentChanged) {
                historyEntries.push({
                    date: paymentDate,
                    amountPaid: amount,
                    paymentId,
                    action: 'UPGRADE/RENEWAL',
                    ...(fromPayment && prefill.invoiceNo ? { invoiceNo: prefill.invoiceNo } : {}),
                    plan: paidPlan,
                    planLabel: paidPlanLabel,
                    planType: planMode,
                    discountPercentage: formData.discountPercentage || '0',
                    couponUsed: formData.couponUsed || 'NONE',
                    payerId: formData.payerId || '',
                    discountAmount: formData.discountAmount || '0'
                });
            }

            const updatedPaymentHistory =
                mode === 'add'
                    ? historyEntries
                    : [...historyEntries, ...(formData.paymentHistory || [])];

            const payload = {
                firstname: formData.firstname,
                lastname: formData.lastname,
                email: formData.email,
                password: formData.password,
                mobile: formData.mobile,

                coursetype: combinedCoursetype,
                courseName: combinedCourseName,
                standards: [],
                subjects: [],
                selectedCourse: selectedCourseObj,
                selectedStandard: allSelectedStandards,

                dob: formData.dob,
                gender: formData.gender,
                city: formData.city,
                state: formData.state,

                // paid plan dates: they begin when the trial ends, so the plan activates by itself
                plan: paidPlan,
                planLabel: paidPlanLabel,
                planType: trialOnly ? 'trial' : planMode,          // "plan" (website) or "manual" (admin package)
                packageMonths: !trialOnly && planMode === 'manual' ? Number(manualMonths) : null,
                startDate: trialOnly ? today : effectiveStart,
                endDate: effectiveEnd,
                paymentId,
                paymentMethod: trialOnly ? 'Free Trial' : formData.paymentMethod,
                amountPaid: amount,
                payerId: formData.payerId || '',

                couponUsed: formData.couponUsed || 'NONE',
                discountPercentage: formData.discountPercentage || '0',
                discountAmount: formData.discountAmount || '0',

                // free trial (subscription is frozen until trialEndsAt)
                trial: trialOn
                    ? {
                        value: Number(trialValue),
                        unit: trialUnit,
                        startedAt: win.startedAt.toISOString(),
                        endsAt: win.endsAt.toISOString()
                    }
                    : null,
                trialEndsAt: trialOn ? win.endsAt.toISOString() : null,
                subscriptionBlocked: trialOn,

                comfortableDailyHours: formData.comfortableDailyHours,
                severity: formData.severity,
                paymentHistory: updatedPaymentHistory,
                _class: 'com.padmasiniAdmin.padmasiniAdmin_1.manageUser.UserModel'
            };

            // keep the active enrollment in sync with the paid plan
            if (mode === 'edit' && !trialOnly && Array.isArray(student.enrolledCourses) && student.enrolledCourses.length) {
                payload.enrolledCourses = student.enrolledCourses.map(en =>
                    en.enrollmentId === student.activeCourseId
                        ? { ...en, plan: paidPlan, startDate: effectiveStart, endDate: effectiveEnd }
                        : en
                );
            }

            const url = mode === 'edit'
                ? `${API_BASE_URL}/updateStudent/${encodeURIComponent(student.email)}`
                : `${API_BASE_URL}/addStudent`;

            const response = await fetch(url, {
                method: mode === 'edit' ? 'PUT' : 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (data.status === 'pass' || data.status === 'success') {
                onSave();
            } else {
                setError(friendlyError(data.message) || 'Failed to save student');
                setLoading(false);
            }
        } catch (err) {
            console.error('Error saving student:', err);
            setError('Error saving student. Please try again.');
            setLoading(false);
        }
    };

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="sf-modal">
            <div className="sf-overlay" onClick={onClose}></div>
            <div className="sf-container">
                <div className="sf-header">
                    <h2>{mode === 'edit' ? 'Edit Student' : 'Add New Student'}</h2>
                    <button className="sf-close-btn" onClick={onClose}><X size={20} /></button>
                </div>

                <form onSubmit={handleSubmit} className="sf-form">
                    {error && <div className="sf-error">{error}</div>}

                    {/* ── Personal Information ─────────────────────────── */}
                    <div className="sf-section">
                        <h3><User size={18} /> Personal Information</h3>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>First Name *</label>
                                <input type="text" value={formData.firstname} required
                                    onChange={e => setFormData({ ...formData, firstname: e.target.value })} />
                            </div>
                            <div className="sf-field">
                                <label>Last Name</label>
                                <input type="text" value={formData.lastname}
                                    onChange={e => setFormData({ ...formData, lastname: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label><Mail size={14} /> Email *</label>
                                <input type="email" value={formData.email} required
                                    onChange={e => setFormData({ ...formData, email: e.target.value })} />
                            </div>
                            <div className="sf-field">
                                <label><Phone size={14} /> Mobile *</label>
                                <input type="tel" value={formData.mobile} required
                                    onChange={e => setFormData({ ...formData, mobile: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label><Lock size={14} /> Password *</label>
                                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={formData.password}
                                        required={mode === 'add'}
                                        placeholder={mode === 'edit' ? 'Leave unchanged if not updating' : ''}
                                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        style={{ paddingRight: '2.5rem', width: '100%' }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(prev => !prev)}
                                        style={{
                                            position: 'absolute', right: '0.6rem', background: 'none', border: 'none',
                                            cursor: 'pointer', color: '#888', display: 'flex', alignItems: 'center', padding: '0'
                                        }}
                                        tabIndex={-1}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                            <div className="sf-field">
                                <label><Calendar size={14} /> Date of Birth</label>
                                <input type="date" value={formData.dob}
                                    onChange={e => setFormData({ ...formData, dob: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Gender</label>
                                <select value={formData.gender}
                                    onChange={e => setFormData({ ...formData, gender: e.target.value })}>
                                    <option value="">Select Gender</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                            <div className="sf-field">
                                <label>City</label>
                                <input type="text" value={formData.city}
                                    onChange={e => setFormData({ ...formData, city: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>State</label>
                                <select value={formData.state}
                                    onChange={e => setFormData({ ...formData, state: e.target.value })}>
                                    <option value="">Select State</option>
                                    {INDIA_STATES.map(s => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* ── Course Information ───────────────────────────── */}
                    <div className="sf-section">
                        <h3><GraduationCap size={18} /> Course Information</h3>

                        <div className="sf-course-preview">
                            <span className="sf-course-preview-label">Will save as:</span>
                            <span className="sf-course-preview-value">
                                coursetype = <strong>"{previewCoursetype}"</strong>
                                &nbsp;&nbsp;|&nbsp;&nbsp;
                                courseName = <strong>"{previewCourseName}"</strong>
                            </span>
                        </div>

                        <div className="sf-field">
                            <label>
                                Select Course(s) *&nbsp;
                                <small style={{ color: '#888' }}>(tap to toggle — select one or more)</small>
                            </label>
                            <div className="sf-course-toggles">
                                {Object.keys(COURSE_CONFIG).map(key => (
                                    <button
                                        key={key}
                                        type="button"
                                        className={`sf-course-toggle ${selectedCourseKeys.includes(key) ? 'sf-course-toggle--active' : ''}`}
                                        onClick={() => handleCourseKeyToggle(key)}
                                    >
                                        {selectedCourseKeys.includes(key) ? '✓ ' : '+ '}
                                        {key}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {selectedCourseKeys.map(courseKey => {
                            const config = COURSE_CONFIG[courseKey];
                            return (
                                <div key={courseKey} className="sf-course-block">
                                    <div className="sf-course-block-header">
                                        <strong>{courseKey}</strong>
                                        <span className="sf-course-block-type">
                                            {courseKey === 'NEET' || courseKey === 'JEE' ? 'Professional' : 'Academics'}
                                        </span>
                                    </div>

                                    <div className="sf-field">
                                        <label>Standards</label>
                                        <div className="sf-check-group">
                                            {config.standards.map(std => (
                                                <label key={std} className="sf-check-label">
                                                    <input type="checkbox"
                                                        checked={(standardsMap[courseKey] || []).includes(std)}
                                                        onChange={() => handleStandardChange(courseKey, std)} />
                                                    {std}
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="sf-field">
                                        <label>Subjects</label>
                                        <div className="sf-check-group">
                                            {config.subjects.map(subject => (
                                                <label key={subject} className="sf-check-label">
                                                    <input type="checkbox"
                                                        checked={(subjectsMap[courseKey] || []).includes(subject)}
                                                        onChange={() => handleSubjectChange(courseKey, subject)} />
                                                    {subject}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* ── Free Trial ───────────────────────────────────── */}
                    <div className="sf-section sf-trial-section">
                        <h3><Clock size={18} /> Free Trial</h3>

                        <label className="sf-check-row">
                            <input type="checkbox" checked={trialOn}
                                onChange={e => setTrialOn(e.target.checked)} />
                            Give a free trial (the paid plan below is frozen until the trial ends)
                        </label>

                        {trialOn && (
                            <>
                                <div className="sf-chip-row">
                                    {TRIAL_PRESETS.map(p => (
                                        <button
                                            key={p.label}
                                            type="button"
                                            className={`sf-chip ${Number(trialValue) === p.value && trialUnit === p.unit ? 'sf-chip--on' : ''}`}
                                            onClick={() => { setTrialValue(p.value); setTrialUnit(p.unit); }}
                                        >
                                            {p.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="sf-row">
                                    <div className="sf-field">
                                        <label>Trial Duration</label>
                                        <input type="number" min="1" value={trialValue}
                                            onChange={e => setTrialValue(e.target.value)} />
                                    </div>
                                    <div className="sf-field">
                                        <label>Unit</label>
                                        <select value={trialUnit} onChange={e => setTrialUnit(e.target.value)}>
                                            <option value="hours">Hours</option>
                                            <option value="days">Days</option>
                                        </select>
                                    </div>
                                </div>

                                {trialWindow && (
                                    <p className="sf-trial-preview">
                                        Trial runs until <b>{formatDateTime(trialWindow.endsAt)}</b>.
                                        {formData.plan
                                            ? <> The paid plan then starts automatically on <b>{effectiveStart}</b>.</>
                                            : <> Choose a plan below if the student has already paid, and it will start automatically after the trial.</>}
                                    </p>
                                )}
                            </>
                        )}
                    </div>

                    {/* ── Subscription & Payment ───────────────────────── */}
                    <div className="sf-section">
                        <h3><CreditCard size={18} /> Subscription & Payment</h3>

                        <div className="sf-segment" role="group" aria-label="Plan source">
                            <button type="button"
                                aria-pressed={planMode === 'plan'}
                                className={`sf-segment-btn ${planMode === 'plan' ? 'sf-segment-btn--active' : ''}`}
                                onClick={() => switchPlanMode('plan')}>
                                Website plan (from database)
                            </button>
                            <button type="button"
                                aria-pressed={planMode === 'manual'}
                                className={`sf-segment-btn ${planMode === 'manual' ? 'sf-segment-btn--active' : ''}`}
                                onClick={() => switchPlanMode('manual')}>
                                Manual package (admin only)
                            </button>
                        </div>

                        <div className="sf-row">
                            {planMode === 'plan' ? (
                            <div className="sf-field">
                                <label>
                                    {trialOn ? 'Paid Plan (starts after trial)' : 'Plan *'}
                                </label>
                                <select
                                    value={formData.plan}
                                    onChange={e => {
                                        const plan = e.target.value;
                                        const def = dbPlans.find(p => p.value === plan);
                                        // "₹24,999" -> "24999"
                                        const priceNum = def
                                            ? String(parseFloat(String(def.price || '').replace(/[^0-9.]/g, '')) || '')
                                            : '';
                                        setFormData({
                                            ...formData,
                                            plan,
                                            endDate: '',
                                            ...(priceNum ? { amountPaid: priceNum } : {})
                                        });
                                        setEndAuto(true);
                                    }}
                                >
                                    <option value="">
                                        {trialOn ? '— No paid plan yet (trial only) —' : 'Select plan'}
                                    </option>

                                    {[...new Set(dbPlans.map(p => p.category))].map(cat => (
                                        <optgroup key={cat} label={cat}>
                                            {dbPlans.filter(p => p.category === cat).map(p => (
                                                <option key={`${cat}-${p.value}`} value={p.value}>
                                                    {p.label}{p.price ? ` — ${p.price}` : ''}{p.active ? '' : ' (hidden)'}
                                                </option>
                                            ))}
                                        </optgroup>
                                    ))}

                                    {/* a student's old plan that no longer exists in the plans collection */}
                                    {formData.plan && !knownPlan && (
                                        <option value={formData.plan}>{formData.plan} (not in plans list)</option>
                                    )}
                                </select>
                                <small className="sf-hint">
                                    {plansInfo.loading
                                        ? 'Loading plans...'
                                        : `${plansInfo.plans} plans loaded from ${plansInfo.categories} categories`}
                                    {plansInfo.errors.length > 0 && ` · errors: ${plansInfo.errors.join(', ')}`}
                                    {' · '}
                                    <button type="button" className="sf-link-btn" onClick={loadPlans}>
                                        Reload plans
                                    </button>
                                </small>
                                {dbPlan && (
                                    <small className="sf-hint">
                                        {dbPlan.label} · {dbPlan.price} {dbPlan.priceUnit}
                                        {dbPlan.validUntil
                                            ? ` · valid until ${dbPlan.validUntil}`
                                            : dbPlan.durationDays ? ` · ${dbPlan.durationDays} days` : ''}
                                    </small>
                                )}
                            </div>
                            ) : (
                                <div className="sf-field">
                                    <label>{trialOn ? 'Manual Package (starts after trial)' : 'Manual Package *'}</label>
                                    <div className="sf-chip-row">
                                        {MANUAL_PRESETS.map(p => (
                                            <button key={p.months} type="button"
                                                className={`sf-chip ${Number(manualMonths) === p.months ? 'sf-chip--on' : ''}`}
                                                onClick={() => pickManualMonths(p.months)}>
                                                {p.label}
                                            </button>
                                        ))}
                                        {trialOn && (
                                            <button type="button"
                                                className={`sf-chip ${!Number(manualMonths) ? 'sf-chip--on' : ''}`}
                                                onClick={() => pickManualMonths('')}>
                                                None (trial only)
                                            </button>
                                        )}
                                    </div>
                                    <input type="number" min="1" max="60" step="1"
                                        value={manualMonths}
                                        placeholder="or type the number of months (e.g. 2)"
                                        onChange={e => pickManualMonths(e.target.value)} />
                                    <small className="sf-hint">
                                        {Number(manualMonths) > 0
                                            ? `${manualLabel(Math.floor(Number(manualMonths)))} · ends ${autoEnd || '—'}`
                                            : 'Choose how many months this parent is paying for'}
                                    </small>
                                </div>
                            )}

                            <div className="sf-field">
                                <label>Start Date {trialOn ? '(= trial end)' : '*'}</label>
                                {trialOn ? (
                                    <input type="date" value={trialOnly ? '' : effectiveStart} disabled
                                        placeholder="After trial" />
                                ) : (
                                    <input type="date" value={formData.startDate} required
                                        onChange={e => {
                                            setFormData({ ...formData, startDate: e.target.value });
                                        }} />
                                )}
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>End Date {trialOnly ? '(trial end)' : '*'}</label>
                                <input
                                    type="date"
                                    value={effectiveEnd}
                                    disabled={trialOnly}
                                    min={effectiveStart || undefined}
                                    onChange={e => {
                                        setEndAuto(false);
                                        setFormData({ ...formData, endDate: e.target.value });
                                    }}
                                />
                                <small>
                                    {planDef && autoEnd
                                        ? (planMode === 'manual'
                                            ? 'Calculated from the package months — you can edit it'
                                            : (planDef.examEnd && autoEnd === planDef.examEnd
                                                ? 'Default: 15 May of the NEET year — you can edit it'
                                                : 'Taken from the selected plan — you can edit it'))
                                        : 'This plan has no validity set — enter the expiry date (or set it in the Plans page)'}
                                </small>
                            </div>
                            <div className="sf-field">
                                <label>Amount Paid (₹)</label>
                                <input type="number" value={trialOnly ? '' : formData.amountPaid}
                                    disabled={trialOnly}
                                    placeholder={trialOnly ? '0 (free trial)' : ''}
                                    onChange={e => setFormData({ ...formData, amountPaid: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Payment Method</label>
                                <select value={formData.paymentMethod}
                                    disabled={trialOnly}
                                    onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })}>
                                    <option value="Razorpay">Razorpay</option>
                                    <option value="Cash">Cash</option>
                                    <option value="UPI">UPI</option>
                                    <option value="Bank Transfer">Bank Transfer</option>
                                </select>
                            </div>
                            <div className="sf-field">
                                <label>Payment ID</label>
                                <input type="text" value={formData.paymentId}
                                    disabled={trialOnly}
                                    placeholder={trialOnly ? 'Auto-generated' : 'e.g. pay_SNtP9i5C2PS59J'}
                                    onChange={e => setFormData({ ...formData, paymentId: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Payer ID</label>
                                <input type="text" value={formData.payerId}
                                    placeholder="e.g. sneka@oksbi"
                                    onChange={e => setFormData({ ...formData, payerId: e.target.value })} />
                            </div>
                            <div className="sf-field">
                                <label>Coupon Used</label>
                                <input type="text" value={formData.couponUsed}
                                    onChange={e => setFormData({ ...formData, couponUsed: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Discount %</label>
                                <input type="number" min="0" max="100" value={formData.discountPercentage}
                                    onChange={e => {
                                        const pct = e.target.value;
                                        const discountAmount = formData.amountPaid
                                            ? ((parseFloat(formData.amountPaid) * parseFloat(pct || 0)) / 100).toFixed(2)
                                            : '0';
                                        setFormData({ ...formData, discountPercentage: pct, discountAmount });
                                    }} />
                            </div>
                            <div className="sf-field">
                                <label>Discount Amount (₹)</label>
                                <input type="number" value={formData.discountAmount}
                                    onChange={e => setFormData({ ...formData, discountAmount: e.target.value })} />
                            </div>
                        </div>

                        {mode === 'edit' && (
                            <div className="sf-notice">
                                <small>
                                    ⚠ Changing any payment or subscription field will automatically
                                    add a new entry to payment history.
                                </small>
                            </div>
                        )}
                    </div>

                    {/* ── Study Preferences ───────────────────────────── */}
                    <div className="sf-section">
                        <h3><BookOpen size={18} /> Study Preferences</h3>
                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Daily Study Hours</label>
                                <input type="number" min="1" max="24" value={formData.comfortableDailyHours}
                                    onChange={e => setFormData({ ...formData, comfortableDailyHours: parseInt(e.target.value) || 4 })} />
                            </div>
                            <div className="sf-field">
                                <label>Proficiency Level</label>
                                <select value={formData.severity}
                                    onChange={e => setFormData({ ...formData, severity: e.target.value })}>
                                    <option value="">Select Level</option>
                                    {severityOptions.map(s => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="sf-actions">
                        <button type="button" className="sf-cancel-btn" onClick={onClose} disabled={loading}>
                            Cancel
                        </button>
                        <button type="submit" className="sf-save-btn" disabled={loading}>
                            {loading
                                ? 'Saving...'
                                : <><Save size={16} /> {mode === 'edit' ? 'Update Student' : 'Add Student'}</>
                            }
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StudentForm;