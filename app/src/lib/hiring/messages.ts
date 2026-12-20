/** Ready WhatsApp messages for each step, so every candidate hears back the same day. */
import { Linking } from 'react-native';

import type { HiringStage } from '../database.types';

export type MessageKind = 'l1_invite' | 'l2_invite' | 'hold' | 'reject' | 'pool';

export const MESSAGE_LABEL: Record<MessageKind, string> = {
  l1_invite: 'Invite to the first call',
  l2_invite: 'Invite to round 2',
  hold: 'On hold',
  reject: 'Not selected',
  pool: 'Keep in touch',
};

export function messageText(kind: MessageKind, name: string, position: string): string {
  const first = name.trim().split(/\s+/)[0] || name;
  switch (kind) {
    case 'l1_invite':
      return `Namaste ${first}, thank you for applying for ${position} at A P Technologies, Kolhapur. We would like to speak with you for about 20 minutes. Please reply with a time that suits you today or tomorrow.`;
    case 'l2_invite':
      return `Namaste ${first}, thank you for the call. We would like to meet you for round 2 for ${position} at A P Technologies. Please reply with a day this week that suits you, and we will share the address.`;
    case 'hold':
      return `Namaste ${first}, thank you for your time. We are still speaking with other candidates for ${position} and will get back to you within a week.`;
    case 'reject':
      return `Namaste ${first}, thank you for your time and interest in A P Technologies. We have decided to go ahead with other candidates for ${position}. We wish you all the best.`;
    case 'pool':
      return `Namaste ${first}, thank you for speaking with us. We do not have the right opening for you just now, but we will keep your details and contact you when one comes up.`;
  }
}

/** Which message fits where the application is now. */
export function messagesFor(stage: HiringStage): MessageKind[] {
  switch (stage) {
    case 'new':
    case 'values':
    case 'l1':
      return ['l1_invite', 'reject'];
    case 'l2':
      return ['l2_invite'];
    case 'hold':
      return ['hold', 'reject'];
    case 'pool':
      return ['pool'];
    case 'rejected':
      return ['reject'];
    default:
      return [];
  }
}

export function openWhatsApp(phone: string, text: string) {
  return Linking.openURL(`https://wa.me/91${phone}?text=${encodeURIComponent(text)}`);
}

export function callPhone(phone: string) {
  return Linking.openURL(`tel:+91${phone}`);
}
