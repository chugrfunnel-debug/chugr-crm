import dotenv from 'dotenv';

dotenv.config();

const APP_PASSWORD = process.env.APP_PASSWORD || 'chugr2024';

// Simple session store (in production, use Redis or similar)
const sessions = new Map();

// Generate a simple session token
function generateToken() {
  return Math.random().toString(36).substring(2) + 
         Math.random().toString(36).substring(2) +
         Date.now().toString(36);
}

// Validate password and create session
export function login(password) {
  if (password === APP_PASSWORD) {
    const token = generateToken();
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    
    sessions.set(token, {
      createdAt: Date.now(),
      expiresAt
    });

    return { token, expiresAt };
  }
  return null;
}

// Check if session is valid
export function validateSession(token) {
  const session = sessions.get(token);
  if (!session) return false;
  
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return false;
  }
  
  return true;
}

// Clear session
export function logout(token) {
  sessions.delete(token);
}

// Express middleware
export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No authentication token provided' });
  }

  const token = authHeader.split(' ')[1];
  
  if (!validateSession(token)) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }

  next();
}

// Clean up expired sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (now > session.expiresAt) {
      sessions.delete(token);
    }
  }
}, 60 * 60 * 1000); // Every hour
