'use client';

import React from 'react';

interface CandidateAvatarProps {
  name: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export default function CandidateAvatar({
  name,
  imageUrl,
  size = 'md',
}: CandidateAvatarProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
      ? 'w-14 h-14 text-lg'
      : 'w-12 h-12 text-sm';

  const initials = (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className={`${sizeClass} rounded-full object-cover border border-gray-200 shrink-0 bg-gray-100`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center shrink-0 border border-blue-200`}
    >
      {initials}
    </div>
  );
}
