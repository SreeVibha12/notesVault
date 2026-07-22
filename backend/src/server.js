const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const app = express();

// Add CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://localhost:3000');
  res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {            
    res.sendStatus(200);
  } else {
    next();
  }
});

// Middleware
app.use(express.json());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';
const NOTES_FILE = path.join(__dirname, 'data', 'notes.json');
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

// Ensure data directory exists on startup
const dataDir = path.join(__dirname, 'data');
fs.mkdir(dataDir, { recursive: true }).catch(err => {
  console.error('Could not create data directory:', err);
});

// Initialize default user if no users exist
const initializeDefaultUser = async () => {
  try {
    await readUsers();
  } catch (error) {
    console.log('Creating default admin user...');
  }
};

// Helper function to read notes from JSON file
async function readNotes() {
    try {
        const data = await fs.readFile(NOTES_FILE, 'utf8');//reading the json file
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return [];
        }
        throw error;
    }
}

// Helper function to write notes to JSON file
async function writeNotes(notes) {
    try {
        const dataDir = path.dirname(NOTES_FILE);
        await fs.mkdir(dataDir, { recursive: true });
        await fs.writeFile(NOTES_FILE, JSON.stringify(notes, null, 2));
    } catch (error) {
        console.error('Error writing notes file:', error);
        throw error;
    }
}

// Helper function to read users from JSON file
async function readUsers() {
    try {
        const data = await fs.readFile(USERS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            // Create default admin user if no users file exists
            const defaultUsers = [{
                id: generateId(),
                username: 'admin',
                email: 'admin@notesvault.com',
                password: hashPassword('admin123'),
                createdAt: new Date().toISOString()
            }];
            await writeUsers(defaultUsers);
            console.log('Created default admin user: admin / admin123');
            return defaultUsers;
        }
        throw error;
    }
}

// Helper function to write users to JSON file
async function writeUsers(users) {
    try {
        const dataDir = path.dirname(USERS_FILE);
        await fs.mkdir(dataDir, { recursive: true });
        await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
    } catch (error) {
        console.error('Error writing users file:', error);
        throw error;
    }
}

// Helper function to generate unique ID
function generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

// Helper function to hash passwords
function hashPassword(password) {
    return crypto.createHash('sha256').update(password + 'notesvault_salt').digest('hex');
}

// Helper function to hash passcode (for note locking)
function hashPasscode(passcode) {
    return crypto.createHash('sha256').update(passcode).digest('hex');
}

// Helper function to generate JWT token
function generateToken(user) {
    return jwt.sign(
        { 
            id: user.id, 
            username: user.username, 
            email: user.email 
        }, 
        JWT_SECRET, 
        { expiresIn: '24h' }
    );
}

// Middleware to authenticate JWT token
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            error: 'Access token required'
        });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                success: false,
                error: 'Invalid or expired token'
            });
        }
        req.user = user;
        next();
    });
}

// Helper function to filter sensitive data from notes
function filterNoteForResponse(note, includeContent = false) {
    const filtered = {
        id: note.id,
        title: note.title,
        locked: note.locked,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt
    };
    
    if (!note.locked || includeContent) {
        filtered.content = note.content;
    }
    
    return filtered;
}

// AUTH ROUTES

// POST /auth/login - User login
app.post('/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                error: 'Username and password are required'
            });
        }

        const users = await readUsers();
        const user = users.find(u => u.username === username);

        if (!user || user.password !== hashPassword(password)) {
            return res.status(401).json({
                success: false,
                error: 'Invalid username or password'
            });
        }

        const token = generateToken(user);

        res.json({
            success: true,
            data: {
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email
                }
            },
            message: 'Login successful'
        });

    } catch (error) {
        console.error('Error during login:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Login failed'
        });
    }
});

