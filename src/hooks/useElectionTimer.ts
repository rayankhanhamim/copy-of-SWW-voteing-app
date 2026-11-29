'use client';

import { useState, useEffect, useCallback } from 'react';

export type ElectionStatus = 'pending' | 'open' | 'closed';

export interface ElectionTimerResult {
  status: ElectionStatus;
  timeLeft: number; // seconds
  formattedCountdown: string;
  secondsLeft: number;
  startTime: Date | null;
  endTime: Date | null;
  resultsTime: Date | null;
  loaded: boolean;
  orgName: string;
  headerSubtitle: string;
  logoSvg: string | null;
  footerText: string;
  durationMinutes: number;
}

function formatTime(seconds: number): string {
  if (seconds <= 0) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function useElectionTimer(): ElectionTimerResult {
  const [loaded, setLoaded] = useState(false);
  const [serverOffset, setServerOffset] = useState(0); // ms diff: serverTime - clientTime
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);
  const [resultsTime, setResultsTime] = useState<Date | null>(null);
  const [orgName, setOrgName] = useState('Committee Election 2027');
  const [headerSubtitle, setHeaderSubtitle] = useState('Official Voting Portal');
  const [logoSvg, setLogoSvg] = useState<string | null>(null);
  const [footerText, setFooterText] = useState('© 2027 Organization Committee. All rights reserved.');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [tick, setTick] = useState(0);

  const fetchStatus = useCallback(async () => {
    try {
      const clientBefore = Date.now();
      const res = await fetch('/api/status');
      const clientAfter = Date.now();
      if (!res.ok) return;
      const data = await res.json();
      const serverMs = new Date(data.serverTime).getTime();
      const clientMid = (clientBefore + clientAfter) / 2;
      setServerOffset(serverMs - clientMid);
      if (data.startTime) setStartTime(new Date(data.startTime));
      if (data.endTime) setEndTime(new Date(data.endTime));
      if (data.resultsTime) setResultsTime(new Date(data.resultsTime));
      if (data.orgName) setOrgName(data.orgName);
      if (data.headerSubtitle) setHeaderSubtitle(data.headerSubtitle);
      if (data.logoSvg !== undefined) setLogoSvg(data.logoSvg);
      if (data.footerText) setFooterText(data.footerText);
      if (data.durationMinutes) setDurationMinutes(data.durationMinutes);
      setLoaded(true);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    // Resync every 60s
    const resync = setInterval(fetchStatus, 60_000);
    return () => clearInterval(resync);
  }, [fetchStatus]);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const nowMs = Date.now() + serverOffset;
  const nowSec = Math.floor(nowMs / 1000);

  let status: ElectionStatus = 'pending';
  let timeLeft = 0;
  let formattedCountdown = '';

  if (startTime && endTime) {
    const startSec = Math.floor(startTime.getTime() / 1000);
    const endSec = Math.floor(endTime.getTime() / 1000);

    if (nowSec < startSec) {
      status = 'pending';
      timeLeft = startSec - nowSec;
      formattedCountdown = formatTime(timeLeft);
    } else if (nowSec >= startSec && nowSec < endSec) {
      status = 'open';
      timeLeft = endSec - nowSec;
      formattedCountdown = formatTime(timeLeft);
    } else {
      status = 'closed';
      timeLeft = 0;
      formattedCountdown = '0:00';
    }
  }

  return {
    status,
    timeLeft,
    formattedCountdown,
    secondsLeft: timeLeft,
    startTime,
    endTime,
    resultsTime,
    loaded,
    orgName,
    headerSubtitle,
    logoSvg,
    footerText,
    durationMinutes,
  };
}
