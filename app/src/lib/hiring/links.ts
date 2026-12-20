/** Public links on our website: the careers page, one page per job, and each candidate's test. */
export const SITE = 'https://ap-technologies-henna.vercel.app';

export const careersLink = () => `${SITE}/careers.html`;

/** A job page. `src` tags where the link was posted (naukri, whatsapp, ...), so the source fills itself in. */
export const jobLink = (slug: string, src?: string) => `${SITE}/job.html?p=${encodeURIComponent(slug)}${src ? `&src=${src}` : ''}`;

export const testLink = (token: string) => `${SITE}/test.html?t=${token}`;

/** Where job links get posted. */
export const SHARE_CHANNELS = [
  { src: 'whatsapp', label: 'WhatsApp' },
  { src: 'naukri', label: 'Naukri' },
  { src: 'indeed', label: 'Indeed' },
  { src: 'apna', label: 'apna' },
  { src: 'instagram', label: 'Instagram' },
  { src: 'facebook', label: 'Facebook' },
  { src: 'linkedin', label: 'LinkedIn' },
  { src: 'referral', label: 'Referral' },
] as const;

/** Copies a link on the web, or opens the share sheet on a phone. Returns what happened. */
export async function copyOrShare(text: string): Promise<'copied' | 'shared' | 'failed'> {
  const { Platform, Share } = await import('react-native');
  if (Platform.OS === 'web') {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      /* fall through to the share sheet */
    }
  }
  try {
    await Share.share({ message: text });
    return 'shared';
  } catch {
    return 'failed';
  }
}
