import React from "react";
import { Shield, FileText, Mail, ExternalLink, CheckCircle, XCircle } from "lucide-react";

export default function Info() {
  return (
    <div className="max-w-4xl mx-auto font-sans">
      {/* Header */}
      <div className="mb-8 sm:mb-12">
        <div className="flex items-center gap-4 mb-4">
          <Shield className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-sans font-black text-gray-800">
            LEGAL & PRIVACY
          </h1>
        </div>
        <p className="font-sans text-gray-600 text-base sm:text-lg font-semibold">
          Important information about your data and our services
        </p>
      </div>

      <div className="space-y-12">

        {/* Privacy Policy Section */}
        <section className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-6 h-6 text-blue-600" />
            <h2 className="text-2xl sm:text-3xl font-sans font-black text-gray-800">
              Privacy Policy
            </h2>
          </div>

          <div className="prose prose-gray max-w-none space-y-6">

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">1. About ClaraOP</h3>
              <p className="text-gray-700 leading-relaxed">
                ClaraOP ("we", "us", or "our") is a creator operations platform that helps content creators
                and agencies manage campaigns, deliverables, invoices, rights, and content performance metrics.
                This Privacy Policy explains what data we collect, how we use it, and what we do not do with it.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">2. Information We Collect</h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                We collect only the information necessary to provide the ClaraOP service:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li><strong>Account information:</strong> Your name and email address when you sign up.</li>
                <li><strong>Business profile:</strong> Legal name, ABN, trading name, address, bank account details, and logo — entered by you to generate invoices.</li>
                <li><strong>Campaign data:</strong> Campaign titles, brand details, deliverable types, due dates, fees, and status — entered by you to manage your work.</li>
                <li><strong>Deliverable performance metrics:</strong> Platform/channel (e.g. Instagram, TikTok), views achieved, and days taken to achieve those views — entered manually by you or your team.</li>
                <li><strong>Proof files:</strong> Screenshot or PDF files you upload as proof of content delivery.</li>
                <li><strong>Invoice data:</strong> Invoice numbers, amounts, payment status, and related billing information you enter.</li>
                <li><strong>Rights ledger data:</strong> Content usage rights details you record (scope, geography, term, fees).</li>
                <li><strong>Gmail integration (optional):</strong> If you choose to connect your Gmail account, we access your inbox to scan for campaign-related emails (e.g. brand briefs). This is explained in detail in Section 4 below.</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">3. What We Do NOT Collect or Track</h3>
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4 space-y-2">
                {[
                  "We do not collect or track your social media account passwords or credentials.",
                  "We do not automatically scrape or pull performance data from social media platforms (Instagram, TikTok, YouTube, etc.).",
                  "We do not read, store, or analyse personal emails outside of campaign-related content when Gmail is connected.",
                  "We do not sell your data to third parties.",
                  "We do not use your data for advertising or profiling.",
                  "We do not track your location.",
                  "We do not use third-party analytics or tracking pixels on the application.",
                  "We do not share your bank account details with any party other than for generating your invoices within the platform.",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-green-800">{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">4. Gmail Integration (Optional Feature)</h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                ClaraOP offers an optional Gmail integration that allows you to automatically import campaign briefs
                sent to your inbox. This feature:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li>Requires your <strong>explicit consent</strong> — you must connect your Gmail account manually.</li>
                <li>Only reads emails that appear to be <strong>campaign-related briefs</strong> based on keywords and sender patterns.</li>
                <li>Does <strong>not</strong> read, store, or process personal or unrelated emails.</li>
                <li>Does <strong>not</strong> send emails on your behalf unless you explicitly initiate that action.</li>
                <li>Stores a temporary access token and refresh token to maintain the connection, which are encrypted.</li>
                <li>Can be <strong>disconnected at any time</strong> from your account settings, revoking all access.</li>
              </ul>
              <p className="text-gray-700 leading-relaxed mt-3">
                ClaraOP's use of information received from Google APIs adheres to the{" "}
                <a
                  href="https://developers.google.com/terms/api-services-user-data-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline hover:text-blue-700"
                >
                  Google API Services User Data Policy
                </a>
                , including the Limited Use requirements.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">5. How We Use Your Information</h3>
              <div className="space-y-2">
                {[
                  "To provide and maintain the ClaraOP platform and its features.",
                  "To generate invoices, manage campaign workflows, and display your performance metrics.",
                  "To send you transactional emails (e.g. notifications, reminders) that you configure within the platform.",
                  "To improve and develop new features of the service.",
                  "To respond to your support requests.",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-700">{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">6. Data Storage and Security</h3>
              <p className="text-gray-700 leading-relaxed">
                All data is stored securely on cloud infrastructure. We implement appropriate technical and
                organisational measures to protect your personal information against unauthorised access,
                alteration, disclosure, or destruction. All data is encrypted in transit (TLS) and at rest.
                OAuth tokens obtained through the Gmail integration are encrypted before storage.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">7. Data Retention</h3>
              <p className="text-gray-700 leading-relaxed">
                We retain your data for as long as your account is active or as needed to provide services.
                You may request deletion of your account data at any time via the Profile page ("Delete My Data").
                Campaign and invoice data may be retained for a reasonable period to satisfy legal obligations.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">8. Your Rights</h3>
              <p className="text-gray-700 leading-relaxed">
                You have the right to access, correct, export, or delete your personal information at any time.
                You may disconnect the Gmail integration and revoke all associated permissions at any time.
                To exercise these rights, contact us at the email below or use the in-app data tools.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">9. Third-Party Services</h3>
              <p className="text-gray-700 leading-relaxed">
                ClaraOP is built on the Base44 platform for backend infrastructure. We may use Stripe for
                payment processing if payment features are enabled. These services have their own privacy
                policies and are not governed by this document.
              </p>
            </div>

            <div className="bg-blue-50 p-4 rounded-2xl">
              <p className="text-sm text-blue-800 font-medium">
                <strong>Last Updated:</strong> February 2025
              </p>
              <p className="text-sm text-blue-700 mt-2">
                We may update this Privacy Policy from time to time. We will notify users of any material
                changes by posting the new policy on this page.
              </p>
            </div>
          </div>
        </section>

        {/* Terms and Conditions Section */}
        <section className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <FileText className="w-6 h-6 text-purple-600" />
            <h2 className="text-2xl sm:text-3xl font-sans font-black text-gray-800">
              Terms and Conditions
            </h2>
          </div>

          <div className="prose prose-gray max-w-none space-y-6">

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">1. Acceptance of Terms</h3>
              <p className="text-gray-700 leading-relaxed">
                By accessing and using ClaraOP, you accept and agree to be bound by these Terms and Conditions
                and our Privacy Policy. If you do not agree, please do not use the service.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">2. Description of Service</h3>
              <p className="text-gray-700 leading-relaxed">
                ClaraOP is a software-as-a-service (SaaS) platform designed for content creators and creator
                agencies to manage campaigns, deliverables, invoices, rights licences, and content performance
                metrics. The platform is intended for professional business use.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">3. User Accounts</h3>
              <p className="text-gray-700 leading-relaxed">
                You are responsible for maintaining the confidentiality of your account credentials and for all
                activities that occur under your account. You must notify us immediately of any unauthorised use
                of your account. You must not share your account with others.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">4. Acceptable Use</h3>
              <p className="text-gray-700 leading-relaxed mb-3">You agree not to:</p>
              <ul className="list-disc list-inside text-gray-700 space-y-1 ml-4">
                <li>Use the platform for any unlawful purpose or in violation of any applicable laws.</li>
                <li>Attempt to gain unauthorised access to any part of the service or its infrastructure.</li>
                <li>Upload malicious content, viruses, or any code designed to disrupt the service.</li>
                <li>Use the Gmail integration feature to access email accounts you are not authorised to access.</li>
                <li>Misrepresent campaign data, invoice amounts, or performance metrics in a fraudulent manner.</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">5. Gmail Integration Terms</h3>
              <p className="text-gray-700 leading-relaxed">
                If you choose to connect your Gmail account, you authorise ClaraOP to access your Gmail inbox
                solely to identify and import campaign-related emails. You confirm that you are the authorised
                owner of the connected Gmail account. You may disconnect the Gmail integration at any time.
                ClaraOP will not retain Google user data beyond what is necessary to provide the service, and
                will not use Google user data for any purpose that violates Google's API Services User Data Policy.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">6. Data Ownership</h3>
              <p className="text-gray-700 leading-relaxed">
                You retain full ownership of all data you enter into ClaraOP, including campaign records,
                invoices, and performance metrics. ClaraOP does not claim ownership over your business data.
                You grant ClaraOP a limited licence to process your data solely for the purpose of delivering
                the service to you.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">7. Service Availability</h3>
              <p className="text-gray-700 leading-relaxed">
                We strive to maintain high availability of ClaraOP, but we do not guarantee uninterrupted access.
                We may temporarily suspend service for maintenance, updates, or operational reasons.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">8. Limitation of Liability</h3>
              <p className="text-gray-700 leading-relaxed">
                To the maximum extent permitted by law, ClaraOP and its team shall not be liable for any
                indirect, incidental, special, or consequential damages arising from your use of or inability
                to use the service, including loss of data, revenue, or business opportunity. Our total
                liability shall not exceed the amount paid by you for the service in the 12 months preceding
                the claim.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">9. Governing Law</h3>
              <p className="text-gray-700 leading-relaxed">
                These Terms are governed by the laws of New South Wales, Australia. Any disputes arising from
                these Terms shall be subject to the exclusive jurisdiction of the courts of New South Wales.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">10. Modifications</h3>
              <p className="text-gray-700 leading-relaxed">
                ClaraOP may revise these Terms at any time. Continued use of the service after changes are
                posted constitutes your acceptance of the revised Terms. We will notify users of material
                changes via email or in-app notification.
              </p>
            </div>

            <div className="bg-purple-50 p-4 rounded-2xl">
              <p className="text-sm text-purple-800 font-medium">
                <strong>Last Updated:</strong> February 2025
              </p>
              <p className="text-sm text-purple-700 mt-2">
                These terms are subject to change. Continued use of the service after any such changes
                shall constitute your consent to such changes.
              </p>
            </div>
          </div>
        </section>

        {/* Google API Disclosure */}
        <section className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8 border-2 border-blue-100">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-6 h-6 text-blue-500" />
            <h2 className="text-2xl sm:text-3xl font-sans font-black text-gray-800">
              Google API Data Disclosure
            </h2>
          </div>
          <div className="space-y-4 text-gray-700">
            <p className="leading-relaxed">
              ClaraOP's use and transfer of information received from Google APIs to any other app adheres to the{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline hover:text-blue-700"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements.
            </p>
            <p className="font-semibold text-gray-800">Specifically:</p>
            <div className="space-y-2">
              {[
                "We only request Gmail read access (gmail.readonly) to scan for campaign-related emails you have received.",
                "We do not use Gmail data to serve advertisements.",
                "We do not allow humans to read your Gmail data unless you explicitly share it with us for support purposes.",
                "We do not transfer Gmail data to third parties except as necessary to provide the service (e.g. our secure cloud database).",
                "We limit our use of Google user data to the purposes described in this Privacy Policy.",
                "You can revoke ClaraOP's access to your Google account at any time via Google Account settings (myaccount.google.com/permissions).",
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  <p className="text-sm">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Information */}
        <section className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <Mail className="w-6 h-6 text-green-600" />
            <h2 className="text-2xl sm:text-3xl font-sans font-black text-gray-800">
              Contact Us
            </h2>
          </div>

          <div className="text-gray-700">
            <p className="leading-relaxed mb-4">
              If you have any questions about this Privacy Policy, Terms and Conditions,
              or our data practices, please contact us:
            </p>

            <div className="flex flex-col sm:flex-row gap-6 sm:gap-12">
              <div>
                <h4 className="font-sans font-bold text-gray-800 mb-2">Email</h4>
                <a
                  href="mailto:support@claraop.com"
                  className="text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-2"
                >
                  <Mail className="w-4 h-4" />
                  support@claraop.com
                </a>
              </div>

              <div>
                <h4 className="font-sans font-bold text-gray-800 mb-2">Website</h4>
                <a
                  href="https://claraop.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  claraop.com
                </a>
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}