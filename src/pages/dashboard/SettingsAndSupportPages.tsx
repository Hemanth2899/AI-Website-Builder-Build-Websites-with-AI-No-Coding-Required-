import { useEffect, useState } from 'react';
import { Check, HelpCircle, MessageSquare, Send, Shield, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import {
  createNotification,
  createSupportTicket,
  listUserTickets,
  updateUserProfileDetails,
} from '../../lib/firestoreService.ts';
import type { SupportTicket } from '../../types/builder.ts';

export function SettingsPage() {
  const { user, profile, subscription, refreshAccount } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [company, setCompany] = useState(profile?.company || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setCompany(profile.company || '');
      setBio(profile.bio || '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!displayName.trim()) {
      setErrorMsg('Display name cannot be empty.');
      return;
    }
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      await updateUserProfileDetails(user.uid, {
        displayName: displayName.trim().slice(0, 120),
        company: company.trim().slice(0, 120),
        bio: bio.trim().slice(0, 500),
      });
      await refreshAccount();
      setSavedMsg('Profile settings saved.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Workspace Settings</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage your creator profile, workspace identity, and active subscription parameters.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-2 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800">
            <User className="w-4 h-4 text-indigo-400" />
            <h2 className="font-display text-base font-semibold text-white">Creator Profile</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Display Name</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                maxLength={120}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Company / Studio</span>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Northstar Digital"
                maxLength={120}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Short Bio</span>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Product designer and founder building SaaS web experiences..."
              maxLength={500}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none"
            />
          </label>

          {errorMsg && (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}
          {savedMsg && (
            <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-950/30 text-xs text-emerald-200 flex items-center gap-2">
              <Check className="w-4 h-4" />
              {savedMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-5 h-fit">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800">
            <Shield className="w-4 h-4 text-indigo-400" />
            <h2 className="font-display text-base font-semibold text-white">Account Identity</h2>
          </div>

          <dl className="space-y-4 text-xs">
            <div>
              <dt className="text-slate-500">Email Address</dt>
              <dd className="text-slate-200 font-medium mt-0.5 break-all">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Workspace Role</dt>
              <dd className="text-slate-200 font-medium mt-0.5 capitalize">{profile?.role || 'user'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Active Subscription</dt>
              <dd className="text-slate-200 font-medium mt-0.5 capitalize">
                {subscription?.plan || profile?.plan || 'free'} · {subscription?.billingCycle || 'monthly'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Monthly AI Quota</dt>
              <dd className="text-slate-200 font-mono tabular-nums mt-0.5">
                {profile?.aiCreditsUsed ?? 0} / {profile?.aiCreditsLimit ?? 15} credits used
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">User ID</dt>
              <dd className="text-slate-400 font-mono mt-0.5 break-all">{user?.uid}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

export function SupportPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportTicket['category']>('builder');
  const [priority, setPriority] = useState<SupportTicket['priority']>('medium');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadTickets = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await listUserTickets(user.uid);
      setTickets(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTickets();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !subject.trim() || !message.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await createSupportTicket({
        uid: user.uid,
        email: user.email || '',
        subject: subject.trim(),
        category,
        priority,
        message: message.trim(),
      });
      await createNotification({
        uid: user.uid,
        title: 'Support ticket submitted',
        message: `Ticket "${subject.trim().slice(0, 60)}" has been logged for review.`,
        category: 'support',
      });
      setSubject('');
      setMessage('');
      setFeedback('Support ticket submitted. Track status updates below.');
      await loadTickets();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Help & Support</h1>
        <p className="text-sm text-slate-400 mt-1">
          Submit a ticket for AI generation, Visual Studio, custom code export, or publishing questions.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-2 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <HelpCircle className="w-4 h-4 text-indigo-400" />
            <h2 className="font-display text-base font-semibold text-white">Open a Ticket</h2>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Subject</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Custom CSS sync question in Monaco"
              required
              maxLength={160}
              className="w-full px-3.5 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportTicket['category'])}
                className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="builder">Visual Editor</option>
                <option value="ai">AI Generation</option>
                <option value="publishing">Publishing</option>
                <option value="billing">Billing</option>
                <option value="account">Account</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as SupportTicket['priority'])}
                className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Details</span>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe the website slug, expected behavior, and any details..."
              required
              maxLength={2000}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none"
            />
          </label>

          {feedback && (
            <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-950/30 text-xs text-emerald-200">
              {feedback}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>

        <div className="lg:col-span-3 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              <h2 className="font-display text-base font-semibold text-white">Your Tickets</h2>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {tickets.length} total
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading support history...</div>
          ) : tickets.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No support tickets yet. Use the form on the left if you need assistance.
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-xl bg-[#070912]/70 border border-slate-800/90 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">{t.subject}</h3>
                      <p className="text-xs text-slate-400 mt-0.5 capitalize">
                        {t.category} · {t.priority} priority
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium capitalize shrink-0 ${
                        t.status === 'resolved'
                          ? 'text-emerald-400'
                          : t.status === 'in_progress'
                            ? 'text-amber-300'
                            : 'text-indigo-400'
                      }`}
                    >
                      {t.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{t.message}</p>
                  {t.adminReply && (
                    <div className="mt-2 p-3 rounded-lg bg-indigo-950/30 border border-indigo-500/30 text-xs text-indigo-200">
                      <div className="font-semibold text-indigo-300 mb-1">Admin Response</div>
                      <p>{t.adminReply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
