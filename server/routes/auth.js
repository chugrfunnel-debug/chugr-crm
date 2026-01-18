import express from 'express';
import { login, logout, validateSession } from '../middleware/auth.js';

const router = express.Router();

// Login with password
router.post('/login', (req, res) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  const session = login(password);

  if (session) {
    res.json({
      success: true,
      token: session.token,
      expiresAt: session.expiresAt
    });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

// Check if session is valid
router.get('/verify', (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.json({ valid: false });
  }

  const token = authHeader.split(' ')[1];
  const valid = validateSession(token);
  
  res.json({ valid });
});

// Logout
router.post('/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    logout(token);
  }
  
  res.json({ success: true });
});

export default router;
