'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useElectionTimer } from '@/hooks/useElectionTimer';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BottomTimer from '@/components/BottomTimer';

export default function VerifyPage() {
  const router = useRouter();
  const {
    status,
    formattedCountdown,
    secondsLeft,
    startTime,
    durationMinutes,
    loaded,
    orgName,
    headerSubtitle,
    logoSvg,
    footerText,
  } = useElectionTimer();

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
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between">
      <Header orgName={orgName} headerSubtitle={headerSubtitle} logoSvg={logoSvg} />

      <main className="max-w-md w-full mx-auto px-4 py-8 md:py-12 flex-1">
        {status === 'pending' && startTime && (
          <div className="card mb-6 text-center border-l-4 border-blue-600 bg-white shadow-sm p-6 rounded-lg">
            <div className="text-blue-800 font-semibold text-lg mb-1">Voting starts in</div>
            <div className="text-4xl md:text-5xl font-mono font-bold text-blue-900 tracking-wider">
              {formattedCountdown}
            </div>
            <div className="text-gray-500 text-xs md:text-sm mt-2">
              Scheduled start: {new Date(startTime).toLocaleString()}
            </div>
          </div>
        )}

        {status === 'closed' && (
          <div className="card mb-6 text-center border-l-4 border-gray-400 bg-white shadow-sm p-6 rounded-lg">
            <div className="text-3xl mb-2">🔒</div>
            <div className="text-gray-800 font-semibold text-xl">Voting is closed</div>
            <p className="text-gray-500 text-sm mt-1">The 30-minute voting window has ended.</p>
            <div className="mt-4">
              <a
                href="/results"
                className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md text-sm transition-colors"
              >
                Go to Results Page →
              </a>
            </div>
          </div>
        )}

        <div className="card bg-white shadow-md border border-gray-200 rounded-xl p-6 md:p-8">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-1 text-center">
            Member Verification
          </h1>
          <p className="text-gray-500 text-center mb-6 text-xs md:text-sm">
            Enter your Member ID and unique code to unlock your official ballot.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                Member ID
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. M-101"
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                required
                disabled={status !== 'open'}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                Unique Code
              </label>
              <input
                type="text"
                className="input-field font-mono uppercase tracking-widest text-center"
                placeholder="5-character code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                disabled={status !== 'open'}
              />
            </div>

            {error && (
              <div className="error-box">
                <span className="font-semibold">⚠️ </span>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn-primary w-full text-base md:text-lg py-3 rounded-lg font-semibold shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || status !== 'open'}
            >
              {loading
                ? 'Verifying Credentials...'
                : status === 'open'
                ? 'Verify & Open Ballot →'
                : 'Voting Portal Locked'}
            </button>
          </form>

          {status === 'pending' && (
            <div className="text-center text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs mt-4">
              ⏳ Verification activates automatically when the timer reaches 00:00.
            </div>
          )}
        </div>

        <div className="text-center mt-6 text-gray-400 text-xs">
          Each member can vote only once. All votes are anonymous and final.
        </div>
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
