import { format, addDays } from "date-fns";
import { Campaign, Deliverable, ProofPacket, Invoice, RightsLedger, OrgProfiles, InvoiceTemplates, Brand, User, OrgSettings, nx_email_intake_queue, nx_parsed_campaign_drafts, nx_app_events, nxGmail_fetchEmails } from "@/api/api-client";

export class AutomationEngine {
  // A1. Campaign → Check and Create Invoice (Modified to create invoice with partial proof)
  static async checkAndCreateInvoice(campaignId) {
    try {
      const campaigns = await Campaign.list();
      const campaign = campaigns.find(c => c.id === campaignId);
      
      if (!campaign) {
        return { success: false, reason: 'Campaign not found' };
      }

      // Check if invoice already exists
      const existingInvoices = await Invoice.filter({ campaign_id: campaignId });
      if (existingInvoices.length > 0) {
        return { success: false, reason: 'Invoice already exists for this campaign' };
      }

      // Get current user and their org profile
      const currentUser = await User.me();
      const orgProfiles = await OrgProfiles.list();
      const userOrgProfile = orgProfiles.find(p => p.created_by === currentUser.email);
      
      if (!userOrgProfile) {
        return { success: false, reason: 'User org profile not found. Please complete your business profile first.' };
      }

      // Get default template for this org
      const invoiceTemplates = await InvoiceTemplates.filter({ org_id: userOrgProfile.id });
      const defaultTemplate = invoiceTemplates.find(t => t.is_default) || invoiceTemplates[0];

      // Modified: Only check for rights blocking, not proof completion
      if (campaign.auto_block_invoicing_until_rights) {
        const rightsLedger = await RightsLedger.filter({ campaign_id: campaignId });
        if (rightsLedger.length === 0) {
          return { success: false, reason: 'Blocked: No rights logged' };
        }
      }

      // Calculate invoice amounts
      const feeExGst = campaign.total_fee_agreed || 0;
      const gstRate = (campaign.gst_percent || 10) / 100;
      const gstAmount = userOrgProfile.gst_registered ? feeExGst * gstRate : 0;
      const totalIncGst = feeExGst + gstAmount;

      // Generate invoice number
      const invoiceCount = await Invoice.list();
      const invoiceNumber = `INV-${String(invoiceCount.length + 1).padStart(4, '0')}`;

      // Create invoice with org profile data
      const invoiceData = {
        campaign_id: campaignId,
        org_id: userOrgProfile.id,
        template_id: defaultTemplate?.id || null,
        invoice_number: invoiceNumber,
        issue_date: format(new Date(), 'yyyy-MM-dd'),
        due_date: format(addDays(new Date(), userOrgProfile.payment_terms_days || 14), 'yyyy-MM-dd'),
        amount_ex_gst: feeExGst,
        gst_amount: gstAmount,
        amount_inc_gst: totalIncGst,
        status: 'Draft',
        can_send: true,
        header_label_seller: userOrgProfile.invoice_label_seller,
        header_label_seller_sub: userOrgProfile.invoice_label_seller_sub,
        header_label_buyer: userOrgProfile.invoice_label_buyer,
        automation_notes: `Auto-created on ${format(new Date(), 'dd MMM yyyy HH:mm')} AEST`
      };

      const newInvoice = await Invoice.create(invoiceData);

      // Update campaign status
      await Campaign.update(campaignId, {
        status: 'Invoiced',
        automation_notes: `${campaign.automation_notes || ''}\nInvoice #${invoiceNumber} auto-created on ${format(new Date(), 'dd MMM yyyy HH:mm')} AEST`
      });

      return { success: true, invoice: newInvoice };
    } catch (error) {
      console.error('Error creating invoice:', error);
      return { success: false, reason: error.message };
    }
  }

