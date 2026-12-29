export interface SubscriptionBrand {
  /** Also the logo file name: financial-dashboard/public/brands/<id>.png */
  id: string
  name: string
  /** Normalized phrases that identify the brand in a bank alert's receiver name. */
  aliases: string[]
  /** Where the subscriber can change or cancel the plan. */
  manageUrl?: string
  /** The brand only sells subscriptions, so it counts whatever category the payment landed in. */
  subscriptionOnly?: boolean
  /** Set when no logo is bundled; the dashboard shows the initial instead. */
  noLogo?: boolean
}

// Order matters only when two aliases of equal length match; longer aliases always win.
export const SUBSCRIPTION_BRANDS: SubscriptionBrand[] = [
  { id: 'netflix', name: 'Netflix', aliases: ['netflix'], manageUrl: 'https://www.netflix.com/account', subscriptionOnly: true },
  { id: 'spotify', name: 'Spotify', aliases: ['spotify'], manageUrl: 'https://www.spotify.com/account/overview/', subscriptionOnly: true },
  { id: 'jiohotstar', name: 'JioHotstar', aliases: ['jiohotstar', 'jio hotstar', 'hotstar', 'novi digital'], manageUrl: 'https://www.hotstar.com/in/mypage', subscriptionOnly: true },
  { id: 'prime', name: 'Amazon Prime', aliases: ['amazon prime', 'prime video', 'primevideo'], manageUrl: 'https://www.amazon.in/mc', subscriptionOnly: true },
  { id: 'youtube', name: 'YouTube Premium', aliases: ['youtube', 'youtube premium'], manageUrl: 'https://www.youtube.com/paid_memberships', subscriptionOnly: true },
  { id: 'apple', name: 'Apple', aliases: ['apple media services', 'apple services', 'apple com bill', 'icloud', 'itunes'], manageUrl: 'https://apps.apple.com/account/subscriptions', subscriptionOnly: true },
  { id: 'google-play', name: 'Google Play', aliases: ['google play'], manageUrl: 'https://play.google.com/store/account/subscriptions' },
  { id: 'google-one', name: 'Google One', aliases: ['google one', 'google storage'], manageUrl: 'https://one.google.com/settings', subscriptionOnly: true },
  { id: 'google-cloud', name: 'Google Cloud', aliases: ['google cloud', 'googlecloud', 'google workspace'], manageUrl: 'https://console.cloud.google.com/billing' },
  { id: 'chatgpt', name: 'ChatGPT', aliases: ['openai', 'chatgpt'], manageUrl: 'https://chatgpt.com/#settings', subscriptionOnly: true },
  { id: 'claude', name: 'Claude', aliases: ['anthropic', 'claude', 'claude ai'], manageUrl: 'https://claude.ai/settings/billing', subscriptionOnly: true },
  { id: 'cursor', name: 'Cursor', aliases: ['cursor'], manageUrl: 'https://cursor.com/dashboard' },
  { id: 't3chat', name: 'T3 Chat', aliases: ['t3 chat', 't3chat'], manageUrl: 'https://t3.chat/settings', subscriptionOnly: true },
  { id: 'perplexity', name: 'Perplexity', aliases: ['perplexity'], subscriptionOnly: true },
  { id: 'midjourney', name: 'Midjourney', aliases: ['midjourney'], subscriptionOnly: true },
  { id: 'elevenlabs', name: 'ElevenLabs', aliases: ['elevenlabs', 'eleven labs'] },
  { id: 'typesafe', name: 'TypeSafe AI', aliases: ['typesafe ai'] },
  { id: 'replit', name: 'Replit', aliases: ['replit'] },
  { id: 'github', name: 'GitHub', aliases: ['github'], manageUrl: 'https://github.com/settings/billing' },
  { id: 'cloudflare', name: 'Cloudflare', aliases: ['cloudflare'], manageUrl: 'https://dash.cloudflare.com/?to=/:account/billing' },
  { id: 'aws', name: 'AWS', aliases: ['aws', 'amazon web services'], manageUrl: 'https://console.aws.amazon.com/billing/' },
  { id: 'vercel', name: 'Vercel', aliases: ['vercel'] },
  { id: 'digitalocean', name: 'DigitalOcean', aliases: ['digitalocean', 'digital ocean'] },
  { id: 'godaddy', name: 'GoDaddy', aliases: ['godaddy', 'go daddy'] },
  { id: 'hostinger', name: 'Hostinger', aliases: ['hostinger'] },
  { id: 'namecheap', name: 'Namecheap', aliases: ['namecheap'] },
  { id: 'notion', name: 'Notion', aliases: ['notion', 'notion labs'] },
  { id: 'figma', name: 'Figma', aliases: ['figma'] },
  { id: 'canva', name: 'Canva', aliases: ['canva'] },
  { id: 'adobe', name: 'Adobe', aliases: ['adobe'], manageUrl: 'https://account.adobe.com/plans' },
  { id: 'microsoft', name: 'Microsoft', aliases: ['microsoft'], manageUrl: 'https://account.microsoft.com/services' },
  { id: 'xbox', name: 'Xbox', aliases: ['xbox'], manageUrl: 'https://account.microsoft.com/services' },
  { id: 'linkedin', name: 'LinkedIn', aliases: ['linkedin'] },
  { id: 'dropbox', name: 'Dropbox', aliases: ['dropbox'], manageUrl: 'https://www.dropbox.com/account/plan' },
  { id: 'sonyliv', name: 'SonyLIV', aliases: ['sonyliv', 'sony liv'], subscriptionOnly: true },
  { id: 'zee5', name: 'ZEE5', aliases: ['zee5'], subscriptionOnly: true },
  { id: 'crunchyroll', name: 'Crunchyroll', aliases: ['crunchyroll'], subscriptionOnly: true },
  { id: 'audible', name: 'Audible', aliases: ['audible'], subscriptionOnly: true },
  { id: 'medium', name: 'Medium', aliases: ['medium com', 'medium corporation'] },
  { id: 'patreon', name: 'Patreon', aliases: ['patreon'] },
  { id: 'x', name: 'X Premium', aliases: ['x corp', 'twitter'] },
  { id: 'discord', name: 'Discord', aliases: ['discord'] },
  { id: 'twitch', name: 'Twitch', aliases: ['twitch'] },
  { id: 'playstation', name: 'PlayStation', aliases: ['playstation', 'sony interactive'] },
  { id: 'steam', name: 'Steam', aliases: ['steam', 'steampowered'] },
  { id: 'duolingo', name: 'Duolingo', aliases: ['duolingo'] },
  { id: 'grammarly', name: 'Grammarly', aliases: ['grammarly'] },
  { id: 'nordvpn', name: 'NordVPN', aliases: ['nordvpn', 'nord vpn'] },
  { id: '1password', name: '1Password', aliases: ['1password', 'agilebits'] },
  { id: 'zoom', name: 'Zoom', aliases: ['zoom us', 'zoom com', 'zoom video'] },
  { id: 'slack', name: 'Slack', aliases: ['slack'] },
  { id: 'telegram', name: 'Telegram', aliases: ['telegram'] },
  { id: 'strava', name: 'Strava', aliases: ['strava'] },
  { id: 'cultfit', name: 'Cult.fit', aliases: ['cult fit', 'cultfit', 'curefit'] },
  { id: 'swiggy', name: 'Swiggy One', aliases: ['swiggy one'] },
  { id: 'zomato', name: 'Zomato Gold', aliases: ['zomato gold'] },
  { id: 'airtel', name: 'Airtel', aliases: ['airtel', 'bharti airtel'] },
  { id: 'jio', name: 'Jio', aliases: ['jio', 'reliance jio'] },
  { id: 'act', name: 'ACT Fibernet', aliases: ['act fibernet', 'atria convergence'] },
  { id: 'tataplay', name: 'Tata Play', aliases: ['tata play', 'tata sky'], noLogo: true },
  { id: 'truecaller', name: 'Truecaller', aliases: ['truecaller'] },
  { id: 'myiq', name: 'myIQ', aliases: ['myiq', 'myiqcom'] },
]
