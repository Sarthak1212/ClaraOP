import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { motion } from 'framer-motion';
import { auth } from '@/api/api-client';
import { 
  Briefcase, 
  FileText, 
  Shield, 
  DollarSign, 
  Mail, 
  Clock,
  ArrowRight,
  Sparkles,
  Store
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import FeatureSlider from '../components/onboarding/FeatureSlider';
import MarketplaceInterestModal from '../components/marketplace/MarketplaceInterestModal';

const features = [
  {
    icon: Briefcase,
    title: "Campaign Management",
    description: "Keep all your brand deals organized in one place. Track deliverables, deadlines, and payments effortlessly.",
    color: "bg-blue-100 text-blue-600"
  },
  {
    icon: Mail,
    title: "Smart Email Parsing",
    description: "Turn messy brand emails into ready-to-go campaigns. Our AI extracts key details automatically.",
    color: "bg-cyan-100 text-cyan-600"
  },
  {
    icon: FileText,
    title: "Proof & Deliverables",
    description: "Upload screenshots, links, and metrics. No more messy email chains or lost files.",
    color: "bg-emerald-100 text-emerald-600"
  },
  {
    icon: Shield,
    title: "Rights Tracking",
    description: "Track usage rights, expiry dates, and renewals. Never miss a rights deadline again.",
    color: "bg-amber-100 text-amber-600"
  },
  {
    icon: DollarSign,
    title: "Invoice Generation",
    description: "Auto-generate professional invoices. No Excel required, just one click.",
    color: "bg-green-100 text-green-600"
  },
  {
    icon: Clock,
    title: "Payment Tracking",
    description: "Track payment status, send reminders, and never chase brands manually again.",
    color: "bg-violet-100 text-violet-600"
  }
];

export default function Home() {
  const [showInterestModal, setShowInterestModal] = useState(false);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">C</span>
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-800">ClaraOP</h1>
                <p className="text-[9px] text-slate-400 font-medium -mt-0.5 hidden sm:block">Creator Operations</p>
              </div>
            </div>
            <Button 
              onClick={() => window.location.href = "/login"}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold"
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12 sm:py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-blue-600/20">
              <span className="text-white font-bold text-2xl">C</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
              Your Creator Operations,{' '}
              <span className="text-blue-600">Simplified</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-500 max-w-2xl mx-auto mb-8">
              ClaraOP helps influencers and creators manage brand partnerships, track campaigns, 
              generate invoices, and monitor usage rights — all in one platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button 
                onClick={() => window.location.href = "/login"}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-3 font-semibold text-sm"
              >
                Get Started Free
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </motion.div>

          {/* Feature Slider */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-10"
          >
            <FeatureSlider />
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">
              Everything You Need to Run Your Creator Business
            </h2>
            <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto">
              From tracking campaigns to chasing payments, Clara handles it all so you can focus on creating.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="bg-white rounded-xl p-5 border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all duration-200"
              >
                <div className={`w-10 h-10 rounded-lg ${feature.color} flex items-center justify-center mb-3`}>
                  <feature.icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-800 mb-1.5">
                  {feature.title}
                </h3>
                <p className="text-slate-500 text-xs leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">
              How ClaraOP Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { step: "1", title: "Create Your Profile", desc: "Set up your business details, logo, and payment information in minutes." },
              { step: "2", title: "Add Your Campaigns", desc: "Manually add campaigns or let Clara parse them from your emails." },
              { step: "3", title: "Track & Get Paid", desc: "Monitor deliverables, generate invoices, and track payments automatically." }
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.15 }}
                className="text-center"
              >
                <div className="w-11 h-11 rounded-full bg-blue-600 text-white text-lg font-bold flex items-center justify-center mx-auto mb-3">
                  {item.step}
                </div>
                <h3 className="text-sm font-semibold text-slate-800 mb-1.5">
                  {item.title}
                </h3>
                <p className="text-slate-500 text-xs leading-relaxed">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-blue-600 rounded-2xl p-8 sm:p-12 text-center">
            <Sparkles className="w-8 h-8 text-blue-200 mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-3">
              Ready to Simplify Your Creator Business?
            </h2>
            <p className="text-sm text-blue-100 mb-6 max-w-xl mx-auto">
              Join creators who use ClaraOP to manage their brand partnerships and get paid faster.
            </p>
            <Button 
              onClick={() => window.location.href = "/login"}
              className="bg-white text-blue-600 hover:bg-blue-50 rounded-lg px-6 py-3 font-semibold text-sm"
            >
              Start Free Today
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* Marketplace Coming Soon */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-slate-900 rounded-2xl p-8 sm:p-12 text-center"
          >
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mx-auto mb-4">
              <Store className="w-6 h-6 text-white" />
            </div>
            <div className="inline-block bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full mb-3 uppercase tracking-wide">
              Coming Soon
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-3">
              Clara Marketplace
            </h2>
            <p className="text-sm text-slate-300 max-w-xl mx-auto mb-6">
              We're building a dedicated marketplace where brands can discover and connect directly with top creators — no middlemen, no cold emails.
            </p>
            <Button
              onClick={() => setShowInterestModal(true)}
              className="bg-white text-slate-900 hover:bg-slate-100 rounded-lg px-6 py-3 font-semibold text-sm"
            >
              Register Brand Interest
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        </div>
      </section>

      <MarketplaceInterestModal open={showInterestModal} onClose={() => setShowInterestModal(false)} />

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-slate-200">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-xs">C</span>
              </div>
              <span className="font-semibold text-slate-700 text-sm">ClaraOP</span>
            </div>
            <div className="flex items-center gap-6 text-xs text-slate-500">
              <a href="/Info" className="hover:text-slate-700 transition-colors">Privacy Policy</a>
              <a href="/Info" className="hover:text-slate-700 transition-colors">Terms of Service</a>
              <a href="mailto:support@claraop.com" className="hover:text-slate-700 transition-colors">Contact</a>
            </div>
            <p className="text-xs text-slate-400">
              © {new Date().getFullYear()} ClaraOP. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