  // A2. Deliverable → Compile Proof Packet (Modified to trigger invoice creation on any proof)
  static async updateProofPacket(deliverableId) {
    try {
      const deliverables = await Deliverable.list();
      const deliverable = deliverables.find(d => d.id === deliverableId);
      
      if (!deliverable) {
        return { success: false, reason: 'Deliverable not found' };
      }

      if (!deliverable.post_url && (!deliverable.proof_files || deliverable.proof_files.length === 0)) {
        return { success: false, reason: 'No proof content to compile' };
      }

      // Find or create proof packet for campaign
      let proofPackets = await ProofPacket.filter({ campaign_id: deliverable.campaign_id });
      let proofPacket = proofPackets[0];

      // Get campaign and brand info for packet compilation
      const campaigns = await Campaign.list();
      const campaign = campaigns.find(c => c.id === deliverable.campaign_id);
      const brands = await Brand.list();
      const brand = brands.find(b => b.id === campaign?.brand_id);

      // Get ALL deliverables for this campaign to compile complete packet
      const campaignDeliverables = deliverables.filter(d => d.campaign_id === deliverable.campaign_id);
      
      // Include deliverables that have EITHER post_url OR proof_files
      const allEvidenceData = campaignDeliverables
        .filter(d => {
          const hasPostUrl = d.post_url && d.post_url.trim() !== '';
          const hasProofFiles = d.proof_files && Array.isArray(d.proof_files) && d.proof_files.length > 0;
          return hasPostUrl || hasProofFiles;
        })
        .map(d => {
          // Parse metrics if it's a string
          let metrics = {};
          if (d.metrics_json) {
            try {
              metrics = typeof d.metrics_json === 'string' ? JSON.parse(d.metrics_json) : d.metrics_json;
            } catch (e) {
              console.warn('Failed to parse metrics for deliverable:', d.id);
              metrics = {};
            }
          }

          return {
            deliverable_id: d.id,
            type: d.type,
            post_url: d.post_url || null,
            proof_files: Array.isArray(d.proof_files) ? d.proof_files : [],
            metrics: metrics,
            status: d.status,
            due_date: d.due_date,
            updated_at: d.updated_date || new Date().toISOString()
          };
        });

      // Compile packet metadata
      const packetMetadata = {
        campaign_title: campaign?.title,
        brand_name: brand?.name,
        compiled_at: new Date().toISOString(),
        total_deliverables: campaignDeliverables.length,
        deliverables_with_proof: allEvidenceData.length
      };

      const packetData = {
        metadata: packetMetadata,
        deliverables: allEvidenceData
      };

      if (!proofPacket) {
        proofPacket = await ProofPacket.create({
          campaign_id: deliverable.campaign_id,
          evidence_json: JSON.stringify(packetData),
          compiled_at: new Date().toISOString()
        });
      } else {
        await ProofPacket.update(proofPacket.id, {
          evidence_json: JSON.stringify(packetData),
          compiled_at: new Date().toISOString()
        });
      }

      // Link deliverable to proof packet
      await Deliverable.update(deliverableId, {
        proof_packet_id: proofPacket.id
      });

      // Modified: Update proof status and trigger invoice creation when ANY proof is added
      const deliverablesWithProof = campaignDeliverables.filter(d => {
        const hasPostUrl = d.post_url && d.post_url.trim() !== '';
        const hasProofFiles = d.proof_files && Array.isArray(d.proof_files) && d.proof_files.length > 0;
        return hasPostUrl || hasProofFiles;
      });
      
      // Update proof status
      let proofStatus = 'Pending';
      if (deliverablesWithProof.length > 0) {
        proofStatus = deliverablesWithProof.length === campaignDeliverables.length ? 'Complete' : 'Partial';
      }

      await Campaign.update(deliverable.campaign_id, {
        proof_status: proofStatus,
        automation_notes: `${campaign?.automation_notes || ''}\nProof added for deliverable on ${format(new Date(), 'dd MMM yyyy HH:mm')} AEST (${deliverablesWithProof.length}/${campaignDeliverables.length} with proof)`
      });

      // NEW: Trigger invoice creation when ANY proof is added (not just when complete)
      if (deliverablesWithProof.length > 0) {
        const invoiceResult = await this.checkAndCreateInvoice(deliverable.campaign_id);
        if (invoiceResult.success) {
          console.log('Invoice auto-created:', invoiceResult.invoice.invoice_number);
        } else {
          console.log('Invoice not created:', invoiceResult.reason);
        }
      }

      return { success: true, proofPacket };
    } catch (error) {
      console.error('Error updating proof packet:', error);
      return { success: false, reason: error.message };
    }
  }

