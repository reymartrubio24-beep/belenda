import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const emptyForm = { room_name: '', capacity: 40, location: '' };

const RoomsPage = () => {
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchRooms(); }, []);
  const fetchRooms = async () => {
    setLoading(true);
    try { const res = await api.get('/rooms'); setRooms(res.data); }
    catch (err) { console.error(err); }
    setLoading(false);
  };

  const openAdd = () => { setForm(emptyForm); setEditId(null); setError(''); setShowModal(true); };
  const openEdit = (r) => { setForm({ room_name: r.room_name, capacity: r.capacity, location: r.location || '' }); setEditId(r.id); setError(''); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editId) { await api.put(`/rooms/${editId}`, form); setSuccess('Room updated!'); }
      else { await api.post('/rooms', form); setSuccess('Room added!'); }
      setShowModal(false); fetchRooms(); setTimeout(() => setSuccess(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Error saving.'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this room?')) return;
    try { await api.delete(`/rooms/${id}`); setSuccess('Room deleted.'); fetchRooms(); setTimeout(() => setSuccess(''), 3000); }
    catch (err) { alert(err.response?.data?.message || 'Error deleting.'); }
  };

  const filtered = rooms.filter(r =>
    r.room_name.toLowerCase().includes(search.toLowerCase()) ||
    (r.location || '').toLowerCase().includes(search.toLowerCase())
  );

  const getCapacityColor = (cap) => {
    if (cap >= 80) return '#10b981';
    if (cap >= 40) return '#6366f1';
    return '#f59e0b';
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Rooms</h1>
          <p className="page-subtitle">Manage classrooms and facilities</p>
        </div>
        {user?.role === 'admin' && (
          <button id="add-room-btn" className="btn-primary" onClick={openAdd}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add Room
          </button>
        )}
      </div>
      {success && <div className="alert alert-success"><span>✓</span> {success}</div>}
      <div className="toolbar">
        <div className="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input type="text" placeholder="Search rooms..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="results-count">{filtered.length} rooms</span>
      </div>
      {loading ? (
        <div className="loading-state">Loading rooms...</div>
      ) : (
        <div className="cards-grid">
          {filtered.map((r) => (
            <div key={r.id} className="room-card">
              <div className="room-card-icon" style={{ backgroundColor: `${getCapacityColor(r.capacity)}22`, color: getCapacityColor(r.capacity) }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9,22 9,12 15,12 15,22"/>
                </svg>
              </div>
              <div className="room-info">
                <div className="room-name">{r.room_name}</div>
                <div className="room-location">📍 {r.location || 'No location'}</div>
                <div className="room-capacity">
                  <span style={{ color: getCapacityColor(r.capacity), fontWeight: 600 }}>👥 {r.capacity}</span>
                  <span> capacity</span>
                </div>
              </div>
              {user?.role === 'admin' && (
                <div className="teacher-actions">
                  <button className="btn-edit" onClick={() => openEdit(r)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                  <button className="btn-delete" onClick={() => handleDelete(r.id)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3,6 5,6 21,6"/><path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a1,1,0,0,1,1-1h4a1,1,0,0,1,1,1v2"/>
                    </svg>
                  </button>
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && <div className="empty-state" style={{ gridColumn: '1/-1' }}><p>No rooms found.</p></div>}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editId ? 'Edit Room' : 'Add New Room'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              {error && <div className="alert alert-error"><span>⚠</span> {error}</div>}
              <div className="form-group">
                <label>Room Name</label>
                <input type="text" placeholder="e.g. Room 101" value={form.room_name} onChange={e => setForm({...form, room_name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Capacity</label>
                <input type="number" min="1" value={form.capacity} onChange={e => setForm({...form, capacity: parseInt(e.target.value)})} required />
              </div>
              <div className="form-group">
                <label>Location / Building</label>
                <input type="text" placeholder="e.g. Building A" value={form.location} onChange={e => setForm({...form, location: e.target.value})} />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editId ? 'Update' : 'Add'} Room</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomsPage;
