'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { useElectionTimer } from '@/hooks/useElectionTimer';

function ThankYouContent() {
  const params = useSearchParams();
  const alreadyWas = params.get('already') === '1';
  const { status, endTime, resultsTime, loaded } = useElectionTimer();
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!resultsTime) return;
    const update = () => {
      const diff = Math.max(0, Math.floor((resultsTime.getTime() - Date.now()) / 1000));
      if (diff <= 0) {
        setCountdown('Results are available now!');
        return;
      }
      const m = Math.floor(diff / 60);
      const s = diff % 60;
      setCountdown(`${m}:${String(s).padStart(2, '0')}`);
    };
    update();
    const iv = setInterval(update, 1000);
    return () => clearInterval(iv);
  }, [resultsTime]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-900 text-white py-6 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="text-3xl font-bold">🗳️ Committee Election 2027</div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="card">
          <div className="text-6xl mb-4">{alreadyWas ? '✅' : '🎉'}</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            {alreadyWas ? 'Already Voted' : 'Thank You!'}
          </h1>
          <p className="text-gray-600 text-lg mb-6">
            {alreadyWas
              ? 'Our records show you have already cast your vote. Each member may only vote once.'
              : 'Your vote has been recorded successfully. Thank you for participating in Committee Election 2027!'}
          </p>

          {resultsTime && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 mb-6">
              <div className="text-blue-700 font-semibold mb-1">Results available in</div>
              <div className="text-4xl font-mono font-bold text-blue-900">{countdown}</div>
              {endTime && (
                <div className="text-blue-500 text-sm mt-2">
                  Results publish at {resultsTime.toLocaleTimeString()}
                </div>
              )}
            </div>
          )}

          <a
            href="/results"
            className="btn-primary inline-block mt-2"
          >
            Go to Results Page
          </a>
        </div>
      </main>
    </div>
  );
}

export default function ThankYouPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-800" /></div>}>
      <ThankYouContent />
    </Suspense>
  );
}
