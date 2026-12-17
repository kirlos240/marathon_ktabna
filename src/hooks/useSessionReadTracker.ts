import { useEffect, useRef } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

function getCairoDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
}

export function useSessionReadTracker(userId: string | undefined, sessionId: string) {
  const activeStartRef = useRef<number | null>(null);
  const lastDateRef = useRef<string>(getCairoDate());

  useEffect(() => {
    if (!userId || !sessionId || !isSupabaseConfigured || !supabase) return;

    const sendPing = (eventType: string, deltaSec: number, useKeepalive = false) => {
      const today = getCairoDate();
      const payload = {
        p_user_id: userId,
        p_session_id: sessionId,
        p_event_type: eventType,
        p_active_seconds_delta: Math.max(0, Math.round(deltaSec)),
        p_client_date: today,
        p_user_agent: navigator.userAgent.slice(0, 200),
        p_metadata: { path: window.location.pathname },
      };

      if (useKeepalive) {
        const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/track_session_ping`;
        const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
        if (url && key) {
          void fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: key,
              Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify(payload),
            keepalive: true,
          });
        }
        return;
      }

      void supabase!.rpc('track_session_ping', payload);
    };

    const flushElapsed = (eventType = 'HEARTBEAT', keepalive = false) => {
      if (activeStartRef.current === null) return;
      const now = Date.now();
      const delta = (now - activeStartRef.current) / 1000;
      activeStartRef.current = document.visibilityState === 'visible' ? now : null;
      if (delta >= 1) {
        sendPing(eventType, delta, keepalive);
      }
    };

    // Initial open
    if (document.visibilityState === 'visible') {
      activeStartRef.current = Date.now();
      sendPing('SESSION_OPENED', 0);
    }

    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const today = getCairoDate();
      if (today !== lastDateRef.current) {
        lastDateRef.current = today;
        flushElapsed('SESSION_RESUMED_NEW_DAY');
      } else {
        flushElapsed('HEARTBEAT');
      }
    }, 30000);

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushElapsed('SESSION_HIDDEN', true);
        activeStartRef.current = null;
      } else {
        const today = getCairoDate();
        const ev = today !== lastDateRef.current ? 'SESSION_RESUMED_NEW_DAY' : 'HEARTBEAT';
        lastDateRef.current = today;
        activeStartRef.current = Date.now();
        if (ev === 'SESSION_RESUMED_NEW_DAY') sendPing(ev, 0);
      }
    };

    const onPageHide = () => {
      flushElapsed('SESSION_CLOSED', true);
      activeStartRef.current = null;
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      flushElapsed('SESSION_CLOSED', true);
    };
  }, [userId, sessionId]);
}
