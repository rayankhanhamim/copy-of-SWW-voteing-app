'use client';

import { useState, useEffect } from 'react';
import { useElectionTimer } from '@/hooks/useElectionTimer';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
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

function ResultsBar({ pct, color }: { pct: number; color: string }) {
  return (
    <div className="w-full bg-gray-100 rounded-full h-4 mt-2">
      <div
        className={`h-4 rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function ResultsPage() {
  const { status, resultsTime, loaded, orgName, headerSubtitle, logoSvg, footerText } =
    useElectionTimer();
  const [results, setResults] = useState<CandidateResult[] | null>(null);
  const [countdown, setCountdown] = useState('');
  const [available, setAvailable] = useState(false);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    fetchResults();
    const iv = setInterval(fetchResults, 15_000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!resultsTime) return;
    const update = () => {
      const diff = Math.max(0, Math.floor((resultsTime.getTime() - Date.now()) / 1000));
      if (diff <= 0) {
        setCountdown('');
        fetchResults();
        return;
      }
      const m = Math.floor(diff / 60);
      const s = diff % 60;
      setCountdown(`${m}:${String(s).padStart(2, '0')}`);
    };
    update();
    const iv2 = setInterval(update, 1000);
    return () => clearInterval(iv2);
  }, [resultsTime]);

  async function fetchResults() {
    try {
      const res = await fetch('/api/results');
      const data = await res.json();
      if (res.ok && data.available) {
        setResults(data.results);
        setAvailable(true);
      } else if (res.status === 403) {
        setAvailable(false);
      } else {
        setFetchError(data.error || 'Failed to load results.');
      }
    } catch {
      setFetchError('Network error.');
    }
  }

  const presidents = results?.filter((r) => r.position === 'president') || [];
  const secretaries = results?.filter((r) => r.position === 'secretary') || [];

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-800" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between">
      <Header orgName={orgName} headerSubtitle={headerSubtitle} logoSvg={logoSvg} />

      <main className="max-w-3xl w-full mx-auto px-4 py-8 md:py-12 flex-1">
        {!available && status === 'open' && (
          <div className="card bg-white shadow-md rounded-xl p-8 text-center border-l-4 border-amber-400">
            <div className="text-4xl mb-3">⏳</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Voting is Still in Progress</h2>
            <p className="text-gray-600 text-sm max-w-md mx-auto">
              Ballots are actively being cast. Official tallies will be automatically revealed here
              10 minutes after voting closes to protect election integrity.
            </p>
          </div>
        )}

        {!available && status === 'closed' && countdown && (
          <div className="card bg-white shadow-md rounded-xl p-8 text-center border-l-4 border-blue-500">
            <div className="text-4xl mb-3">📊</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-1">Results Publishing Soon</h2>
            <div className="text-4xl md:text-5xl font-mono font-bold text-blue-900 my-4">
              {countdown}
            </div>
            <p className="text-gray-500 text-xs md:text-sm">
              Official results will be unlocked at {resultsTime?.toLocaleTimeString()}
            </p>
          </div>
        )}

        {!available && status === 'pending' && (
          <div className="card bg-white shadow-md rounded-xl p-8 text-center">
            <div className="text-4xl mb-3">🗳️</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Election Not Started Yet</h2>
            <p className="text-gray-500 text-sm">
              The election has not opened yet. Check back when voting opens.
            </p>
          </div>
        )}

        {available && results && (
          <>
            <div className="text-center mb-8">
              <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">
                Official Election Results
              </h1>
              <p className="text-gray-500 text-xs md:text-sm mt-1">
                Weighted points reflect member voting power. Raw vote counts are shown below each tally.
              </p>
            </div>

            {/* President Results */}
            <div className="card bg-white shadow-md border border-gray-200 rounded-xl p-6 mb-6">
              <div className="flex items-center justify-between border-b pb-3 mb-5">
                <h2 className="text-lg md:text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span className="bg-blue-600 text-white text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                    Seat 1
                  </span>
                  President
                </h2>
              </div>
              <div className="space-y-5">
                {presidents
                  .sort((a, b) => b.weightedVotes - a.weightedVotes)
                  .map((c, i) => (
                    <div key={c.id}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          {i === 0 && <span className="text-2xl">🥇</span>}
                          {i === 1 && <span className="text-2xl">🥈</span>}
                          {i === 2 && <span className="text-2xl">🥉</span>}
                          <CandidateAvatar name={c.name} imageUrl={c.imageUrl} size="sm" />
                          <span className="font-bold text-gray-900 text-base md:text-lg">
                            {c.name}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-lg md:text-xl font-black text-blue-900">
                            {c.weightedVotes}
                          </span>
                          <span className="text-gray-400 text-xs ml-1">pts</span>
                          <span className="text-emerald-600 font-bold text-sm ml-2">
                            ({c.percentage}%)
                          </span>
                        </div>
                      </div>
                      <ResultsBar
                        pct={c.percentage}
                        color={i === 0 ? 'bg-emerald-500' : 'bg-blue-400'}
                      />
                      <div className="text-xs text-gray-400 mt-1">
                        {c.rawVotes} total ballot{c.rawVotes === 1 ? '' : 's'}
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Secretary Results */}
            <div className="card bg-white shadow-md border border-gray-200 rounded-xl p-6 mb-6">
              <div className="flex items-center justify-between border-b pb-3 mb-5">
                <h2 className="text-lg md:text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span className="bg-blue-600 text-white text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                    Seat 2
                  </span>
                  Secretary
                </h2>
              </div>
              <div className="space-y-5">
                {secretaries
                  .sort((a, b) => b.weightedVotes - a.weightedVotes)
                  .map((c, i) => (
                    <div key={c.id}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          {i === 0 && <span className="text-2xl">🥇</span>}
                          {i === 1 && <span className="text-2xl">🥈</span>}
                          <CandidateAvatar name={c.name} imageUrl={c.imageUrl} size="sm" />
                          <span className="font-bold text-gray-900 text-base md:text-lg">
                            {c.name}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-lg md:text-xl font-black text-blue-900">
                            {c.weightedVotes}
                          </span>
                          <span className="text-gray-400 text-xs ml-1">pts</span>
                          <span className="text-emerald-600 font-bold text-sm ml-2">
                            ({c.percentage}%)
                          </span>
                        </div>
                      </div>
                      <ResultsBar
                        pct={c.percentage}
                        color={i === 0 ? 'bg-emerald-500' : 'bg-blue-400'}
                      />
                      <div className="text-xs text-gray-400 mt-1">
                        {c.rawVotes} total ballot{c.rawVotes === 1 ? '' : 's'}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </>
        )}

        {fetchError && <div className="error-box mt-4">{fetchError}</div>}
      </main>

      <Footer footerText={footerText} />
    </div>
  );
}
