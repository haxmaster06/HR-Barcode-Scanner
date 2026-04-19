import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

// Setup Reverb/Pusher instance just like frontend
const pusher = new Pusher('hbm_talent_v1_key', {
  wsHost: '127.0.0.1',
  wsPort: 6001,
  forceTLS: false,
  disableStats: true,
  enabledTransports: ['ws', 'wss'],
});

const channel = pusher.subscribe('applicants');

channel.bind('pusher:subscription_succeeded', () => {
    console.log('SUCCESSFULLY SUBSCRIBED TO APPLICANTS CHANNEL!');
});

channel.bind('applicant.applied', (data) => {
  console.log('--- EVENT CAUGHT! ---');
  console.log(JSON.stringify(data, null, 2));
});

channel.bind_global((eventName, data) => {
  console.log(`[GLOBAL] received: ${eventName}`);
});

console.log('Listening on ws://127.0.0.1:6001...');
