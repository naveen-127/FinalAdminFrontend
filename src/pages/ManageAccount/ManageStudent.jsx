import React, { useState, useMemo, useEffect } from 'react';
import './ManageStudent.css';
import { API_BASE_URL } from '../../config';
import { Search, Filter, Eye, Calendar, User, Mail, Phone, Edit, Trash2, Pencil, Check, X, Lock, Clock, Wallet } from 'lucide-react';
import StudentDetails from './StudentDetails';
import StudentForm from './StudentForm';
import PaymentRequests from './PaymentRequests';

// Users who are NOT the Main Admin may delete a student only within this window after it was added
const DELETE_WINDOW_MS = 24 * 60 * 60 * 1000;

const formatDate = (dateString) => {
  if (!dateString) return 'Not set';
  return new Date(dateString).toLocaleDateString('en-IN');
};

const formatDateTime = (value) => {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};

const getStatusColor = (status) => {
  switch (status) {
    case 'active': return '#4CAF50';
    case 'trial': return '#FF9800';
    case 'expiring': return '#FF5722';
    case 'expired': return '#B71C1C';
    case 'upcoming': return '#2196F3';
    case 'inactive': return '#9E9E9E';
    default: return '#757575';
  }
};

const emptyFilters = { coursetype: '', plan: '', status: '', gender: '' };

const UPDATE_STUDENT_URL = (email) =>
  `${API_BASE_URL}/updateStudent/${encodeURIComponent(email)}`;

const toDateInput = (value) => {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const d = new Date(value);
  return isNaN(d) ? '' : d.toISOString().split('T')[0];
};