// POST /auth/register - User registration
app.post('/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Username, email, and password are required'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                error: 'Password must be at least 6 characters long'
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                error: 'Please enter a valid email address'
            });
        }

        const users = await readUsers();
        
        // Check if user already exists
        if (users.find(u => u.username === username)) {
            return res.status(400).json({
                success: false,
                error: 'Username already exists'
            });
        }

        if (users.find(u => u.email === email)) {
            return res.status(400).json({
                success: false,
                error: 'Email already registered'
            });
        }

        const newUser = {
            id: generateId(),
            username: username.trim(),
            email: email.trim().toLowerCase(),
            password: hashPassword(password),
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        await writeUsers(users);

        const token = generateToken(newUser);

        res.status(201).json({
            success: true,
            data: {
                token,
                user: {
                    id: newUser.id,
                    username: newUser.username,
                    email: newUser.email
                }
            },
            message: 'Registration successful'
        });

    } catch (error) {
        console.error('Error during registration:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Registration failed'
        });
    }
});

// POST /auth/logout - User logout
app.post('/auth/logout', authenticateToken, (req, res) => {
    // In a more sophisticated app, you might want to blacklist the token
    res.json({
        success: true,
        message: 'Logout successful'
    });
});

// GET /auth/me - Get current user info
app.get('/auth/me', authenticateToken, (req, res) => {
    res.json({
        success: true,
        data: {
            user: req.user
        }
    });
});

// NOTES ROUTES (Protected)

// GET /notes - List all notes (content hidden for locked notes)
app.get('/notes', authenticateToken, async (req, res) => {
    try {
        const notes = await readNotes();
        // If you want user-specific notes, uncomment the line below
        // const userNotes = notes.filter(note => note.userId === req.user.id);
        const filteredNotes = notes.map(note => filterNoteForResponse(note));
        res.json({
            success: true,
            data: filteredNotes,
            count: filteredNotes.length
        });
    } catch (error) {
        console.error('Error reading notes:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve notes'
        });
    }
});

// POST /notes - Add a new note
app.post('/notes', authenticateToken, async (req, res) => {
    try {
        const { title, content, locked = false, passcode } = req.body;
        
        if (!title || !content) {
            return res.status(400).json({
                success: false,
                error: 'Title and content are required'
            });
        }
        
        if (locked && !passcode) {
            return res.status(400).json({
                success: false,
                error: 'Passcode is required for locked notes'
            });
        }
        
        const notes = await readNotes();
        
        const newNote = {
            id: generateId(),
            userId: req.user.id, // Associate note with user
            title: title.trim(),
            content: content.trim(),
            locked: Boolean(locked),
            passcode: locked ? hashPasscode(passcode) : null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        notes.push(newNote);
        await writeNotes(notes);
        
        const responseNote = filterNoteForResponse(newNote, true);
        res.status(201).json({
            success: true,
            data: responseNote,
            message: 'Note created successfully'
        });
        
    } catch (error) {
        console.error('Error creating note:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Failed to create note'
        });
    }
});

// PUT /notes/:id - Update an existing note
app.put('/notes/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content, locked, passcode, currentPasscode } = req.body;
        
        const notes = await readNotes();
        const noteIndex = notes.findIndex(note => note.id === id);
        
        if (noteIndex === -1) {
            return res.status(404).json({
                success: false,
                error: 'Note not found'
            });
        }
        
        const existingNote = notes[noteIndex];
        
        // Check if user owns this note (uncomment if you want user-specific notes)
        // if (existingNote.userId !== req.user.id) {
        //     return res.status(403).json({
        //         success: false,
        //         error: 'You can only edit your own notes'
        //     });
        // }
        
        if (existingNote.locked && existingNote.passcode) {
            if (!currentPasscode || hashPasscode(currentPasscode) !== existingNote.passcode) {
                return res.status(401).json({
                    success: false,
                    error: 'Invalid passcode. Cannot update locked note.'
                });
            }
        }
        
        if (locked && !existingNote.locked && !passcode) {
            return res.status(400).json({
                success: false,
                error: 'Passcode is required when locking a note'
            });
        }
        
        const updatedNote = {
            ...existingNote,
            title: title !== undefined ? title.trim() : existingNote.title,
            content: content !== undefined ? content.trim() : existingNote.content,
            locked: locked !== undefined ? Boolean(locked) : existingNote.locked,
            updatedAt: new Date().toISOString()
        };
        
        if (locked && passcode) {
            updatedNote.passcode = hashPasscode(passcode);
        } else if (locked === false) {
            updatedNote.passcode = null;
        }
        
        notes[noteIndex] = updatedNote;
        await writeNotes(notes);
        
        const responseNote = filterNoteForResponse(updatedNote, true);
        res.json({
            success: true,
            data: responseNote,
            message: 'Note updated successfully'
        });
        
    } catch (error) {
        console.error('Error updating note:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Failed to update note'
        });
    }
});

