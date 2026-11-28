'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useElectionTimer } from '@/hooks/useElectionTimer';

export default function VerifyPage() {
  const router = useRouter();
  const { status, formattedCountdown, startTime, loaded } = useElectionTimer();
  const [memberId, setMemberId] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId: memberId.trim(), code: code.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        router.push('/vote');
      } else if (data.alreadyVoted) {
        router.push('/thankyou?already=1');
      } else {
        setError(data.error || 'Verification failed. Please try again.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-800" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-900 text-white py-6 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="text-3xl font-bold tracking-tight">🗳️ Committee Election 2027</div>
          <div className="text-blue-200 text-sm mt-1">Official Voting Portal</div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-12">
        {status === 'pending' && startTime && (
          <div className="card mb-6 text-center border-l-4 border-blue-600">
            <div className="text-blue-800 font-semibold text-lg mb-1">Voting starts in</div>
            <div className="text-5xl font-mono font-bold text-blue-900">{formattedCountdown}</div>
            <div className="text-gray-500 text-sm mt-2">
              Starts at {startTime.toLocaleString()}
            </div>
          </div>
        )}

        {status === 'closed' && (
          <div className="card mb-6 text-center border-l-4 border-gray-400">
            <div className="text-3xl mb-2">🔒</div>
            <div className="text-gray-700 font-semibold text-xl">Voting is closed</div>
            <div className="text-gray-500 mt-2">
              <a href="/results" className="text-blue-600 underline">View results</a>
            </div>
          </div>
        )}

        <div className="card">
          <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">Voter Verification</h1>
          <p className="text-gray-500 text-center mb-6 text-sm">
            Enter your Member ID and unique code to access the ballot.
          </p>

          {status !== 'open' && status !== 'pending' ? null : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Member ID</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Enter your Member ID"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  required
                  disabled={status !== 'open'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Unique Code</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Enter your unique code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  disabled={status !== 'open'}
                />
              </div>

              {error && (
                <div className="error-box">
                  <span className="font-semibold">⚠ </span>{error}
                </div>
              )}

              <button
                type="submit"
                className="btn-primary w-full text-lg"
                disabled={loading || status !== 'open'}
              >
                {loading ? 'Verifying...' : status === 'open' ? 'Verify & Proceed →' : 'Voting Not Open'}
              </button>
            </form>
          )}

          {status === 'pending' && (
            <div className="text-center text-gray-500 text-sm mt-4">
              Voting has not started yet. Please check back when voting opens.
            </div>
          )}
        </div>

        <div className="text-center mt-6 text-gray-400 text-xs">
          Having trouble? Contact your election administrator.
        </div>
      </main>
    </div>
  );
}
