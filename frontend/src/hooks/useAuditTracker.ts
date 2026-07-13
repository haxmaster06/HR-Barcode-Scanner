import { useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

type EventType = 'qr_scan' | 'campaign_view' | 'form_start' | 'form_step_change' | 'frontend_validation_error' | 'submission_success' | 'submission_failed' | 'file_upload_error';

export function useAuditTracker(campaignToken: string) {
  
  // Ensure session ID exists in sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (!sessionStorage.getItem('audit_session_id')) {
        sessionStorage.setItem('audit_session_id', uuidv4());
      }
    }
  }, []);

  const trackEvent = useCallback(async (eventType: EventType, metadata?: any) => {
    if (typeof window === 'undefined') return;

    try {
      const sessionId = sessionStorage.getItem('audit_session_id');
      if (!sessionId) return;

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';
      
      // Fire and forget
      fetch(`${apiUrl}/api/audit-log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          session_id: sessionId,
          campaign_token: campaignToken,
          event_type: eventType,
          metadata: metadata || null
        }),
        // Avoid blocking unload if tracking right before navigation
        keepalive: true
      }).catch(e => {
        // Silently catch tracking errors so it doesn't break user flow
        console.warn('Audit tracking failed:', e);
      });
    } catch (err) {
      console.warn('Audit tracker error:', err);
    }
  }, [campaignToken]);

  return { trackEvent };
}
