import React, { useState, useEffect, createContext, useContext } from 'react';
import { Lock, Unlock, Plus, Edit2, Trash2, Eye, EyeOff, X, LogOut, User, UserPlus, Shield, FileText, Sparkles } from 'lucide-react';
import './styles/App.css';
import './styles/Auth.css';
import './styles/Dashboard.css';
import './styles/Components.css';
import './styles/Animations.css';

const API_BASE = 'http://localhost:5000';

// Authentication Context
const AuthContext = createContext();

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// API helper functions
const api = {
  async login(credentials) {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return await response.json();
  },

  async register(userData) {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return await response.json();
  },

  async logout(token) {
    const response = await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });
    return await response.json();
  },

  async fetchNotes(token) {
    const response = await fetch(`${API_BASE}/notes`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    return data.success ? data.data : [];
  },

  async createNote(noteData, token) {
    const response = await fetch(`${API_BASE}/notes`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(noteData)
    });
    return await response.json();
  },

  async updateNote(id, noteData, token) {
    const response = await fetch(`${API_BASE}/notes/${id}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(noteData)
    });
    return await response.json();
  },

  async deleteNote(id, passcode, token) {
    const response = await fetch(`${API_BASE}/notes/${id}`, {
      method: 'DELETE',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(passcode ? { passcode } : {})
    });
    return await response.json();
  },

  async unlockNote(id, passcode, token) {
    const response = await fetch(`${API_BASE}/unlock/${id}`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ passcode })
    });
    return await response.json();
  }
};

// Authentication Form Component
const AuthForm = () => {
  const { login, loading, error } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await login(formData, isRegister);
  };

  const handleInputChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const toggleMode = () => {
    setIsRegister(!isRegister);
    setFormData({ username: '', email: '', password: '' });
  };

  return (
    <div className="auth-container">
      <div className="auth-background">
        <div className="floating-shape shape-1"></div>
        <div className="floating-shape shape-2"></div>
        <div className="floating-shape shape-3"></div>
        <div className="floating-shape shape-4"></div>
      </div>
      
      <div className="auth-form-container">
        <div className="auth-header">
          <div className="auth-logo">
            <div className="logo-icon">
              <Shield className="shield-icon" />
              <div className="sparkle-badge">
                <Sparkles className="sparkle-icon" />
              </div>
            </div>
            <h1 className="app-title">NotesVault</h1>
            <p className="app-subtitle">Your secure digital sanctuary</p>
          </div>
        </div>

        <div className="auth-toggle">
          <button
            type="button"
            onClick={() => !isRegister && toggleMode()}
            className={`toggle-btn ${!isRegister ? 'active' : ''}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => isRegister && toggleMode()}
            className={`toggle-btn ${isRegister ? 'active' : ''}`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="error-message">
            <svg className="error-icon" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => handleInputChange('username', e.target.value)}
              className="form-input"
              placeholder="Enter your username"
              required
              autoComplete="username"
            />
          </div>

          {isRegister && (
            <div className="form-group slide-in">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="form-input"
                placeholder="Enter your email"
                required
                autoComplete="email"
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className="form-input"
                placeholder="Enter your password"
                required
                autoComplete={isRegister ? "new-password" : "current-password"}
                minLength={isRegister ? 6 : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="password-toggle"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {isRegister && (
              <p className="form-hint">Password must be at least 6 characters long</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="submit-btn"
          >
            {loading ? (
              <div className="loading-spinner"></div>
            ) : (
              <>
                {isRegister ? <UserPlus size={20} /> : <Lock size={20} />}
                <span>{isRegister ? 'Create Account' : 'Sign In'}</span>
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          <button
            type="button"
            onClick={toggleMode}
            className="toggle-mode-btn"
          >
            {isRegister 
              ? 'Already have an account? Sign in' 
              : 'Need an account? Sign up'
            }
          </button>
        </div>

        {!isRegister && (
          <div className="demo-credentials">
            <h4 className="demo-title">
              <Sparkles size={16} />
              Demo Credentials:
            </h4>
            <div className="demo-info">
              <div><strong>Username:</strong> admin</div>
              <div><strong>Password:</strong> admin123</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Auth Provider Component
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('notevault_token'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const initializeAuth = () => {
      if (token) {
        const userData = localStorage.getItem('notevault_user');
        if (userData) {
          try {
            setUser(JSON.parse(userData));
          } catch (err) {
            console.error('Error parsing user data:', err);
            localStorage.removeItem('notevault_token');
            localStorage.removeItem('notevault_user');
            setToken(null);
          }
        }
      }
      setInitialized(true);
    };

    initializeAuth();
  }, [token]);

  const login = async (credentials, isRegister = false) => {
    setLoading(true);
    setError('');

    try {
      const result = isRegister 
        ? await api.register(credentials)
        : await api.login(credentials);

      if (result.success) {
        setToken(result.data.token);
        setUser(result.data.user);
        localStorage.setItem('notevault_token', result.data.token);
        localStorage.setItem('notevault_user', JSON.stringify(result.data.user));
      } else {
        setError(result.error || 'Authentication failed');
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError('Network error. Please check if the server is running on port 3000.');
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    
    try {
      if (token) {
        await api.logout(token);
      }
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setToken(null);
      setUser(null);
      localStorage.removeItem('notevault_token');
      localStorage.removeItem('notevault_user');
      setLoading(false);
    }
  };

  if (!initialized) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <div className="loading-spinner large"></div>
          <p className="loading-text">Initializing NotesVault...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      error,
      login,
      logout,
      isAuthenticated: !!token && !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// Header Component
const AppHeader = ({ onNewNote }) => {
  const { user, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = async () => {
    await logout();
    setShowUserMenu(false);
  };

  return (
    <header className="app-header">
      <div className="header-content">
        <div className="header-left">
          <div className="app-branding">
            <Shield className="brand-icon" />
            <div className="brand-text">
              <h1 className="brand-title">NotesVault</h1>
              <p className="brand-subtitle">Your secure digital sanctuary</p>
            </div>
          </div>
        </div>
        
        <div className="header-right">
          <button onClick={onNewNote} className="new-note-btn">
            <Plus size={20} />
            <span>Create Note</span>
          </button>
          
          <div className="user-menu-container">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="user-menu-trigger"
            >
              <div className="user-avatar">
                <User size={20} />
              </div>
              <div className="user-info">
                <span className="user-name">{user?.username}</span>
                <span className="user-email">{user?.email}</span>
              </div>
            </button>
            
            {showUserMenu && (
              <div className="user-menu-dropdown">
                <div className="user-menu-header">
                  <p className="menu-user-name">{user?.username}</p>
                  <p className="menu-user-email">{user?.email}</p>
                </div>
                <button onClick={handleLogout} className="logout-btn">
                  <LogOut size={16} />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

// Note Form Component
const NoteForm = ({ note, onSubmit, onCancel }) => {
  const { token } = useAuth();
  const [formData, setFormData] = useState({
    title: note?.title || '',
    content: note?.content || '',
    locked: note?.locked || false,
    passcode: '',
    currentPasscode: ''
  });
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (formData.locked && !formData.passcode) {
        setError('Passcode is required for locked notes');
        return;
      }

      const result = await onSubmit(formData, token);
      if (!result.success) {
        setError(result.error || 'Something went wrong');
      }
    } catch (err) {
      setError('Failed to save note');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="note-form-modal">
        <div className="modal-header">
          <div className="modal-title">
            <FileText className="modal-icon" />
            <h2>{note ? 'Edit Note' : 'Create New Note'}</h2>
          </div>
          <button onClick={onCancel} className="modal-close-btn">
            <X size={24} />
          </button>
        </div>

        {error && (
          <div className="form-error">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="note-form">
          <div className="form-group">
            <label className="form-label">Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="form-input"
              placeholder="Enter an inspiring title..."
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Content</label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={8}
              className="form-textarea"
              placeholder="Write your thoughts here..."
              required
            />
          </div>

          <div className="form-group">
            <div className="checkbox-wrapper">
              <input
                type="checkbox"
                id="locked"
                checked={formData.locked}
                onChange={(e) => setFormData({ ...formData, locked: e.target.checked })}
                className="form-checkbox"
              />
              <label htmlFor="locked" className="checkbox-label">
                <Lock size={16} />
                Secure this note with a passcode
              </label>
            </div>
          </div>

          {formData.locked && (
            <div className="form-group slide-in">
              <label className="form-label">Passcode</label>
              <div className="password-input-wrapper">
                <input
                  type={showPasscode ? "text" : "password"}
                  value={formData.passcode}
                  onChange={(e) => setFormData({ ...formData, passcode: e.target.value })}
                  className="form-input"
                  placeholder="Enter a secure passcode..."
                  required={formData.locked}
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode(!showPasscode)}
                  className="password-toggle"
                >
                  {showPasscode ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
          )}

          {note && note.locked && (
            <div className="form-group slide-in">
              <label className="form-label">Current Passcode</label>
              <input
                type="password"
                value={formData.currentPasscode}
                onChange={(e) => setFormData({ ...formData, currentPasscode: e.target.value })}
                className="form-input"
                placeholder="Enter current passcode to edit..."
                required
              />
            </div>
          )}

          <div className="form-actions">
            <button type="button" onClick={onCancel} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? 'Saving...' : (note ? 'Update Note' : 'Create Note')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Unlock Modal Component
const UnlockModal = ({ note, onUnlock, onCancel }) => {
  const { token } = useAuth();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await api.unlockNote(note.id, passcode, token);
      if (result.success) {
        onUnlock(result.data);
      } else {
        setError(result.error || 'Invalid passcode');
      }
    } catch (err) {
      setError('Failed to unlock note');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="unlock-modal">
        <div className="modal-header">
          <div className="modal-title">
            <Unlock className="modal-icon" />
            <h2>Unlock Note</h2>
          </div>
          <button onClick={onCancel} className="modal-close-btn">
            <X size={20} />
          </button>
        </div>

        <div className="unlock-info">
          <p className="unlock-subtitle">Enter passcode to view:</p>
          <p className="unlock-note-title">{note.title}</p>
        </div>

        {error && (
          <div className="form-error">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="unlock-form">
          <div className="form-group">
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="form-input"
              placeholder="Enter passcode..."
              required
              autoFocus
            />
          </div>

          <div className="form-actions">
            <button type="button" onClick={onCancel} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? 'Unlocking...' : 'Unlock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Note Card Component
const NoteCard = ({ note, onEdit, onDelete, onUnlock, unlockedNotes }) => {
  const { token } = useAuth();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePasscode, setDeletePasscode] = useState('');
  const [error, setError] = useState('');

  const isUnlocked = unlockedNotes.has(note.id);
  const displayContent = isUnlocked ? unlockedNotes.get(note.id).content : note.content;

  const handleDelete = async () => {
    setError('');
    try {
      const result = await api.deleteNote(note.id, note.locked ? deletePasscode : null, token);
      if (result.success) {
        onDelete(note.id);
        setShowDeleteConfirm(false);
      } else {
        setError(result.error || 'Failed to delete note');
      }
    } catch (err) {
      setError('Failed to delete note');
    }
  };

  return (
    <>
      <div className={`note-card ${note.locked ? 'locked-note' : ''}`}>
        <div className="note-header">
          <div className="note-title-section">
            {note.locked && <Lock className="lock-icon" />}
            <h3 className="note-title">{note.title}</h3>
          </div>
          <div className="note-actions">
            <button onClick={() => onEdit(note)} className="action-btn edit-btn">
              <Edit2 size={16} />
            </button>
            <button onClick={() => setShowDeleteConfirm(true)} className="action-btn delete-btn">
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        <div className="note-meta">
          <span className="note-date">
            Created: {new Date(note.createdAt).toLocaleDateString()}
          </span>
        </div>

        <div className="note-content">
          {note.locked && !isUnlocked ? (
            <div className="locked-content">
              <div className="locked-icon-wrapper">
                <Lock className="locked-icon" />
              </div>
              <p className="locked-message">This note is locked</p>
              <button onClick={() => onUnlock(note)} className="unlock-btn">
                <Unlock size={16} />
                <span>Unlock to view</span>
              </button>
            </div>
          ) : (
            <div className="note-text">
              <p>
                {displayContent ? (
                  displayContent.length > 150 
                    ? displayContent.substring(0, 150) + '...' 
                    : displayContent
                ) : 'No content'}
              </p>
            </div>
          )}
        </div>
      </div>

      {showDeleteConfirm && (
        <div className="modal-overlay">
          <div className="delete-modal">
            <div className="modal-header">
              <h2>Delete Note</h2>
              <button 
                onClick={() => setShowDeleteConfirm(false)} 
                className="modal-close-btn"
              >
                <X size={20} />
              </button>
            </div>

            <div className="delete-content">
              <p className="delete-message">
                Are you sure you want to delete "<strong>{note.title}</strong>"? 
                This action cannot be undone.
              </p>

              {note.locked && (
                <div className="form-group">
                  <label className="form-label">
                    Enter passcode to confirm deletion:
                  </label>
                  <input
                    type="password"
                    value={deletePasscode}
                    onChange={(e) => setDeletePasscode(e.target.value)}
                    className="form-input"
                    placeholder="Enter passcode..."
                    required
                  />
                </div>
              )}

              {error && (
                <div className="form-error">
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="form-actions">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePasscode('');
                  setError('');
                }}
                className="cancel-btn"
              >
                Cancel
              </button>
              <button onClick={handleDelete} className="delete-confirm-btn">
                Delete Note
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// Stats Component
const StatsCards = ({ notes, unlockedNotes }) => {
  return (
    <div className="stats-container">
      <div className="stat-card">
        <div className="stat-number">{notes.length}</div>
        <div className="stat-label">Total Notes</div>
        <div className="stat-icon blue">
          <FileText size={24} />
        </div>
      </div>
      <div className="stat-card">
        <div className="stat-number">{notes.filter(note => note.locked).length}</div>
        <div className="stat-label">Locked Notes</div>
        <div className="stat-icon red">
          <Lock size={24} />
        </div>
      </div>
      <div className="stat-card">
        <div className="stat-number">{unlockedNotes.size}</div>
        <div className="stat-label">Currently Unlocked</div>
        <div className="stat-icon green">
          <Unlock size={24} />
        </div>
      </div>
    </div>
  );
};

// Empty State Component
const EmptyState = ({ onCreateNote }) => {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <FileText size={64} />
      </div>
      <h3 className="empty-title">No notes yet</h3>
      <p className="empty-subtitle">Create your first note to get started</p>
      <button onClick={onCreateNote} className="empty-cta-btn">
        <Plus size={20} />
        <span>Create First Note</span>
      </button>
    </div>
  );
};

// Main Dashboard Component
const NotesVault = () => {
  const { token } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockingNote, setUnlockingNote] = useState(null);
  const [unlockedNotes, setUnlockedNotes] = useState(new Map());
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      loadNotes();
    }
  }, [token]);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const notesData = await api.fetchNotes(token);
      setNotes(notesData);
      setError('');
    } catch (err) {
      setError('Failed to load notes. Make sure the backend server is running on http://localhost:3000');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNote = async (formData) => {
    const result = await api.createNote(formData, token);
    if (result.success) {
      await loadNotes();
      setShowForm(false);
    }
    return result;
  };

  const handleUpdateNote = async (formData) => {
    const result = await api.updateNote(editingNote.id, formData, token);
    if (result.success) {
      await loadNotes();
      setEditingNote(null);
    }
    return result;
  };

  const handleDeleteNote = (noteId) => {
    setNotes(notes.filter(note => note.id !== noteId));
    setUnlockedNotes(prev => {
      const newMap = new Map(prev);
      newMap.delete(noteId);
      return newMap;
    });
  };

  const handleUnlockNote = (unlockedNote) => {
    setUnlockedNotes(prev => new Map(prev.set(unlockedNote.id, unlockedNote)));
    setShowUnlockModal(false);
    setUnlockingNote(null);
  };

  const openUnlockModal = (note) => {
    setUnlockingNote(note);
    setShowUnlockModal(true);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <div className="loading-spinner large"></div>
          <p className="loading-text">Loading your notes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <AppHeader onNewNote={() => setShowForm(true)} />

      {error && (
        <div className="error-banner">
          <span>{error}</span>
        </div>
      )}

      <main className="dashboard-main">
        {notes.length > 0 && (
          <StatsCards notes={notes} unlockedNotes={unlockedNotes} />
        )}

        <div className="notes-section">
          {notes.length === 0 ? (
            <EmptyState onCreateNote={() => setShowForm(true)} />
          ) : (
            <div className="notes-grid">
              {notes.map(note => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onEdit={setEditingNote}
                  onDelete={handleDeleteNote}
                  onUnlock={openUnlockModal}
                  unlockedNotes={unlockedNotes}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {showForm && (
        <NoteForm
          onSubmit={handleCreateNote}
          onCancel={() => setShowForm(false)}
        />
      )}

      {editingNote && (
        <NoteForm
          note={editingNote}
          onSubmit={handleUpdateNote}
          onCancel={() => setEditingNote(null)}
        />
      )}

      {showUnlockModal && unlockingNote && (
        <UnlockModal
          note={unlockingNote}
          onUnlock={handleUnlockNote}
          onCancel={() => {
            setShowUnlockModal(false);
            setUnlockingNote(null);
          }}
        />
      )}
    </div>
  );
};

// Main App Component
const App = () => {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
};

const MainApp = () => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <AuthForm />;
  }

  return <NotesVault />;
};

export default App;