  // A3. Check Expiring Rights
  static async checkExpiringRights() {
    try {
      const rightsLedger = await RightsLedger.list();
      const today = new Date();
      
      return rightsLedger
        .filter(r => !r.voided && r.reminder_enabled && r.end_date)
        .map(r => {
          const endDate = new Date(r.end_date);
          const daysToExpiry = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
          const isExpired = daysToExpiry < 0;
          
          return {
            ...r,
            days_to_expiry: daysToExpiry,
            is_expired: isExpired
          };
        })
        .filter(r => r.days_to_expiry <= 30);
    } catch (error) {
      console.error('Error checking expiring rights:', error);
      return [];
    }
  }

  // NEW: Beta Intake Functionality
  static async scanBetaForCampaigns(userId) {
    try {
      // Get user and org settings to check intake mode
      const currentUser = await User.me();
      
      const orgProfiles = await OrgProfiles.filter({ created_by: currentUser.email });
      const orgProfile = orgProfiles[0];
      
      if (!orgProfile) {
        throw new Error('No organization profile found');
      }

      const orgSettings = await OrgSettings.filter({ org_id: orgProfile.id });
      const settings = orgSettings[0];

      // Check if beta intake is enabled
      if (settings && !settings.enable_beta_intake) {
        throw new Error('Beta intake is disabled for this organization.');
      }

      if (settings && settings.intake_mode === 'gmail_only') {
        throw new Error('Intake mode is set to Gmail only, Beta intake is not allowed.');
      }

      // Generate mock emails with UUIDs
      const mockEmails = [
        {
          external_id: `beta_${crypto.randomUUID()}`,
          subject: "Brand Partnership Opportunity - Spring Campaign",
          from_email: "partnerships@beautybrand.com",
          to_email: currentUser.email,
          snippet: "We're excited to partner with you for our spring product launch. Budget: $4,500 AUD, timeline: 3 weeks. Please let us know your availability!",
          received_at: new Date().toISOString()
        },
        {
          external_id: `beta_${crypto.randomUUID()}`,
          subject: "Campaign Request - Fitness App Promotion",
          from_email: "marketing@fitnessapp.com",
          to_email: currentUser.email,
          snippet: "Hi! We'd love to work with you to promote our new fitness tracking app. Compensation: $2,800 AUD, deliverables include 2 IG posts and 3 stories.",
          received_at: new Date(Date.now() - 2 * 3600000).toISOString()
        },
        {
          external_id: `beta_${crypto.randomUUID()}`,
          subject: "Influencer Collaboration - Sustainable Fashion Brand",
          from_email: "hello@ecofashion.com.au",
          to_email: currentUser.email,
          snippet: "We're launching our sustainable clothing line and would love your authentic voice to help spread awareness. Budget: $6,200 AUD.",
          received_at: new Date(Date.now() - 24 * 3600000).toISOString()
        }
      ];

      let insertedCount = 0;

      for (const email of mockEmails) {
        try {
          // Check for duplicates
          const existingById = await nx_email_intake_queue.filter({ 
            external_id: email.external_id
          });

          if (existingById.length > 0) {
            continue;
          }

          // Insert the beta email
          await nx_email_intake_queue.create({
            ...email,
            user_id: currentUser.id,
            source: "beta",
            status: "Queued",
            raw_payload_json: JSON.stringify({ mock: true, generated_at: new Date().toISOString() })
          });
          insertedCount++;
        } catch (error) {
          console.error('Error inserting beta email:', error);
        }
      }

      // Log the beta scan
      await nx_app_events.create({
        user_id: currentUser.id,
        level: "info",
        source: "BetaIntake",
        message: `Beta scan completed: ${insertedCount} new mock email(s) generated`,
        context_json: JSON.stringify({
          org_id: orgProfile.id,
          mode: settings?.intake_mode || 'beta_only',
          emails_generated: insertedCount
        })
      });

      return { 
        success: true, 
        emails_found: insertedCount,
        source: 'beta'
      };
      
    } catch (error) {
      console.error('Beta scan failed:', error);
      
      // Log error
      try {
        const currentUser = await User.me(); // Re-fetch for logging if original fetch failed or if currentUser is not available in scope
        await nx_app_events.create({
          user_id: currentUser.id,
          level: "error",
          source: "BetaIntake",
          message: `Beta scan failed: ${error.message}`,
          context_json: JSON.stringify({ error: error.message })
        });
      } catch (logError) {
        console.error('Failed to log error:', logError);
      }
      
      throw error;
    }
  }

