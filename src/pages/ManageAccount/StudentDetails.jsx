// StudentDetails.jsx - plan label, total paid, trial/frozen support
import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft, Mail, Phone, Calendar, User, GraduationCap,
  CreditCard, BarChart, Download, MapPin, Clock,
  Percent, Tag, FileText, Shield, Layers, Target,
  CheckCircle, XCircle, AlertCircle, LogIn, Timer, RefreshCw, Lock, Wallet
} from 'lucide-react';
import { API_BASE_URL } from '../../config';
import './StudentDetails.css';

// "NEET 2027 🚀" -> "neet2027" (same key stored on students)
const planSlug = (title) => (title || '').toLowerCase().replace(/[^a-z0-9]/g, '');


const toNumber = (v) => {
  const n = parseFloat(String(v ?? '').replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
};

const formatRupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const formatDateTime = (value) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};

const remainingText = (ms) => {
  if (ms <= 0) return 'ended';
  const hours = Math.ceil(ms / 3600000);
  if (hours < 48) return `${hours}h left`;
  return `${Math.ceil(ms / 86400000)}d left`;
};

const StudentDetails = ({ student: studentProp, onBack, formatDate }) => {
  // Navigation State
  const [activeSection, setActiveSection] = useState('all');

  // ── The View screen reads the student record straight from the database ──
  const [dbStudent, setDbStudent] = useState(null);
  const [loadingStudent, setLoadingStudent] = useState(true);
  const [studentError, setStudentError] = useState('');
  // list data is only a fallback until (or if) the database record arrives
  const student = dbStudent ? { ...studentProp, ...dbStudent } : studentProp;

  const fetchStudentRecord = useCallback(async () => {
    const email = studentProp?.email;
    if (!email) { setLoadingStudent(false); return; }
    setLoadingStudent(true);
    setStudentError('');
    try {
      const res = await fetch(`${API_BASE_URL}/getStudent/${encodeURIComponent(email)}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.status === 'pass' && data.data) setDbStudent(data.data);
      else setStudentError(data.message || 'Student not found');
    } catch (e) {
      console.error('Error loading student:', e);
      setStudentError(e.message);
    } finally {
      setLoadingStudent(false);
    }
  }, [studentProp?.email]);

  useEffect(() => { fetchStudentRecord(); }, [fetchStudentRecord]);

  // State Variables
  const [studySessions, setStudySessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    totalSessions: 0,
    totalMinutes: 0,
    avgDuration: 0,
    lastLogin: null,
  });

  const [expandedSubjects, setExpandedSubjects] = useState({});

  const [analyticalResults, setAnalyticalResults] = useState(null);
  const [loadingAnalytical, setLoadingAnalytical] = useState(false);
  const [analyticalError, setAnalyticalError] = useState(null);

  const [assessmentResults, setAssessmentResults] = useState(null);
  const [loadingAssessment, setLoadingAssessment] = useState(false);
  const [assessmentError, setAssessmentError] = useState(null);

  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [analysisData, setAnalysisData] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});
  const [expandedUnits, setExpandedUnits] = useState({});
  const [expandedAttempts, setExpandedAttempts] = useState({});
  const [analysisActiveTab, setAnalysisActiveTab] = useState('all');

  const [studentProgress, setStudentProgress] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(false);

  // plan slug -> plan title, loaded from the "plans" collection (all plans, always fresh)
  const [planLabels, setPlanLabels] = useState({});
  const labelOf = (slug) => planLabels[slug] || slug;

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const get = (path) =>
          fetch(`${API_BASE_URL}${path}`, { credentials: 'include' }).then((r) => r.json());
        const cats = await get('/plans/categories');
        const lists = await Promise.all(
          (Array.isArray(cats) ? cats : []).map((c) =>
            get(`/plans?categoryId=${encodeURIComponent(c.id)}`)
          )
        );
        const map = {};
        lists.forEach((ps) =>
          (Array.isArray(ps) ? ps : []).forEach((p) => { map[planSlug(p.title)] = p.title; })
        );
        setPlanLabels(map);
      } catch (e) {
        console.error('Could not load plans:', e);
      }
    };
    loadPlans();
  }, []);

  // fetchStudentData function
  const fetchStudentData = useCallback(async () => {
    const studentId = student?.id || student?._id;
    if (!studentId) return;
    setLoadingProgress(true);
    try {
      const apiUrl = `${API_BASE_URL}/getStudentCompleteData/${studentId}`;
      const response = await fetch(apiUrl, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.status === 'pass') {
        setStudentProgress(data);
      } else {
        setStudentProgress(null);
      }
    } catch (error) {
      console.error('Error fetching student data:', error);
      setStudentProgress(null);
    } finally {
      setLoadingProgress(false);
    }
  }, [student?.id, student?._id]);

  const fetchAssessmentResults = useCallback(async () => {
    const studentId = student?.id || student?._id;
    if (!studentId) return;
    setLoadingAssessment(true);
    setAssessmentError(null);
    try {
      const apiUrl = `${API_BASE_URL}/getStudentAssessmentResults/${studentId}`;
      const response = await fetch(apiUrl, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.status === 'pass') {
        setAssessmentResults(data);
      } else {
        setAssessmentResults(null);
      }
    } catch (error) {
      console.error('Error fetching assessment results:', error);
      setAssessmentError(error.message);
      setAssessmentResults(null);
    } finally {
      setLoadingAssessment(false);
    }
  }, [student?.id, student?._id]);

  useEffect(() => {
    fetchAssessmentResults();
  }, [fetchAssessmentResults]);

  const emptyAnalysis = {
    hasData: false,
    assessments: [],
    strongTopics: [],
    weakTopics: [],
    subjectPerformance: {},
    overallStats: { totalQuestions: 0, totalCorrect: 0, totalWrong: 0, totalSkipped: 0, overallPercentage: 0, totalAssessments: 0 }
  };

  const fetchAssessmentAnalysis = useCallback(async () => {
    const studentId = student?.id || student?._id;
    if (!studentId) {
      setAnalysisData(emptyAnalysis);
      return;
    }
    setLoadingAnalysis(true);
    try {
      const response = await fetch(`${API_BASE_URL}/getStudentAssessmentAnalysis/${studentId}`, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (data.status === 'pass') {
        setAnalysisData(data);
      } else {
        console.error('Analysis API returned error:', data);
        setAnalysisData(emptyAnalysis);
      }
    } catch (error) {
      console.error('Error fetching analysis:', error);
      setAnalysisData(emptyAnalysis);
    } finally {
      setLoadingAnalysis(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id, student?._id]);

  const fetchAnalyticalResults = useCallback(async () => {
    const studentId = student?.id || student?._id;
    if (!studentId) {
      setAnalyticalError('No student ID available');
      return;
    }
    setLoadingAnalytical(true);
    setAnalyticalError(null);
    try {
      const apiUrl = `${API_BASE_URL}/getStudentAnalyticalResults/${studentId}`;
      const response = await fetch(apiUrl, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      const data = await response.json();
      if (data.status === 'pass') {
        setAnalyticalResults(data);
      } else {
        setAnalyticalResults(null);
        setAnalyticalError(data.message || 'Failed to fetch results');
      }
    } catch (error) {
      console.error('Error fetching analytical results:', error);
      setAnalyticalError(error.message);
      setAnalyticalResults(null);
    } finally {
      setLoadingAnalytical(false);
    }
  }, [student?.id, student?._id]);

  useEffect(() => {
    fetchAnalyticalResults();
  }, [fetchAnalyticalResults]);

  const fetchStudentProgress = useCallback(async () => {
    const studentId = student?.id || student?._id;
    if (!studentId) return;
    setLoadingProgress(true);
    try {
      const apiUrl = `${API_BASE_URL}/getStudentProgressDynamic/${studentId}`;
      const response = await fetch(apiUrl, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.status === 'pass') {
        setStudentProgress(data);
      } else {
        setStudentProgress(null);
      }
    } catch (error) {
      console.error('Error fetching student progress:', error);
      setStudentProgress(null);
    } finally {
      setLoadingProgress(false);
    }
  }, [student?.id, student?._id]);

  const fetchStudySessions = useCallback(async () => {
    const studentId = student?.id || student?._id;
    if (!studentId) return;
    setLoadingSessions(true);
    try {
      const apiUrl = `${API_BASE_URL}/getStudentSessions/${studentId}`;
      const response = await fetch(apiUrl, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.status === 'pass' && data.sessions) {
        setStudySessions(data.sessions);
        if (data.statistics) {
          setSessionStats({
            totalSessions: data.statistics.totalSessions || 0,
            totalMinutes: data.statistics.totalMinutes || 0,
            avgDuration: data.statistics.averageDuration || 0,
            lastLogin: data.statistics.lastLogin,
            lastLogout: data.statistics.lastLogout,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching study sessions:', error);
    } finally {
      setLoadingSessions(false);
    }
  }, [student?.id, student?._id]);

  useEffect(() => { fetchStudentData(); }, [fetchStudentData]);
  useEffect(() => { fetchStudySessions(); }, [fetchStudySessions]);
  useEffect(() => { fetchStudentProgress(); }, [fetchStudentProgress]);

  // all hooks are above this line
  if (!student) return null;

  const selectedCourseObj = student.selectedCourse || {};
  const selectedCourseKeys = Object.keys(selectedCourseObj).filter(k => Array.isArray(selectedCourseObj[k]));
  const displayCourseKeys = selectedCourseKeys.length > 0
    ? selectedCourseKeys
    : (student.courseName ? student.courseName.split('&').map(s => s.trim()).filter(Boolean) : []);
  const hasMultipleCourses = displayCourseKeys.length > 1;

  // ── Subscription / payment (plan, trial, total paid) ──
  const enrolledList = Array.isArray(student.enrolledCourses) ? student.enrolledCourses : [];
  const activeEnrollment =
    student.activeEnrollment ||
    enrolledList.find((e) => e.enrollmentId === student.activeCourseId) ||
    enrolledList.find((e) => e.isActive) ||
    null;

  // subjects come from the student's enrolled courses in the database
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  const subjectsFor = (courseKey) => {
    const match = enrolledList.filter((e) => e.courseName === courseKey || e.coursetype === courseKey);
    const fromEnrollment = uniq((match.length ? match : enrolledList).flatMap((e) => e.subjects || []));
    if (fromEnrollment.length) return fromEnrollment;
    return Array.isArray(student.subjects) ? student.subjects : [];
  };
  const modeLabel = student.access?.mode
    ? student.access.mode.charAt(0).toUpperCase() + student.access.mode.slice(1)
    : (student.coursetype || 'N/A');

  // trial is only "on" while it is still running; afterwards the paid plan dates apply
  const trialMsLeft = student.trialEndsAt ? new Date(student.trialEndsAt).getTime() - Date.now() : null;
  const isTrial = !!student.trialEndsAt && trialMsLeft > 0;
  const trialLeftText = isTrial ? remainingText(trialMsLeft) : null;

  const paidPlan = activeEnrollment?.plan || (student.plan !== 'trial' ? student.plan : '');
  const currentPlan = isTrial ? 'trial' : (student.plan || activeEnrollment?.plan);
  // the label saved with the student (planLabel) wins, then the plans collection, then the raw value
  const labelFor = (slug) =>
    slug === 'trial'
      ? 'Free Trial'
      : (slug && slug === student.plan && student.planLabel) ? student.planLabel : labelOf(slug);
  const currentPlanLabel = labelFor(currentPlan) || 'Not specified';
  const enrolledPlanLabel = paidPlan ? labelFor(paidPlan) : null;

  const totalPaid = (() => {
    let sum = 0;
    if (Array.isArray(student.paymentHistory)) {
      sum = student.paymentHistory.reduce((s, p) => s + toNumber(p.amountPaid), 0);
    }
    return sum || toNumber(activeEnrollment?.amountPaid) || toNumber(student.amountPaid);
  })();

  const lastPayment = Array.isArray(student.paymentHistory) && student.paymentHistory.length
    ? [...student.paymentHistory].find((p) => toNumber(p.amountPaid) > 0) || null
    : null;

  const startDateValue = student.startDate || activeEnrollment?.startDate;
  const endDateValue = student.endDate || activeEnrollment?.endDate;

  const getStatusColor = (st) => ({
    active: '#4CAF50',
    trial: '#FF9800',
    expiring: '#FF5722',
    expired: '#f44336',
    upcoming: '#2196F3',
    inactive: '#9E9E9E'
  }[st?.toLowerCase()] || '#757575');

  const getPlanColor = (plan) => (plan === 'trial' ? '#FF9800' : '#2196F3');

  const calculateStatus = () => {
    if (isTrial) return 'trial';
    if (!startDateValue || !endDateValue) return 'inactive';
    const now = new Date();
    const end = new Date(endDateValue);
    end.setHours(23, 59, 59, 999);
    const start = new Date(startDateValue);
    if (now < start) return 'upcoming';
    if (now > end) return 'expired';
    const days = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    return days <= 7 ? 'expiring' : 'active';
  };

  const calculateDaysRemaining = () => {
    if (isTrial) return Math.ceil(trialMsLeft / 86400000);
    if (!endDateValue) return null;
    const now = new Date();
    const end = new Date(endDateValue);
    end.setHours(23, 59, 59, 999);
    if (now > end) return 0;
    return Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  };

  const status = calculateStatus();
  const daysRemaining = calculateDaysRemaining();

  const formatSessionDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDuration = (minutes) => {
    if (!minutes || minutes === 0) return '0 min';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
    else if (hours > 0) return `${hours}h`;
    else return `${mins} min`;
  };

  const calculatePercentage = (scoreScored, totalMarks) => {
    if (!totalMarks || totalMarks === 0) return "0%";
    const percentage = (scoreScored / totalMarks) * 100;
    return `${Math.round(percentage)}%`;
  };

  const toggleRowExpand = (rowId) => {
    setExpandedRows(prev => ({ ...prev, [rowId]: !prev[rowId] }));
  };

  const toggleUnitExpand = (unitId) => {
    setExpandedUnits(prev => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  const toggleAttemptExpand = (attemptId) => {
    setExpandedAttempts(prev => ({ ...prev, [attemptId]: !prev[attemptId] }));
  };

  const getSortedUnitNames = (unitBreakdown) => {
    if (!unitBreakdown) return [];
    const unitNames = Object.keys(unitBreakdown);
    unitNames.sort((a, b) => {
      const nameA = unitBreakdown[a].originalName || a.replace(/__dot__/g, '.');
      const nameB = unitBreakdown[b].originalName || b.replace(/__dot__/g, '.');
      const numA = parseInt(nameA.match(/^\d+/)?.[0] || '0');
      const numB = parseInt(nameB.match(/^\d+/)?.[0] || '0');
      return numA - numB;
    });
    return unitNames;
  };

  const renderUnitBreakdownTable = (attempt, rowIndex) => {
    if (!attempt.unitBreakdown) return null;
    const unitBreakdown = attempt.unitBreakdown;
    const unitNames = getSortedUnitNames(unitBreakdown);
    if (unitNames.length === 0) return null;
    return (
      <div className="analysis-unit-breakdown">
        <div className="breakdown-header">
          <div className="breakdown-title-section">
            <h4 className="breakdown-title">📊 Unit-wise Performance</h4>
            <span className="breakdown-total-questions">Total Marks: <strong>{attempt.totalMarks || 0}</strong></span>
          </div>
          <div className="breakdown-summary">Units: <strong>{unitNames.length}</strong></div>
        </div>
        <div className="lesson-table-wrapper">
          <table className="lesson-breakdown-table">
            <thead>
              <tr>
                <th className="col-expand-lesson"></th>
                <th className="col-lesson">Unit Name</th>
                <th className="col-number">Total</th>
                <th className="col-number">Correct</th>
                <th className="col-number">Wrong</th>
                <th className="col-number">Skipped</th>
                <th className="col-status">Status</th>
              </tr>
            </thead>
            <tbody>
              {unitNames.map((escapedUnit, unitIdx) => {
                const unitData = unitBreakdown[escapedUnit];
                const displayUnit = unitData.originalName || escapedUnit.replace(/__dot__/g, '.');
                const unitId = `${rowIndex}-unit-${unitIdx}`;
                const isUnitExpanded = expandedUnits[unitId];
                const total = unitData.total || 0;
                const correct = unitData.correct || 0;
                const wrong = unitData.wrong || 0;
                const unattended = unitData.unattended || 0;
                const attempted = correct + wrong;
                const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
                const isPassed = accuracy >= 80;
                const subtopics = unitData.subtopics || {};
                const subtopicNames = Object.keys(subtopics).sort((a, b) => {
                  const nameA = subtopics[a].originalName || a.replace(/__dot__/g, '.');
                  const nameB = subtopics[b].originalName || b.replace(/__dot__/g, '.');
                  return nameA.localeCompare(nameB);
                });
                return (
                  <React.Fragment key={escapedUnit}>
                    <tr className="lesson-row" onClick={() => toggleUnitExpand(unitId)}>
                      <td className="expand-lesson-cell"><span className={`expand-lesson-icon ${isUnitExpanded ? 'expanded' : ''}`}>{isUnitExpanded ? '▼' : '▶'}</span></td>
                      <td className="lesson-name-cell" title={displayUnit}>{displayUnit}</td>
                      <td className="number-cell">{total}</td>
                      <td className="number-cell correct">{correct}</td>
                      <td className="number-cell wrong">{wrong}</td>
                      <td className="number-cell unattended">{unattended}</td>
                      <td className="status-cell"><span className={`lesson-status-badge ${isPassed ? 'passed' : 'failed'}`}>{isPassed ? '✅ Passed' : '❌ Failed'}</span></td>
                    </tr>
                    {isUnitExpanded && subtopicNames.length > 0 && (
                      <tr className="subtopic-row">
                        <td colSpan="7" className="subtopic-cell">
                          <div className="subtopic-container">
                            <div className="subtopic-header"><h5>📚 Topics in {displayUnit}</h5><span className="subtopic-count">{subtopicNames.length} topics</span></div>
                            <div className="subtopic-table-wrapper">
                              <table className="subtopic-table">
                                <thead>
                                  <tr>
                                    <th>Topic Name</th>
                                    <th>Total</th>
                                    <th>Correct</th>
                                    <th>Wrong</th>
                                    <th>Skipped</th>
                                    <th>Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {subtopicNames.map(escapedSubtopic => {
                                    const subtopic = subtopics[escapedSubtopic];
                                    const displaySubtopic = subtopic.originalName || escapedSubtopic.replace(/__dot__/g, '.');
                                    const subTotal = subtopic.total || 0;
                                    const subCorrect = subtopic.correct || 0;
                                    const subWrong = subtopic.wrong || 0;
                                    const subUnattended = subtopic.unattended || 0;
                                    const subAttempted = subCorrect + subWrong;
                                    const subAccuracy = subAttempted > 0 ? Math.round((subCorrect / subAttempted) * 100) : 0;
                                    const subIsPassed = subAccuracy >= 80;
                                    return (<tr key={escapedSubtopic}><td className="subtopic-name-cell">{displaySubtopic}</td><td className="number-cell">{subTotal}</td><td className="number-cell correct">{subCorrect}</td><td className="number-cell wrong">{subWrong}</td><td className="number-cell unattended">{subUnattended}</td><td className="status-cell"><span className={`lesson-status-badge ${subIsPassed ? 'passed' : 'failed'}`}>{subIsPassed ? '✅ Passed' : '❌ Failed'}</span></td></tr>);
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const handleExportDetails = () => {
    const courseSection = displayCourseKeys.length > 0 ? displayCourseKeys.map(key => `\n  ${key} (${modeLabel}):\n    Standards : ${(selectedCourseObj[key] || []).join(', ') || 'N/A'}\n    Subjects  : ${subjectsFor(key).join(', ') || 'N/A'}\n`).join('') : `  Course: ${student.courseName || 'N/A'}\n`;
    const sessionsSection = studySessions.length > 0 ? studySessions.map((session, i) => `\nSession ${i + 1}:\n  Login Time    : ${formatSessionDate(session.loginTime)}\n  Logout Time   : ${formatSessionDate(session.logoutTime)}\n  Duration      : ${formatDuration(session.durationInMinutes)}\n  Session ID    : ${session._id}\n`).join('') : '  No study sessions recorded\n';
    const trialSection = isTrial
      ? `Trial          : Yes (${student.trial?.value || ''} ${student.trial?.unit || ''})\nTrial Ends     : ${formatDateTime(student.trialEndsAt)} (${trialLeftText})\nSubscription   : Frozen while trial runs\n`
      : '';
    const details = `Student Details Report\n======================\nID        : ${student.id}\nName      : ${student.firstname} ${student.lastname}\nEmail     : ${student.email}\nPhone     : ${student.mobile || student.phone || 'Not provided'}\nGender    : ${student.gender || 'Not specified'}\nDOB       : ${formatDate(student.dob)}\nCity      : ${student.city || 'Not specified'}\nState     : ${student.state || 'Not specified'}\n\nCourse Information\n------------------\ncoursetype       : ${student.coursetype || 'Not specified'}\ncourseName       : ${student.courseName || 'Not specified'}\nEnrolled Courses (${displayCourseKeys.length}):${courseSection}\nselectedStandard : ${student.selectedStandard?.join(', ') || 'Not specified'}\n\nSubscription Details\n--------------------\nPlan          : ${currentPlanLabel}\nStatus        : ${status}\nStart Date    : ${formatDate(startDateValue)}\nEnd Date      : ${formatDate(endDateValue)}\nDays Remaining: ${daysRemaining !== null ? daysRemaining : 'N/A'}\n${trialSection}\nStudy Session Statistics\n------------------------\nTotal Sessions   : ${sessionStats.totalSessions}\nTotal Study Time : ${formatDuration(sessionStats.totalMinutes)}\nAverage Duration : ${formatDuration(sessionStats.avgDuration)}\nLast Login       : ${formatSessionDate(sessionStats.lastLogin)}\nLast Logout      : ${formatSessionDate(sessionStats.lastLogout)}\n\nStudy Sessions (${studySessions.length} records)\n------------------\n${sessionsSection}\n\nPayment Information\n-------------------\nMethod           : ${student.paymentMethod || 'Not specified'}\nTotal Amount Paid: ${formatRupees(totalPaid)}\nDiscount         : ${student.discountPercentage || '0'}% (₹${student.discountAmount || '0'})\nPayment ID       : ${student.paymentId || 'Not specified'}\nPayer ID         : ${student.payerId || 'Not specified'}\nCoupon           : ${student.couponUsed || 'None'}\n\nStudy Preferences\n-----------------\nDaily Hours       : ${student.comfortableDailyHours ?? 'N/A'} hours\nProficiency Level : ${student.severity || 'Not specified'}\n\nPayment History (${student.paymentHistory?.length || 0} records)\n-----------------------------------------------------------------\n${student.paymentHistory?.map((p, i) => `\nPayment ${i + 1}:\n  Date       : ${formatDate(p.date)}\n  Action     : ${p.action || 'N/A'}\n  Plan       : ${p.planLabel || labelOf(p.plan) || 'N/A'}\n  Amount     : ₹${p.amountPaid || '0'}\n  Invoice    : ${p.invoiceNo || 'N/A'}\n  Discount   : ${p.discountPercentage || '0'}% (₹${p.discountAmount || '0'})\n  Coupon     : ${p.couponUsed || 'None'}\n  Payment ID : ${p.paymentId || 'N/A'}\n  Payer ID   : ${p.payerId || 'N/A'}\n`).join('\n') || 'No payment history'}\n\nReport Generated: ${new Date().toLocaleString()}`;
    const blob = new Blob([details], { type: 'text/plain;charset=utf-8;' });
    const link = document.createElement('a');
    link.setAttribute('href', URL.createObjectURL(blob));
    link.setAttribute('download', `student_${student.id}_${new Date().toISOString().split('T')[0]}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStudySessions = () => {
    if (loadingSessions) return <div className="loading-sessions">Loading study sessions...</div>;
    if (!studySessions || studySessions.length === 0) return (<div className="no-sessions"><AlertCircle size={20} /><p>No study sessions recorded for this student</p></div>);
    const groupedSessions = {};
    studySessions.forEach(session => {
      const date = new Date(session.loginTime);
      const dateKey = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      if (!groupedSessions[dateKey]) groupedSessions[dateKey] = [];
      groupedSessions[dateKey].push(session);
    });
    const dailyTotals = {};
    Object.keys(groupedSessions).forEach(date => { const total = groupedSessions[date].reduce((sum, s) => sum + (s.durationInMinutes || 0), 0); dailyTotals[date] = total; });
    const sortedDates = Object.keys(groupedSessions).sort((a, b) => { const dateA = new Date(a.split(' ').reverse().join(' ')); const dateB = new Date(b.split(' ').reverse().join(' ')); return dateB - dateA; });
    return (
      <div className="study-sessions-container">
        <div className="sessions-summary-cards">
          <div className="summary-card"><div className="summary-icon">📊</div><div className="summary-info"><div className="summary-value">{sessionStats.totalSessions}</div><div className="summary-label">Total Sessions</div></div></div>
          <div className="summary-card"><div className="summary-icon">⏱️</div><div className="summary-info"><div className="summary-value">{formatDuration(sessionStats.totalMinutes)}</div><div className="summary-label">Total Study Time</div></div></div>
          <div className="summary-card"><div className="summary-icon">📈</div><div className="summary-info"><div className="summary-value">{formatDuration(sessionStats.avgDuration)}</div><div className="summary-label">Average Session</div></div></div>
          <div className="summary-card"><div className="summary-icon">📅</div><div className="summary-info"><div className="summary-value">{Object.keys(groupedSessions).length}</div><div className="summary-label">Active Days</div></div></div>
        </div>
        <div className="last-session-info">
          <div className="last-session-card"><div className="last-session-icon">🕐</div><div className="last-session-details"><div className="last-session-label">Last Login</div><div className="last-session-value">{formatSessionDate(sessionStats.lastLogin)}</div></div></div>
        </div>
        <div className="activity-calendar"><h4>📅 Recent Activity (Last 14 Days)</h4><div className="calendar-grid">{sortedDates.slice(0, 14).map(date => { const totalMins = dailyTotals[date]; const intensity = totalMins > 120 ? 'high' : totalMins > 60 ? 'medium' : totalMins > 0 ? 'low' : 'none'; return (<div key={date} className={`calendar-day ${intensity}`}><div className="calendar-date">{date.split(',')[0]}</div><div className="calendar-duration">{formatDuration(totalMins)}</div></div>); })}</div></div>
      </div>
    );
  };

  const toggleSubject = (subjectKey) => {
    setExpandedSubjects(prev => ({ ...prev, [subjectKey]: !prev[subjectKey] }));
  };

  const renderProgress = () => {
    if (loadingProgress) return <div style={{ textAlign: 'center', padding: '20px' }}>Loading...</div>;
    if (!studentProgress?.hasProgress) return <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>No progress data</div>;
    const courses = Object.entries(studentProgress.hierarchicalProgress || {});
    if (courses.length === 0) return <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>No course data</div>;
    return (
      <div>
        {courses.map(([courseName, course]) => {
          const standards = course.standards || {};
          return (
          <div key={courseName}>
          <h4 style={{ margin: '0 0 10px' }}>🎓 {course.name || courseName}</h4>
        <div style={{ marginBottom: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><strong>Overall Progress</strong><strong>{course.overallProgress || 0}%</strong></div>
          <div style={{ background: '#e0e0e0', borderRadius: '10px', height: '10px', overflow: 'hidden' }}><div style={{ width: `${course.overallProgress || 0}%`, height: '100%', background: '#4CAF50', borderRadius: '10px' }} /></div>
          <div style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>📚 Total Lessons: {course.totalLessons || 0}</div>
        </div>
        {Object.keys(standards).map(standard => {
          const standardData = standards[standard];
          const subjects = standardData.subjects || {};
          return (
            <div key={standard} style={{ marginBottom: '15px', border: '1px solid #e0e0e0', borderRadius: '8px', overflow: 'hidden' }}>
              <div style={{ background: '#e3f2fd', padding: '10px 15px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }} onClick={() => toggleSubject(`${courseName}-${standard}`)}><strong>📖 {standard} Standard</strong><span>{expandedSubjects[`${courseName}-${standard}`] ? '▼' : '▶'} {standardData.progress || 0}%</span></div>
              {expandedSubjects[`${courseName}-${standard}`] && (<div style={{ padding: '15px' }}>{Object.keys(subjects).map(subjectName => { const subject = subjects[subjectName]; const lessons = subject.lessons || []; const completedCount = subject.completedLessons || 0; return (<div key={subjectName} style={{ marginBottom: '15px' }}><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><strong>{subjectName}</strong><span style={{ fontSize: '12px' }}>{completedCount}/{subject.totalLessons} lessons ({subject.progress || 0}%)</span></div><div style={{ background: '#e0e0e0', borderRadius: '10px', height: '6px', overflow: 'hidden', marginBottom: '10px' }}><div style={{ width: `${subject.progress || 0}%`, height: '100%', background: '#2196F3', borderRadius: '10px' }} /></div><div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>{lessons.slice(0, 5).map((lesson, idx) => (<span key={idx} style={{ fontSize: '11px', padding: '2px 8px', background: lesson.percentage >= 100 ? '#e8f5e9' : '#f5f5f5', borderRadius: '12px', color: lesson.percentage >= 100 ? '#4CAF50' : '#666' }}>{lesson.name?.substring(0, 25)} {lesson.percentage >= 100 ? '✓' : `${lesson.percentage}%`}</span>))}{lessons.length > 5 && <span style={{ fontSize: '11px', color: '#999' }}>+{lessons.length - 5} more</span>}</div></div>); })}</div>)}
            </div>
          );
        })}
          </div>
          );
        })}
      </div>
    );
  };

  const renderPaymentHistory = () => {
    if (!student.paymentHistory || student.paymentHistory.length === 0) return <div className="no-payments">No payment history available</div>;
    return (<div className="payment-history-list">{student.paymentHistory.map((payment, index) => (<div key={index} className="payment-item"><div className="payment-header"><span className="payment-index">Payment #{index + 1}</span><span className={`payment-action-badge ${payment.action === 'TRIAL_ACTIVATION' ? 'trial' : 'paid'}`}>{payment.action || 'N/A'}</span><span className="payment-date">{formatDate(payment.date)}</span></div><div className="payment-details"><div className="payment-row"><span className="label">Plan:</span><span className="value" style={{ color: getPlanColor(payment.plan), fontWeight: 600 }}>{(payment.planLabel || labelOf(payment.plan) || 'N/A').toUpperCase()}</span></div><div className="payment-row"><span className="label">Amount:</span><span className="value amount">₹{payment.amountPaid || '0'}</span></div>{payment.invoiceNo && (<div className="payment-row"><span className="label">Invoice:</span><span className="value payment-id">{payment.invoiceNo}</span></div>)}{payment.discountPercentage && payment.discountPercentage !== '0' && (<div className="payment-row"><span className="label">Discount:</span><span className="value discount">{payment.discountPercentage}% (₹{payment.discountAmount || '0'})</span></div>)}{payment.couponUsed && payment.couponUsed !== 'NONE' && (<div className="payment-row"><span className="label">Coupon:</span><span className="value coupon-code">{payment.couponUsed}</span></div>)}{payment.payerId && (<div className="payment-row"><span className="label">Payer ID:</span><span className="value payment-id">{payment.payerId}</span></div>)}{payment.paymentId && (<div className="payment-row"><span className="label">Payment ID:</span><span className="value payment-id">{payment.paymentId}</span></div>)}</div></div>))}</div>);
  };

  const renderCourseCards = () => {
    if (displayCourseKeys.length === 0) {
      return (<div className="details-card"><div className="card-header"><GraduationCap size={20} /><h3>Course Information</h3></div><div className="card-content"><div className="info-row"><span className="info-label">Course Type:</span><span className="info-value">{student.coursetype || 'Not specified'}</span></div><div className="info-row"><span className="info-label">Course Name:</span><span className="info-value">{student.courseName || 'Not specified'}</span></div><div className="info-row"><span className="info-label">Standards:</span><span className="info-value">{student.selectedStandard?.join(', ') || 'N/A'}</span></div></div></div>);
    }
    return displayCourseKeys.map((courseKey, idx) => {
      const standards = selectedCourseObj[courseKey] || student.selectedStandard || [];
      const courseMode = modeLabel;
      return (<div key={courseKey} className="details-card"><div className="card-header"><GraduationCap size={20} /><h3>{courseKey}{hasMultipleCourses && (<span className="course-count-badge">{idx + 1}/{displayCourseKeys.length}</span>)}</h3></div><div className="card-content"><div className="info-row"><span className="info-label">Course Type:</span><span className="info-value">{courseKey}<span className="course-mode"> ({courseMode})</span></span></div><div className="info-row"><span className="info-label">DB coursetype:</span><span className="info-value code">{student.coursetype || 'N/A'}</span></div><div className="info-row"><span className="info-label">Standards:</span><span className="info-value"><div className="tag-list">{standards.length > 0 ? standards.map(s => <span key={s} className="std-tag">{s}</span>) : <span className="no-data">None selected</span>}</div></span></div><div className="info-row"><span className="info-label">Subjects:</span><span className="info-value"><div className="tag-list">{subjectsFor(courseKey).map(sub => (<span key={sub} className="subject-tag">{sub}</span>))}</div></span></div><div className="info-row"><span className="info-label">Mode:</span><span className="info-value"><Shield size={14} /> {courseMode}</span></div></div></div>);
    });
  };

  // Navigation Buttons Array - Grouped for vertical layout
  const navButtonGroups = [
    {
      title: "Basic Information",
      buttons: [
        { id: 'personal', label: '👤 Personal Info', icon: <User size={16} /> },
        { id: 'neetSection', label: '🎓 Course Info', icon: <GraduationCap size={16} /> },
        { id: 'subscription', label: '📅 Subscription', icon: <Calendar size={16} /> },
        { id: 'paymentInfo', label: '💳 Payment Info', icon: <CreditCard size={16} /> },
      ]
    },
    {
      title: "Learning & Progress",
      buttons: [
        { id: 'preferences', label: '⚙️ Study Preferences', icon: <Target size={16} /> },
        { id: 'courses', label: '📚 Course Summary', icon: <Layers size={16} /> },
        { id: 'progress', label: '📊 Learning Progress', icon: <BarChart size={16} /> },
        { id: 'studySessions', label: '⏱️ Study Sessions', icon: <Timer size={16} /> },
      ]
    },
    {
      title: "Financial",
      buttons: [
        { id: 'paymentHistory', label: `📜 Payment History (${student.paymentHistory?.length || 0})`, icon: <CreditCard size={16} /> },
      ]
    },
    {
      title: "System",
      buttons: [
        { id: 'system', label: '🖥️ System Info', icon: <Shield size={16} /> },
        { id: 'all', label: '📋 All Sections', icon: <Layers size={16} /> },
      ]
    }
  ];

  // Helper to conditionally render sections
  const shouldShow = (sectionId) => {
    return activeSection === 'all' || activeSection === sectionId;
  };

  // Helper to determine test type display name
  const getTestTypeDisplay = (assessment) => {
    if (assessment.originalTestType === 'Mock') {
      if (assessment.subject === 'Full Cumulative Mock Test' ||
          assessment.topicName === 'Full Cumulative Mock Test Mock Test') {
        return 'Full Mock';
      }
      return 'Subject Mock';
    }
    return assessment.originalTestType || assessment.testType || 'Unknown';
  };

  // Helper to filter assessments based on active tab
  const getFilteredAssessments = () => {
    const allAssessments = analysisData?.assessments || [];

    if (analysisActiveTab === 'all') {
      return allAssessments;
    }

    return allAssessments.filter(assessment => {
      const testType = assessment.originalTestType || assessment.testType;

      if (analysisActiveTab === 'subjectMock') {
        return testType === 'Mock' &&
               assessment.subject !== 'Full Cumulative Mock Test' &&
               assessment.topicName !== 'Full Cumulative Mock Test Mock Test';
      }

      if (analysisActiveTab === 'fullMock') {
        return testType === 'Mock' &&
               (assessment.subject === 'Full Cumulative Mock Test' ||
                assessment.topicName === 'Full Cumulative Mock Test Mock Test');
      }

      if (analysisActiveTab === 'pyq') {
        return testType === 'PYQ';
      }

      if (analysisActiveTab === 'formula') {
        return testType === 'Formula' ||
               testType === 'Formula Practice' ||
               testType === 'Formula Assessment';
      }

      if (analysisActiveTab === 'lesson') {
        return testType === 'Assessment' ||
               testType === 'Unit Test' ||
               testType === 'Lesson' ||
               testType === 'Practice Session' ||
               testType === 'Topic Test' ||
               (testType !== 'Mock' &&
                testType !== 'PYQ' &&
                testType !== 'Formula' &&
                testType !== 'Formula Practice' &&
                testType !== 'Formula Assessment' &&
                testType !== 'FullMock' &&
                testType !== 'SubjectMock');
      }

      return false;
    });
  };

  // Render attempts in a nested expandable way
  const renderAttemptsNested = (assessment, baseId) => {
    if (!assessment.attempts || assessment.attempts.length === 0) {
      return renderUnitBreakdownTable(assessment, baseId);
    }

    return (
      <div className="attempts-nested-container">
        <div className="attempts-header">
          <span className="attempts-count">📋 {assessment.attempts.length} Attempts</span>
          <span className="attempts-info">Click on each attempt to expand details</span>
        </div>
        {assessment.attempts.map((attempt, attemptIdx) => {
          const attemptId = `${baseId}-attempt-${attemptIdx}`;
          const isAttemptExpanded = expandedAttempts[attemptId];
          const attemptPercentage = calculatePercentage(attempt.scoreScored, attempt.totalMarks);
          const attemptPassed = attempt.status === 'pass';

          return (
            <div key={attemptIdx} className="attempt-nested-item">
              <div
                className={`attempt-nested-header ${isAttemptExpanded ? 'expanded' : ''}`}
                onClick={() => toggleAttemptExpand(attemptId)}
              >
                <span className="attempt-expand-icon">{isAttemptExpanded ? '▼' : '▶'}</span>
                <span className="attempt-label">Attempt #{attemptIdx + 1}</span>
                <span className="attempt-date">{attempt.timestamp ? new Date(attempt.timestamp).toLocaleString() : 'N/A'}</span>
                <span className="attempt-score">Score: {attempt.scoreScored}/{attempt.totalMarks} ({attemptPercentage})</span>
                <span className={`attempt-status-badge ${attemptPassed ? 'passed' : 'failed'}`}>
                  {attemptPassed ? '✅ Passed' : '❌ Failed'}
                </span>
              </div>
              {isAttemptExpanded && (
                <div className="attempt-nested-body">
                  <div className="attempt-quick-stats">
                    <span>✅ Correct: <strong>{attempt.correctCount || 0}</strong></span>
                    <span>❌ Wrong: <strong>{attempt.wrongCount || 0}</strong></span>
                    <span>⏭️ Skipped: <strong>{attempt.unattendedCount || 0}</strong></span>
                  </div>
                  {renderUnitBreakdownTable(attempt, `${baseId}-${attemptIdx}`)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="student-details-container">
      <div className="details-header">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={20} /> Back to List
        </button>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="export-details-btn" onClick={() => { fetchAssessmentAnalysis(); setShowAnalysisModal(true); }} style={{ background: '#9C27B0' }}>
            <BarChart size={16} /> Analyze History
          </button>
          <button className="export-details-btn" onClick={handleExportDetails}>
            <Download size={16} /> Export Details
          </button>
          <button className="export-details-btn" onClick={() => { fetchStudentRecord(); fetchStudySessions(); fetchStudentProgress(); }} style={{ background: '#4CAF50' }}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </div>

      {/* Vertical Navigation Layout */}
      <div className="details-layout">
        {/* Sidebar Navigation */}
        <div className="navigation-sidebar">
          {navButtonGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="nav-group">
              <div className="nav-group-title">{group.title}</div>
              {group.buttons.map(btn => (
                <button
                  key={btn.id}
                  className={`nav-btn-vertical ${activeSection === btn.id ? 'active' : ''}`}
                  onClick={() => setActiveSection(btn.id)}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              ))}
            </div>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="main-content-area">
          {loadingStudent && <div className="loading-sessions">Loading latest details from the database...</div>}
          {studentError && <div className="no-payments">Could not load the latest details ({studentError}) — showing list data.</div>}

          <div className="student-profile-header">
            {student.photo ? (<div className="profile-photo"><img src={student.photo} alt={`${student.firstname} ${student.lastname}`} /></div>) : (<div className="profile-avatar">{student.gender === 'female' ? '👩' : student.gender === 'male' ? '👨' : '👤'}</div>)}
            <div className="profile-info">
              <h1>{student.firstname} {student.lastname}</h1>
              <div className="profile-meta">
                <span className="student-id">ID: {student.id}</span>
                <span className="student-email"><Mail size={14} /> {student.email}</span>
                <span className="status-badge" style={{ backgroundColor: getStatusColor(status) }}>
                  {status.toUpperCase()}
                  {isTrial
                    ? <span className="days-count"> ({trialLeftText})</span>
                    : (daysRemaining !== null && daysRemaining <= 7 && (<span className="days-count"> ({daysRemaining} days left)</span>))}
                </span>
                <span className={`plan-badge plan-${currentPlan?.toLowerCase() || 'default'}`}>{currentPlanLabel.toUpperCase()}</span>
                <span className="plan-badge" style={{ backgroundColor: '#2e7d32', color: '#fff' }}><Wallet size={12} /> Paid {formatRupees(totalPaid)}</span>
                {displayCourseKeys.map(key => (<span key={key} className="course-pill"><GraduationCap size={12} /> {key}</span>))}
              </div>
              {(student.city || student.state) && (<div className="location-info"><MapPin size={14} />{student.city && <span>{student.city}</span>}{student.city && student.state && <span>, </span>}{student.state && <span>{student.state}</span>}</div>)}
            </div>
          </div>

          <div className="details-grid">
            {/* Personal Information Card */}
            {shouldShow('personal') && (
              <div className="details-card">
                <div className="card-header"><User size={20} /><h3>Personal Information</h3></div>
                <div className="card-content">
                  <div className="info-row"><span className="info-label">Full Name:</span><span className="info-value">{student.firstname} {student.lastname}</span></div>
                  <div className="info-row"><span className="info-label">Email:</span><span className="info-value"><Mail size={16} /> {student.email}</span></div>
                  <div className="info-row"><span className="info-label">Phone:</span><span className="info-value"><Phone size={16} /> {student.mobile || student.phone || 'Not provided'}</span></div>
                  <div className="info-row"><span className="info-label">Date of Birth:</span><span className="info-value"><Calendar size={16} /> {formatDate(student.dob)}</span></div>
                  <div className="info-row"><span className="info-label">Gender:</span><span className="info-value">{student.gender || 'Not specified'}</span></div>
                  <div className="info-row"><span className="info-label">City:</span><span className="info-value">{student.city || 'Not specified'}</span></div>
                  <div className="info-row"><span className="info-label">State:</span><span className="info-value">{student.state || 'Not specified'}</span></div>
                  <div className="info-row"><span className="info-label">Password:</span><span className="info-value password-masked">{student.password ? '••••••••' : 'Not set'}</span></div>
                </div>
              </div>
            )}

            {/* Course Cards */}
            {shouldShow('neetSection') && renderCourseCards()}
            {shouldShow('courses') && (
              <div className="details-card full-width">
                <div className="card-header"><Target size={20} /><h3>Enrolled Course Summary</h3></div>
                <div className="card-content">
                  {displayCourseKeys.length > 0 ? (<div className="course-details-grid">{displayCourseKeys.map(courseKey => (<div key={courseKey} className="course-summary-block"><div className="course-summary-title"><GraduationCap size={16} /> {courseKey}<span className={`course-mode-tag ${modeLabel.toLowerCase()}`}>{modeLabel}</span></div><div className="course-detail-item"><span className="detail-label">Standards:</span><span className="detail-value">{(selectedCourseObj[courseKey] || []).join(', ') || 'N/A'}</span></div><div className="course-detail-item"><span className="detail-label">Subjects:</span><span className="detail-value">{subjectsFor(courseKey).join(', ') || 'N/A'}</span></div></div>))}<div className="course-detail-item full-width" style={{ marginTop: 16 }}></div></div>) : (<div className="no-payments">No course data available</div>)}
                </div>
              </div>
            )}

            {/* Subscription Details */}
            {shouldShow('subscription') && (
              <div className="details-card">
                <div className="card-header"><Calendar size={20} /><h3>Subscription Details</h3></div>
                <div className="card-content">
                  <div className="info-row"><span className="info-label">Plan:</span><span className="info-value plan-highlight" style={{ color: getPlanColor(currentPlan) }}>{currentPlanLabel}</span></div>
                  {isTrial && enrolledPlanLabel && (
                    <div className="info-row"><span className="info-label">Starts after trial:</span><span className="info-value">{enrolledPlanLabel}</span></div>
                  )}
                  {isTrial ? (
                    <>
                      <div className="info-row"><span className="info-label">Trial Ends:</span><span className="info-value"><Clock size={16} /> {formatDateTime(student.trialEndsAt)}</span></div>
                      <div className="info-row"><span className="info-label">Trial Duration:</span><span className="info-value">{student.trial?.value ? `${student.trial.value} ${student.trial.unit}` : 'N/A'}</span></div>
                      <div className="info-row"><span className="info-label">Time Left:</span><span className="info-value highlight warning">{trialLeftText}</span></div>
                      <div className="info-row"><span className="info-label">Subscription:</span><span className="info-value" style={{ color: '#e65100', fontWeight: 600 }}><Lock size={16} /> Frozen while trial runs</span></div>
                      {paidPlan && (
                        <>
                          <div className="info-row"><span className="info-label">Plan Start:</span><span className="info-value"><Clock size={16} /> {formatDate(startDateValue)}</span></div>
                          <div className="info-row"><span className="info-label">Plan End:</span><span className="info-value"><Clock size={16} /> {formatDate(endDateValue)}</span></div>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="info-row"><span className="info-label">Start Date:</span><span className="info-value"><Clock size={16} /> {formatDate(startDateValue)}</span></div>
                      <div className="info-row"><span className="info-label">End Date:</span><span className="info-value"><Clock size={16} /> {formatDate(endDateValue)}</span></div>
                      <div className="info-row"><span className="info-label">Days Remaining:</span><span className={`info-value highlight ${daysRemaining <= 7 ? 'warning' : ''} ${daysRemaining === 0 ? 'expired' : ''}`}>{daysRemaining !== null ? daysRemaining : 'N/A'}{daysRemaining > 0 && ' days'}{daysRemaining === 0 && ' (Expired)'}</span></div>
                    </>
                  )}
                  <div className="info-row"><span className="info-label">Status:</span><span className="info-value status-text" style={{ color: getStatusColor(status) }}>{status.toUpperCase()}</span></div>
                  <div className="info-row"><span className="info-label">Amount Paid:</span><span className="info-value amount-paid">{formatRupees(totalPaid)}</span></div>
                </div>
              </div>
            )}

            {/* Payment Information */}
            {shouldShow('paymentInfo') && (
              <div className="details-card">
                <div className="card-header"><CreditCard size={20} /><h3>Payment Information</h3></div>
                <div className="card-content">
                  <div className="info-row"><span className="info-label">Total Amount Paid:</span><span className="info-value amount-paid">{formatRupees(totalPaid)}</span></div>
                  {lastPayment && (
                    <div className="info-row"><span className="info-label">Last Payment:</span><span className="info-value">{formatRupees(toNumber(lastPayment.amountPaid))} on {formatDate(lastPayment.date)}</span></div>
                  )}
                  {lastPayment?.invoiceNo && (
                    <div className="info-row"><span className="info-label">Invoice No:</span><span className="info-value code">{lastPayment.invoiceNo}</span></div>
                  )}
                  <div className="info-row"><span className="info-label">Payment Method:</span><span className="info-value">{student.paymentMethod || 'Not specified'}</span></div>
                  {student.discountAmount && student.discountAmount !== '0' && (<div className="info-row"><span className="info-label">Discount Amount:</span><span className="info-value discount-amount">₹{student.discountAmount}</span></div>)}
                  {student.discountPercentage && student.discountPercentage !== '0' && (<div className="info-row"><span className="info-label">Discount %:</span><span className="info-value discount-percent"><Percent size={16} /> {student.discountPercentage}%</span></div>)}
                  {student.couponUsed && student.couponUsed !== 'NONE' && (<div className="info-row"><span className="info-label">Coupon:</span><span className="info-value coupon-info"><Tag size={16} /> {student.couponUsed}</span></div>)}
                  <div className="info-row"><span className="info-label">Payment ID:</span><span className="info-value code">{lastPayment?.paymentId || activeEnrollment?.paymentId || student.paymentId || 'Not specified'}</span></div>
                  <div className="info-row"><span className="info-label">Payer ID:</span><span className="info-value code">{student.payerId || 'Not specified'}</span></div>
                  <div className="info-row"><span className="info-label">Total Payments:</span><span className="info-value highlight">{student.paymentHistory?.length || 0}</span></div>
                </div>
              </div>
            )}

            {/* Study Preferences */}
            {shouldShow('preferences') && (
              <div className="details-card">
                <div className="card-header"><BarChart size={20} /><h3>Study Preferences</h3></div>
                <div className="card-content">
                  <div className="info-row"><span className="info-label">Daily Hours:</span><span className="info-value highlight"><Clock size={16} /> {student.comfortableDailyHours ?? 'N/A'} hours</span></div>
                  <div className="info-row"><span className="info-label">Proficiency:</span><span className="info-value severity-level">{student.severity || 'Not specified'}{student.severity && (<span className="severity-indicator" style={{ backgroundColor: student.severity.includes('Expert') ? '#2196F3' : student.severity.includes('Proficient') ? '#4CAF50' : student.severity.includes('Competent') ? '#8BC34A' : '#FF9800' }}></span>)}</span></div>
                  <div className="info-row"><span className="info-label">Enrolled Courses:</span><span className="info-value"><div className="tag-list">{displayCourseKeys.map(k => (<span key={k} className="course-tag">{k}</span>))}</div></span></div>
                  <div className="info-row"><span className="info-label">All Standards:</span><span className="info-value"><Layers size={16} /> {student.selectedStandard?.join(', ') || 'N/A'}</span></div>
                  <div className="info-row"><span className="info-label">Learning Mode:</span><span className="info-value"><Shield size={16} /> {modeLabel}</span></div>
                </div>
              </div>
            )}

            {/* System Information */}
            {shouldShow('system') && (
              <div className="details-card">
                <div className="card-header"><FileText size={20} /><h3>System Information</h3></div>
                <div className="card-content">
                  <div className="info-row"><span className="info-label">Student ID:</span><span className="info-value student-id-display">{student.id}</span></div>
                  <div className="info-row"><span className="info-label">DB coursetype:</span><span className="info-value code">{student.coursetype || 'N/A'}</span></div>
                  <div className="info-row"><span className="info-label">DB courseName:</span><span className="info-value code">{student.courseName || 'N/A'}</span></div>
                  <div className="info-row"><span className="info-label">Enrollment ID:</span><span className="info-value code">{activeEnrollment?.enrollmentId || student.activeCourseId || 'N/A'}</span></div>
                  <div className="info-row"><span className="info-label">DB Class:</span><span className="info-value class-name">{student._class || 'Not specified'}</span></div>
                  <div className="info-row"><span className="info-label">Photo:</span><span className="info-value">{student.photo ? (<><CheckCircle size={16} color="#4CAF50" /> Yes<button className="view-photo-btn" onClick={() => window.open(student.photo, '_blank')}>View</button></>) : (<><XCircle size={16} color="#f44336" /> No</>)}</span></div>
                  <div className="info-row"><span className="info-label">Account:</span><span className="info-value">{student._class ? <span className="active-status"><CheckCircle size={16} color="#4CAF50" /> Registered</span> : <span className="inactive-status"><AlertCircle size={16} color="#FF9800" /> Not Registered</span>}</span></div>
                  <div className="info-row"><span className="info-label">Profile:</span><div style={{ flex: 1 }}><div className="completeness-bar"><div className="completeness-fill" style={{ width: student.photo && student.dob && student.gender ? '100%' : student.dob && student.gender ? '75%' : student.dob || student.gender ? '50%' : '25%' }}></div></div><span className="completeness-text">{student.photo && student.dob && student.gender ? 'Complete' : student.dob && student.gender ? 'Mostly Complete' : student.dob || student.gender ? 'Partial' : 'Basic'}</span></div></div>
                </div>
              </div>
            )}

            {/* Study Sessions & Activity */}
            {shouldShow('studySessions') && (
              <div className="details-card full-width">
                <div className="card-header"><LogIn size={20} /><h3>Study Sessions & Activity</h3><div className="session-stats"><div className="stat-item"><Timer size={14} /><span>Total: {formatDuration(sessionStats.totalMinutes)}</span></div><div className="stat-item"><span>Sessions: {sessionStats.totalSessions}</span></div><div className="stat-item"><span>Avg: {formatDuration(sessionStats.avgDuration)}</span></div></div></div>
                <div className="card-content">{renderStudySessions()}</div>
              </div>
            )}

            {/* Learning Progress */}
            {shouldShow('progress') && (
              <div className="details-card full-width">
                <div className="card-header"><BarChart size={20} /><h3>📊 Learning Progress</h3></div>
                <div className="card-content">{renderProgress()}</div>
              </div>
            )}

            {/* Payment History */}
            {shouldShow('paymentHistory') && (
              <div className="details-card full-width">
                <div className="card-header"><CreditCard size={20} /><h3>Payment History ({student.paymentHistory?.length || 0})</h3></div>
                <div className="card-content">{renderPaymentHistory()}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SINGLE Analysis Modal */}
      {showAnalysisModal && (
        <div className="student-details-modal-overlay" onClick={() => setShowAnalysisModal(false)}>
          <div className="analysis-modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📊 Assessment History Analysis - {student.firstname} {student.lastname}</h3>
              <button className="modal-close" onClick={() => setShowAnalysisModal(false)}>×</button>
            </div>
            <div className="analysis-tabs">
              <button className={`tab-btn ${analysisActiveTab === 'all' ? 'active' : ''}`} onClick={() => setAnalysisActiveTab('all')}>
                📋 All Tests ({analysisData?.assessments?.length || 0})
              </button>
              <button className={`tab-btn ${analysisActiveTab === 'subjectMock' ? 'active' : ''}`} onClick={() => setAnalysisActiveTab('subjectMock')}>
                📝 Subject Mocks ({analysisData?.assessments?.filter(a => (a.originalTestType === 'Mock' || a.testType === 'Mock') && a.subject !== 'Full Cumulative Mock Test' && a.topicName !== 'Full Cumulative Mock Test Mock Test').length || 0})
              </button>
              <button className={`tab-btn ${analysisActiveTab === 'fullMock' ? 'active' : ''}`} onClick={() => setAnalysisActiveTab('fullMock')}>
                🎯 Full Mock ({analysisData?.assessments?.filter(a => (a.originalTestType === 'Mock' || a.testType === 'Mock') && (a.subject === 'Full Cumulative Mock Test' || a.topicName === 'Full Cumulative Mock Test Mock Test')).length || 0})
              </button>
              <button className={`tab-btn ${analysisActiveTab === 'pyq' ? 'active' : ''}`} onClick={() => setAnalysisActiveTab('pyq')}>
                📚 PYQ Tests ({analysisData?.assessments?.filter(a => a.originalTestType === 'PYQ' || a.testType === 'PYQ').length || 0})
              </button>
              <button className={`tab-btn ${analysisActiveTab === 'formula' ? 'active' : ''}`} onClick={() => setAnalysisActiveTab('formula')}>
                🧪 Formula Tests ({analysisData?.assessments?.filter(a => a.originalTestType === 'Formula' || a.testType === 'Formula' || a.testType === 'Formula Practice' || a.testType === 'Formula Assessment').length || 0})
              </button>
              <button className={`tab-btn ${analysisActiveTab === 'lesson' ? 'active' : ''}`} onClick={() => setAnalysisActiveTab('lesson')}>
                📖 Lesson Assessments ({analysisData?.assessments?.filter(a =>
                  a.originalTestType === 'Assessment' ||
                  a.testType === 'Assessment' ||
                  a.testType === 'Unit Test' ||
                  a.testType === 'Lesson' ||
                  a.testType === 'Practice Session' ||
                  a.testType === 'Topic Test' ||
                  (a.originalTestType !== 'Mock' &&
                   a.originalTestType !== 'PYQ' &&
                   a.originalTestType !== 'Formula' &&
                   a.originalTestType !== 'FullMock' &&
                   a.originalTestType !== 'SubjectMock' &&
                   a.testType !== 'Mock' &&
                   a.testType !== 'PYQ' &&
                   a.testType !== 'Formula' &&
                   a.testType !== 'Formula Practice' &&
                   a.testType !== 'Formula Assessment')
                ).length || 0})
              </button>
            </div>
            <div className="modal-body">
              {loadingAnalysis ? (
                <div className="perf-loading">Loading assessment data...</div>
              ) : !analysisData || !analysisData.hasData ? (
                <div className="no-data-message">
                  <AlertCircle size={48} />
                  <p>No assessment data found for this student</p>
                  <p className="sub-message">The student hasn't completed any assessments yet.</p>
                </div>
              ) : (
                <>
                  {(() => {
                    const filteredAssessments = getFilteredAssessments();
                    return filteredAssessments.length === 0 ? (
                      <div className="no-data-message">
                        <p>No {analysisActiveTab === 'subjectMock' ? 'Subject Mock' :
                              analysisActiveTab === 'fullMock' ? 'Full Mock' :
                              analysisActiveTab === 'pyq' ? 'PYQ' :
                              analysisActiveTab === 'formula' ? 'Formula' :
                              analysisActiveTab === 'lesson' ? 'Lesson Assessment' : ''} tests found for this student</p>
                      </div>
                    ) : (
                      <>
                        <div className="tab-summary">
                          <span className="tab-count">{filteredAssessments.length} tests</span>
                          <span className="tab-avg-score">Avg Score: {Math.round(filteredAssessments.reduce((sum, a) => sum + ((a.scoreScored / a.totalMarks) * 100), 0) / filteredAssessments.length)}%</span>
                        </div>
                        <div className="analysis-table-wrapper">
                          <table className="analysis-history-table">
                            <thead>
                              <tr>
                                <th className="col-expand"></th>
                                <th>Date & Time</th>
                                <th>Test Type</th>
                                <th>Subject</th>
                                <th>Topic</th>
                                <th>Score</th>
                                <th>%</th>
                                <th>Correct</th>
                                <th>Wrong</th>
                                <th>Skipped</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredAssessments.map((assessment, idx) => {
                                const isPassed = assessment.status === 'pass';
                                const isExpanded = expandedRows[`${analysisActiveTab}-${idx}`];
                                const percentage = calculatePercentage(assessment.scoreScored, assessment.totalMarks);
                                const testTypeDisplay = getTestTypeDisplay(assessment);
                                const baseId = `${analysisActiveTab}-${idx}`;
                                return (
                                  <React.Fragment key={idx}>
                                    <tr onClick={() => toggleRowExpand(baseId)} className={isExpanded ? 'expanded-row-active' : ''}>
                                      <td className="expand-cell"><span className={`expand-icon ${isExpanded ? 'expanded' : ''}`}>{isExpanded ? '▼' : '▶'}</span></td>
                                      <td>{assessment.timestamp ? new Date(assessment.timestamp).toLocaleString() : 'N/A'}</td>
                                      <td><span className={`test-type-badge ${testTypeDisplay.toLowerCase().replace(' ', '-')}`}>{testTypeDisplay}</span></td>
                                      <td><span className="perf-subj-badge">{assessment.subject}</span></td>
                                      <td className="db-topic-cell">{assessment.topicName}</td>
                                      <td className="score-cell"><strong>{assessment.scoreScored}</strong>/{assessment.totalMarks}</td>
                                      <td className="percentage-cell"><strong>{percentage}</strong></td>
                                      <td className="correct-text">{assessment.correctCount}</td>
                                      <td className="wrong-text">{assessment.wrongCount}</td>
                                      <td className="skipped-text">{assessment.unattendedCount}</td>
                                      <td><span className={`perf-status-pill ${isPassed ? 'passed' : 'failed'}`}>{isPassed ? 'Passed' : 'Failed'}</span></td>
                                    </tr>
                                    {isExpanded && (
                                      <tr className="expanded-details-row">
                                        <td colSpan="11" className="expanded-details-cell">
                                          {renderAttemptsNested(assessment, baseId)}
                                        </td>
                                      </tr>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </>
                    );
                  })()}
                  {analysisActiveTab === 'all' && analysisData.strongTopics && analysisData.strongTopics.length > 0 && (
                    <div className="analysis-strong-topics">
                      <h4>🏆 Strong Topics (≥70% score)</h4>
                      <div className="topics-tags">
                        {analysisData.strongTopics.map((topic, idx) => (
                          <span key={idx} className="strong-topic-tag">{topic.name} ({Math.round(topic.avgPercentage)}%)</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysisActiveTab === 'all' && analysisData.weakTopics && analysisData.weakTopics.length > 0 && (
                    <div className="analysis-weak-topics">
                      <h4>⚠️ Topics Needing Improvement (≤40% score)</h4>
                      <div className="topics-tags">
                        {analysisData.weakTopics.map((topic, idx) => (
                          <span key={idx} className="weak-topic-tag">{topic.name} ({Math.round(topic.avgPercentage)}%)</span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="close-modal-btn" onClick={() => setShowAnalysisModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDetails;