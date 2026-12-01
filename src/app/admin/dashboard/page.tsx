'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_VOTING_URL,
  DEFAULT_WHATSAPP_TEMPLATE,
  formatWhatsAppMessage,
  buildWaMeUrl,
} from '@/lib/whatsapp';
import { compressImageFile } from '@/lib/imageUpload';
import CandidateAvatar from '@/components/CandidateAvatar';

interface CandidateResult {
  id: number;
  name: string;
  position: string;
  imageUrl?: string | null;
  rawVotes: number;
  weightedVotes: number;
  percentage: number;
}

interface CandidateItem {
  id: number;
  name: string;
  position: 'president' | 'secretary';
  imageUrl?: string | null;
  voteCount: number;
}

interface Member {
  id: number;
  memberId: string;
  name: string | null;
  whatsapp: string | null;
  code: string;
  weight: number;
  codeSent: boolean;
  codeSentAt: string | null;
  hasVoted: boolean;
  votedAt: string | null;
  createdAt: string;
}

interface Settings {
  startTime: string;
  durationMinutes: number;
  resultsDelayMin: number;
  orgName?: string;
  headerSubtitle?: string;
  logoSvg?: string | null;
  footerText?: string;
  votingUrl?: string | null;
  whatsappMessageTemplate?: string | null;
}

