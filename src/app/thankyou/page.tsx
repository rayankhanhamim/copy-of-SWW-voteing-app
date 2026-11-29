'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { useElectionTimer } from '@/hooks/useElectionTimer';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

function ThankYouContent() {
  const params = useSearchParams();
  const alreadyWas = params.get('already') === '1';
  const { resultsTime, orgName, headerSubtitle, logoSvg, footerText } = useElectionTimer();
  const [countdown, setCountdown] = useState('');
  const [canViewResults, setCanViewResults] = useState(false);

  useEffect(() => {
    if (!resultsTime) return;
    const update = () => {
      const diff = Math.max(0, Math.floor((resultsTime.getTime() - Date.now()) / 1000));
      if (diff <= 0) {
        setCountdown('Results are now published!');
        setCanViewResults(true);
        return;
      }
      const m = Math.floor(diff / 60);
      const s = diff % 60;
      setCountdown(`${m}:${String(s).padStart(2, '0')}`);
      setCanViewResults(false);
    };
    update();
    const iv = setInterval(update, 1000);
    return () => clearInterval(iv);
  }, [resultsTime]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between">
      <Header orgName={orgName} headerSubtitle={headerSubtitle} logoSvg={logoSvg} />

      <main className="max-w-lg w-full mx-auto px-4 py-12 md:py-16 text-center flex-1">
        <div className="card bg-white shadow-xl border border-gray-200 rounded-2xl p-8 md:p-10">
          <div className="text-6xl mb-4">{alreadyWas ? '✅' : '🎉'}</div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">
            {alreadyWas ? 'Already Voted' : 'Thank You for Your Vote!'}
          </h1>
          <p className="text-gray-700 text-base md:text-lg mb-2 font-medium">
            Every vote is important for our organization.
          </p>
          <p className="text-gray-500 text-xs md:text-sm mb-6">
            {alreadyWas
              ? 'Our records show your ballot has already been submitted and securely counted.'
              : 'Your vote has been securely recorded and weighted according to your membership standing.'}
          </p>

          {resultsTime && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 mb-6 text-center">
              <div className="text-blue-800 text-xs font-semibold uppercase tracking-wider mb-1">
                Public Results Unlocking In
              </div>
              <div className="text-3xl md:text-4xl font-mono font-bold text-blue-900">
                {countdown}
              </div>
              <div className="text-gray-500 text-xs mt-2">
                Published automatically 10 minutes after voting closes
              </div>
            </div>
          )}

          <a
            href="/results"
            className="btn-primary inline-block w-full py-3 rounded-lg text-base font-semibold shadow-md"
          >
            {canViewResults ? 'View Final Results Now →' : 'Go to Results Page →'}
          </a>
        </div>
      </main>

      <Footer footerText={footerText} />
    </div>
  );
}

export default function ThankYouPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-800" />
        </div>
      }
    >
      <ThankYouContent />
    </Suspense>
  );
}
