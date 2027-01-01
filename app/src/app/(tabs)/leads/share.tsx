import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Android "Share" target. When a WhatsApp message is shared to Control Centre, Android opens
 * /leads/share?text=… (see public/manifest.webmanifest). Hand the text to the new-lead form.
 */
export default function ShareToLead() {
  const { title, text, url } = useLocalSearchParams<{ title?: string; text?: string; url?: string }>();
  const shared = [title, text, url].filter((v) => typeof v === 'string' && v.trim()).join('\n').slice(0, 4000);
  return <Redirect href={{ pathname: '/leads/lead', params: shared ? { shared } : {} }} />;
}
