// PaymentRequests.jsx  (put it next to StudentForm.jsx)
// npm i qrcode.react
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { X, Plus, Copy, MessageCircle, Mail, RefreshCw, FileText, Download, Ban, UserPlus, Search, Send, Repeat } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { API_BASE_URL } from '../../config';
import './StudentForm.css';
import './PaymentRequests.css';

const PERIODS = [
    { label: 'Monthly', months: 1 },
    { label: 'Quarterly', months: 3 },
    { label: 'Half Yearly', months: 6 },
    { label: 'Yearly', months: 12 }
];

const EMPTY = { customerName: '', email: '', mobile: '', planName: '', months: 1, amount: '', planTotal: '' };

const inr = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const norm = (v) => String(v || '').trim().toLowerCase();

const rupees = (paise) =>
    (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const when = (iso) =>
    iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const waNumber = (m) => {
    const d = String(m || '').replace(/\D/g, '');
    return d.length === 10 ? `91${d}` : d;
};

const api = async (path, opts = {}) => {
    const res = await fetch(`${API_BASE_URL}/payment-requests${path}`, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        ...opts
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Request failed (HTTP ${res.status})`);
    return data;
};

const PaymentRequests = ({ onClose, onCreateLogin }) => {
    const [list, setList] = useState([]);
    const [form, setForm] = useState(EMPTY);
    const [creating, setCreating] = useState(false);
    const [active, setActive] = useState(null);      // request whose link / QR is open
    const [search, setSearch] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const errRef = useRef(null);
    const formRef = useRef(null);
    const amountRef = useRef(null);

    // bring a new error into view (the window may be scrolled down)
    useEffect(() => {
        if (error && errRef.current) errRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [error]);

    const flash = (msg) => {
        setNotice(msg);
        setTimeout(() => setNotice(''), 2500);
    };

    const load = useCallback(async () => {
        try {
            setList(await api(''));
        } catch (e) {
            setError(e.message);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    // while something is unpaid, check every 15 s so "Paid" appears without a reload
    useEffect(() => {
        if (!list.some(r => r.status === 'CREATED')) return undefined;
        const t = setInterval(load, 15000);
        return () => clearInterval(t);
    }, [list, load]);

    const act = async (fn, okMsg) => {
        setError('');
        try {
            await fn();
            if (okMsg) flash(okMsg);
            await load();
        } catch (e) {
            setError(e.message);
        }
    };

    const periodLabel = (months) => {
        const hit = PERIODS.find(p => p.months === Number(months));
        return hit ? hit.label : `${months} ${Number(months) === 1 ? 'month' : 'months'}`;
    };

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        const months = Math.floor(Number(form.months));
        if (!(months >= 1 && months <= 60)) { setError('Months must be between 1 and 60'); return; }
        if (planTotalNum && planTotalNum < paidSoFar + thisAmount) {
            setError('Total plan amount cannot be less than the amount already paid plus this payment');
            return;
        }
        setCreating(true);
        try {
            const rec = await api('/create', {
                method: 'POST',
                body: JSON.stringify({
                    customerName: form.customerName,
                    email: form.email,
                    mobile: form.mobile,
                    planName: form.planName,
                    period: periodLabel(months),
                    months,
                    amount: Number(form.amount),
                    planTotal: form.planTotal ? Number(form.planTotal) : null
                })
            });
            setActive(rec);
            setForm(EMPTY);
            await load();
        } catch (err) {
            setError(err.message);
        } finally {
            setCreating(false);
        }
    };

    const copy = async (text, msg) => {
        try {
            await navigator.clipboard.writeText(text);
            flash(msg);
        } catch {
            setError('Could not copy. Select the text and copy it manually.');
        }
    };

    const downloadQr = () => {
        const canvas = document.getElementById('pr-qr');
        if (!canvas) return;
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `payment-qr-${active.customerName.replace(/\s+/g, '-')}.png`;
        a.click();
    };

    const waText = (r) =>
        `Hi ${r.customerName}, please complete your payment of Rs. ${rupees(r.amountPaise)} for ${r.planName} (${r.period})${r.planTotalPaise > r.amountPaise ? ` (total plan Rs. ${rupees(r.planTotalPaise)})` : ''} using this secure link: ${r.shortUrl}`;

    const openInvoice = (r) => window.open(`${API_BASE_URL}/payment-requests/${r.id}/invoice`, '_blank');

    const createLogin = (r) =>
        onCreateLogin({
            name: r.customerName,
            email: r.email,
            mobile: r.mobile,
            months: r.months || 1,
            planName: r.planName,
            amount: r.amountPaise / 100,
            paymentId: r.paymentId,
            invoiceNo: r.invoiceNo,
            paymentMethod: 'Razorpay',
            paidDate: new Date(r.paidAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })   // YYYY-MM-DD
        });

    // "Pay again": copy the client's details into the form, so only the amount has to be typed
    const payAgain = (r) => {
        setForm({
            customerName: r.customerName,
            email: r.email,
            mobile: r.mobile || '',
            planName: r.planName,
            months: r.months || 1,
            amount: '',
            planTotal: r.planTotalPaise > 0 ? String(r.planTotalPaise / 100) : ''
        });
        setActive(null);
        setError('');
        flash(`Details filled for ${r.customerName}. Enter the amount and create the link.`);
        if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => amountRef.current && amountRef.current.focus({ preventScroll: true }), 450);
    };

    // earlier PAID payments of the same client for the same plan -> balance due preview
    const previous = useMemo(
        () => list.filter(r => r.status === 'PAID' && norm(r.email) === norm(form.email) && norm(r.planName) === norm(form.planName)),
        [list, form.email, form.planName]
    );
    const paidSoFar = previous.reduce((n, r) => n + (r.amountPaise || 0), 0) / 100;
    const thisAmount = Number(form.amount) || 0;
    const planTotalNum = Number(form.planTotal) || 0;
    const dueAfter = planTotalNum ? planTotalNum - paidSoFar - thisAmount : null;

    // next instalment of the same plan: reuse the total plan amount that was entered before
    useEffect(() => {
        if (form.planTotal !== '' || previous.length === 0) return;
        const last = previous.find(r => r.planTotalPaise > 0);        // list is newest first
        if (last) setForm(f => (f.planTotal === '' ? { ...f, planTotal: String(last.planTotalPaise / 100) } : f));
    }, [previous, form.planTotal]);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return list;
        return list.filter(r =>
            [r.customerName, r.email, r.mobile, r.paymentId, r.invoiceNo, r.planName]
                .some(v => String(v || '').toLowerCase().includes(q)));
    }, [list, search]);

    return (
        <div className="sf-modal">
            <div className="sf-overlay" onClick={onClose}></div>
            <div className="sf-container" style={{ maxWidth: 1100 }}>
                <div className="sf-header">
                    <h2>Payment requests</h2>
                    <button className="sf-close-btn" onClick={onClose}><X size={20} /></button>
                </div>

                <div className="sf-form">
                    {error && <div className="sf-error" ref={errRef}>{error}</div>}
                    {notice && <div className="pr-notice">{notice}</div>}

                    {/* ── New request ─────────────────────────────── */}
                    <form className="sf-section" onSubmit={submit} ref={formRef} style={{ scrollMarginTop: 110 }}>
                        <h3><Plus size={18} /> New payment request</h3>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Client name *</label>
                                <input required value={form.customerName}
                                    onChange={e => setForm({ ...form, customerName: e.target.value })} />
                            </div>
                            <div className="sf-field">
                                <label>Plan name *</label>
                                <input required value={form.planName} placeholder="e.g. NEET 2027"
                                    onChange={e => setForm({ ...form, planName: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Email *</label>
                                <input type="email" required value={form.email}
                                    onChange={e => setForm({ ...form, email: e.target.value })} />
                            </div>
                            <div className="sf-field">
                                <label>Mobile *</label>
                                <input type="tel" required value={form.mobile} placeholder="10-digit number"
                                    onChange={e => setForm({ ...form, mobile: e.target.value })} />
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Package</label>
                                <div className="pr-chips">
                                    {PERIODS.map(p => (
                                        <button key={p.months} type="button"
                                            className={`pr-chip ${Number(form.months) === p.months ? 'on' : ''}`}
                                            onClick={() => setForm({ ...form, months: p.months })}>
                                            {p.label}
                                        </button>
                                    ))}
                                </div>
                                <input type="number" min="1" max="60" step="1" value={form.months}
                                    placeholder="or type the number of months"
                                    onChange={e => setForm({ ...form, months: e.target.value })} />
                            </div>
                            <div className="sf-field">
                                <label>Amount to collect (₹, GST included) *</label>
                                <input type="number" min="1" step="0.01" required value={form.amount} ref={amountRef}
                                    placeholder="e.g. 5000"
                                    onChange={e => setForm({ ...form, amount: e.target.value })} />
                                <small>Any amount you agreed with the client.</small>
                            </div>
                        </div>

                        <div className="sf-row">
                            <div className="sf-field">
                                <label>Total plan amount (₹, GST included)</label>
                                <input type="number" min="1" step="0.01" value={form.planTotal}
                                    placeholder="e.g. 25000"
                                    onChange={e => setForm({ ...form, planTotal: e.target.value })} />
                                <small>The full price of the plan. Leave empty if this payment is the full amount.</small>
                            </div>
                            <div className="sf-field">
                                <label>Balance after this payment</label>
                                <div className="pr-due">
                                    {planTotalNum
                                        ? (dueAfter < 0
                                            ? <span className="pr-due-bad">Total plan is less than paid + this payment</span>
                                            : <>₹{inr(dueAfter)} due</>)
                                        : 'Enter the total plan amount'}
                                </div>
                                <small>
                                    {paidSoFar > 0
                                        ? `Already paid for this plan: ₹${inr(paidSoFar)}`
                                        : 'No earlier payment found for this client and plan.'}
                                </small>
                            </div>
                        </div>

                        <div className="pr-actions">
                            <button type="submit" className="sf-save-btn" disabled={creating}>
                                {creating ? 'Creating…' : 'Create payment link'}
                            </button>
                        </div>
                    </form>

                    {/* ── Link / QR for the selected request ──────── */}
                    {active && active.status === 'CREATED' && (
                        <div className="sf-section">
                            <h3>
                                Share with {active.customerName} — ₹{rupees(active.amountPaise)}
                                <button type="button" className="pr-mini pr-push" onClick={() => setActive(null)}>Close</button>
                            </h3>

                            <div className="pr-share">
                                <div className="pr-share-main">
                                    <div className="pr-link-row">
                                        <input readOnly value={active.shortUrl} onFocus={e => e.target.select()} />
                                        <button type="button" className="pr-mini" onClick={() => copy(active.shortUrl, 'Link copied')}>
                                            <Copy size={14} /> Copy
                                        </button>
                                    </div>
                                    <div className="pr-actions pr-left">
                                        <a className="pr-mini" target="_blank" rel="noreferrer"
                                            href={`https://wa.me/${waNumber(active.mobile)}?text=${encodeURIComponent(waText(active))}`}>
                                            <MessageCircle size={14} /> WhatsApp
                                        </a>
                                        <button type="button" className="pr-mini"
                                            onClick={() => act(() => api(`/${active.id}/send-link`, { method: 'POST' }), `Link emailed to ${active.email}`)}>
                                            <Mail size={14} /> Email link
                                        </button>
                                        <button type="button" className="pr-mini" onClick={downloadQr}>
                                            <Download size={14} /> Download QR
                                        </button>
                                    </div>
                                    <small>
                                        The status changes to Paid by itself once Razorpay confirms the payment,
                                        and the invoice is emailed to the client automatically.
                                    </small>
                                </div>
                                <div className="pr-qr">
                                    <QRCodeCanvas id="pr-qr" value={active.shortUrl} size={190} />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── All requests ────────────────────────────── */}
                    <div className="sf-section">
                        <h3>
                            All requests
                            <span className="pr-search pr-push">
                                <Search size={14} />
                                <input value={search} placeholder="Payment ID, name, email, invoice"
                                    onChange={e => setSearch(e.target.value)} />
                            </span>
                        </h3>

                        <div className="pr-table-wrap">
                            <table className="pr-table">
                                <thead>
                                    <tr>
                                        <th>Created</th>
                                        <th>Client</th>
                                        <th>Plan</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                        <th>Payment ID</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.length === 0 && (
                                        <tr><td colSpan="7" className="pr-empty">
                                            {list.length === 0 ? 'No payment requests yet. Create one above.' : 'Nothing matches your search.'}
                                        </td></tr>
                                    )}
                                    {rows.map(r => (
                                        <tr key={r.id}>
                                            <td>{when(r.createdAt)}</td>
                                            <td>
                                                <strong>{r.customerName}</strong><br />
                                                <small>{r.email}</small>
                                            </td>
                                            <td>{r.planName}<br /><small>{r.period}</small></td>
                                            <td>₹{rupees(r.amountPaise)}{r.planTotalPaise > r.amountPaise && <><br /><small>of ₹{rupees(r.planTotalPaise)} plan</small></>}</td>
                                            <td>
                                                <span className={`pr-badge ${r.status.toLowerCase()}`}>{r.status}</span>
                                                {r.status === 'PAID' && (
                                                    <><br /><small title={r.emailError || ''}>
                                                        {r.emailSent ? 'Invoice mailed' : 'Mail failed — resend'}
                                                    </small></>
                                                )}
                                            </td>
                                            <td>
                                                {r.paymentId
                                                    ? <button type="button" className="pr-id" onClick={() => copy(r.paymentId, 'Payment ID copied')}>{r.paymentId}</button>
                                                    : '—'}
                                                {r.invoiceNo && <><br /><small>{r.invoiceNo}</small></>}
                                            </td>
                                            <td>
                                                <div className="pr-row-actions">
                                                    {r.status !== 'CREATED' && (
                                                        <button type="button" className="pr-mini" onClick={() => payAgain(r)} title="Fill the form with this client's details for the next payment">
                                                            <Repeat size={13} /> Pay again
                                                        </button>
                                                    )}
                                                    {r.status === 'CREATED' && (
                                                        <>
                                                            <button type="button" className="pr-mini" onClick={() => setActive(r)}><Send size={13} /> Share</button>
                                                            <button type="button" className="pr-mini" onClick={() => act(() => api(`/${r.id}/sync`, { method: 'POST' }), 'Status refreshed')}><RefreshCw size={13} /> Refresh</button>
                                                            <button type="button" className="pr-mini" onClick={() => { if (window.confirm('Cancel this payment link?')) act(() => api(`/${r.id}/cancel`, { method: 'POST' }), 'Link cancelled'); }}><Ban size={13} /> Cancel</button>
                                                        </>
                                                    )}
                                                    {r.status === 'PAID' && (
                                                        <>
                                                            <button type="button" className="pr-mini" onClick={() => openInvoice(r)}><FileText size={13} /> Invoice</button>
                                                            <button type="button" className="pr-mini" onClick={() => act(() => api(`/${r.id}/resend`, { method: 'POST' }), 'Invoice sent again')}><Mail size={13} /> Resend</button>
                                                            <button type="button" className="pr-mini primary" onClick={() => createLogin(r)}><UserPlus size={13} /> Create login</button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PaymentRequests;