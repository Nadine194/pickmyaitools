import data from '../data/tools.json';

export type View = 'apps' | 'web' | 'office';

export interface Tool {
  id: string;
  name: string;
  oneLiner: string;
  url: string;
  /** Fill in once a partner programme accepts us; the card then switches to a sponsored link. */
  affiliateUrl?: string;
  pricingUrl: string;
  views: View[];
  tasks: string[];
  platforms: string[];
  freePlan: boolean;
  price: string;
  priceNote: string;
  /** "secondary" = price comes from search results because the site blocks automated visits. */
  priceSource: 'official' | 'secondary';
  checked: string;
  basedIn: string;
  euBased: boolean;
  trustpilot: string | null;
  pros: string[];
  cons: string[];
  tested: boolean;
  screenshots: string[];
}

export const tools = data as Tool[];

export const taskLabels: Record<string, string> = {
  chat: 'Ask anything',
  write: 'Writing',
  translate: 'Translation',
  research: 'Research',
  notes: 'Meetings & notes',
  presentations: 'Presentations',
  image: 'Images & design',
  video: 'Video',
  audio: 'Audio & voice',
  organize: 'Organising work',
  automate: 'Automation',
  email: 'Email marketing',
  support: 'Customer support',
  code: 'Apps & coding',
};

export const platformLabels: Record<string, string> = {
  web: 'Web',
  ios: 'iPhone',
  android: 'Android',
  windows: 'Windows',
  mac: 'Mac',
  extension: 'Browser extension',
};
