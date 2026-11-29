'use client';

import React from 'react';
import Link from 'next/link';

interface HeaderProps {
  orgName?: string;
  headerSubtitle?: string;
  logoSvg?: string | null;
  showAdminLink?: boolean;
}

export default function Header({
  orgName = 'Committee Election 2027',
  headerSubtitle = 'Official Voting Portal',
  logoSvg,
  showAdminLink = true,
}: HeaderProps) {
  return (
    <header className="bg-slate-900 text-white shadow-md border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        {/* Left Side: Logo + Title */}
        <div className="flex items-center gap-3 md:gap-4">
          {logoSvg ? (
            <div
              className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-white/10 p-1.5 flex items-center justify-center shrink-0 overflow-hidden [&>svg]:w-full [&>svg]:h-full [&>svg]:max-h-full"
              dangerouslySetInnerHTML={{ __html: logoSvg }}
            />
          ) : (
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0 text-2xl">
              🗳️
            </div>
          )}

          <div>
            <Link href="/" className="hover:opacity-90 transition-opacity">
              <h1 className="text-lg md:text-2xl font-bold tracking-tight text-white leading-tight">
                {orgName}
              </h1>
            </Link>
            <p className="text-xs md:text-sm text-slate-400 mt-0.5">
              {headerSubtitle}
            </p>
          </div>
        </div>

        {/* Right Side: Quick Links */}
        <div className="flex items-center gap-2 md:gap-4 text-xs md:text-sm">
          <Link
            href="/results"
            className="text-slate-300 hover:text-white transition-colors px-2.5 py-1.5 rounded-md hover:bg-slate-800"
          >
            Results
          </Link>
          {showAdminLink && (
            <Link
              href="/admin"
              className="bg-blue-600 hover:bg-blue-500 text-white font-medium px-3 py-1.5 rounded-md transition-colors"
            >
              Admin
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
