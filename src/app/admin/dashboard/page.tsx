'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface CandidateResult {
  id: number;
  name: string;
  position: string;
  rawVotes: number;
  weightedVotes: number;
  percentage: number;
}

interface Member {
  id: number;
  memberId: string;
  weight: number;
  hasVoted: boolean;
  votedAt: string | null;
  createdAt: string;
}

interface Settings {
  startTime: string;
  durationMinutes: number;
  resultsDelayMin: number;
}

type Tab = 'results' | 'voters' | 'settings' | 'add-voter';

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

  // Add voter form
  const [newMemberId, setNewMemberId] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newWeight, setNewWeight] = useState('1');
  const [bulkCsv, setBulkCsv] = useState('');

  // Settings form
  const [startTimeInput, setStartTimeInput] = useState('');
  const [durationInput, setDurationInput] = useState('30');
  const [delayInput, setDelayInput] = useState('10');

  const flash = (message: string, isError = false) => {
    if (isError) setErr(message);
    else setMsg(message);
    setTimeout(() => { setMsg(''); setErr(''); }, 4000);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [resRes, votersRes, settingsRes] = await Promise.all([
        fetch('/api/admin/results'),
        fetch('/api/admin/voters'),
        fetch('/api/admin/settings'),
      ]);

      if (resRes.status === 401) { router.push('/admin'); return; }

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
      if (settingsRes.ok) {
        const d = await settingsRes.json();
        if (d.settings) {
          setSettings(d.settings);
          const dt = new Date(d.settings.startTime);
          // Format for datetime-local input (YYYY-MM-DDTHH:mm)
          const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
            .toISOString().slice(0, 16);
          setStartTimeInput(local);
          setDurationInput(String(d.settings.durationMinutes));
          setDelayInput(String(d.settings.resultsDelayMin));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startTime: new Date(startTimeInput).toISOString(),
          durationMinutes: Number(durationInput),
          resultsDelayMin: Number(delayInput),
        }),
      });
      if (res.ok) { flash('Settings saved!'); fetchAll(); }
      else { const d = await res.json(); flash(d.error || 'Failed', true); }
    } catch { flash('Network error', true); }
  };

  const handleAddVoter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/voters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId: newMemberId, code: newCode, weight: Number(newWeight) }),
      });
      if (res.ok) {
        flash('Voter added!');
        setNewMemberId(''); setNewCode(''); setNewWeight('1');
        fetchAll();
      } else { const d = await res.json(); flash(d.error || 'Failed', true); }
    } catch { flash('Network error', true); }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/voters/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv: bulkCsv }),
      });
      const d = await res.json();
      if (res.ok) {
        flash(`Imported ${d.imported} voter(s). Skipped: ${d.skipped}.`);
        setBulkCsv('');
        fetchAll();
      } else { flash(d.error || 'Failed', true); }
    } catch { flash('Network error', true); }
  };

  const handleExport = () => {
    window.location.href = '/api/admin/voters/export';
  };

  const presidents = results.filter((r) => r.position === 'president').sort((a, b) => b.weightedVotes - a.weightedVotes);
  const secretaries = results.filter((r) => r.position === 'secretary').sort((a, b) => b.weightedVotes - a.weightedVotes);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'results', label: '📊 Results' },
    { id: 'voters', label: '👥 Voters' },
    { id: 'add-voter', label: '➕ Add Voters' },
    { id: 'settings', label: '⚙️ Settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-blue-900 text-white py-5 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between">
          <div>
            <div className="text-xl font-bold">🗳️ Committee Election 2027</div>
            <div className="text-blue-300 text-xs">Admin Dashboard</div>
          </div>
          <div className="flex gap-4 items-center">
            <span className="text-blue-200 text-sm">
              {votedCount}/{totalVoters} voted
            </span>
            <button onClick={handleExport} className="bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-2 rounded-lg font-semibold transition-colors">
              ⬇ Export CSV
            </button>
            <a href="/" className="text-blue-300 hover:text-white text-sm">← Public Site</a>
          </div>
        </div>
      </header>

      {/* Flash messages */}
      {msg && <div className="max-w-6xl mx-auto px-4 mt-3"><div className="success-box">{msg}</div></div>}
      {err && <div className="max-w-6xl mx-auto px-4 mt-3"><div className="error-box">{err}</div></div>}

      {/* Stats bar */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap gap-6 text-sm">
          <div><span className="text-gray-500">Total Members:</span> <span className="font-bold text-gray-900">{totalVoters}</span></div>
          <div><span className="text-gray-500">Voted:</span> <span className="font-bold text-green-700">{votedCount}</span></div>
          <div><span className="text-gray-500">Pending:</span> <span className="font-bold text-orange-600">{totalVoters - votedCount}</span></div>
          <div><span className="text-gray-500">Turnout:</span> <span className="font-bold text-blue-800">{totalVoters > 0 ? Math.round((votedCount / totalVoters) * 100) : 0}%</span></div>
          {settings && (
            <div>
              <span className="text-gray-500">Election Start:</span>{' '}
              <span className="font-bold text-gray-900">{new Date(settings.startTime).toLocaleString()}</span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-6xl mx-auto px-4 mt-6">
        <div className="flex gap-2 flex-wrap mb-6">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-5 py-2 rounded-lg font-semibold text-sm transition-colors ${
                tab === t.id ? 'bg-blue-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-800 mx-auto" /></div>
        ) : (
          <>
            {/* Results Tab */}
            {tab === 'results' && (
              <div className="space-y-6">
                <div className="card">
                  <h2 className="text-lg font-bold text-blue-900 mb-4">🏆 President Results</h2>
                  <div className="space-y-4">
                    {presidents.map((c, i) => (
                      <div key={c.id} className="flex items-center gap-4">
                        <div className="text-2xl">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</div>
                        <div className="flex-1">
                          <div className="flex justify-between mb-1">
                            <span className="font-semibold">{c.name}</span>
                            <span className="text-sm text-gray-500">{c.weightedVotes} pts ({c.percentage}%) | {c.rawVotes} votes</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-3">
                            <div className={`h-3 rounded-full ${i === 0 ? 'bg-green-500' : 'bg-blue-300'}`} style={{ width: `${c.percentage}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <h2 className="text-lg font-bold text-blue-900 mb-4">📋 Secretary Results</h2>
                  <div className="space-y-4">
                    {secretaries.map((c, i) => (
                      <div key={c.id} className="flex items-center gap-4">
                        <div className="text-2xl">{i === 0 ? '🥇' : '🥈'}</div>
                        <div className="flex-1">
                          <div className="flex justify-between mb-1">
                            <span className="font-semibold">{c.name}</span>
                            <span className="text-sm text-gray-500">{c.weightedVotes} pts ({c.percentage}%) | {c.rawVotes} votes</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-3">
                            <div className={`h-3 rounded-full ${i === 0 ? 'bg-green-500' : 'bg-blue-300'}`} style={{ width: `${c.percentage}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Voters Tab */}
            {tab === 'voters' && (
              <div className="card overflow-x-auto">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Voter List ({members.length})</h2>
                  <button onClick={handleExport} className="btn-secondary text-sm py-2">Export CSV</button>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left py-3 px-3 text-gray-600">Member ID</th>
                      <th className="text-left py-3 px-3 text-gray-600">Weight</th>
                      <th className="text-left py-3 px-3 text-gray-600">Status</th>
                      <th className="text-left py-3 px-3 text-gray-600">Voted At</th>
                      <th className="text-left py-3 px-3 text-gray-600">Added</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-3 font-mono font-semibold">{m.memberId}</td>
                        <td className="py-3 px-3">{m.weight}</td>
                        <td className="py-3 px-3">
                          {m.hasVoted ? (
                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-semibold">✓ Voted</span>
                          ) : (
                            <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-full text-xs font-semibold">Pending</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-gray-500 text-xs">
                          {m.votedAt ? new Date(m.votedAt).toLocaleString() : '—'}
                        </td>
                        <td className="py-3 px-3 text-gray-400 text-xs">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {members.length === 0 && (
                  <div className="text-center py-8 text-gray-400">No voters added yet.</div>
                )}
              </div>
            )}

            {/* Add Voter Tab */}
            {tab === 'add-voter' && (
              <div className="grid md:grid-cols-2 gap-6">
                {/* Single voter */}
                <div className="card">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Add Single Voter</h2>
                  <form onSubmit={handleAddVoter} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Member ID</label>
                      <input className="input-field" value={newMemberId} onChange={e => setNewMemberId(e.target.value)} required placeholder="e.g. MEM001" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Unique Code</label>
                      <input className="input-field" value={newCode} onChange={e => setNewCode(e.target.value)} required placeholder="e.g. ABC123" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Weight (default 1)</label>
                      <input type="number" className="input-field" value={newWeight} onChange={e => setNewWeight(e.target.value)} min="1" required />
                    </div>
                    <button type="submit" className="btn-primary w-full">Add Voter</button>
                  </form>
                </div>

                {/* Bulk import */}
                <div className="card">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Bulk Import (CSV)</h2>
                  <p className="text-sm text-gray-500 mb-3">
                    Paste CSV lines: <code className="bg-gray-100 px-1 rounded">member_id,code,weight</code> (one per line)
                  </p>
                  <form onSubmit={handleBulkImport} className="space-y-4">
                    <textarea
                      className="input-field font-mono text-sm h-48 resize-none"
                      value={bulkCsv}
                      onChange={e => setBulkCsv(e.target.value)}
                      placeholder={"MEM001,CODE1,1\nMEM002,CODE2,2\nMEM003,CODE3,1"}
                      required
                    />
                    <button type="submit" className="btn-primary w-full">Import Voters</button>
                  </form>
                </div>
              </div>
            )}

            {/* Settings Tab */}
            {tab === 'settings' && (
              <div className="card max-w-lg">
                <h2 className="text-lg font-bold text-gray-900 mb-5">Election Settings</h2>
                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Election Start Time</label>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={startTimeInput}
                      onChange={e => setStartTimeInput(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
                    <input
                      type="number"
                      className="input-field"
                      value={durationInput}
                      onChange={e => setDurationInput(e.target.value)}
                      min="1"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Results delay after close (minutes)</label>
                    <input
                      type="number"
                      className="input-field"
                      value={delayInput}
                      onChange={e => setDelayInput(e.target.value)}
                      min="0"
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary w-full">Save Settings</button>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
