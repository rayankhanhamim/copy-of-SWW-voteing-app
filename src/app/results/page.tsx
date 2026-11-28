'use client';

import { useState, useEffect } from 'react';
import { useElectionTimer } from '@/hooks/useElectionTimer';

interface CandidateResult {
  id: number;
  name: string;
  position: string;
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
  const { status, resultsTime, loaded } = useElectionTimer();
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-800" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-900 text-white py-6">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="text-3xl font-bold">🗳️ Committee Election 2027</div>
          <div className="text-blue-200 text-sm mt-1">Election Results</div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10">
        {!available && status === 'open' && (
          <div className="card text-center border-l-4 border-yellow-400">
            <div className="text-3xl mb-2">⏳</div>
            <h2 className="text-xl font-bold text-gray-700 mb-1">Voting is still in progress</h2>
            <p className="text-gray-500">Results will be published 10 minutes after voting closes.</p>
          </div>
        )}

        {!available && status === 'closed' && countdown && (
          <div className="card text-center border-l-4 border-blue-400">
            <div className="text-3xl mb-2">📊</div>
            <h2 className="text-xl font-bold text-gray-700 mb-1">Results publishing soon</h2>
            <div className="text-4xl font-mono font-bold text-blue-800 my-3">{countdown}</div>
            <p className="text-gray-500 text-sm">Results will be available at {resultsTime?.toLocaleTimeString()}</p>
          </div>
        )}

        {!available && status === 'pending' && (
          <div className="card text-center">
            <h2 className="text-xl font-bold text-gray-700">Election has not started yet.</h2>
          </div>
        )}

        {available && results && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 text-center mb-8">Official Results</h1>

            {/* President Results */}
            <div className="card mb-6">
              <h2 className="text-xl font-bold text-blue-900 mb-5 flex items-center gap-2">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">President</span>
              </h2>
              <div className="space-y-5">
                {presidents
                  .sort((a, b) => b.weightedVotes - a.weightedVotes)
                  .map((c, i) => (
                    <div key={c.id}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {i === 0 && <span className="text-yellow-500 text-xl">🥇</span>}
                          {i === 1 && <span className="text-gray-400 text-xl">🥈</span>}
                          {i === 2 && <span className="text-orange-400 text-xl">🥉</span>}
                          <span className="font-semibold text-gray-900">{c.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-bold text-blue-900">{c.weightedVotes}</span>
                          <span className="text-gray-400 text-sm ml-1">pts</span>
                          <span className="text-green-600 font-semibold text-sm ml-2">({c.percentage}%)</span>
                        </div>
                      </div>
                      <ResultsBar pct={c.percentage} color={i === 0 ? 'bg-green-500' : 'bg-blue-300'} />
                      <div className="text-xs text-gray-400 mt-1">{c.rawVotes} vote(s)</div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Secretary Results */}
            <div className="card">
              <h2 className="text-xl font-bold text-blue-900 mb-5">
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">Secretary</span>
              </h2>
              <div className="space-y-5">
                {secretaries
                  .sort((a, b) => b.weightedVotes - a.weightedVotes)
                  .map((c, i) => (
                    <div key={c.id}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {i === 0 && <span className="text-yellow-500 text-xl">🥇</span>}
                          {i === 1 && <span className="text-gray-400 text-xl">🥈</span>}
                          <span className="font-semibold text-gray-900">{c.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-bold text-blue-900">{c.weightedVotes}</span>
                          <span className="text-gray-400 text-sm ml-1">pts</span>
                          <span className="text-green-600 font-semibold text-sm ml-2">({c.percentage}%)</span>
                        </div>
                      </div>
                      <ResultsBar pct={c.percentage} color={i === 0 ? 'bg-green-500' : 'bg-blue-300'} />
                      <div className="text-xs text-gray-400 mt-1">{c.rawVotes} vote(s)</div>
                    </div>
                  ))}
              </div>
            </div>
          </>
        )}

        {fetchError && (
          <div className="error-box mt-4">{fetchError}</div>
        )}
      </main>
    </div>
  );
}
