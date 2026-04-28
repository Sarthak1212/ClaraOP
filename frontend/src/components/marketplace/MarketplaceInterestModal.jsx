import React, { useState } from "react";
import { MarketplaceInterest } from "@/api/api-client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2 } from "lucide-react";

export default function MarketplaceInterestModal({ open, onClose }) {
  const [form, setForm] = useState({
    brand_name: "",
    contact_person: "",
    contact_email: "",
    company_website: "",
    message: ""
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.brand_name.trim()) e.brand_name = "Brand name is required";
    if (!form.contact_person.trim()) e.contact_person = "Contact person is required";
    if (!form.contact_email.trim()) e.contact_email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.contact_email)) e.contact_email = "Invalid email address";
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    await MarketplaceInterest.create(form);
    setLoading(false);
    setSubmitted(true);
  };

  const handleClose = () => {
    setForm({ brand_name: "", contact_person: "", contact_email: "", company_website: "", message: "" });
    setSubmitted(false);
    setErrors({});
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        {submitted ? (
          <div className="text-center py-8">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-lg font-sans font-black text-gray-900 mb-2">You're on the list!</h3>
            <p className="text-sm font-sans text-gray-600 mb-4">
              Thanks for your interest in Clara Marketplace. We'll be in touch when we launch.
            </p>
            <Button onClick={handleClose} className="rounded-full px-6 font-sans font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white" >
              Close
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="font-sans font-black text-gray-900">Register Your Interest</DialogTitle>
              <p className="text-xs font-sans text-gray-500 mt-1">Be the first to know when Clara Marketplace launches.</p>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-3 mt-2">
              <div>
                <label className="text-xs font-sans font-semibold text-gray-700 mb-1 block">Brand Name *</label>
                <Input
                  placeholder="e.g. Nike, Atlassian"
                  value={form.brand_name}
                  onChange={e => setForm({ ...form, brand_name: e.target.value })}
                  className="text-sm"
                />
                {errors.brand_name && <p className="text-xs text-blue-600 mt-1">{errors.brand_name}</p>}
              </div>
              <div>
                <label className="text-xs font-sans font-semibold text-gray-700 mb-1 block">Contact Person *</label>
                <Input
                  placeholder="Full name"
                  value={form.contact_person}
                  onChange={e => setForm({ ...form, contact_person: e.target.value })}
                  className="text-sm"
                />
                {errors.contact_person && <p className="text-xs text-blue-600 mt-1">{errors.contact_person}</p>}
              </div>
              <div>
                <label className="text-xs font-sans font-semibold text-gray-700 mb-1 block">Email Address *</label>
                <Input
                  type="email"
                  placeholder="you@yourcompany.com"
                  value={form.contact_email}
                  onChange={e => setForm({ ...form, contact_email: e.target.value })}
                  className="text-sm"
                />
                {errors.contact_email && <p className="text-xs text-blue-600 mt-1">{errors.contact_email}</p>}
              </div>
              <div>
                <label className="text-xs font-sans font-semibold text-gray-700 mb-1 block">Company Website</label>
                <Input
                  placeholder="https://yourcompany.com"
                  value={form.company_website}
                  onChange={e => setForm({ ...form, company_website: e.target.value })}
                  className="text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-sans font-semibold text-gray-700 mb-1 block">Anything else you'd like us to know?</label>
                <Textarea
                  placeholder="Tell us about your creator marketing goals..."
                  value={form.message}
                  onChange={e => setForm({ ...form, message: e.target.value })}
                  className="text-sm h-20 resize-none"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full rounded-full font-sans font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white"
              >
                {loading ? "Submitting..." : "Register My Interest"}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}