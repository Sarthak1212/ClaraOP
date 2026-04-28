import { Router } from 'express';
import jwt from 'jsonwebtoken';
import auth from '../middleware/auth.js';
import ConnectedAccount from '../models/ConnectedAccount.js';
import OrgProfile from '../models/OrgProfile.js';
import OrgSettings from '../models/OrgSettings.js';
import EmailIntake from '../models/EmailIntake.js';
import AppEvent from '../models/AppEvent.js';

const router = Router();

// Get OAuth config — replaces getOAuthConfig function
router.get('/config', auth, (req, res) => {
  const { GOOGLE_CLIENT_ID, OAUTH_REDIRECT_URI } = process.env;
  if (!GOOGLE_CLIENT_ID || !OAUTH_REDIRECT_URI) {
    return res.status(500).json({ error: 'OAuth configuration incomplete' });
  }
  res.json({ client_id: GOOGLE_CLIENT_ID, redirect_uri: OAUTH_REDIRECT_URI });
});

// Sign state token — replaces signStateToken function
router.post('/sign-state', auth, async (req, res) => {
  try {
    const { userId, redirectUri } = req.body;
    if (req.user._id.toString() !== userId) return res.status(403).json({ error: 'User ID mismatch' });
    if (!redirectUri) return res.status(400).json({ error: 'redirectUri required' });

    const stateToken = jwt.sign(
      { userId, redirectUri, iat: Math.floor(Date.now() / 1000) },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );
    res.json({ stateToken });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OAuth callback (GET) — replaces googleCallback function
router.get('/callback', async (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  try {
    const { code, state, error: errorParam } = req.query;
    if (errorParam) throw new Error(`Google error: ${errorParam}`);
    if (!code || !state) throw new Error('Missing code or state');

    const decoded = jwt.verify(state, process.env.JWT_SECRET);
    if (!decoded.userId || !decoded.redirectUri) throw new Error('Invalid state');

    // Exchange code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: decoded.redirectUri,
      })
    });

    if (!tokenRes.ok) {
      const err = await tokenRes.json();
      throw new Error(err.error_description || 'Token exchange failed');
    }
    const tokenData = await tokenRes.json();

    // Get Google profile
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    if (!profileRes.ok) throw new Error('Failed to fetch Google profile');
    const profile = await profileRes.json();

    // Upsert connected account
    const accountData = {
      user_id: decoded.userId,
      provider: 'google',
      email_address: profile.email,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || null,
      token_expiry: new Date(Date.now() + tokenData.expires_in * 1000).toISOString(),
      status: 'Connected',
    };

    const existing = await ConnectedAccount.findOne({ user_id: decoded.userId, provider: 'google' });
    if (existing) {
      await ConnectedAccount.findByIdAndUpdate(existing._id, accountData);
    } else {
      await ConnectedAccount.create(accountData);
    }

    res.redirect(`${frontendUrl}/LabsBeta?gmail_connected=true`);
  } catch (err) {
    console.error('OAuth callback error:', err);
    res.redirect(`${frontendUrl}/LabsBeta?gmail_error=${encodeURIComponent(err.message)}`);
  }
});

