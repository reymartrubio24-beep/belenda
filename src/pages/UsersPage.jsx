import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const emptyForm = { username: '', password: '', full_name: '', role: 'viewer', email: '' };

const UsersPage = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchUsers(); }, []);
  const fetchUsers = async () => {
    setLoading(true);
    try { const res = await api.get('/users'); setUsers(res.data); }
    catch (err) { console.error(err); }
    setLoading(false);
  };

  const openAdd = () => { setForm(emptyForm); setEditId(null); setError(''); setShowModal(true); };
  const openEdit = (u) => {
    setForm({ username: u.username, password: '', full_name: u.full_name, role: u.role, email: u.email || '' });
    setEditId(u.id); setError(''); setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editId) {
        const data = { full_name: form.full_name, role: form.role, email: form.email };
        if (form.password) data.password = form.password;
        await api.put(`/users/${editId}`, data);
        setSuccess('User updated!');
      } else {
        await api.post('/auth/register', form);
        setSuccess('Account created!');
      }
      setShowModal(false); fetchUsers(); setTimeout(() => setSuccess(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Error saving.'); }
  };

  const handleDelete = async (id) => {
    if (id === user?.id) return alert('Cannot delete your own account.');
    if (!window.confirm('Delete this user?')) return;
    try { await api.delete(`/users/${id}`); setSuccess('User deleted.'); fetchUsers(); setTimeout(() => setSuccess(''), 3000); }
    catch (err) { alert(err.response?.data?.message || 'Error deleting.'); }
  };

  const filtered = users.filter(u =>
    u.full_name.toLowerCase().includes(search.toLowerCase()) ||
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  const roleColors = { admin: '#ef4444', teacher: '#6366f1', viewer: '#6b7280' };
  const getInitials = (name) => name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">User Accounts</h1>
          <p className="page-subtitle">Manage system users and access control</p>
        </div>
        <button id="add-user-btn" className="btn-primary" onClick={openAdd}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add User
        </button>
      </div>
      {success && <div className="alert alert-success"><span>✓</span> {success}</div>}
      <div className="toolbar">
        <div className="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input type="text" placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="results-count">{filtered.length} users</span>
      </div>
      {loading ? (
        <div className="loading-state">Loading users...</div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => (
                <tr key={u.id} className={u.id === user?.id ? 'current-user-row' : ''}>
                  <td>
                    <div className="user-cell">
                      <div className="user-avatar-sm" style={{ backgroundColor: ['#6366f1','#8b5cf6','#ec4899','#10b981'][i % 4] }}>
                        {getInitials(u.full_name)}
                      </div>
                      <span className="font-medium">{u.full_name} {u.id === user?.id && <span className="you-badge">You</span>}</span>
                    </div>
                  </td>
                  <td><code className="username-code">@{u.username}</code></td>
                  <td>{u.email || '—'}</td>
                  <td>
                    <span className="role-badge" style={{ backgroundColor: `${roleColors[u.role]}22`, color: roleColors[u.role] }}>
                      {u.role}
                    </span>
                  </td>
                  <td>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="action-btns">
                      <button className="btn-edit" onClick={() => openEdit(u)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </button>
                      <button className="btn-delete" onClick={() => handleDelete(u.id)} disabled={u.id === user?.id}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3,6 5,6 21,6"/><path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a1,1,0,0,1,1-1h4a1,1,0,0,1,1,1v2"/>
                        </svg>
                      </button>
                    </div>
                  </td>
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
              <h3>{editId ? 'Edit User' : 'Create New Account'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              {error && <div className="alert alert-error"><span>⚠</span> {error}</div>}
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" placeholder="Full name" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} required />
              </div>
              {!editId && (
                <div className="form-group">
                  <label>Username</label>
                  <input type="text" placeholder="Username (e.g. jsmith)" value={form.username} onChange={e => setForm({...form, username: e.target.value})} required />
                </div>
              )}
              <div className="form-group">
                <label>{editId ? 'New Password (leave blank to keep)' : 'Password'}</label>
                <input type="password" placeholder={editId ? 'Leave blank to keep current' : 'Set password'} value={form.password} onChange={e => setForm({...form, password: e.target.value})} required={!editId} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" placeholder="Email address" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                    <option value="admin">Admin</option>
                    <option value="teacher">Teacher</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editId ? 'Update' : 'Create'} Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
