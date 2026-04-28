import { Router } from 'express';
import auth from '../middleware/auth.js';
import adminOnly from '../middleware/adminOnly.js';
import User from '../models/User.js';
import Campaign from '../models/Campaign.js';
import Deliverable from '../models/Deliverable.js';
import Invoice from '../models/Invoice.js';
import OrgProfile from '../models/OrgProfile.js';
import OrgSettings from '../models/OrgSettings.js';
import Creator from '../models/Creator.js';

const router = Router();

// All routes require auth + admin
router.use(auth, adminOnly);

// ─── Users ───
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort('-created_date');
    res.json(users.map(u => ({ id: u._id, ...u.toObject() })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['admin', 'agency', 'creator'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ id: user._id, ...user.toObject() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/users/:id/deactivate', async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ error: 'Cannot deactivate yourself' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { is_active: false }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ id: user._id, ...user.toObject() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/users/:id/activate', async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { is_active: true }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ id: user._id, ...user.toObject() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── Org management ───
router.get('/orgs', async (req, res) => {
  try {
    const orgs = await OrgProfile.find().sort('-created_date');
    res.json(orgs.map(o => ({ id: o._id, ...o.toObject() })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/orgs/:id', async (req, res) => {
  try {
    const org = await OrgProfile.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!org) return res.status(404).json({ error: 'Org not found' });
    res.json({ id: org._id, ...org.toObject() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── Feature management (org settings) ───
router.get('/org-settings', async (req, res) => {
  try {
    const settings = await OrgSettings.find();
    res.json(settings.map(s => ({ id: s._id, ...s.toObject() })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/org-settings/:id', async (req, res) => {
  try {
    const settings = await OrgSettings.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!settings) return res.status(404).json({ error: 'Settings not found' });
    res.json({ id: settings._id, ...settings.toObject() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── Platform-wide stats ───
router.get('/stats', async (req, res) => {
  try {
    const [users, campaigns, invoices, deliverables, creators, orgs] = await Promise.all([
      User.countDocuments(),
      Campaign.find().lean(),
      Invoice.find().lean(),
      Deliverable.find().lean(),
      Creator.find().lean(),
      OrgProfile.countDocuments(),
    ]);

    const paidInvoices = invoices.filter(i => i.status === 'Paid');
    const totalRevenue = paidInvoices.reduce((sum, i) => sum + (i.amount_inc_gst || 0), 0);
    const allUsers = await User.find().select('-password').lean();
    const agencyCount = allUsers.filter(u => u.role === 'agency').length;
    const activeCreatorCount = allUsers.filter(u => u.role === 'creator' && u.is_active !== false).length;

    res.json({
      total_users: users,
      total_orgs: orgs,
      total_creators: creators.length,
      total_agencies: agencyCount,
      active_creators: activeCreatorCount,
      total_campaigns: campaigns.length,
      active_campaigns: campaigns.filter(c => c.status === 'Active').length,
      completed_campaigns: campaigns.filter(c => ['Completed', 'Invoiced'].includes(c.status)).length,
      total_invoices: invoices.length,
      paid_invoices: paidInvoices.length,
      total_revenue: totalRevenue,
      total_deliverables: deliverables.length,
      completed_deliverables: deliverables.filter(d => d.status === 'Live').length,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── Per-creator performance ───
router.get('/creator-performance', async (req, res) => {
  try {
    const [allUsers, campaigns, invoices, deliverables, creators] = await Promise.all([
      User.find().select('-password').lean(),
      Campaign.find().lean(),
      Invoice.find().lean(),
      Deliverable.find().lean(),
      Creator.find().lean(),
    ]);

    const performance = allUsers.map(user => {
      const userCampaigns = campaigns.filter(c => c.created_by === user.email);
      const userCampaignIds = userCampaigns.map(c => c._id.toString());
      const userDeliverables = deliverables.filter(d => userCampaignIds.includes(d.campaign_id));
      const userInvoices = invoices.filter(i => userCampaignIds.includes(i.campaign_id));

      const completed = userDeliverables.filter(d => d.status === 'Live');
      const deliveryTimes = completed.map(d => {
        const camp = userCampaigns.find(c => c._id.toString() === d.campaign_id);
        if (camp?.kickoff_date && d.updated_date) {
          const diff = Math.ceil((new Date(d.updated_date) - new Date(camp.kickoff_date)) / (1000 * 60 * 60 * 24));
          return diff >= 0 ? diff : null;
        }
        return null;
      }).filter(t => t !== null);

      const avgDeliveryTime = deliveryTimes.length > 0
        ? Math.round(deliveryTimes.reduce((a, b) => a + b, 0) / deliveryTimes.length)
        : null;

      const paidInvoices = userInvoices.filter(i => i.status === 'Paid');
      const totalRevenue = paidInvoices.reduce((sum, i) => sum + (i.amount_inc_gst || 0), 0);
      const collectionRate = userInvoices.length > 0
        ? Math.round((paidInvoices.length / userInvoices.length) * 100)
        : null;

      return {
        id: user._id,
        name: user.full_name || user.email,
        email: user.email,
        role: user.role,
        total_campaigns: userCampaigns.length,
        total_deliverables: userDeliverables.length,
        completed_deliverables: completed.length,
        avg_delivery_days: avgDeliveryTime,
        total_revenue: totalRevenue,
        collection_rate: collectionRate,
        total_invoices: userInvoices.length,
        paid_invoices: paidInvoices.length,
      };
    }).filter(p => p.total_campaigns > 0);

    res.json(performance);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── View any entity (admin override — no owner scoping) ───
router.get('/campaigns', async (req, res) => {
  try {
    const docs = await Campaign.find().sort('-created_date');
    res.json(docs.map(d => ({ id: d._id, ...d.toObject() })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/invoices', async (req, res) => {
  try {
    const docs = await Invoice.find().sort('-created_date');
    res.json(docs.map(d => ({ id: d._id, ...d.toObject() })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/deliverables', async (req, res) => {
  try {
    const docs = await Deliverable.find().sort('-created_date');
    res.json(docs.map(d => ({ id: d._id, ...d.toObject() })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
