import { Router } from 'express';
import auth from '../middleware/auth.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import nodemailer from 'nodemailer';

const router = Router();

// Get my notifications
router.get('/', auth, async (req, res) => {
  try {
    const docs = await Notification.find({ user_id: req.user._id.toString() }).sort('-created_date').limit(50);
    res.json(docs.map(d => ({ id: d._id, ...d.toObject() })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Mark as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const doc = await Notification.findByIdAndUpdate(req.params.id, { read: true }, { new: true });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json({ id: doc._id, ...doc.toObject() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Mark all as read
router.put('/read-all', auth, async (req, res) => {
  try {
    await Notification.updateMany({ user_id: req.user._id.toString(), read: false }, { read: true });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Unread count
router.get('/unread-count', auth, async (req, res) => {
  try {
    const count = await Notification.countDocuments({ user_id: req.user._id.toString(), read: false });
    res.json({ count });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── Send notification (internal helper, also exposed as POST for frontend triggers) ───
router.post('/send', auth, async (req, res) => {
  try {
    const { recipient_user_id, type, title, message, link, send_email } = req.body;
    if (!recipient_user_id || !type || !title) {
      return res.status(400).json({ error: 'recipient_user_id, type, and title required' });
    }

    const notification = await Notification.create({
      user_id: recipient_user_id,
      type,
      title,
      message: message || '',
      link: link || '',
      created_by: req.user.email,
    });

    // Optionally send email
    if (send_email) {
      const recipient = await User.findById(recipient_user_id);
      if (recipient?.email && process.env.SMTP_HOST) {
        try {
          const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || '587'),
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
          });
          await transporter.sendMail({
            from: process.env.SMTP_FROM || 'noreply@claraop.com',
            to: recipient.email,
            subject: title,
            text: message || title,
          });
          await Notification.findByIdAndUpdate(notification._id, { email_sent: true });
        } catch (emailErr) {
          console.error('Email send failed:', emailErr.message);
        }
      }
    }

    res.status(201).json({ id: notification._id, ...notification.toObject() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