type Tab = 'results' | 'candidates' | 'voters' | 'add-voter' | 'whatsapp' | 'branding' | 'settings' | 'reset';

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('results');
  const [results, setResults] = useState<CandidateResult[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [totalVoters, setTotalVoters] = useState(0);
  const [votedCount, setVotedCount] = useState(0);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Candidates management
  const [candidatesList, setCandidatesList] = useState<CandidateItem[]>([]);
  const [newCandName, setNewCandName] = useState('');
  const [newCandPosition, setNewCandPosition] = useState<'president' | 'secretary'>('president');
  const [newCandImage, setNewCandImage] = useState<string>('');
  const [editingCandId, setEditingCandId] = useState<number | null>(null);
  const [editCandName, setEditCandName] = useState('');
  const [editCandPosition, setEditCandPosition] = useState<'president' | 'secretary'>('president');
  const [editCandImage, setEditCandImage] = useState<string>('');

  // Add voter form
  const [newName, setNewName] = useState('');
  const [newWhatsapp, setNewWhatsapp] = useState('');
  const [newMemberId, setNewMemberId] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newWeight, setNewWeight] = useState('1');
  const [bulkCsv, setBulkCsv] = useState('');
  const [autoGenBulkCodes, setAutoGenBulkCodes] = useState(true);

  // WhatsApp tab state
  const [votingUrl, setVotingUrl] = useState(DEFAULT_VOTING_URL);
  const [whatsappTemplate, setWhatsappTemplate] = useState(DEFAULT_WHATSAPP_TEMPLATE);
  const [showCodes, setShowCodes] = useState(false);

  // Settings & Timing form
  const [startTimeInput, setStartTimeInput] = useState('');
  const [durationInput, setDurationInput] = useState('30');
  const [delayInput, setDelayInput] = useState('10');

  // Branding form
  const [orgNameInput, setOrgNameInput] = useState('Committee Election 2027');
  const [headerSubtitleInput, setHeaderSubtitleInput] = useState('Official Voting Portal');
  const [logoSvgInput, setLogoSvgInput] = useState('');
  const [footerTextInput, setFooterTextInput] = useState('© 2027 Organization Committee. All rights reserved.');

  // Reset confirmation modals
  const [confirmModal, setConfirmModal] = useState<'reset_votes' | 'clear_all' | null>(null);
  const [resetting, setResetting] = useState(false);

  const flash = (message: string, isError = false) => {
    if (isError) setErr(message);
    else setMsg(message);
    setTimeout(() => {
      setMsg('');
      setErr('');
    }, 5000);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [resRes, votersRes, settingsRes, candRes] = await Promise.all([
        fetch('/api/admin/results'),
        fetch('/api/admin/voters'),
        fetch('/api/admin/settings'),
        fetch('/api/admin/candidates'),
      ]);

      if (resRes.status === 401) {
        router.push('/admin');
        return;
      }

      if (resRes.ok) {
        const d = await resRes.json();
        setResults(d.results);
        setTotalVoters(d.totalVoters);
        setVotedCount(d.votedCount);
      }
      if (votersRes.ok) {
        const d = await votersRes.json();
        setMembers(d.members);
      }
      if (candRes.ok) {
        const d = await candRes.json();
        setCandidatesList(d.candidates || []);
      }
      if (settingsRes.ok) {
        const d = await settingsRes.json();
        if (d.settings) {
          setSettings(d.settings);
          const dt = new Date(d.settings.startTime);
          const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
          setStartTimeInput(local);
          setDurationInput(String(d.settings.durationMinutes || 30));
          setDelayInput(String(d.settings.resultsDelayMin || 10));

          if (d.settings.orgName) setOrgNameInput(d.settings.orgName);
          if (d.settings.headerSubtitle) setHeaderSubtitleInput(d.settings.headerSubtitle);
          if (d.settings.logoSvg) setLogoSvgInput(d.settings.logoSvg);
          if (d.settings.footerText) setFooterTextInput(d.settings.footerText);
          if (d.settings.votingUrl) setVotingUrl(d.settings.votingUrl);
          if (d.settings.whatsappMessageTemplate) {
            setWhatsappTemplate(d.settings.whatsappMessageTemplate);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        durationMinutes: Number(durationInput),
        resultsDelayMin: Number(delayInput),
        orgName: orgNameInput,
        headerSubtitle: headerSubtitleInput,
        logoSvg: logoSvgInput.trim() || null,
        footerText: footerTextInput,
      };
      if (startTimeInput) {
        payload.startTime = new Date(startTimeInput).toISOString();
      }
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        flash('Settings and Branding successfully updated!');
        fetchAll();
      } else {
        const d = await res.json();
        flash(d.error || 'Failed to update settings', true);
      }
    } catch {
      flash('Network error while saving settings', true);
    }
  };

  const handleSaveWhatsAppTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          votingUrl: votingUrl.trim() || DEFAULT_VOTING_URL,
          whatsappMessageTemplate: whatsappTemplate,
        }),
      });
      if (res.ok) {
        flash('WhatsApp message template saved! Both dashboard and auto-sender will use it.');
        fetchAll();
      } else {
        const d = await res.json();
        flash(d.error || 'Failed to save template', true);
      }
    } catch {
      flash('Network error while saving template', true);
    }
  };

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCandName,
          position: newCandPosition,
          imageUrl: newCandImage || null,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(`Candidate "${d.candidate.name}" added!`);
        setNewCandName('');
        setNewCandImage('');
        fetchAll();
      } else {
        flash(d.error || 'Failed to add candidate', true);
      }
    } catch {
      flash('Network error adding candidate', true);
    }
  };

  const startEditCandidate = (c: CandidateItem) => {
    setEditingCandId(c.id);
    setEditCandName(c.name);
    setEditCandPosition(c.position);
    setEditCandImage(c.imageUrl || '');
  };

  const handleUpdateCandidate = async (id: number) => {
    try {
      const res = await fetch('/api/admin/candidates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          name: editCandName,
          position: editCandPosition,
          imageUrl: editCandImage || null,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(`Candidate updated to "${d.candidate.name}"!`);
        setEditingCandId(null);
        fetchAll();
      } else {
        flash(d.error || 'Failed to update candidate', true);
      }
    } catch {
      flash('Network error updating candidate', true);
    }
  };

  const handleDeleteCandidate = async (c: CandidateItem) => {
    if (!confirm(`Remove candidate "${c.name}" (${c.position})?`)) return;
    try {
      const res = await fetch('/api/admin/candidates', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: c.id }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(`Candidate "${c.name}" removed.`);
        fetchAll();
      } else {
        flash(d.error || 'Failed to remove candidate', true);
      }
    } catch {
      flash('Network error removing candidate', true);
    }
  };

  const handleCandidateFileUpload = async (
    file: File | undefined,
    setter: (val: string) => void
  ) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 300, 0.82);
      setter(dataUrl);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to process image', true);
    }
  };

  const handleAddVoter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/voters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          whatsapp: newWhatsapp,
          memberId: newMemberId,
          code: newCode.trim() || undefined,
          weight: Number(newWeight),
        }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(`Voter added! Assigned Unique Code: ${d.member.code}`);
        setNewName('');
        setNewWhatsapp('');
        setNewMemberId('');
        setNewCode('');
        setNewWeight('1');
        fetchAll();
      } else {
        flash(d.error || 'Failed to add voter', true);
      }
    } catch {
      flash('Network error', true);
    }
  };

  const handleRegenerateCode = async (memberId: string) => {
    try {
      const res = await fetch('/api/admin/voters', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, regenerateCode: true }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(`New unique code generated for ${memberId}: ${d.member.code}`);
        fetchAll();
      } else {
        flash(d.error || 'Failed to regenerate code', true);
      }
    } catch {
      flash('Network error', true);
    }
  };

  const handleDeleteVoter = async (memberId: string) => {
    if (!confirm(`Delete member ${memberId}?`)) return;
    try {
      const res = await fetch('/api/admin/voters', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(`Member ${memberId} removed.`);
        fetchAll();
      } else {
        flash(d.error || 'Failed to remove member', true);
      }
    } catch {
      flash('Network error', true);
    }
  };

  const handleMarkSent = async (memberId: string, codeSent: boolean) => {
    try {
      const res = await fetch('/api/admin/voters', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, codeSent }),
      });
      if (res.ok) {
        setMembers((prev) =>
          prev.map((m) =>
            m.memberId === memberId
              ? { ...m, codeSent, codeSentAt: codeSent ? new Date().toISOString() : null }
              : m
          )
        );
      }
    } catch {
      flash('Failed to update sent status', true);
    }
  };

  const handleCopyMessage = async (m: Member) => {
    const text = formatWhatsAppMessage({
      name: m.name,
      memberId: m.memberId,
      code: m.code,
      url: votingUrl,
      template: whatsappTemplate,
    });
    try {
      await navigator.clipboard.writeText(text);
      flash(`Copied message for ${m.name || m.memberId}!`);
    } catch {
      flash('Could not copy to clipboard', true);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/voters/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv: bulkCsv, autoGenerateCodes: autoGenBulkCodes }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(`Successfully imported ${d.imported} voter(s) with unique codes. Skipped: ${d.skipped}.`);
        setBulkCsv('');
        fetchAll();
      } else {
        flash(d.error || 'Failed to import voters', true);
      }
    } catch {
      flash('Network error during import', true);
    }
  };

  const handleResetAction = async (action: 'reset_votes' | 'clear_all') => {
    setResetting(true);
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(d.message || 'Reset completed.');
        setConfirmModal(null);
        fetchAll();
      } else {
        flash(d.error || 'Reset failed', true);
      }
    } catch {
      flash('Network error during reset', true);
    } finally {
      setResetting(false);
    }
  };

  const handleExport = () => {
    window.location.href = '/api/admin/voters/export';
  };

  const presidents = results
    .filter((r) => r.position === 'president')
    .sort((a, b) => b.weightedVotes - a.weightedVotes);
  const secretaries = results
    .filter((r) => r.position === 'secretary')
    .sort((a, b) => b.weightedVotes - a.weightedVotes);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'results', label: '📊 Results' },
    { id: 'candidates', label: '🧑‍💼 Candidates' },
    { id: 'voters', label: '👥 Voters' },
    { id: 'add-voter', label: '➕ Add Voters' },
    { id: 'whatsapp', label: '💬 WhatsApp Messages' },
    { id: 'branding', label: '🎨 Header & Logo' },
    { id: 'settings', label: '⏱️ Election Time' },
    { id: 'reset', label: '🧹 Testing & Reset' },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-slate-900 text-white py-5 shadow-lg border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {settings?.logoSvg ? (
              <div
                className="w-10 h-10 rounded-lg bg-white/10 p-1 flex items-center justify-center shrink-0 [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: settings.logoSvg }}
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-blue-600/30 flex items-center justify-center text-xl">
                🗳️
              </div>
            )}
            <div>
              <div className="text-xl font-bold">{settings?.orgName || 'Committee Election 2027'}</div>
              <div className="text-blue-300 text-xs">Admin Control Center</div>
            </div>
          </div>

          <div className="flex gap-3 items-center flex-wrap">
            <span className="bg-slate-800 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-200">
              {votedCount}/{totalVoters} Voted ({totalVoters > 0 ? Math.round((votedCount / totalVoters) * 100) : 0}%)
            </span>
            <button
              onClick={handleExport}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3.5 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 shadow"
            >
              <span>⬇</span> Export CSV
            </button>
            <a
              href="/"
              target="_blank"
              className="text-slate-300 hover:text-white text-xs border border-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-800"
            >
              View Public Site ↗
            </a>
          </div>
        </div>
      </header>

      {/* Notifications */}
      {msg && (
        <div className="max-w-6xl mx-auto px-4 mt-4 w-full">
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
            <span>✅</span>
            <span>{msg}</span>
          </div>
        </div>
      )}
      {err && (
        <div className="max-w-6xl mx-auto px-4 mt-4 w-full">
          <div className="bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
            <span>⚠️</span>
            <span>{err}</span>
          </div>
        </div>
      )}

      {/* Stats bar */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap gap-6 text-xs md:text-sm">
          <div>
            <span className="text-gray-500">Total Members:</span>{' '}
            <span className="font-bold text-gray-900">{totalVoters}</span>
          </div>
          <div>
            <span className="text-gray-500">Voted:</span>{' '}
            <span className="font-bold text-emerald-700">{votedCount}</span>
          </div>
          <div>
            <span className="text-gray-500">Pending:</span>{' '}
            <span className="font-bold text-amber-600">{totalVoters - votedCount}</span>
          </div>
          <div>
            <span className="text-gray-500">Duration:</span>{' '}
            <span className="font-bold text-gray-900">{settings?.durationMinutes || 30} mins</span>
          </div>
          {settings?.startTime && (
            <div>
              <span className="text-gray-500">Start Time:</span>{' '}
              <span className="font-bold text-gray-900">
                {new Date(settings.startTime).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Tabs Container */}
      <div className="max-w-6xl w-full mx-auto px-4 py-6 flex-1">
        {/* Navigation Tabs */}
        <div className="flex gap-2 flex-wrap mb-6 border-b pb-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg font-semibold text-xs md:text-sm transition-all ${
                tab === t.id
                  ? 'bg-blue-900 text-white shadow-md'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-800 mx-auto" />
          </div>
        ) : (
          <>
            {/* Tab 1: Results */}
            {tab === 'results' && (
              <div className="space-y-6">
                <div className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <span>🏆</span> President Results (Seat 1)
                  </h2>
                  <div className="space-y-4">
                    {presidents.map((c, i) => (
                      <div key={c.id} className="flex items-center gap-4">
                        <div className="text-2xl">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</div>
                        <CandidateAvatar name={c.name} imageUrl={c.imageUrl} size="sm" />
                        <div className="flex-1">
                          <div className="flex justify-between mb-1 text-sm">
                            <span className="font-bold text-gray-900">{c.name}</span>
                            <span className="text-gray-600">
                              <span className="font-bold text-blue-900">{c.weightedVotes} pts</span>{' '}
                              ({c.percentage}%) • {c.rawVotes} vote(s)
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-3.5">
                            <div
                              className={`h-3.5 rounded-full transition-all ${
                                i === 0 ? 'bg-emerald-500' : 'bg-blue-400'
                              }`}
                              style={{ width: `${c.percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <span>📋</span> Secretary Results (Seat 2)
                  </h2>
                  <div className="space-y-4">
                    {secretaries.map((c, i) => (
                      <div key={c.id} className="flex items-center gap-4">
                        <div className="text-2xl">{i === 0 ? '🥇' : '🥈'}</div>
                        <CandidateAvatar name={c.name} imageUrl={c.imageUrl} size="sm" />
                        <div className="flex-1">
                          <div className="flex justify-between mb-1 text-sm">
                            <span className="font-bold text-gray-900">{c.name}</span>
                            <span className="text-gray-600">
                              <span className="font-bold text-blue-900">{c.weightedVotes} pts</span>{' '}
                              ({c.percentage}%) • {c.rawVotes} vote(s)
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-3.5">
                            <div
                              className={`h-3.5 rounded-full transition-all ${
                                i === 0 ? 'bg-emerald-500' : 'bg-blue-400'
                              }`}
                              style={{ width: `${c.percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Candidates Management */}
            {tab === 'candidates' && (
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Add Candidate Form */}
                <div className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200 lg:col-span-1 h-fit">
                  <h2 className="text-lg font-bold text-gray-900 mb-2">Add New Candidate</h2>
                  <p className="text-xs text-gray-500 mb-4">
                    Add a candidate to President or Secretary with an optional profile photo.
                  </p>
                  <form onSubmit={handleAddCandidate} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Candidate Name
                      </label>
                      <input
                        className="input-field"
                        value={newCandName}
                        onChange={(e) => setNewCandName(e.target.value)}
                        required
                        placeholder="Full name"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Seat / Position
                      </label>
                      <select
                        className="input-field"
                        value={newCandPosition}
                        onChange={(e) =>
                          setNewCandPosition(e.target.value as 'president' | 'secretary')
                        }
                      >
                        <option value="president">President</option>
                        <option value="secretary">Secretary</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Candidate Photo (Optional)
                      </label>
                      <div className="flex items-center gap-3 mb-2">
                        <CandidateAvatar
                          name={newCandName || '?'}
                          imageUrl={newCandImage}
                          size="lg"
                        />
                        <div className="flex-1 space-y-1.5">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleCandidateFileUpload(e.target.files?.[0], setNewCandImage)
                            }
                            className="block w-full text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                          />
                          {newCandImage && (
                            <button
                              type="button"
                              onClick={() => setNewCandImage('')}
                              className="text-xs text-red-600 hover:underline"
                            >
                              Remove photo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    <button type="submit" className="btn-primary w-full py-2.5 rounded-lg font-bold">
                      + Add Candidate
                    </button>
                  </form>
                </div>

                {/* Existing Candidates List */}
                <div className="space-y-6 lg:col-span-2">
                  {(['president', 'secretary'] as const).map((pos) => {
                    const list = candidatesList.filter((c) => c.position === pos);
                    return (
                      <div
                        key={pos}
                        className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200"
                      >
                        <div className="flex items-center justify-between border-b pb-3 mb-4">
                          <h3 className="text-base md:text-lg font-bold text-gray-900 capitalize">
                            {pos} Candidates ({list.length})
                          </h3>
                        </div>
                        <div className="space-y-3">
                          {list.map((c) => {
                            const isEditing = editingCandId === c.id;
                            return (
                              <div
                                key={c.id}
                                className="p-3.5 border border-gray-200 rounded-xl bg-gray-50/50"
                              >
                                {isEditing ? (
                                  <div className="space-y-3">
                                    <div className="grid sm:grid-cols-2 gap-3">
                                      <div>
                                        <label className="block text-[11px] font-semibold uppercase text-gray-500 mb-1">
                                          Name
                                        </label>
                                        <input
                                          className="input-field text-sm"
                                          value={editCandName}
                                          onChange={(e) => setEditCandName(e.target.value)}
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[11px] font-semibold uppercase text-gray-500 mb-1">
                                          Position
                                        </label>
                                        <select
                                          className="input-field text-sm"
                                          value={editCandPosition}
                                          onChange={(e) =>
                                            setEditCandPosition(
                                              e.target.value as 'president' | 'secretary'
                                            )
                                          }
                                        >
                                          <option value="president">President</option>
                                          <option value="secretary">Secretary</option>
                                        </select>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-3 flex-wrap">
                                      <CandidateAvatar
                                        name={editCandName || c.name}
                                        imageUrl={editCandImage}
                                        size="md"
                                      />
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) =>
                                          handleCandidateFileUpload(
                                            e.target.files?.[0],
                                            setEditCandImage
                                          )
                                        }
                                        className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                                      />
                                      {editCandImage && (
                                        <button
                                          type="button"
                                          onClick={() => setEditCandImage('')}
                                          className="text-xs text-red-600 hover:underline"
                                        >
                                          Remove photo
                                        </button>
                                      )}
                                    </div>
                                    <div className="flex gap-2 justify-end">
                                      <button
                                        type="button"
                                        onClick={() => setEditingCandId(null)}
                                        className="btn-secondary text-xs py-1.5 px-3"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateCandidate(c.id)}
                                        className="btn-primary text-xs py-1.5 px-4 rounded-lg font-semibold"
                                      >
                                        Save Changes
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-between gap-3 flex-wrap">
                                    <div className="flex items-center gap-3">
                                      <CandidateAvatar
                                        name={c.name}
                                        imageUrl={c.imageUrl}
                                        size="md"
                                      />
                                      <div>
                                        <div className="font-bold text-gray-900">{c.name}</div>
                                        <div className="text-xs text-gray-500">
                                          {c.voteCount} vote(s) recorded
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => startEditCandidate(c)}
                                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                                      >
                                        ✏️ Edit / Photo
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteCandidate(c)}
                                        className="bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                                      >
                                        ✂️ Cut
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          {list.length === 0 && (
                            <p className="text-xs text-gray-400 py-4 text-center">
                              No candidates in this position yet.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab 2: Voters */}
            {tab === 'voters' && (
              <div className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Voter Registry ({members.length})</h2>
                    <p className="text-xs text-gray-500">All registered voting members, auto-generated unique codes, and participation status</p>
                  </div>
                  <div className="flex gap-2 items-center">
                    <button
                      onClick={() => setShowCodes((v) => !v)}
                      className="btn-secondary text-xs py-2 px-3"
                    >
                      {showCodes ? 'Hide Codes' : 'Show Codes'}
                    </button>
                    <button onClick={handleExport} className="btn-secondary text-xs py-2 px-3">
                      Export CSV
                    </button>
                  </div>
                </div>
                <table className="w-full text-xs md:text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left py-3 px-3 text-gray-600">Name</th>
                      <th className="text-left py-3 px-3 text-gray-600">WhatsApp</th>
                      <th className="text-left py-3 px-3 text-gray-600">Member ID</th>
                      <th className="text-left py-3 px-3 text-gray-600">Unique Code</th>
                      <th className="text-left py-3 px-3 text-gray-600">Weight</th>
                      <th className="text-left py-3 px-3 text-gray-600">Code Sent</th>
                      <th className="text-left py-3 px-3 text-gray-600">Status</th>
                      <th className="text-right py-3 px-3 text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-3 font-medium text-gray-900">{m.name || '—'}</td>
                        <td className="py-3 px-3 font-mono text-gray-600 text-xs">{m.whatsapp || '—'}</td>
                        <td className="py-3 px-3 font-mono font-bold text-gray-900">{m.memberId}</td>
                        <td className="py-3 px-3 font-mono text-xs text-gray-700">
                          {showCodes ? m.code : '•••••'}
                        </td>
                        <td className="py-3 px-3 font-semibold text-blue-900">{m.weight}×</td>
                        <td className="py-3 px-3">
                          {m.codeSent ? (
                            <span className="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full text-xs font-semibold">
                              ✓ Sent
                            </span>
                          ) : (
                            <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full text-xs font-semibold">
                              Not Sent
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {m.hasVoted ? (
                            <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-xs font-semibold">
                              ✓ Voted
                            </span>
                          ) : (
                            <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-xs font-semibold">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex justify-end gap-2">
                            {!m.hasVoted && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleRegenerateCode(m.memberId)}
                                  className="text-xs text-blue-600 hover:underline font-medium"
                                  title="Generate a brand-new unique code"
                                >
                                  🔄 New Code
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteVoter(m.memberId)}
                                  className="text-xs text-red-600 hover:underline font-medium"
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {members.length === 0 && (
                  <div className="text-center py-10 text-gray-400 text-sm">
                    No members registered yet. Use the &quot;Add Voters&quot; tab to add your members.
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Add Voters */}
            {tab === 'add-voter' && (
              <div className="grid md:grid-cols-2 gap-6">
                <div className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 mb-2">Add Single Voter</h2>
                  <p className="text-xs text-gray-500 mb-4">
                    Unique codes are <strong>automatically generated</strong> and guaranteed not to match any other member.
                  </p>
                  <form onSubmit={handleAddVoter} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        WhatsApp Number
                      </label>
                      <input
                        className="input-field font-mono"
                        value={newWhatsapp}
                        onChange={(e) => setNewWhatsapp(e.target.value)}
                        required
                        placeholder="e.g. +8801712345678"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Member Name
                      </label>
                      <input
                        className="input-field"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        required
                        placeholder="e.g. Mahmudur Rahman Mahi"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Member ID
                      </label>
                      <input
                        className="input-field font-mono"
                        value={newMemberId}
                        onChange={(e) => setNewMemberId(e.target.value)}
                        required
                        placeholder="e.g. SWW-940"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Unique 5-Char Code (Optional — Auto-Generated)
                      </label>
                      <input
                        className="input-field font-mono uppercase bg-gray-50"
                        value={newCode}
                        onChange={(e) => setNewCode(e.target.value)}
                        placeholder="Leave blank to auto-generate unique code"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Voting Weight (Power)
                      </label>
                      <input
                        type="number"
                        className="input-field"
                        value={newWeight}
                        onChange={(e) => setNewWeight(e.target.value)}
                        min="1"
                        required
                      />
                      <p className="text-[11px] text-gray-400 mt-1">
                        1 = standard vote. 2 or 3 = higher voting multiplier.
                      </p>
                    </div>
                    <button type="submit" className="btn-primary w-full py-2.5 rounded-lg font-bold">
                      Add Member (Auto-Generate Code)
                    </button>
                  </form>
                </div>

                <div className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h2 className="text-lg font-bold text-gray-900 mb-2">Bulk Import (CSV / Excel Paste)</h2>
                  <p className="text-xs text-gray-500 mb-3">
                    Paste directly from Excel / Google Sheets or CSV. Format:{' '}
                    <code className="bg-gray-100 px-1 py-0.5 rounded text-blue-700">
                      WhatsApp, Name, Member ID, Weight
                    </code>{' '}
                    (Weight is optional, defaults to 1).
                  </p>
                  <label className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg mb-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoGenBulkCodes}
                      onChange={(e) => setAutoGenBulkCodes(e.target.checked)}
                      className="accent-emerald-600 w-4 h-4"
                    />
                    <span>Auto-generate guaranteed-unique 5-char codes for every member</span>
                  </label>
                  <form onSubmit={handleBulkImport} className="space-y-4">
                    <textarea
                      className="input-field font-mono text-xs h-56 resize-none"
                      value={bulkCsv}
                      onChange={(e) => setBulkCsv(e.target.value)}
                      placeholder={
                        "8801711111111,Mahmudur Rahman Mahi,SWW-940,1\n8801722222222,Ayesha Siddiqua,SWW-941,2"
                      }
                      required
                    />
                    <button type="submit" className="btn-primary w-full py-2.5 rounded-lg font-bold">
                      Import Member List
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Tab: WhatsApp Messages */}
            {tab === 'whatsapp' && (
              <div className="space-y-6">
                <div className="grid lg:grid-cols-2 gap-6">
                  <form
                    onSubmit={handleSaveWhatsAppTemplate}
                    className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-bold text-gray-900">
                          💬 Editable WhatsApp Message Template
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Customize the message wording below. Placeholders auto-fill each member&apos;s uploaded data.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWhatsappTemplate(DEFAULT_WHATSAPP_TEMPLATE)}
                        className="text-xs text-blue-600 hover:underline shrink-0 font-medium"
                      >
                        Reset Default
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Voting Portal URL ([URL])
                      </label>
                      <input
                        type="url"
                        className="input-field text-sm font-mono"
                        value={votingUrl}
                        onChange={(e) => setVotingUrl(e.target.value)}
                        placeholder="https://sww-voting-app.vercel.app/"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                        Message Format
                      </label>
                      <textarea
                        className="input-field font-sans text-xs h-48 resize-y leading-relaxed"
                        value={whatsappTemplate}
                        onChange={(e) => setWhatsappTemplate(e.target.value)}
                        required
                      />
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {['[Name]', '[Member ID]', '[Unique Code]', '[URL]'].map((tag) => (
                          <span
                            key={tag}
                            className="bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded text-[11px] font-mono"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button type="submit" className="btn-primary w-full py-2.5 rounded-lg font-bold">
                      Save Template & URL
                    </button>
                  </form>

                  <div className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between space-y-4">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900 mb-1">
                        Live Message Preview
                      </h2>
                      <p className="text-xs text-gray-500 mb-3">
                        Preview using {members[0] ? `uploaded member "${members[0].name || members[0].memberId}"` : 'sample member'}:
                      </p>
                      <pre className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs font-sans whitespace-pre-wrap text-gray-800 leading-relaxed">
                        {formatWhatsAppMessage({
                          name: members[0]?.name || 'Mahmudur Rahman Mahi',
                          memberId: members[0]?.memberId || 'SWW-940',
                          code: members[0]?.code || 'MDD4V',
                          url: votingUrl,
                          template: whatsappTemplate,
                        })}
                      </pre>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-xs text-blue-900 space-y-1">
                      <div className="font-bold">⏱️ 1-Hour-Before Auto-Sender Sync</div>
                      <p>
                        Saving this template updates your database automatically — your Mac auto-sender script (<code className="bg-white px-1 rounded">npm run whatsapp:auto</code>) will send this exact format 1 hour before voting starts.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="card bg-white p-6 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
                  <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">
                        Member Message Queue ({members.filter((m) => m.codeSent).length}/{members.length} Sent)
                      </h2>
                      <p className="text-xs text-gray-500">
                        Send individually with WhatsApp Web or copy the personalized message.
                      </p>
                    </div>
                  </div>

                  <table className="w-full text-xs md:text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50">
                        <th className="text-left py-3 px-3 text-gray-600">Name</th>
                        <th className="text-left py-3 px-3 text-gray-600">WhatsApp</th>
                        <th className="text-left py-3 px-3 text-gray-600">Member ID</th>
                        <th className="text-left py-3 px-3 text-gray-600">Status</th>
                        <th className="text-right py-3 px-3 text-gray-600">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => {
                        const msgText = formatWhatsAppMessage({
                          name: m.name,
                          memberId: m.memberId,
                          code: m.code,
                          url: votingUrl,
                          template: whatsappTemplate,
                        });
                        const waUrl = m.whatsapp ? buildWaMeUrl(m.whatsapp, msgText) : null;
                        return (
                          <tr key={m.id} className="border-b hover:bg-gray-50">
                            <td className="py-3 px-3 font-semibold text-gray-900">
                              {m.name || '—'}
                            </td>
                            <td className="py-3 px-3 font-mono text-gray-600 text-xs">
                              {m.whatsapp || <span className="text-red-500">Missing number</span>}
                            </td>
                            <td className="py-3 px-3 font-mono font-bold text-gray-800">
                              {m.memberId}
                            </td>
                            <td className="py-3 px-3">
                              {m.codeSent ? (
                                <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-xs font-semibold">
                                  ✓ Sent
                                </span>
                              ) : (
                                <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-xs font-semibold">
                                  Queued
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="flex justify-end gap-2 flex-wrap">
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => handleMarkSent(m.memberId, true)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                                  >
                                    Send on WhatsApp ↗
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleCopyMessage(m)}
                                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                                >
                                  Copy
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMarkSent(m.memberId, !m.codeSent)}
                                  className="text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-1"
                                >
                                  {m.codeSent ? 'Reset' : 'Mark Sent'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {members.length === 0 && (
                    <div className="text-center py-10 text-gray-400 text-sm">
                      No members registered yet. Add members in &quot;Add Voters&quot; first.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 4: Branding & Logo */}
            {tab === 'branding' && (
              <div className="card bg-white p-6 md:p-8 rounded-xl shadow-sm border border-gray-200 max-w-2xl">
                <div className="border-b pb-4 mb-6">
                  <h2 className="text-xl font-bold text-gray-900">Header, Logo & Footer Branding</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Customize the organization name, header subtitle, footer text, and left-corner SVG logo.
                  </p>
                </div>

                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
                      Organization / Election Title
                    </label>
                    <input
                      type="text"
                      className="input-field text-base font-medium"
                      value={orgNameInput}
                      onChange={(e) => setOrgNameInput(e.target.value)}
                      placeholder="e.g. Committee Election 2027"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
                      Header Subtitle
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={headerSubtitleInput}
                      onChange={(e) => setHeaderSubtitleInput(e.target.value)}
                      placeholder="e.g. Official Voting Portal"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-semibold uppercase text-gray-700">
                        Left-Corner Organization Logo (SVG Code)
                      </label>
                      <span className="text-[11px] text-gray-400">Paste raw &lt;svg&gt;...&lt;/svg&gt;</span>
                    </div>
                    <textarea
                      className="input-field font-mono text-xs h-32 resize-y"
                      value={logoSvgInput}
                      onChange={(e) => setLogoSvgInput(e.target.value)}
                      placeholder={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
  <!-- Paste your org SVG path here -->
</svg>`}
                    />
                  </div>

                  {/* SVG Live Preview Box */}
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 text-white flex items-center gap-3">
                    <div className="text-xs text-slate-400">Header Preview:</div>
                    <div className="flex items-center gap-3">
                      {logoSvgInput.trim() ? (
                        <div
                          className="w-10 h-10 rounded-lg bg-white/10 p-1 flex items-center justify-center shrink-0 [&>svg]:w-full [&>svg]:h-full"
                          dangerouslySetInnerHTML={{ __html: logoSvgInput }}
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-blue-600/30 flex items-center justify-center text-xl">
                          🗳️
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-sm">{orgNameInput || 'Your Org Title'}</div>
                        <div className="text-xs text-slate-400">{headerSubtitleInput || 'Subtitle'}</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
                      Footer Text
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={footerTextInput}
                      onChange={(e) => setFooterTextInput(e.target.value)}
                      placeholder="e.g. © 2027 Organization Committee. All rights reserved."
                    />
                  </div>

                  <button type="submit" className="btn-primary w-full py-3 rounded-lg font-bold shadow-md">
                    Save Branding Updates
                  </button>
                </form>
              </div>
            )}

            {/* Tab 5: Settings (Timing) */}
            {tab === 'settings' && (
              <div className="card bg-white p-6 md:p-8 rounded-xl shadow-sm border border-gray-200 max-w-lg">
                <h2 className="text-xl font-bold text-gray-900 mb-2">Election Timing Configuration</h2>
                <p className="text-xs text-gray-500 mb-6">
                  Set the start time. The 30-minute timer will activate automatically when this time is reached.
                </p>
                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
                      Election Start Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      className="input-field font-semibold text-base"
                      value={startTimeInput}
                      onChange={(e) => setStartTimeInput(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
                      Voting Duration (Minutes)
                    </label>
                    <input
                      type="number"
                      className="input-field"
                      value={durationInput}
                      onChange={(e) => setDurationInput(e.target.value)}
                      min="1"
                      required
                    />
                    <p className="text-[11px] text-gray-400 mt-1">Default is 30 minutes.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-gray-700 mb-1.5">
                      Public Results Delay (Minutes after voting closes)
                    </label>
                    <input
                      type="number"
                      className="input-field"
                      value={delayInput}
                      onChange={(e) => setDelayInput(e.target.value)}
                      min="0"
                      required
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      Default is 10 minutes (results become visible at /results after 10 min).
                    </p>
                  </div>
                  <button type="submit" className="btn-primary w-full py-3 rounded-lg font-bold shadow-md">
                    Save Timing Settings
                  </button>
                </form>
              </div>
            )}

            {/* Tab 6: Testing & Reset Tools */}
            {tab === 'reset' && (
              <div className="space-y-6 max-w-2xl">
                <div className="card bg-white p-6 md:p-8 rounded-xl shadow-sm border border-gray-200">
                  <div className="border-b pb-4 mb-6">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <span>🛠️</span> Testing & Reset Tools
                    </h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Safely clear test data after practicing, so you can start completely clean for the real election.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {/* Tool 1: Reset Votes Only */}
                    <div className="p-5 border border-amber-200 bg-amber-50/50 rounded-xl">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-bold text-amber-900 text-sm md:text-base">
                            Option 1: Reset Votes Only (Keep Member List)
                          </h3>
                          <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                            Deletes all votes cast and resets all member statuses back to "Pending". Use this if you tested voting with your registered members and want to let them vote again.
                          </p>
                        </div>
                      </div>
                      <div className="mt-4">
                        <button
                          onClick={() => setConfirmModal('reset_votes')}
                          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg transition-colors shadow"
                        >
                          Reset All Votes →
                        </button>
                      </div>
                    </div>

                    {/* Tool 2: Full Wipe */}
                    <div className="p-5 border border-red-200 bg-red-50/50 rounded-xl">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-bold text-red-900 text-sm md:text-base">
                            Option 2: Delete All Dummy Data (Full Fresh Start)
                          </h3>
                          <p className="text-xs text-red-700 mt-1 leading-relaxed">
                            Permanently wipes <strong>all test members</strong> and <strong>all test votes</strong>. Candidates and settings remain intact. Use this after testing dummy members to start 100% clean for the official election.
                          </p>
                        </div>
                      </div>
                      <div className="mt-4">
                        <button
                          onClick={() => setConfirmModal('clear_all')}
                          className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg transition-colors shadow"
                        >
                          Wipe All Members & Votes →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="text-4xl mb-3 text-center">
              {confirmModal === 'reset_votes' ? '🔄' : '⚠️'}
            </div>
            <h3 className="text-lg font-bold text-gray-900 text-center mb-2">
              {confirmModal === 'reset_votes' ? 'Reset All Votes?' : 'Wipe All Members & Votes?'}
            </h3>
            <p className="text-xs text-gray-600 text-center mb-6 leading-relaxed">
              {confirmModal === 'reset_votes'
                ? 'This will delete all votes currently recorded in the database. Member accounts will be reset to "Pending" so they can vote again.'
                : 'This will permanently delete all member records and all votes. You will need to re-import your actual member list.'}
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmModal(null)}
                className="btn-secondary flex-1 py-2.5 rounded-lg text-xs font-semibold"
                disabled={resetting}
              >
                Cancel
              </button>
              <button
                onClick={() => handleResetAction(confirmModal)}
                className={`flex-1 py-2.5 rounded-lg text-xs font-bold text-white transition-colors ${
                  confirmModal === 'reset_votes'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
                disabled={resetting}
              >
                {resetting ? 'Processing...' : 'Yes, Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
