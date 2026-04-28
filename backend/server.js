import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

// Routes
import authRoutes from './routes/auth.js';
import crudRoutes from './routes/crud.js';
import uploadRoutes from './routes/upload.js';
import llmRoutes from './routes/llm.js';
import emailRoutes from './routes/email.js';
import gmailRoutes from './routes/gmail.js';
import adminRoutes from './routes/admin.js';
import notificationRoutes from './routes/notifications.js';

// Models
import Campaign from './models/Campaign.js';
import Deliverable from './models/Deliverable.js';
import Invoice from './models/Invoice.js';
import InvoiceTemplate from './models/InvoiceTemplate.js';
import Brand from './models/Brand.js';
import Payment from './models/Payment.js';
import Creator from './models/Creator.js';
import Contract from './models/Contract.js';
import RightsLedger from './models/RightsLedger.js';
import ProofPacket from './models/ProofPacket.js';
import OrgProfile from './models/OrgProfile.js';
import OrgSettings from './models/OrgSettings.js';
import ConnectedAccount from './models/ConnectedAccount.js';
import EmailIntake from './models/EmailIntake.js';
import ParsedCampaignDraft from './models/ParsedCampaignDraft.js';
import AppEvent from './models/AppEvent.js';
import MarketplaceInterest from './models/MarketplaceInterest.js';
import CreatorPayment from './models/CreatorPayment.js';
import Notification from './models/Notification.js';
import CampaignNote from './models/CampaignNote.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static('uploads'));

// ─── Auth ───
app.use('/api/auth', authRoutes);

// ─── Entity CRUD routes (replaces all Base44 entity operations) ───
app.use('/api/campaigns', crudRoutes(Campaign));
app.use('/api/deliverables', crudRoutes(Deliverable));
app.use('/api/invoices', crudRoutes(Invoice));
app.use('/api/invoice-templates', crudRoutes(InvoiceTemplate));
app.use('/api/brands', crudRoutes(Brand));
app.use('/api/payments', crudRoutes(Payment));
app.use('/api/creators', crudRoutes(Creator));
app.use('/api/contracts', crudRoutes(Contract));
app.use('/api/rights-ledger', crudRoutes(RightsLedger));
app.use('/api/proof-packets', crudRoutes(ProofPacket));
app.use('/api/org-profiles', crudRoutes(OrgProfile));
app.use('/api/org-settings', crudRoutes(OrgSettings));
app.use('/api/connected-accounts', crudRoutes(ConnectedAccount));
app.use('/api/email-intake', crudRoutes(EmailIntake));
app.use('/api/parsed-drafts', crudRoutes(ParsedCampaignDraft));
app.use('/api/app-events', crudRoutes(AppEvent, { ownerScoped: false }));
app.use('/api/marketplace-interest', crudRoutes(MarketplaceInterest, { ownerScoped: false }));
app.use('/api/creator-payments', crudRoutes(CreatorPayment));
app.use('/api/campaign-notes', crudRoutes(CampaignNote, { ownerScoped: false }));

// ─── Integrations ───
app.use('/api/upload', uploadRoutes);
app.use('/api/integrations', llmRoutes);
app.use('/api/email', emailRoutes);

// ─── Gmail OAuth ───
app.use('/api/gmail/oauth', gmailRoutes);

// ─── Admin ───
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// ─── Health ───
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ─── Connect DB & Start ───
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });
