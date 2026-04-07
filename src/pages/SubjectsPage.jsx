import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const emptyForm = { subject_code: '', subject_name: '', units: 3 };

const SubjectsPage = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchSubjects(); }, []);

  const fetchSubjects = async () => {
    setLoading(true);
    try { const res = await api.get('/subjects'); setSubjects(res.data); }
    catch (err) { console.error(err); }
    setLoading(false);
  };

  const openAdd = () => { setForm(emptyForm); setEditId(null); setError(''); setShowModal(true); };
  const openEdit = (s) => { setForm({ subject_code: s.subject_code, subject_name: s.subject_name, units: s.units }); setEditId(s.id); setError(''); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editId) { await api.put(`/subjects/${editId}`, form); setSuccess('Subject updated!'); }
      else { await api.post('/subjects', form); setSuccess('Subject created!'); }
      setShowModal(false); fetchSubjects(); setTimeout(() => setSuccess(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Error saving subject.'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this subject?')) return;
    try { await api.delete(`/subjects/${id}`); setSuccess('Subject deleted.'); fetchSubjects(); setTimeout(() => setSuccess(''), 3000); }
    catch (err) { alert(err.response?.data?.message || 'Error deleting.'); }
  };

  const filtered = subjects.filter(s =>
    s.subject_name.toLowerCase().includes(search.toLowerCase()) ||
    s.subject_code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Subjects</h1>
          <p className="page-subtitle">Manage subjects and courses</p>
        </div>
        {user?.role === 'admin' && (
          <button id="add-subject-btn" className="btn-primary" onClick={openAdd}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add Subject
          </button>
        )}
      </div>
      {success && <div className="alert alert-success"><span>✓</span> {success}</div>}
      <div className="toolbar">
        <div className="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input type="text" placeholder="Search subjects..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="results-count">{filtered.length} subjects</span>
      </div>
      {loading ? (
        <div className="loading-state">Loading subjects...</div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Subject Code</th>
                <th>Subject Name</th>
                <th>Units</th>
                {user?.role === 'admin' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, i) => (
                <tr key={s.id}>
                  <td className="row-num">{i + 1}</td>
                  <td><span className="subject-code">{s.subject_code}</span></td>
                  <td className="font-medium">{s.subject_name}</td>
                  <td><span className="units-badge">{s.units} unit{s.units > 1 ? 's' : ''}</span></td>
                  {user?.role === 'admin' && (
                    <td>
                      <div className="action-btns">
                        <button className="btn-edit" onClick={() => openEdit(s)}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                        <button className="btn-delete" onClick={() => handleDelete(s.id)}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3,6 5,6 21,6"/><path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a1,1,0,0,1,1-1h4a1,1,0,0,1,1,1v2"/>
                          </svg>
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editId ? 'Edit Subject' : 'Add New Subject'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              {error && <div className="alert alert-error"><span>⚠</span> {error}</div>}
              <div className="form-group">
                <label>Subject Code</label>
                <input type="text" placeholder="e.g. CS101" value={form.subject_code} onChange={e => setForm({...form, subject_code: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Subject Name</label>
                <input type="text" placeholder="e.g. Introduction to Programming" value={form.subject_name} onChange={e => setForm({...form, subject_name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Units</label>
                <input type="number" min="1" max="6" value={form.units} onChange={e => setForm({...form, units: parseInt(e.target.value)})} required />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editId ? 'Update' : 'Create'} Subject</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubjectsPage;
