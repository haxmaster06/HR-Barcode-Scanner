import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

// Necessary for Laravel Echo to find Pusher
if (typeof window !== 'undefined') {
  (window as any).Pusher = Pusher;
}

const echo = typeof window !== 'undefined' ? new Echo({
  broadcaster: 'reverb',
  key: process.env.NEXT_PUBLIC_REVERB_APP_KEY,
  wsHost: process.env.NEXT_PUBLIC_REVERB_HOST,
  wsPort: parseInt(process.env.NEXT_PUBLIC_REVERB_PORT || '8080'),
  wssPort: parseInt(process.env.NEXT_PUBLIC_REVERB_PORT || '8080'),
  forceTLS: (process.env.NEXT_PUBLIC_REVERB_SCHEME || 'http') === 'https',
  enabledTransports: ['ws', 'wss'],
}) : null;

// Debugging listeners silenced for production
if (typeof window !== 'undefined' && echo) {
  // Silent listeners for state monitoring if needed later
}

/**
 * Get the shared 'applicants' channel instance.
 * Multiple components can safely call this — Echo reuses the same subscription internally.
 * IMPORTANT: Do NOT call echo.leaveChannel('applicants') from individual components,
 * because it would disconnect ALL listeners across the app.
 */
export function getApplicantsChannel() {
  return echo?.channel('applicants') ?? null;
}

export default echo;
