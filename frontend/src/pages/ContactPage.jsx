import { useState } from 'react';
import { Send, CheckCircle2, AlertCircle, MapPin, Mail, GraduationCap } from 'lucide-react';
import { api } from '../lib/api';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const data = await api.submitContact(form);
      setSuccessMsg(data.message || 'Thank you! Your message has been sent.');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(err.message || 'Failed to send your message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-brand-purple">
          Contact Us
        </span>
        <h1 className="mt-1 text-3xl sm:text-4xl font-light tracking-tight text-brand-heading">
          Get in touch with the team
        </h1>
        <p className="mt-2 text-sm sm:text-base text-brand-muted">
          Questions about connecting an ESP32 robot car, accessing civic pothole data, or partnering
          with our college project? Send us a message.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-4 md:col-span-1">
          <div className="pw-card-purple p-5 space-y-2">
            <GraduationCap className="w-5 h-5 text-brand-purple" />
            <h2 className="text-sm font-semibold text-brand-heading">College</h2>
            <p className="text-sm text-brand-body">
              MGM College of Engineering and Technology (MGMCET), Kamothe, Panvel, Navi Mumbai
            </p>
          </div>

          <div className="pw-card-blue p-5 space-y-2">
            <MapPin className="w-5 h-5 text-brand-blue" />
            <h2 className="text-sm font-semibold text-brand-heading">Region</h2>
            <p className="text-sm text-brand-body">Maharashtra, India</p>
          </div>

          <div className="pw-card p-5 space-y-2">
            <Mail className="w-5 h-5 text-brand-purple" />
            <h2 className="text-sm font-semibold text-brand-heading">Project Email</h2>
            <p className="text-sm text-brand-body">contact@potholewatch.in</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="pw-card p-6 sm:p-8 md:col-span-2 space-y-4">
          {successMsg && (
            <div className="flex items-start gap-2.5 p-4 rounded-btn bg-green-50 border border-green-200 text-sm text-green-800">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-status-fixed" />
              <span>{successMsg}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 p-4 rounded-btn bg-red-50 border border-red-200 text-sm text-status-reported">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-name" className="block text-sm font-medium text-brand-heading mb-1.5">
                Name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={form.name}
                onChange={update('name')}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="block text-sm font-medium text-brand-heading mb-1.5">
                Email
              </label>
              <input
                id="c-email"
                type="email"
                required
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
              />
            </div>
          </div>

          <div>
            <label htmlFor="c-subject" className="block text-sm font-medium text-brand-heading mb-1.5">
              Subject
            </label>
            <input
              id="c-subject"
              type="text"
              required
              value={form.subject}
              onChange={update('subject')}
              placeholder="How can we help?"
              className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple"
            />
          </div>

          <div>
            <label htmlFor="c-message" className="block text-sm font-medium text-brand-heading mb-1.5">
              Message
            </label>
            <textarea
              id="c-message"
              required
              rows={5}
              value={form.message}
              onChange={update('message')}
              placeholder="Write your message here (minimum 10 characters)..."
              className="w-full px-3.5 py-2.5 rounded-btn border border-brand-border text-sm focus:outline-none focus:border-brand-purple resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-btn bg-brand-purple hover:bg-brand-purpleDark disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Sending...' : 'Send message'}
          </button>
        </form>
      </div>
    </div>
  );
}
