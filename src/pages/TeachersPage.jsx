import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const emptyForm = { name: '', email: '', department: '' };

const TeachersPage = () => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchTeachers(); }, []);
  const fetchTeachers = async () => {
    setLoading(true);
    try { const res = await api.get('/teachers'); setTeachers(res.data); }
    catch (err) { console.error(err); }
    setLoading(false);
  };

  const openAdd = () => { setForm(emptyForm); setEditId(null); setError(''); setShowModal(true); };
  const openEdit = (t) => { setForm({ name: t.name, email: t.email || '', department: t.department || '' }); setEditId(t.id); setError(''); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editId) { await api.put(`/teachers/${editId}`, form); setSuccess('Teacher updated!'); }
      else { await api.post('/teachers', form); setSuccess('Teacher added!'); }
      setShowModal(false); fetchTeachers(); setTimeout(() => setSuccess(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Error saving.'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this teacher?')) return;
    try { await api.delete(`/teachers/${id}`); setSuccess('Teacher deleted.'); fetchTeachers(); setTimeout(() => setSuccess(''), 3000); }
    catch (err) { alert(err.response?.data?.message || 'Error deleting.'); }
  };

  const filtered = teachers.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    (t.department || '').toLowerCase().includes(search.toLowerCase())
  );

  const getInitials = (name) => name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const avatarColors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Teachers</h1>
          <p className="page-subtitle">Manage instructors and faculty</p>
        </div>
        {user?.role === 'admin' && (
          <button id="add-teacher-btn" className="btn-primary" onClick={openAdd}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add Teacher
          </button>
        )}
      </div>
      {success && <div className="alert alert-success"><span>✓</span> {success}</div>}
      <div className="toolbar">
        <div className="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input type="text" placeholder="Search teachers..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="results-count">{filtered.length} teachers</span>
      </div>
      {loading ? (
        <div className="loading-state">Loading teachers...</div>
      ) : (
        <div className="cards-grid">
          {filtered.map((t, i) => (
            <div key={t.id} className="teacher-card">
              <div className="teacher-avatar" style={{ backgroundColor: avatarColors[i % avatarColors.length] }}>
                {getInitials(t.name)}
              </div>
              <div className="teacher-info">
                <div className="teacher-name">{t.name}</div>
                <div className="teacher-dept">{t.department || 'No department'}</div>
                <div className="teacher-email">{t.email || 'No email'}</div>
              </div>
              {user?.role === 'admin' && (
                <div className="teacher-actions">
                  <button className="btn-edit" onClick={() => openEdit(t)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                  <button className="btn-delete" onClick={() => handleDelete(t.id)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3,6 5,6 21,6"/><path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a1,1,0,0,1,1-1h4a1,1,0,0,1,1,1v2"/>
                    </svg>
                  </button>
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="empty-state" style={{ gridColumn: '1/-1' }}>
              <p>No teachers found.</p>
            </div>
          )}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editId ? 'Edit Teacher' : 'Add New Teacher'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              {error && <div className="alert alert-error"><span>⚠</span> {error}</div>}
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" placeholder="e.g. Dr. Juan Santos" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" placeholder="e.g. jsantos@school.edu" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Department</label>
                <input type="text" placeholder="e.g. Computer Science" value={form.department} onChange={e => setForm({...form, department: e.target.value})} />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editId ? 'Update' : 'Add'} Teacher</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeachersPage;