// DELETE /notes/:id - Delete a note
app.delete('/notes/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { passcode } = req.body;
        
        const notes = await readNotes();
        const noteIndex = notes.findIndex(note => note.id === id);
        
        if (noteIndex === -1) {
            return res.status(404).json({
                success: false,
                error: 'Note not found'
            });
        }
        
        const note = notes[noteIndex];
        
        // Check if user owns this note (uncomment if you want user-specific notes)
        // if (note.userId !== req.user.id) {
        //     return res.status(403).json({
        //         success: false,
        //         error: 'You can only delete your own notes'
        //     });
        // }
        
        if (note.locked && note.passcode) {
            if (!passcode || hashPasscode(passcode) !== note.passcode) {
                return res.status(401).json({
                    success: false,
                    error: 'Invalid passcode. Cannot delete locked note.'
                });
            }
        }
        
        notes.splice(noteIndex, 1);
        await writeNotes(notes);
        
        res.json({
            success: true,
            message: 'Note deleted successfully'
        });
        
    } catch (error) {
        console.error('Error deleting note:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Failed to delete note'
        });
    }
});

// POST /unlock/:id - Unlock a note using passcode
app.post('/unlock/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { passcode } = req.body;
        
        if (!passcode) {
            return res.status(400).json({
                success: false,
                error: 'Passcode is required'
            });
        }
        
        const notes = await readNotes();
        const note = notes.find(note => note.id === id);
        
        if (!note) {
            return res.status(404).json({
                success: false,
                error: 'Note not found'
            });
        }
        
        if (!note.locked) {
            return res.status(400).json({
                success: false,
                error: 'Note is not locked'
            });
        }
        
        if (hashPasscode(passcode) !== note.passcode) {
            return res.status(401).json({
                success: false,
                error: 'Invalid passcode'
            });
        }
        
        const responseNote = filterNoteForResponse(note, true);
        res.json({
            success: true,
            data: responseNote,
            message: 'Note unlocked successfully'
        });
        
    } catch (error) {
        console.error('Error unlocking note:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Failed to unlock note'
        });
    }
});

// UTILITY ROUTES

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Notes API is running',
        timestamp: new Date().toISOString()
    });
});

// Get server info
app.get('/info', (req, res) => {
    res.json({
        success: true,
        data: {
            name: 'NotesVault API',
            version: '1.0.0',
            description: 'Secure notes management API with authentication'
        }
    });
});

// 404 handler for undefined routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Route not found'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// Initialize and start server
const startServer = async () => {
    try {
        // Initialize default user
        await initializeDefaultUser();
        
        app.listen(PORT, () => {
            console.log(`NotesVault API server is running on port ${PORT}`);
            console.log(`Health check: http://localhost:${PORT}/health`);
            console.log(`Default login credentials:`);
            console.log(`Username: admin`);
            console.log(`Password: admin123`);
            console.log(` Data directory: ${dataDir}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();

module.exports = app;
