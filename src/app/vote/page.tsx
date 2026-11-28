'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useElectionTimer } from '@/hooks/useElectionTimer';

interface Candidate {
  id: number;
  name: string;
  position: string;
}

export default function VotePage() {
  const router = useRouter();
  const { status, formattedCountdown, secondsLeft, loaded } = useElectionTimer();
  const [candidates, setCandidates] = useState<{ president: Candidate[]; secretary: Candidate[] }>({
    president: [],
    secretary: [],
  });
  const [selectedPresident, setSelectedPresident] = useState<number | null>(null);
  const [selectedSecretary, setSelectedSecretary] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [alreadyVoted, setAlreadyVoted] = useState(false);

  useEffect(() => {
    // Fetch candidates
    fetch('/api/results')
      .then(() => {}) // just to warm up
      .catch(() => {});

    // Fetch candidates from status endpoint or build them statically
    // We'll use the admin/results endpoint but it may 401, so fetch from public
    // Actually fetch candidates list via a custom approach — use /api/status to verify
    // then load candidates hardcoded client-side from public endpoint
    loadCandidates();
  }, []);

  async function loadCandidates() {
    // We load candidate data from API
    try {
      const res = await fetch('/api/candidates');
      if (res.ok) {
        const data = await res.json();
        setCandidates({
          president: data.filter((c: Candidate) => c.position === 'president'),
          secretary: data.filter((c: Candidate) => c.position === 'secretary'),
        });
      }
    } catch {
      // fallback: set empty
    }
    setPageLoading(false);
  }

  useEffect(() => {
    if (loaded && status === 'closed') {
      // Don't redirect — just show closed message
    }
    if (loaded && status === 'pending') {
      router.push('/');
    }
  }, [loaded, status, router]);

  const handleSubmit = async () => {
    if (!selectedPresident || !selectedSecretary) {
      setError('Please select a candidate for each position.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          presidentCandidateId: selectedPresident,
          secretaryCandidateId: selectedSecretary,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        router.push('/thankyou');
      } else if (res.status === 401) {
        router.push('/');
      } else if (data.alreadyVoted) {
        setAlreadyVoted(true);
      } else {
        setError(data.error || 'Failed to submit vote. Please try again.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const timerColor = secondsLeft < 300 ? 'text-red-600' : 'text-white';
  const timerBg = secondsLeft < 300 ? 'bg-red-50 border-red-300 text-red-600' : 'bg-blue-800 text-white';

  if (pageLoading || !loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-800" />
      </div>
    );
  }

  if (alreadyVoted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-blue-900 text-white py-6">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <div className="text-3xl font-bold">🗳️ Committee Election 2027</div>
          </div>
        </header>
        <main className="max-w-md mx-auto px-4 py-16 text-center">
          <div className="card">
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Already Voted</h2>
            <p className="text-gray-600">You have already cast your vote. Thank you for participating!</p>
            <a href="/results" className="mt-6 inline-block btn-primary">View Results</a>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-900 text-white py-5 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-2xl font-bold">🗳️ Committee Election 2027</div>
          {status === 'open' && (
            <div className={`rounded-lg px-4 py-2 font-mono font-bold text-lg border ${secondsLeft < 300 ? 'bg-red-100 text-red-700 border-red-300' : 'bg-blue-700 text-white border-blue-500'}`}>
              ⏱ Voting closes in {formattedCountdown}
            </div>
          )}
          {status === 'closed' && (
            <div className="bg-gray-700 text-gray-100 rounded-lg px-4 py-2 font-semibold">
              🔒 Voting Closed
            </div>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-10">
        {status === 'closed' ? (
          <div className="card text-center">
            <div className="text-4xl mb-3">🔒</div>
            <h2 className="text-2xl font-bold text-gray-700 mb-2">Voting is closed</h2>
            <p className="text-gray-500">The voting window has ended.</p>
            <a href="/results" className="mt-4 inline-block btn-primary">View Results</a>
          </div>
        ) : candidates.president.length === 0 ? (
          <div className="card text-center">
            <p className="text-gray-500">Loading candidates...</p>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">Cast Your Vote</h1>
            <p className="text-gray-500 text-center mb-8 text-sm">
              Select one candidate for each position below, then submit your ballot.
            </p>

            {/* President */}
            <div className="card mb-6">
              <h2 className="text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
                <span className="bg-blue-100 text-blue-800 rounded-full px-3 py-1 text-sm font-semibold">President</span>
              </h2>
              <div className="space-y-3">
                {candidates.president.map((c) => (
                  <label
                    key={c.id}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      selectedPresident === c.id
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="president"
                      value={c.id}
                      checked={selectedPresident === c.id}
                      onChange={() => setSelectedPresident(c.id)}
                      className="w-5 h-5 accent-green-600"
                    />
                    <span className="text-gray-900 font-medium text-lg">{c.name}</span>
                    {selectedPresident === c.id && (
                      <span className="ml-auto text-green-600 font-semibold text-sm">✔ Selected</span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            {/* Secretary */}
            <div className="card mb-8">
              <h2 className="text-xl font-bold text-blue-900 mb-4">
                <span className="bg-blue-100 text-blue-800 rounded-full px-3 py-1 text-sm font-semibold">Secretary</span>
              </h2>
              <div className="space-y-3">
                {candidates.secretary.map((c) => (
                  <label
                    key={c.id}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      selectedSecretary === c.id
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="secretary"
                      value={c.id}
                      checked={selectedSecretary === c.id}
                      onChange={() => setSelectedSecretary(c.id)}
                      className="w-5 h-5 accent-green-600"
                    />
                    <span className="text-gray-900 font-medium text-lg">{c.name}</span>
                    {selectedSecretary === c.id && (
                      <span className="ml-auto text-green-600 font-semibold text-sm">✔ Selected</span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            {error && <div className="error-box mb-4">{error}</div>}

            <button
              onClick={handleSubmit}
              disabled={submitting || !selectedPresident || !selectedSecretary || status !== 'open'}
              className="btn-primary w-full text-xl py-4"
            >
              {submitting ? 'Submitting...' : '🗳️ Submit My Ballot'}
            </button>

            <p className="text-gray-400 text-xs text-center mt-3">
              Your vote is final and cannot be changed after submission.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
