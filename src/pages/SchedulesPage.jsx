import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const DAYS = ['MWF', 'TTHS', 'Sunday'];
const DAY_LABELS = {
  MWF: 'MWF (Mon, Wed, Fri)',
  TTHS: 'TTHS (Tue, Thu, Sat)',
  Sunday: 'Sunday',
};

const emptyForm = {
  subject_id: '', teacher_id: '', room_id: '', section: '',
  day_of_week: 'MWF', time_start: '07:00', time_end: '08:00',
};

const SchedulesPage = () => {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [filterDay, setFilterDay] = useState('All');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [s, sub, t, r] = await Promise.all([
        api.get('/schedules'),
        api.get('/subjects'),
        api.get('/teachers'),
        api.get('/rooms'),
      ]);
      setSchedules(s.data);
      setSubjects(sub.data);
      setTeachers(t.data);
      setRooms(r.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const openAdd = () => { setForm(emptyForm); setEditId(null); setError(''); setShowModal(true); };
  const openEdit = (s) => {
    setForm({
      subject_id: s.subject_id, teacher_id: s.teacher_id, room_id: s.room_id,
      section: s.section, day_of_week: s.day_of_week,
      time_start: s.time_start?.slice(0, 5), time_end: s.time_end?.slice(0, 5),
    });
    setEditId(s.id);
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editId) {
        await api.put(`/schedules/${editId}`, form);
        setSuccess('Schedule updated successfully!');
      } else {
        await api.post('/schedules', form);
        setSuccess('Schedule created successfully!');
      }
      setShowModal(false);
      fetchAll();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save schedule.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this schedule?')) return;
    try {
      await api.delete(`/schedules/${id}`);
      setSuccess('Schedule deleted.');
      fetchAll();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting.');
    }
  };

  const formatTime = (t) => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayH = hour % 12 === 0 ? 12 : hour % 12;
    return `${displayH}:${m} ${ampm}`;
  };

  const filtered = schedules.filter(s => {
    const matchDay = filterDay === 'All' || s.day_of_week === filterDay;
    const matchSearch = !searchText ||
      s.subject_name?.toLowerCase().includes(searchText.toLowerCase()) ||
      s.teacher_name?.toLowerCase().includes(searchText.toLowerCase()) ||
      s.section?.toLowerCase().includes(searchText.toLowerCase()) ||
      s.room_name?.toLowerCase().includes(searchText.toLowerCase());
    return matchDay && matchSearch;
  });

  const dayColors = {
    MWF: '#6366f1',
    TTHS: '#f59e0b',
    Sunday: '#ef4444',
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Class Schedules</h1>
          <p className="page-subtitle">Manage and view all class schedules</p>
        </div>
        <button id="add-schedule-btn" className="btn-primary" onClick={openAdd}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Schedule
        </button>
      </div>

      {success && <div className="alert alert-success"><span>✓</span> {success}</div>}

      <div className="toolbar">
        <div className="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            placeholder="Search schedules..."
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
          />
        </div>
        <div className="day-filters">
          {['All', ...DAYS].map(d => (
            <button
              key={d}
              className={`day-filter-btn ${filterDay === d ? 'active' : ''}`}
              onClick={() => setFilterDay(d)}
              style={filterDay === d && d !== 'All' ? { backgroundColor: dayColors[d], color: '#fff' } : {}}
            >
              {d === 'All' ? 'All Days' : d}
            </button>
          ))}
        </div>
        <div className="view-toggle">
          <button className={viewMode === 'table' ? 'active' : ''} onClick={() => setViewMode('table')} title="Table view">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/>
              <line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/>
            </svg>
          </button>
          <button className={viewMode === 'grid' ? 'active' : ''} onClick={() => setViewMode('grid')} title="Grid view">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
            </svg>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-state">Loading schedules...</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
            <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <p>No schedules found. Add your first schedule!</p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Time</th>
                <th>Subject</th>
                <th>Section</th>
                <th>Teacher</th>
                <th>Room</th>
                {user?.role === 'admin' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id}>
                  <td>
                    <span className="day-badge" style={{ backgroundColor: `${dayColors[s.day_of_week]}22`, color: dayColors[s.day_of_week] }}>
                      {s.day_of_week}
                    </span>
                  </td>
                  <td className="time-cell">{formatTime(s.time_start)} – {formatTime(s.time_end)}</td>
                  <td>
                    <div className="subject-cell">
                      <span className="subject-code">{s.subject_code}</span>
                      <span className="subject-name">{s.subject_name}</span>
                    </div>
                  </td>
                  <td><span className="section-badge">{s.section}</span></td>
                  <td>{s.teacher_name}</td>
                  <td>{s.room_name}</td>
                  {user?.role === 'admin' && (
                    <td>
                      <div className="action-btns">
                        <button className="btn-edit" onClick={() => openEdit(s)} title="Edit">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                        <button className="btn-delete" onClick={() => handleDelete(s.id)} title="Delete">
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
      ) : (
        <div className="schedule-grid">
          {filtered.map(s => (
            <div key={s.id} className="schedule-card" style={{ borderTopColor: dayColors[s.day_of_week] }}>
              <div className="schedule-card-header">
                <span className="day-badge" style={{ backgroundColor: `${dayColors[s.day_of_week]}22`, color: dayColors[s.day_of_week] }}>
                  {s.day_of_week}
                </span>
                <span className="section-badge">{s.section}</span>
              </div>
              <div className="schedule-card-body">
                <div className="schedule-card-subject">{s.subject_name}</div>
                <div className="schedule-card-code">{s.subject_code} • {s.units} units</div>
                <div className="schedule-card-info">
                  <span>🕐 {formatTime(s.time_start)} – {formatTime(s.time_end)}</span>
                </div>
                <div className="schedule-card-info">
                  <span>👤 {s.teacher_name}</span>
                </div>
                <div className="schedule-card-info">
                  <span>📍 {s.room_name}</span>
                </div>
              </div>
              {user?.role === 'admin' && (
                <div className="schedule-card-footer">
                  <button className="btn-edit" onClick={() => openEdit(s)}>Edit</button>
                  <button className="btn-delete" onClick={() => handleDelete(s.id)}>Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editId ? 'Edit Schedule' : 'Add New Schedule'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              {error && <div className="alert alert-error"><span>⚠</span> {error}</div>}
              <div className="form-row">
                <div className="form-group">
                  <label>Subject</label>
                  <select value={form.subject_id} onChange={e => setForm({...form, subject_id: e.target.value})} required>
                    <option value="">Select Subject</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.subject_code} - {s.subject_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Teacher</label>
                  <select value={form.teacher_id} onChange={e => setForm({...form, teacher_id: e.target.value})} required>
                    <option value="">Select Teacher</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Room</label>
                  <select value={form.room_id} onChange={e => setForm({...form, room_id: e.target.value})} required>
                    <option value="">Select Room</option>
                    {rooms.map(r => <option key={r.id} value={r.id}>{r.room_name} ({r.location})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Section</label>
                  <input type="text" placeholder="e.g. BSCS 1-A" value={form.section} onChange={e => setForm({...form, section: e.target.value})} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Day of Week</label>
                  <select value={form.day_of_week} onChange={e => setForm({...form, day_of_week: e.target.value})} required>
                    {DAYS.map(d => <option key={d} value={d}>{DAY_LABELS[d]}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Start Time</label>
                  <input type="time" value={form.time_start} onChange={e => setForm({...form, time_start: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label>End Time</label>
                  <input type="time" value={form.time_end} onChange={e => setForm({...form, time_end: e.target.value})} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editId ? 'Update Schedule' : 'Create Schedule'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchedulesPage;
