'use client';

import React from 'react';

interface BottomTimerProps {
  status: 'pending' | 'open' | 'closed';
  formattedCountdown: string;
  secondsLeft: number;
  durationMinutes?: number;
}

export default function BottomTimer({
  status,
  formattedCountdown,
  secondsLeft,
  durationMinutes = 30,
}: BottomTimerProps) {
  if (status === 'closed') {
    return (
      <div className="fixed bottom-0 inset-x-0 z-50 bg-gray-900/95 backdrop-blur text-white py-3 px-4 shadow-[0_-4px_20px_rgba(0,0,0,0.25)] border-t border-gray-700">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🔒</span>
            <span className="font-semibold text-sm md:text-base">Voting Window Closed</span>
          </div>
          <span className="text-xs text-gray-400">No new submissions accepted</span>
        </div>
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div className="fixed bottom-0 inset-x-0 z-50 bg-blue-950/95 backdrop-blur text-white py-3 px-4 shadow-[0_-4px_20px_rgba(0,0,0,0.25)] border-t border-blue-800">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl animate-pulse">⏳</span>
            <span className="text-sm md:text-base text-blue-200">Voting Opens In:</span>
          </div>
          <span className="font-mono text-lg md:text-xl font-bold text-white tracking-widest bg-blue-900/80 px-3 py-1 rounded-md border border-blue-700">
            {formattedCountdown}
          </span>
        </div>
      </div>
    );
  }

  // status === 'open'
  const isUrgent = secondsLeft < 300; // < 5 minutes
  const isWarning = secondsLeft < 600 && !isUrgent; // 5 to 10 minutes
  const totalSeconds = durationMinutes * 60;
  const progressPercent = Math.min(100, Math.max(0, (secondsLeft / totalSeconds) * 100));

  return (
    <div
      className={`fixed bottom-0 inset-x-0 z-50 text-white shadow-[0_-4px_25px_rgba(0,0,0,0.3)] transition-colors duration-300 border-t ${
        isUrgent
          ? 'bg-red-950/95 border-red-700'
          : isWarning
          ? 'bg-amber-950/95 border-amber-700'
          : 'bg-slate-900/95 border-slate-700'
      } backdrop-blur`}
    >
      {/* Visual countdown progress line */}
      <div className="w-full bg-black/40 h-1.5 overflow-hidden">
        <div
          className={`h-full transition-all duration-1000 ${
            isUrgent ? 'bg-red-500 animate-pulse' : isWarning ? 'bg-amber-400' : 'bg-emerald-400'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
        {/* Left: Indicator */}
        <div className="flex items-center gap-2.5">
          <span className={`inline-block w-3 h-3 rounded-full ${isUrgent ? 'bg-red-500 animate-ping' : 'bg-emerald-400 animate-pulse'}`} />
          <div>
            <div className="text-xs md:text-sm font-semibold flex items-center gap-1.5">
              <span>{isUrgent ? '⚠️ Final Minutes!' : '⏱️ Official Voting Time Left'}</span>
            </div>
            <div className="text-[10px] md:text-xs text-gray-300 hidden sm:block">
              {isUrgent
                ? 'Submit immediately! Submissions at 00:00 are rejected.'
                : 'Window locks automatically when timer expires.'}
            </div>
          </div>
        </div>

        {/* Right: Big Digital Timer */}
        <div className="flex items-center gap-2">
          <div
            className={`font-mono font-black text-xl md:text-2xl px-3 py-1 rounded-md tracking-wider border shadow-inner ${
              isUrgent
                ? 'bg-red-600/30 text-red-200 border-red-500 animate-pulse'
                : isWarning
                ? 'bg-amber-600/30 text-amber-200 border-amber-500'
                : 'bg-emerald-600/20 text-emerald-200 border-emerald-500/40'
            }`}
          >
            {formattedCountdown}
          </div>
        </div>
      </div>
    </div>
  );
}
