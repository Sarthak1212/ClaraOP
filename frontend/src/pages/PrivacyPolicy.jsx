import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Shield, FileText, Mail, ExternalLink, CheckCircle, XCircle, ArrowLeft } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50">

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to={createPageUrl("Home")} className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <img
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68b2feb827137ce8af7e1c97/75306ff6f_ClaraOPv2.png"
              alt="ClaraOP Logo"
              className="w-7 h-7 rounded-lg"
            />
            <span className="text-sm font-sans font-black text-blue-600">ClaraOP</span>
          </Link>
          <Link to={createPageUrl("Home")} className="flex items-center gap-1 text-sm font-sans text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 font-sans space-y-10">

        {/* Page Title */}
        <div className="flex items-center gap-4">
          <Shield className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl sm:text-4xl font-sans font-black text-gray-800">Legal & Privacy</h1>
        </div>

        {/* Privacy Policy */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-6 h-6 text-blue-600" />
            <h2 className="text-2xl font-sans font-black text-gray-800">Privacy Policy</h2>
          </div>
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">1. About ClaraOP</h3>
              <p className="text-gray-700 leading-relaxed">
                ClaraOP ("we", "us", or "our") is a creator operations platform that helps content creators and agencies manage campaigns, deliverables, invoices, rights, and content performance metrics. This Privacy Policy explains what data we collect, how we use it, and what we do not do with it.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">2. Information We Collect</h3>
              <p className="text-gray-700 leading-relaxed mb-3">We collect only the information necessary to provide the ClaraOP service:</p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li><strong>Account information:</strong> Your name and email address when you sign up.</li>
                <li><strong>Business profile:</strong> Legal name, ABN, trading name, address, bank account details, and logo — entered by you to generate invoices.</li>
                <li><strong>Campaign data:</strong> Campaign titles, brand details, deliverable types, due dates, fees, and status — entered by you to manage your work.</li>
                <li><strong>Deliverable performance metrics:</strong> Platform/channel (e.g. Instagram, TikTok), views achieved, and days taken to achieve those views — entered manually by you or your team.</li>
                <li><strong>Proof files:</strong> Screenshot or PDF files you upload as proof of content delivery.</li>
                <li><strong>Invoice data:</strong> Invoice numbers, amounts, payment status, and related billing information you enter.</li>
                <li><strong>Rights ledger data:</strong> Content usage rights details you record (scope, geography, term, fees).</li>
                <li><strong>Gmail integration (optional):</strong> If you choose to connect your Gmail account, we access your inbox to scan for campaign-related emails. This is explained in detail in Section 4 below.</li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">3. What We Do NOT Collect or Track</h3>
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4 space-y-2">
                {[
                  "We do not collect or track your social media account passwords or credentials.",
                  "We do not automatically scrape or pull performance data from social media platforms.",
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
              <p className="text-gray-700 leading-relaxed mb-3">ClaraOP offers an optional Gmail integration that allows you to automatically import campaign briefs sent to your inbox. This feature:</p>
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
                <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-700">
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
                All data is stored securely on cloud infrastructure. We implement appropriate technical and organisational measures to protect your personal information against unauthorised access, alteration, disclosure, or destruction. All data is encrypted in transit (TLS) and at rest. OAuth tokens obtained through the Gmail integration are encrypted before storage.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">7. Data Retention</h3>
              <p className="text-gray-700 leading-relaxed">
                We retain your data for as long as your account is active or as needed to provide services. You may request deletion of your account data at any time via the Profile page ("Delete My Data"). Campaign and invoice data may be retained for a reasonable period to satisfy legal obligations.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">8. Your Rights</h3>
              <p className="text-gray-700 leading-relaxed">
                You have the right to access, correct, export, or delete your personal information at any time. You may disconnect the Gmail integration and revoke all associated permissions at any time. To exercise these rights, contact us at the email below or use the in-app data tools.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">9. Third-Party Services</h3>
              <p className="text-gray-700 leading-relaxed">
                ClaraOP is built on the Base44 platform for backend infrastructure. We may use Stripe for payment processing if payment features are enabled. These services have their own privacy policies and are not governed by this document.
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-2xl">
              <p className="text-sm text-blue-800 font-medium"><strong>Last Updated:</strong> February 2025</p>
              <p className="text-sm text-blue-700 mt-2">We may update this Privacy Policy from time to time. We will notify users of any material changes by posting the new policy on this page.</p>
            </div>
          </div>
        </section>

        {/* Google API Disclosure */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 border-2 border-blue-100">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-6 h-6 text-blue-500" />
            <h2 className="text-2xl font-sans font-black text-gray-800">Google API Data Disclosure</h2>
          </div>
          <div className="space-y-4 text-gray-700">
            <p className="leading-relaxed">
              ClaraOP's use and transfer of information received from Google APIs to any other app adheres to the{" "}
              <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-700">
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

        {/* Terms and Conditions */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <FileText className="w-6 h-6 text-purple-600" />
            <h2 className="text-2xl font-sans font-black text-gray-800">Terms and Conditions</h2>
          </div>
          <div className="space-y-6">
            {[
              { title: "1. Acceptance of Terms", text: "By accessing and using ClaraOP, you accept and agree to be bound by these Terms and Conditions and our Privacy Policy. If you do not agree, please do not use the service." },
              { title: "2. Description of Service", text: "ClaraOP is a software-as-a-service (SaaS) platform designed for content creators and creator agencies to manage campaigns, deliverables, invoices, rights licences, and content performance metrics. The platform is intended for professional business use." },
              { title: "3. User Accounts", text: "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You must notify us immediately of any unauthorised use of your account. You must not share your account with others." },
              { title: "6. Data Ownership", text: "You retain full ownership of all data you enter into ClaraOP, including campaign records, invoices, and performance metrics. ClaraOP does not claim ownership over your business data. You grant ClaraOP a limited licence to process your data solely for the purpose of delivering the service to you." },
              { title: "7. Service Availability", text: "We strive to maintain high availability of ClaraOP, but we do not guarantee uninterrupted access. We may temporarily suspend service for maintenance, updates, or operational reasons." },
              { title: "8. Limitation of Liability", text: "To the maximum extent permitted by law, ClaraOP and its team shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of or inability to use the service. Our total liability shall not exceed the amount paid by you for the service in the 12 months preceding the claim." },
              { title: "9. Governing Law", text: "These Terms are governed by the laws of New South Wales, Australia. Any disputes arising from these Terms shall be subject to the exclusive jurisdiction of the courts of New South Wales." },
              { title: "10. Modifications", text: "ClaraOP may revise these Terms at any time. Continued use of the service after changes are posted constitutes your acceptance of the revised Terms." },
            ].map((item) => (
              <div key={item.title}>
                <h3 className="text-lg font-sans font-bold text-gray-800 mb-3">{item.title}</h3>
                <p className="text-gray-700 leading-relaxed">{item.text}</p>
              </div>
            ))}
            <div className="bg-purple-50 p-4 rounded-2xl">
              <p className="text-sm text-purple-800 font-medium"><strong>Last Updated:</strong> February 2025</p>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <Mail className="w-6 h-6 text-green-600" />
            <h2 className="text-2xl font-sans font-black text-gray-800">Contact Us</h2>
          </div>
          <p className="text-gray-700 leading-relaxed mb-4">
            If you have any questions about this Privacy Policy, Terms and Conditions, or our data practices, please contact us:
          </p>
          <div className="flex flex-col sm:flex-row gap-6 sm:gap-12">
            <div>
              <h4 className="font-sans font-bold text-gray-800 mb-2">Email</h4>
              <a href="mailto:support@claraop.com" className="text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-2">
                <Mail className="w-4 h-4" />
                support@claraop.com
              </a>
            </div>
            <div>
              <h4 className="font-sans font-bold text-gray-800 mb-2">Website</h4>
              <a href="https://claraop.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-2">
                <ExternalLink className="w-4 h-4" />
                claraop.com
              </a>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}