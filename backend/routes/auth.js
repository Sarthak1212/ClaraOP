import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import auth from '../middleware/auth.js';

const router = Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, full_name, role } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      email, password: hashed, full_name: full_name || '', role: role || 'creator', created_by: email
    });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user._id, email: user.email, full_name: user.full_name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, email: user.email, full_name: user.full_name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current user (replaces User.me())
router.get('/me', auth, (req, res) => {
  res.json({ id: req.user._id, email: req.user.email, full_name: req.user.full_name, role: req.user.role, created_date: req.user.created_date });
});

// List all users (admin)
router.get('/users', auth, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort('-created_date');
    res.json(users.map(u => ({ id: u._id, ...u.toObject() })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Logout (client-side token removal, but we provide the endpoint)
router.post('/logout', (req, res) => {
  res.json({ success: true });
});

export default router;
