'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useElectionTimer } from '@/hooks/useElectionTimer';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BottomTimer from '@/components/BottomTimer';
import CandidateAvatar from '@/components/CandidateAvatar';

interface Candidate {
  id: number;
  name: string;
  position: string;
  imageUrl?: string | null;
}

export default function VotePage() {
  const router = useRouter();
  const {
    status,
    formattedCountdown,
    secondsLeft,
    durationMinutes,
    loaded,
    orgName,
    headerSubtitle,
    logoSvg,
    footerText,
  } = useElectionTimer();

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
    loadCandidates();
  }, []);

  async function loadCandidates() {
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
      // fallback
    }
    setPageLoading(false);
  }

  useEffect(() => {
    if (loaded && status === 'pending') {
      router.push('/');
    }
  }, [loaded, status, router]);

  const handleSubmit = async () => {
    if (!selectedPresident || !selectedSecretary) {
      setError('Please select one candidate for both President and Secretary.');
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

  if (pageLoading || !loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-800" />
      </div>
    );
  }

  if (alreadyVoted) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-between">
        <Header orgName={orgName} headerSubtitle={headerSubtitle} logoSvg={logoSvg} />
        <main className="max-w-md mx-auto px-4 py-16 text-center flex-1">
          <div className="card bg-white shadow-md p-8 rounded-xl border border-gray-200">
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Vote Already Recorded</h2>
            <p className="text-gray-600 text-sm">
              You have already cast your official ballot. Thank you for participating!
            </p>
            <a
              href="/results"
              className="mt-6 inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors"
            >
              Go to Results Page →
            </a>
          </div>
        </main>
        <Footer footerText={footerText} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between">
      <Header orgName={orgName} headerSubtitle={headerSubtitle} logoSvg={logoSvg} />

      <main className="max-w-2xl w-full mx-auto px-4 py-8 md:py-10 flex-1">
        {status === 'closed' ? (
          <div className="card bg-white shadow-md p-8 rounded-xl text-center border border-gray-200">
            <div className="text-4xl mb-3">🔒</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Voting is closed</h2>
            <p className="text-gray-500 text-sm mb-6">
              The 30-minute voting window has ended. No further submissions are accepted.
            </p>
            <a
              href="/results"
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors"
            >
              View Election Results →
            </a>
          </div>
        ) : candidates.president.length === 0 ? (
          <div className="card text-center p-8 bg-white rounded-xl">
            <p className="text-gray-500">Loading candidates...</p>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
                Official Ballot
              </h1>
              <p className="text-gray-500 text-xs md:text-sm mt-1">
                Select 1 candidate for President and 1 candidate for Secretary.
              </p>
            </div>

            {/* Position 1: President */}
            <div className="card bg-white shadow-md border border-gray-200 rounded-xl p-5 md:p-6 mb-6">
              <div className="flex items-center justify-between border-b pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="bg-blue-600 text-white text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                    Seat 1
                  </span>
                  <h2 className="text-lg md:text-xl font-bold text-gray-900">President</h2>
                </div>
                <span className="text-xs text-gray-500">Pick 1 candidate</span>
              </div>

              <div className="space-y-2.5">
                {candidates.president.map((c) => {
                  const isSelected = selectedPresident === c.id;
                  return (
                    <label
                      key={c.id}
                      className={`flex items-center gap-3.5 p-3.5 md:p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="president"
                        value={c.id}
                        checked={isSelected}
                        onChange={() => setSelectedPresident(c.id)}
                        className="w-5 h-5 accent-emerald-600"
                      />
                      <CandidateAvatar name={c.name} imageUrl={c.imageUrl} size="md" />
                      <span className="text-gray-900 font-semibold text-base md:text-lg">
                        {c.name}
                      </span>
                      {isSelected && (
                        <span className="ml-auto text-emerald-700 bg-emerald-100 text-xs font-bold px-2 py-1 rounded-md">
                          ✓ Selected
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Position 2: Secretary */}
            <div className="card bg-white shadow-md border border-gray-200 rounded-xl p-5 md:p-6 mb-6">
              <div className="flex items-center justify-between border-b pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="bg-blue-600 text-white text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                    Seat 2
                  </span>
                  <h2 className="text-lg md:text-xl font-bold text-gray-900">Secretary</h2>
                </div>
                <span className="text-xs text-gray-500">Pick 1 candidate</span>
              </div>

              <div className="space-y-2.5">
                {candidates.secretary.map((c) => {
                  const isSelected = selectedSecretary === c.id;
                  return (
                    <label
                      key={c.id}
                      className={`flex items-center gap-3.5 p-3.5 md:p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="secretary"
                        value={c.id}
                        checked={isSelected}
                        onChange={() => setSelectedSecretary(c.id)}
                        className="w-5 h-5 accent-emerald-600"
                      />
                      <CandidateAvatar name={c.name} imageUrl={c.imageUrl} size="md" />
                      <span className="text-gray-900 font-semibold text-base md:text-lg">
                        {c.name}
                      </span>
                      {isSelected && (
                        <span className="ml-auto text-emerald-700 bg-emerald-100 text-xs font-bold px-2 py-1 rounded-md">
                          ✓ Selected
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="error-box mb-4 bg-red-50 border border-red-300 text-red-700 p-3 rounded-lg text-sm flex items-center gap-2">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={submitting || !selectedPresident || !selectedSecretary || status !== 'open'}
              className="btn-primary w-full text-lg md:text-xl py-4 rounded-xl font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting Ballot...' : '🗳️ Submit Official Ballot'}
            </button>

            <p className="text-gray-400 text-xs text-center mt-3">
              Vote is final and tamper-proof. Once submitted, selections cannot be changed.
            </p>
          </>
        )}
      </main>

      <Footer footerText={footerText} />

      <BottomTimer
        status={status}
        formattedCountdown={formattedCountdown}
        secondsLeft={secondsLeft}
        durationMinutes={durationMinutes}
      />
    </div>
  );
}