// Process OAuth (POST) — replaces processGoogleOAuth function
router.post('/process', auth, async (req, res) => {
  try {
    const { code, state } = req.body;
    if (!code || !state) return res.status(400).json({ error: 'Missing code or state' });

    const decoded = jwt.verify(state, process.env.JWT_SECRET);
    if (!decoded.userId || !decoded.redirectUri) return res.status(401).json({ error: 'Invalid state' });

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: decoded.redirectUri,
      })
    });

    if (!tokenRes.ok) {
      const err = await tokenRes.json();
      return res.status(400).json({ error: err.error_description || 'Token exchange failed' });
    }
    const tokenData = await tokenRes.json();

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    if (!profileRes.ok) return res.status(400).json({ error: 'Failed to fetch Google profile' });
    const profile = await profileRes.json();

    const accountData = {
      user_id: decoded.userId,
      provider: 'google',
      email_address: profile.email,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || null,
      token_expiry: new Date(Date.now() + tokenData.expires_in * 1000).toISOString(),
      status: 'Connected',
    };

    const existing = await ConnectedAccount.findOne({ user_id: decoded.userId, provider: 'google' });
    if (existing) await ConnectedAccount.findByIdAndUpdate(existing._id, accountData);
    else await ConnectedAccount.create(accountData);

    res.json({ success: true, email: profile.email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fetch emails — replaces nxGmail_fetchEmails function
router.post('/fetch-emails', auth, async (req, res) => {
  try {
    const user = req.user;

    const orgProfile = await OrgProfile.findOne({ created_by: user.email });
    if (!orgProfile) return res.status(404).json({ error: 'No org profile found' });

    const settings = await OrgSettings.findOne({ org_id: orgProfile._id.toString() });
    if (!settings?.enable_gmail_backend) return res.status(403).json({ error: 'Gmail backend not enabled' });
    if (settings.intake_mode === 'beta_only') return res.status(403).json({ error: 'Intake mode is beta_only' });

    const account = await ConnectedAccount.findOne({ user_id: user._id.toString(), provider: 'google', status: 'Connected' });
    if (!account) return res.status(404).json({ error: 'No connected Gmail account' });

    let accessToken = account.access_token;

    // Auto-refresh if expiring
    const expiry = new Date(account.token_expiry);
    if (expiry <= new Date(Date.now() + 5 * 60 * 1000) && account.refresh_token) {
      const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          refresh_token: account.refresh_token,
          grant_type: 'refresh_token',
        })
      });

      if (!refreshRes.ok) {
        await ConnectedAccount.findByIdAndUpdate(account._id, { status: 'Error' });
        return res.status(401).json({ error: 'Token refresh failed. Reconnect Gmail.' });
      }

      const refreshData = await refreshRes.json();
      accessToken = refreshData.access_token;
      await ConnectedAccount.findByIdAndUpdate(account._id, {
        access_token: accessToken,
        token_expiry: new Date(Date.now() + refreshData.expires_in * 1000).toISOString(),
      });
    }

    // Search Gmail
    const searchQuery = 'newer_than:14d (subject:campaign OR subject:partnership OR subject:collaboration OR subject:influencer OR subject:sponsored OR subject:brand OR subject:opportunity OR subject:proposal OR subject:deliverables OR subject:contract)';
    const gmailRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(searchQuery)}&maxResults=50`,
      { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } }
    );

    if (!gmailRes.ok) {
      if (gmailRes.status === 401) {
        await ConnectedAccount.findByIdAndUpdate(account._id, { status: 'Error' });
      }
      throw new Error(`Gmail API error: ${gmailRes.status}`);
    }

    const gmailData = await gmailRes.json();
    const messages = gmailData.messages || [];
    let insertedCount = 0;

    for (const msg of messages) {
      try {
        const exists = await EmailIntake.findOne({ external_id: msg.id });
        if (exists) continue;

        const msgRes = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}`,
          { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } }
        );
        if (!msgRes.ok) continue;

        const msgData = await msgRes.json();
        const headers = msgData.payload?.headers || [];
        const getHeader = (name) => headers.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

        const fromRaw = getHeader('From');
        const fromEmail = fromRaw.match(/<(.+)>/)?.[1] || fromRaw.trim();
        const toRaw = getHeader('To');
        const toEmail = toRaw.match(/<(.+)>/)?.[1] || toRaw.trim();
        const dateHeader = getHeader('Date');

        let receivedAt;
        try {
          const d = new Date(dateHeader);
          receivedAt = isNaN(d.getTime()) ? new Date(parseInt(msgData.internalDate)).toISOString() : d.toISOString();
        } catch { receivedAt = new Date(parseInt(msgData.internalDate)).toISOString(); }

        // Extract body
        const extractBody = (payload) => {
          if (!payload) return '';
          if (payload.body?.data) return Buffer.from(payload.body.data, 'base64').toString('utf-8');
          if (payload.parts) {
            for (const part of payload.parts) {
              if (part.mimeType === 'text/plain' && part.body?.data)
                return Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
            for (const part of payload.parts) {
              if (part.mimeType === 'text/html' && part.body?.data) {
                const html = Buffer.from(part.body.data, 'base64').toString('utf-8');
                return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
              }
            }
          }
          return '';
        };

        await EmailIntake.create({
          user_id: user._id.toString(),
          source: 'gmail',
          external_id: msg.id,
          gmail_message_id: msg.id,
          gmail_thread_id: msg.threadId,
          subject: getHeader('Subject'),
          from_email: fromEmail,
          to_email: toEmail,
          snippet: msgData.snippet || '',
          raw_payload_json: JSON.stringify({ headers, snippet: msgData.snippet, body: extractBody(msgData.payload), internalDate: msgData.internalDate }),
          received_at: receivedAt,
          status: 'Queued',
        });
        insertedCount++;
      } catch (e) {
        console.error(`Error processing message ${msg.id}:`, e.message);
      }
    }

    // Update scan time
    await OrgSettings.findByIdAndUpdate(settings._id, {
      gmail_last_scan_at: new Date().toISOString(),
      gmail_status_banner: insertedCount > 0
        ? `Found ${insertedCount} new campaign email(s)`
        : 'Gmail scan completed – no new campaign request emails found',
    });

    await AppEvent.create({
      user_id: user._id.toString(),
      level: 'info',
      source: 'GmailScanner',
      message: `Gmail scan completed: ${insertedCount} new emails found`,
      context_json: JSON.stringify({ org_id: orgProfile._id, emails_found: insertedCount, total: messages.length }),
    });

    res.json({ success: true, emails_found: insertedCount, total_processed: messages.length });
  } catch (err) {
    console.error('Gmail fetch error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