  // Modified: Gmail Scanning Functionality (delegates to backend function)
  static async scanGmailForCampaigns() { // Removed userId parameter
    try {
      // Delegate to the actual Gmail fetching function
      const result = await nxGmail_fetchEmails({}); // Assuming nxGmail_fetchEmails handles user context internally
      return {
        success: true,
        emails_found: result.emails_found || 0,
        source: 'gmail'
      };
    } catch (error) {
      console.error('Gmail scan failed:', error);
      // Log app event for failure
      let currentUser;
      try {
        currentUser = await User.me();
        await nx_app_events.create({
          user_id: currentUser.id,
          level: "error",
          source: "GmailScanner",
          message: `Gmail scan failed: ${error.message}`,
          context_json: JSON.stringify({ error: error.message })
        });
      } catch (userError) {
        console.error("Error logging Gmail scan failure, could not get current user:", userError);
      }
      throw error;
    }
  }

  // Process Email Queue using LLM
  static async processEmailQueue() {
    const { InvokeLLM } = await import('@/api/api-client');
    let currentUser;
    try {
      currentUser = await User.me();
      
      const queuedEmails = await nx_email_intake_queue.filter({ 
        user_id: currentUser.id, 
        status: "Queued" 
      });

      let draftsCreated = 0;

      for (const email of queuedEmails) {
        try {
          let rawPayload = {};
          try { rawPayload = JSON.parse(email.raw_payload_json || '{}'); } catch(e) {}
          const bodyContent = rawPayload.body || email.snippet || '';
          const emailBody = `Subject: ${email.subject}\nFrom: ${email.from_email}\nReceived: ${email.received_at}\n\n${bodyContent}`;

          const prompt = `You are an AI email parser for ClaraOP.

Your task is to analyze inbound emails and determine whether the email is a brand collaboration or campaign opportunity.

If it is a campaign or paid partnership inquiry, extract structured deal information.

Return ONLY valid JSON. No explanations. No markdown.

---

STEP 1: Determine if this email is a campaign request.

Mark is_campaign = true if the email contains:
- collaboration
- partnership
- paid post
- sponsored
- campaign
- brand deal
- influencer opportunity
- proposal
- usage rights
- contract
- deliverables
- compensation
- rate inquiry

If none of these are clearly present, mark is_campaign = false.

---

STEP 2: If is_campaign = true, extract:

{
  "is_campaign": true,
  "brand_name": "",
  "agency_name": "",
  "contact_name": "",
  "deliverables": [{ "type": "", "quantity": 0 }],
  "budget_amount": null,
  "currency": "",
  "usage_rights": "",
  "paid_ads_rights": false,
  "exclusivity": "",
  "territory": "",
  "deadline": "",
  "payment_terms": "",
  "missing_fields": [],
  "confidence_score": 0.0
}

---

Extraction Rules:
- If budget is missing, set budget_amount = null and add "budget" to missing_fields.
- If deliverables unclear, add "deliverables" to missing_fields.
- If deadline missing, add "deadline" to missing_fields.
- If usage rights unclear, add "usage_rights" to missing_fields.
- If currency not specified, infer AUD unless clearly stated otherwise (this is an Australian platform).
- For deadline, always output in YYYY-MM-DD format if a date is present.
- For brand_name: if email is from an agency, extract client brand as brand_name and agency as agency_name.
- For deliverables type, use specific platform names like "IG Reel", "IG Stories", "TikTok Video", "YouTube Video".

Confidence score:
0.9–1.0 = clear structured campaign
0.6–0.8 = partially clear
0.3–0.5 = vague
0.0–0.2 = not a campaign

If not a campaign, return:
{ "is_campaign": false, "confidence_score": 0.0 }

---

Email to analyze:
${emailBody}`;

          const parsed = await InvokeLLM({
            prompt,
            response_json_schema: {
              type: "object",
              properties: {
                is_campaign: { type: "boolean" },
                brand_name: { type: "string" },
                agency_name: { type: "string" },
                contact_name: { type: "string" },
                deliverables: { type: "array", items: { type: "object" } },
                budget_amount: { type: "number" },
                currency: { type: "string" },
                usage_rights: { type: "string" },
                paid_ads_rights: { type: "boolean" },
                exclusivity: { type: "string" },
                territory: { type: "string" },
                deadline: { type: "string" },
                payment_terms: { type: "string" },
                missing_fields: { type: "array", items: { type: "string" } },
                confidence_score: { type: "number" }
              }
            }
          });

          if (parsed.is_campaign && parsed.confidence_score > 0.3) {
            const campaignTitle = parsed.brand_name
              ? `${parsed.brand_name} Campaign`
              : email.subject;

            await nx_parsed_campaign_drafts.create({
              user_id: currentUser.id,
              intake_id: email.id,
              brand_name: parsed.brand_name || null,
              brand_contact_name: parsed.contact_name || null,
              brand_contact_email: email.from_email,
              campaign_title: campaignTitle,
              amount_value: parsed.budget_amount || null,
              currency: parsed.currency || "AUD",
              due_date: parsed.deadline || null,
              po_number: null,
              notes: [
                parsed.usage_rights ? `Usage rights: ${parsed.usage_rights}` : null,
                parsed.exclusivity ? `Exclusivity: ${parsed.exclusivity}` : null,
                parsed.territory ? `Territory: ${parsed.territory}` : null,
                parsed.payment_terms ? `Payment terms: ${parsed.payment_terms}` : null,
                parsed.agency_name ? `Agency: ${parsed.agency_name}` : null,
                parsed.missing_fields?.length ? `Missing: ${parsed.missing_fields.join(', ')}` : null,
                parsed.deliverables?.length ? `Deliverables: ${parsed.deliverables.map(d => `${d.quantity || 1}x ${d.type}`).join(', ')}` : null,
              ].filter(Boolean).join('\n') || null,
              parse_confidence: parsed.confidence_score,
              approval_status: "Pending"
            });

            draftsCreated++;
            await nx_email_intake_queue.update(email.id, { status: "Parsed" });

            await nx_app_events.create({
              user_id: currentUser.id,
              level: "info",
              source: "EmailParser",
              message: `Campaign draft created from email: ${email.subject}`,
              context_json: JSON.stringify({ 
                email_id: email.id,
                confidence: parsed.confidence_score,
                brand: parsed.brand_name,
                missing_fields: parsed.missing_fields
              })
            });
          } else {
            await nx_email_intake_queue.update(email.id, { 
              status: "Rejected",
              reason: parsed.is_campaign ? "Low parsing confidence" : "Not a campaign email"
            });

            await nx_app_events.create({
              user_id: currentUser.id,
              level: "warn",
              source: "EmailParser",
              message: `Email rejected: ${email.subject}`,
              context_json: JSON.stringify({ 
                email_id: email.id,
                is_campaign: parsed.is_campaign,
                confidence: parsed.confidence_score
              })
            });
          }
        } catch (parseError) {
          await nx_email_intake_queue.update(email.id, { 
            status: "Failed",
            reason: parseError.message
          });

          await nx_app_events.create({
            user_id: currentUser.id,
            level: "error",
            source: "EmailParser",
            message: `Failed to process email: ${email.subject}`,
            context_json: JSON.stringify({ email_id: email.id, error: parseError.message })
          });
        }
      }

      await nx_app_events.create({
        user_id: currentUser.id,
        level: "info",
        source: "EmailParser",
        message: `Email queue processed. ${draftsCreated} drafts created from ${queuedEmails.length} emails`,
        context_json: JSON.stringify({ emails_processed: queuedEmails.length, drafts_created: draftsCreated })
      });

      return { drafts_created: draftsCreated };
    } catch (error) {
      if (currentUser) {
        await nx_app_events.create({
          user_id: currentUser.id,
          level: "error",
          source: "EmailParser",
          message: "Email queue processing failed",
          context_json: JSON.stringify({ error: error.message })
        });
      }
      throw error;
    }
  }
}