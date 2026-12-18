import React, { useEffect, useState } from 'react';
import { Check, Mail, UserPlus, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import {
  listUserWebsites,
  listWorkspaceInvitations,
  respondToInvitation,
  sendWebsiteInvitation,
} from '../../lib/firestoreService.ts';
import type { InvitationRecord, Website } from '../../types/builder.ts';

export function TeamWorkspacePage() {
  const { user } = useAuth();
  const [websites, setWebsites] = useState<Website[]>([]);
  const [sent, setSent] = useState<InvitationRecord[]>([]);
  const [received, setReceived] = useState<InvitationRecord[]>([]);
  const [selectedWebsiteId, setSelectedWebsiteId] = useState('');
  const [inviteeEmail, setInviteeEmail] = useState('');
  const [role, setRole] = useState<'editor' | 'viewer'>('editor');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    const [sites, invs] = await Promise.all([
      listUserWebsites(user.uid),
      listWorkspaceInvitations(user.uid, user.email || ''),
    ]);
    setWebsites(sites);
    if (sites[0] && !selectedWebsiteId) setSelectedWebsiteId(sites[0].id);
    setSent(invs.sent);
    setReceived(invs.received);
  };

  useEffect(() => {
    void load();
  }, [user]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedWebsiteId || !inviteeEmail.trim()) return;
    const targetSite = websites.find((w) => w.id === selectedWebsiteId);
    if (!targetSite) return;
    setSending(true);
    setFeedback(null);
    try {
      await sendWebsiteInvitation({
        website: targetSite,
        inviterEmail: user.email || '',
        inviteeEmail: inviteeEmail.trim(),
        role,
      });
      setInviteeEmail('');
      setFeedback(`Invitation sent to ${inviteeEmail.trim()}.`);
      await load();
    } catch (err: any) {
      setFeedback(err?.message || 'Failed to send invitation.');
    } finally {
      setSending(false);
    }
  };

  const handleRespond = async (inv: InvitationRecord, accept: boolean) => {
    if (!user) return;
    await respondToInvitation({
      invitation: inv,
      uid: user.uid,
      email: user.email || '',
      accept,
    });
    await load();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Team Workspace</h1>
        <p className="text-sm text-slate-400 mt-1">
          Invite collaborators to edit or review specific websites with role-based permissions.
        </p>
      </div>

      {/* Invite Form */}
      <form
        onSubmit={(e) => void handleInvite(e)}
        className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <UserPlus className="w-4 h-4 text-indigo-400" />
          <span>Invite Collaborator</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs text-slate-400 mb-1.5">Website</label>
            <select
              value={selectedWebsiteId}
              onChange={(e) => setSelectedWebsiteId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
              required
            >
              {websites.length === 0 ? (
                <option value="">No websites available</option>
              ) : (
                websites.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs text-slate-400 mb-1.5">Teammate Email</label>
            <input
              type="email"
              value={inviteeEmail}
              onChange={(e) => setInviteeEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'editor' | 'viewer')}
              className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={sending || websites.length === 0}
              className="w-full py-2 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white"
            >
              {sending ? 'Sending...' : 'Send Invite'}
            </button>
          </div>
        </div>
        {feedback && <p className="text-xs text-indigo-300">{feedback}</p>}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Received Invitations */}
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Invitations for You</h2>
          {received.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No pending invitations.</p>
          ) : (
            <div className="space-y-3">
              {received.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 rounded-lg bg-[#070912] border border-slate-800 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{inv.websiteName}</p>
                    <p className="text-xs text-slate-400">
                      From {inv.inviterEmail} · Role: {inv.role} · {inv.status}
                    </p>
                  </div>
                  {inv.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleRespond(inv, true)}
                        className="p-2 rounded-lg bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30"
                        title="Accept"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRespond(inv, false)}
                        className="p-2 rounded-lg bg-red-600/20 text-red-300 hover:bg-red-600/30"
                        title="Decline"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sent Invitations */}
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Sent Invitations</h2>
          {sent.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Mail className="w-6 h-6 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-500">Invitations you send will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sent.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 rounded-lg bg-[#070912] border border-slate-800 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{inv.inviteeEmail}</p>
                    <p className="text-xs text-slate-400">
                      {inv.websiteName} · {inv.role}
                    </p>
                  </div>
                  <span className="text-xs font-mono capitalize text-slate-300">{inv.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
