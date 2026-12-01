import React, { useEffect, useState, useCallback } from 'react';
import './Plans.css';
import { API_BASE_URL } from '../../config';
import { Plus, Pencil, Trash2, X, Image as ImageIcon } from 'lucide-react';

const emptyPlan = {
  title: '', imageUrl: '', ribbon: '', highlighted: false, offerText: '',
  price: '', priceUnit: '', featuresText: '', note: '',
  buttonText: 'ENROLL', buttonType: 'enroll', active: true,
};

const MAX_IMAGE_BYTES = 800 * 1024; // keep Mongo docs small

// Shows the exact URL + status when something fails (e.g. 404 = backend route missing)
const api = async (path, method = 'GET', body) => {
  const url = `${API_BASE_URL}${path}`;
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${url} failed with status ${res.status}`);
  return res.json();
};

const Plans = () => {
  const [categories, setCategories] = useState([]);
  const [activeCat, setActiveCat] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [catForm, setCatForm] = useState(null);   // { id?, name, heading, active }
  const [planForm, setPlanForm] = useState(null); // plan fields + featuresText

  /* ───── load ───── */
  const loadCategories = useCallback(async (keepId) => {
    try {
      const list = await api('/plans/categories');
      const arr = Array.isArray(list) ? list : [];
      setCategories(arr);
      setActiveCat((cur) => {
        const want = keepId || cur;
        return arr.find((c) => c.id === want)?.id || arr[0]?.id || null;
      });
      setLoadError('');
    } catch (e) {
      console.error(e);
      setLoadError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPlans = useCallback(async (categoryId) => {
    if (!categoryId) { setPlans([]); return; }
    try {
      const list = await api(`/plans?categoryId=${encodeURIComponent(categoryId)}`);
      setPlans(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error(e);
      alert(e.message);
    }
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);
  useEffect(() => { loadPlans(activeCat); }, [activeCat, loadPlans]);

  /* ───── categories ───── */
  const saveCategory = async () => {
    if (!catForm.name.trim()) { alert('Enter a category name'); return; }
    try {
      const data = await api(
        catForm.id ? `/plans/categories/${catForm.id}` : '/plans/categories',
        catForm.id ? 'PUT' : 'POST',
        { name: catForm.name, heading: catForm.heading, active: catForm.active }
      );
      if (data.status === 'pass') {
        setCatForm(null);
        loadCategories();
      } else {
        alert(data.message || 'Failed to save category');
      }
    } catch (e) {
      alert(e.message);
    }
  };

  const deleteCategory = async (cat) => {
    if (!window.confirm(`Delete "${cat.name}" and ALL its plan cards?`)) return;
    try {
      const data = await api(`/plans/categories/${cat.id}`, 'DELETE');
      if (data.status === 'pass') {
        setActiveCat(null);
        loadCategories();
      } else {
        alert(data.message || 'Failed to delete category');
      }
    } catch (e) {
      alert(e.message);
    }
  };

  /* ───── plans ───── */
  const openEdit = (p) =>
    setPlanForm({ ...emptyPlan, ...p, featuresText: (p.features || []).join('\n') });

  const savePlan = async () => {
    if (!planForm.title.trim()) { alert('Enter a plan title'); return; }
    const { featuresText, ...rest } = planForm;
    const payload = {
      ...rest,
      categoryId: activeCat,
      features: featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    try {
      const data = await api(
        planForm.id ? `/plans/${planForm.id}` : '/plans',
        planForm.id ? 'PUT' : 'POST',
        payload
      );
      if (data.status === 'pass') {
        setPlanForm(null);
        loadPlans(activeCat);
      } else {
        alert(data.message || 'Failed to save plan');
      }
    } catch (e) {
      alert(e.message);
    }
  };

  const deletePlan = async (p) => {
    if (!window.confirm(`Delete plan "${p.title}"?`)) return;
    try {
      const data = await api(`/plans/${p.id}`, 'DELETE');
      if (data.status === 'pass') loadPlans(activeCat);
      else alert(data.message || 'Failed to delete plan');
    } catch (e) {
      alert(e.message);
    }
  };

  const pickImage = (file) => {
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) { alert('Image must be under 800 KB'); return; }
    const reader = new FileReader();
    reader.onload = () => setPlanForm((f) => ({ ...f, imageUrl: reader.result }));
    reader.readAsDataURL(file);
  };

  /* ───── render ───── */
  if (loading) return <div className="manage-container">Loading...</div>;

  const current = categories.find((c) => c.id === activeCat);

  return (
    <div className="manage-container plans-admin">
      <h2>Choose Your Learning Plan</h2>

      {loadError && (
        <div className="pl-error">
          Could not load plans: {loadError}
          <br />
          Check that the backend is running with PlanController, and that VITE_API_BASE_URL is correct.
          <button className="pl-btn ghost" onClick={() => loadCategories()}>Retry</button>
        </div>
      )}

      {/* Category tabs (NEET / JEE / Tutor / ...) */}
      <div className="pl-tabs">
        {categories.map((c) => (
          <button
            key={c.id}
            className={`pl-tab ${c.id === activeCat ? 'active' : ''} ${c.active ? '' : 'off'}`}
            onClick={() => setActiveCat(c.id)}
          >
            {c.name}
          </button>
        ))}
        <button className="pl-tab add" onClick={() => setCatForm({ name: '', heading: '', active: true })}>
          <Plus size={14} /> Add Plan Type
        </button>
      </div>

      {!current ? (
        <div className="pl-empty">No plan types yet. Click “Add Plan Type” to create one (e.g. NEET).</div>
      ) : (
        <>
          <div className="pl-cat-bar">
            <div>
              <div className="pl-cat-heading">{current.heading || `${current.name} plans`}</div>
              {!current.active && <span className="pl-hidden">Hidden on website</span>}
            </div>
            <div className="pl-cat-actions">
              <button className="pl-btn ghost" onClick={() => setCatForm({ ...current })}><Pencil size={13} /> Edit type</button>
              <button className="pl-btn danger" onClick={() => deleteCategory(current)}><Trash2 size={13} /> Delete type</button>
              <button className="pl-btn primary" onClick={() => setPlanForm({ ...emptyPlan })}><Plus size={13} /> Add Plan Card</button>
            </div>
          </div>

          {plans.length === 0 ? (
            <div className="pl-empty">No cards under {current.name}. Click “Add Plan Card”.</div>
          ) : (
            <div className="pl-grid">
              {plans.map((p) => (
                <div key={p.id} className={`pl-card ${p.highlighted ? 'hl' : ''} ${p.active ? '' : 'off'}`}>
                  {p.ribbon && <span className="pl-ribbon">{p.ribbon}</span>}
                  {p.imageUrl && <img className="pl-img" src={p.imageUrl} alt={p.title} />}
                  <h4>{p.title}</h4>
                  {p.offerText && <div className="pl-offer">{p.offerText}</div>}
                  <div className="pl-price">{p.price}</div>
                  <div className="pl-unit">{p.priceUnit}</div>
                  <ul>
                    {(p.features || []).map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                  {p.note && <div className="pl-note">{p.note}</div>}
                  <div className="pl-cta">{p.buttonText}</div>
                  <div className="pl-card-actions">
                    <button className="pl-btn ghost" onClick={() => openEdit(p)}><Pencil size={13} /> Edit</button>
                    <button className="pl-btn danger" onClick={() => deletePlan(p)}><Trash2 size={13} /> Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Category modal */}
      {catForm && (
        <div className="pl-modal-bg" onClick={() => setCatForm(null)}>
          <div className="pl-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="pl-modal-head">
              <h3>{catForm.id ? 'Edit plan type' : 'Add plan type'}</h3>
              <button onClick={() => setCatForm(null)}><X size={16} /></button>
            </div>
            <label>Tab name
              <input value={catForm.name} placeholder="NEET" onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} />
            </label>
            <label>Heading shown under the tabs
              <input value={catForm.heading || ''} placeholder="NEET SUCCESS PLANS 🎯" onChange={(e) => setCatForm({ ...catForm, heading: e.target.value })} />
            </label>
            <label className="check">
              <input type="checkbox" checked={catForm.active} onChange={(e) => setCatForm({ ...catForm, active: e.target.checked })} />
              Show on website
            </label>
            <div className="pl-modal-foot">
              <button className="pl-btn ghost" onClick={() => setCatForm(null)}>Cancel</button>
              <button className="pl-btn primary" onClick={saveCategory}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Plan modal */}
      {planForm && (
        <div className="pl-modal-bg" onClick={() => setPlanForm(null)}>
          <div className="pl-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pl-modal-head">
              <h3>{planForm.id ? 'Edit plan card' : `Add plan card to ${current?.name}`}</h3>
              <button onClick={() => setPlanForm(null)}><X size={16} /></button>
            </div>

            <div className="pl-form-grid">
              <label>Title
                <input value={planForm.title} placeholder="NEET 2027 🚀" onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })} />
              </label>
              <label>Top ribbon (optional)
                <input value={planForm.ribbon || ''} placeholder="RECOMMENDED" onChange={(e) => setPlanForm({ ...planForm, ribbon: e.target.value })} />
              </label>
              <label>Offer line
                <input value={planForm.offerText || ''} placeholder="FOR NEET 2027 ASPIRANTS" onChange={(e) => setPlanForm({ ...planForm, offerText: e.target.value })} />
              </label>
              <label>Price
                <input value={planForm.price || ''} placeholder="₹24,999" onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })} />
              </label>
              <label className="span2">Price note
                <input value={planForm.priceUnit || ''} placeholder="/ valid until NEET 2027 exam" onChange={(e) => setPlanForm({ ...planForm, priceUnit: e.target.value })} />
              </label>
              <label className="span2">Features (one per line)
                <textarea rows={7} value={planForm.featuresText} onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })} />
              </label>
              <label className="span2">Bottom note (optional)
                <input value={planForm.note || ''} placeholder="Recommended for students currently in Class 12th" onChange={(e) => setPlanForm({ ...planForm, note: e.target.value })} />
              </label>
              <label>Button text
                <input value={planForm.buttonText || ''} onChange={(e) => setPlanForm({ ...planForm, buttonText: e.target.value })} />
              </label>
              <label>Button action
                <select value={planForm.buttonType} onChange={(e) => setPlanForm({ ...planForm, buttonType: e.target.value })}>
                  <option value="enroll">Enroll (payment)</option>
                  <option value="enquiry">Enquiry</option>
                </select>
              </label>

              <div className="span2 pl-image-field">
                <span>Card image (optional)</span>
                <div className="pl-image-row">
                  {planForm.imageUrl
                    ? <img src={planForm.imageUrl} alt="preview" />
                    : <div className="pl-image-ph"><ImageIcon size={20} /></div>}
                  <div className="pl-image-ctl">
                    <input type="file" accept="image/*" onChange={(e) => pickImage(e.target.files[0])} />
                    <input
                      value={planForm.imageUrl?.startsWith('data:') ? '' : planForm.imageUrl || ''}
                      placeholder="or paste image URL"
                      onChange={(e) => setPlanForm({ ...planForm, imageUrl: e.target.value })}
                    />
                    {planForm.imageUrl && (
                      <button className="pl-link" onClick={() => setPlanForm({ ...planForm, imageUrl: '' })}>Remove image</button>
                    )}
                  </div>
                </div>
              </div>

              <label className="check">
                <input type="checkbox" checked={planForm.highlighted} onChange={(e) => setPlanForm({ ...planForm, highlighted: e.target.checked })} />
                Highlight card (featured style)
              </label>
              <label className="check">
                <input type="checkbox" checked={planForm.active} onChange={(e) => setPlanForm({ ...planForm, active: e.target.checked })} />
                Show on website
              </label>
            </div>

            <div className="pl-modal-foot">
              <button className="pl-btn ghost" onClick={() => setPlanForm(null)}>Cancel</button>
              <button className="pl-btn primary" onClick={savePlan}>Save plan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Plans;