// "NEET 2027 🚀" -> "neet2027"  (matches the plan key stored on students)
const planSlug = (title) => (title || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Manual (admin-only) month packages: monthly / quarterly / halfyearly / yearly / "2months"
const manualPlanLabel = (slug) => {
  const named = { monthly: 'Monthly', quarterly: 'Quarterly', halfyearly: 'Half Yearly', yearly: 'Yearly' };
  if (named[slug]) return `${named[slug]} (manual)`;
  const m = /^(\d+)months?$/.exec(slug || '');
  return m ? `${m[1]} ${m[1] === '1' ? 'Month' : 'Months'} (manual)` : null;
};

const toNumber = (v) => {
  const n = parseFloat(String(v ?? '').replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
};

const formatRupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const remainingText = (ms) => {
  if (ms <= 0) return 'ended';
  const hours = Math.ceil(ms / 3600000);
  if (hours < 48) return `${hours}h left`;
  return `${Math.ceil(ms / 86400000)}d left`;
};

// time left in the 24h delete window, e.g. "5h 12m" / "42m"
const deleteLeftText = (ms) => {
  const totalMin = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

// Works out the student's real current subscription from the active enrollment
const deriveStudent = (s) => {
  const enrolled = Array.isArray(s.enrolledCourses) ? s.enrolledCourses : [];
  const active =
    enrolled.find((e) => e.enrollmentId === s.activeCourseId) ||
    enrolled.find((e) => e.isActive) ||
    null;

  const plan = active?.plan || s.plan;
  const startDate = s.startDate || active?.startDate;
  const endDate = s.endDate || active?.endDate;

  // total paid: sum of payment history, fall back to enrollment / root value
  let totalPaid = 0;
  if (Array.isArray(s.paymentHistory) && s.paymentHistory.length) {
    totalPaid = s.paymentHistory.reduce((sum, p) => sum + toNumber(p.amountPaid), 0);
  }
  if (!totalPaid) totalPaid = toNumber(active?.amountPaid) || toNumber(s.amountPaid);

  let status = s.status;
  let daysRemaining = s.daysRemaining;
  let trialLeft = null;

  // frozen ONLY while the trial is still running; after that the paid plan dates apply
  const trialMs = s.trialEndsAt ? new Date(s.trialEndsAt).getTime() - Date.now() : 0;
  const frozen = trialMs > 0;

  if (frozen) {
    trialLeft = remainingText(trialMs);
    status = 'trial';
    daysRemaining = Math.ceil(trialMs / 86400000);
  } else if (endDate) {
    const left = new Date(endDate).getTime() + 86399000 - Date.now();
    if (left <= 0) { status = 'expired'; daysRemaining = 0; }
    else {
      daysRemaining = Math.ceil(left / 86400000);
      status = daysRemaining <= 7 ? 'expiring' : 'active';
    }
  }

  return {
    ...s,
    name: s.name || s.fullName || `${s.firstname || ''} ${s.lastname || ''}`.trim(),
    plan, startDate, endDate, status, daysRemaining,
    totalPaid, trialLeft, frozen,
    activeEnrollment: active,
  };
};

// isMainAdmin = admin with FULL access (comes from ManageAccount). Everyone else gets the 24h rule.
const ManageStudent = ({ students = [], onRefresh, isMainAdmin = false }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState(emptyFilters);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showStudentDetails, setShowStudentDetails] = useState(false);

  const [showStudentForm, setShowStudentForm] = useState(false);
  const [studentFormMode, setStudentFormMode] = useState('add');
  const [editingStudent, setEditingStudent] = useState(null);

  // ── Payment requests (Razorpay link / QR) ──
  const [showPayments, setShowPayments] = useState(false);
  const [prefill, setPrefill] = useState(null);

  // ── Clock: re-checks every minute so a Delete button freezes by itself at the 24h mark ──
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (isMainAdmin) return undefined; // Main Admin never freezes, no timer needed
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, [isMainAdmin]);

  // Can the logged-in user delete this student right now?
  //  - Main Admin: always.
  //  - Anyone else: only within 24h of the student being added (unknown add-time => frozen).
  const getDeleteState = (student, atTime = now) => {
    if (isMainAdmin) return { allowed: true, note: '', title: 'Delete Student' };

    const created = student?.createdAt ? new Date(student.createdAt).getTime() : NaN;
    if (isNaN(created)) {
      return {
        allowed: false,
        note: 'Frozen',
        title: 'Delete is frozen for this student. Please contact the Main Admin.',
      };
    }

    const left = created + DELETE_WINDOW_MS - atTime;
    if (left > 0) {
      return {
        allowed: true,
        note: `${deleteLeftText(left)} left to delete`,
        title: `You can delete this student for ${deleteLeftText(left)} more`,
      };
    }
    return {
      allowed: false,
      note: 'Frozen (24h over)',
      title: 'The 24-hour delete window is over. Please contact the Main Admin to delete this student.',
    };
  };

  // ── Plans from the "plans" collection (all plans, with price + validity) ──
  const [plans, setPlans] = useState([]);
  useEffect(() => {
    let cancelled = false;

    const loadPlans = async () => {
      try {
        const get = (path) =>
          fetch(`${API_BASE_URL}${path}`, { credentials: 'include' }).then((r) => r.json());

        const cats = await get('/plans/categories');
        const lists = await Promise.all(
          (Array.isArray(cats) ? cats : []).map((c) =>
            get(`/plans?categoryId=${encodeURIComponent(c.id)}`)
              .then((ps) => ({ cat: c, plans: Array.isArray(ps) ? ps : [] }))
          )
        );

        const list = [];
        lists.forEach(({ cat, plans: ps }) =>
          ps.forEach((p) =>
            list.push({
              value: planSlug(p.title),
              label: p.title,
              price: p.price,
              category: cat.name,
              active: p.active !== false,
              durationDays: p.durationDays ? Number(p.durationDays) : null,
              validUntil: p.validUntil || '',
            })
          )
        );
        if (!cancelled) setPlans(list);
      } catch (e) {
        console.error('Could not load plans:', e);
      }
    };

    loadPlans();
    window.addEventListener('focus', loadPlans);
    return () => { cancelled = true; window.removeEventListener('focus', loadPlans); };
  }, []);

  const planLabel = (value) => plans.find((p) => p.value === value)?.label || manualPlanLabel(value) || value || 'N/A';

  // students with derived subscription data
  const rows = useMemo(() => students.map(deriveStudent), [students]);

  // ── Filter / search ──
  const filteredStudents = useMemo(() => {
    let result = [...rows];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (s) =>
          (s.name || '').toLowerCase().includes(term) ||
          (s.email || '').toLowerCase().includes(term) ||
          (s.phone || '').toLowerCase().includes(term) ||
          (s.courseName || '').toLowerCase().includes(term)
      );
    }
    if (filters.coursetype) result = result.filter((s) => s.coursetype === filters.coursetype);
    if (filters.plan) result = result.filter((s) => s.plan === filters.plan);
    if (filters.status) result = result.filter((s) => s.status === filters.status);
    if (filters.gender) result = result.filter((s) => s.gender === filters.gender);

    return result;
  }, [rows, searchTerm, filters]);

  // ── Inline End Date edit (hidden while a trial is running) ──
  const [editingEndId, setEditingEndId] = useState(null);
  const [endDateValue, setEndDateValue] = useState('');
  const [savingEnd, setSavingEnd] = useState(false);

  const startEditEnd = (student) => {
    setEditingEndId(student.id);
    setEndDateValue(toDateInput(student.endDate));
  };

  const cancelEditEnd = () => {
    setEditingEndId(null);
    setEndDateValue('');
  };

  const putStudent = (email, body) =>
    fetch(UPDATE_STUDENT_URL(email), {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then((r) => r.json());

  const saveEndDate = (student) => {
    if (!endDateValue) { alert('Please select an end date'); return; }
    setSavingEnd(true);

    const body = { endDate: endDateValue };
    // keep the active enrollment in sync
    if (student.activeEnrollment && Array.isArray(student.enrolledCourses)) {
      body.enrolledCourses = student.enrolledCourses.map((e) =>
        e.enrollmentId === student.activeEnrollment.enrollmentId ? { ...e, endDate: endDateValue } : e
      );
    }

    putStudent(student.email, body)
      .then((data) => {
        if (data.status === 'pass') { cancelEditEnd(); onRefresh && onRefresh(); }
        else alert(data.message || 'Failed to update end date');
      })
      .catch((err) => { console.error(err); alert('Error updating end date'); })
      .finally(() => setSavingEnd(false));
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);

  const resetFilters = () => {
    setFilters(emptyFilters);
    setSearchTerm('');
  };

  // ── Form handlers ──
  const handleAddStudent = () => {
    setPrefill(null);                 // a normal "Add" must start with an empty form
    setStudentFormMode('add');
    setEditingStudent(null);
    setShowStudentForm(true);
  };

  const handleEditStudent = (student) => {
    setPrefill(null);
    setStudentFormMode('edit');
    setEditingStudent(student);
    setShowStudentForm(true);
  };

  const handleStudentSaved = () => {
    setShowStudentForm(false);
    setEditingStudent(null);
    setPrefill(null);
    setTimeout(() => onRefresh && onRefresh(), 400);
  };

  // "Create login" in Payment requests:
  //  - new client            -> Add Student, prefilled with the paid details
  //  - email already exists  -> Edit that student (renewal), prefilled with the new payment
  const handleCreateLoginFromPayment = (data) => {
    const email = (data.email || '').trim().toLowerCase();
    const existing = rows.find((r) => (r.email || '').trim().toLowerCase() === email);

    setPrefill(data);
    setShowPayments(false);
    if (existing) {
      setStudentFormMode('edit');
      setEditingStudent(existing);
    } else {
      setStudentFormMode('add');
      setEditingStudent(null);
    }
    setShowStudentForm(true);
  };

  // ── Delete ──
  const handleDelete = (student) => {
    // re-check at click time (the page may have been open for hours)
    const del = getDeleteState(student, Date.now());
    if (!del.allowed) {
      alert(del.title);
      return;
    }

    if (!window.confirm(`Are you sure you want to delete this student: ${student.name || 'Unknown'}?`)) return;

    fetch(`${API_BASE_URL}/deleteStudent/${student.id || student._id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then((r) => r.json().catch(() => ({})).then((data) => ({ ok: r.ok, data })))
      .then(({ ok, data }) => {
        if (ok && data.status === 'pass') { alert('Student deleted!'); onRefresh && onRefresh(); }
        else alert(data.message || 'Failed to delete student');   // backend rejects after 24h with a message
      })
      .catch((err) => { console.error(err); alert('Error deleting student'); });
  };

  // ── Details view ──
  if (showStudentDetails) {
    return (
      <StudentDetails
        student={selectedStudent} // includes totalPaid, plan, status, trialLeft
        onBack={() => {
          setShowStudentDetails(false);
          setSelectedStudent(null);
        }}
        formatDate={formatDate}
      />
    );
  }

  // manual packages that students actually have (for the plan filter)
  const manualInUse = [...new Set(rows.map((r) => r.plan).filter((v) => manualPlanLabel(v)))];

  return (
    <div className="manage-container">
      <h2>Manage Students</h2>

      <div className="student-management-panel">
        {/* Search & Filter */}
        <div className="search-filter-bar">
          <div className="search-box">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search students by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button className="clear-search" onClick={() => setSearchTerm('')}>×</button>
            )}
          </div>

          <div className="filter-controls">
            <div className="filter-group">
              <label><Filter size={16} /> Course Type</label>
              <select value={filters.coursetype} onChange={(e) => setFilters({ ...filters, coursetype: e.target.value })}>
                <option value="">All Courses</option>
                <option value="academics">Academics</option>
                <option value="professional">Professional</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Plan</label>
              <select value={filters.plan} onChange={(e) => setFilters({ ...filters, plan: e.target.value })}>
                <option value="">All Plans</option>
                <option value="trial">Trial</option>
                {plans.map((p) => (
                  <option key={`${p.category}-${p.value}`} value={p.value}>{p.label}</option>
                ))}
                {manualInUse.length > 0 && (
                  <optgroup label="Manual packages">
                    {manualInUse.map((v) => (
                      <option key={v} value={v}>{manualPlanLabel(v)}</option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
            <div className="filter-group">
              <label>Status</label>
              <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="expiring">Expiring</option>
                <option value="expired">Expired</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Gender</label>
              <select value={filters.gender} onChange={(e) => setFilters({ ...filters, gender: e.target.value })}>
                <option value="">All Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <button className="reset-filters-btn" onClick={resetFilters}>Reset Filters</button>
          </div>
        </div>

        {/* Student list */}
        <div className="student-list-container">
          <div className="list-header">
            <div className="list-header-left">
              <h3>
                Students ({filteredStudents.length})
                <span className="search-summary">
                  {searchTerm && ` matching "${searchTerm}"`}
                  {hasActiveFilters && ' with filters applied'}
                </span>
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button className="add-student-btn" onClick={() => setShowPayments(true)}>
                <Wallet size={18} /> Payment requests
              </button>
              <button className="add-student-btn" onClick={handleAddStudent}>
                <User size={18} /> Add New Student
              </button>
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👨‍🎓</div>
              <h4>No Students Found</h4>
              <p>
                {searchTerm || hasActiveFilters
                  ? 'No students match your search criteria. Try different filters.'
                  : 'No students found in the database.'}
              </p>
              {(searchTerm || hasActiveFilters) && (
                <button onClick={resetFilters} className="reset-filters-btn">Clear Search & Filters</button>
              )}
            </div>
          ) : (
            <div className="student-table-container">
              <table className="student-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Contact</th>
                    <th>Course</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Subscription</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => {
                    const del = getDeleteState(student);
                    return (
                    <tr key={student.id} className="student-row">
                      <td>
                        <div className="student-info">
                          <div className="student-details">
                            <div className="student-name">{student.name}</div>
                            <div className="student-id">ID: {student.id?.substring(0, 8)}...</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="contact-info">
                          <div className="contact-item"><Mail size={14} /><span>{student.email}</span></div>
                          <div className="contact-item"><Phone size={14} /><span>{student.phone || 'Not provided'}</span></div>
                        </div>
                      </td>
                      <td>
                        <div className="course-info">
                          <div className="course-type">{student.coursetype || 'Not set'}</div>
                          <div className="course-name">{student.courseName || 'Not specified'}</div>
                        </div>
                      </td>
                      <td>
                        <span className={`plan-badge plan-${student.plan?.toLowerCase() || 'default'}`}>
                          {student.frozen ? 'Trial' : planLabel(student.plan)}
                        </span>
                        {student.frozen && student.plan && student.plan !== 'trial' && (
                          <div className="student-id">then {planLabel(student.plan)}</div>
                        )}
                      </td>
                      <td>
                        <span className="status-badge" style={{ backgroundColor: getStatusColor(student.status) }}>
                          {student.status}
                          {student.frozen
                            ? <span className="days-count"> ({student.trialLeft})</span>
                            : student.daysRemaining !== null && student.daysRemaining !== undefined && student.daysRemaining <= 7 && (
                                <span className="days-count"> ({student.daysRemaining}d)</span>
                              )}
                        </span>
                      </td>
                      <td>
                        <div className="subscription-info">
                          {student.frozen ? (
                            <>
                              <div className="date-item">
                                <Clock size={12} />
                                <span>Trial ends: {formatDateTime(student.trialEndsAt)}</span>
                              </div>
                              <div className="date-item frozen-note">
                                <Lock size={12} /><span>Subscription frozen</span>
                              </div>
                              {student.plan && student.plan !== 'trial' && (
                                <div className="date-item">
                                  <Calendar size={12} />
                                  <span>Plan: {formatDate(student.startDate)} → {formatDate(student.endDate)}</span>
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              <div className="date-item"><Calendar size={12} /><span>Start: {formatDate(student.startDate)}</span></div>
                              {editingEndId === student.id ? (
                                <div className="date-item end-date-edit">
                                  <Calendar size={12} />
                                  <input
                                    type="date"
                                    value={endDateValue}
                                    onChange={(e) => setEndDateValue(e.target.value)}
                                    disabled={savingEnd}
                                  />
                                  <button className="end-date-save" onClick={() => saveEndDate(student)} disabled={savingEnd} title="Save"><Check size={12} /></button>
                                  <button className="end-date-cancel" onClick={cancelEditEnd} disabled={savingEnd} title="Cancel"><X size={12} /></button>
                                </div>
                              ) : (
                                <div className="date-item">
                                  <Calendar size={12} />
                                  <span>End: {formatDate(student.endDate)}</span>
                                  <button className="end-date-edit-btn" onClick={() => startEditEnd(student)} title="Edit End Date">
                                    <Pencil size={11} />
                                  </button>
                                </div>
                              )}
                            </>
                          )}

                          <div className="date-item paid-item">
                            <Wallet size={12} /><span>Paid: {formatRupees(student.totalPaid)}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="view-btn"
                            onClick={() => { setSelectedStudent(student); setShowStudentDetails(true); }}
                          >
                            <Eye size={16} /> View
                          </button>
                          <button className="edit-btn" onClick={() => handleEditStudent(student)} title="Edit Student">
                            <Edit size={16} /> Edit
                          </button>
                          <button
                            className="deleteE-btn"
                            onClick={() => handleDelete(student)}
                            disabled={!del.allowed}
                            title={del.title}
                            style={del.allowed ? undefined : { opacity: 0.5, cursor: 'not-allowed' }}
                          >
                            {del.allowed ? <Trash2 size={16} /> : <Lock size={16} />} Delete
                          </button>
                        </div>
                        {/* Main Admin sees no note; others see the time left, or "Frozen" */}
                        {del.note && (
                          <div
                            className="student-id"
                            style={{ marginTop: 4, color: del.allowed ? undefined : '#B71C1C' }}
                          >
                            {del.note}
                          </div>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Student form modal */}
      {showStudentForm && (
        <StudentForm
          student={editingStudent}
          onClose={() => { setShowStudentForm(false); setEditingStudent(null); setPrefill(null); }}
          onSave={handleStudentSaved}
          mode={studentFormMode}
          prefill={prefill}
        />
      )}

      {/* Payment requests: create link / QR, see status, invoice, create login */}
      {showPayments && (
        <PaymentRequests
          onClose={() => setShowPayments(false)}
          onCreateLogin={handleCreateLoginFromPayment}
        />
      )}
    </div>
  );
};

export default ManageStudent;