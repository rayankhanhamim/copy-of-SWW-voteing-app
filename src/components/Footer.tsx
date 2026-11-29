'use client';

import React from 'react';

interface FooterProps {
  footerText?: string;
}

export default function Footer({
  footerText = '© 2027 Organization Committee. All rights reserved.',
}: FooterProps) {
  return (
    <footer className="mt-auto border-t border-gray-200 bg-white py-6 text-center text-xs md:text-sm text-gray-500 pb-28">
      <div className="max-w-4xl mx-auto px-4 space-y-1">
        <p className="font-medium text-gray-600">{footerText}</p>
        <p className="text-gray-400 text-xs">
          Secure, anonymous, and time-locked electronic ballot system.
        </p>
      </div>
    </footer>
  );
}
