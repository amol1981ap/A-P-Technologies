/** Ready WhatsApp messages for each step, so every candidate hears back the same day. */
import { Linking } from 'react-native';

import type { HiringStage } from '../database.types';

export type MessageKind = 'values_invite' | 'l1_invite' | 'l2_invite' | 'l2_task' | 'offer_sent' | 'hold' | 'reject' | 'pool';

export const MESSAGE_LABEL: Record<MessageKind, string> = {
  values_invite: 'Values test link',
  l1_invite: 'Invite to the first call',
  l2_invite: 'Invite to round 2',
  l2_task: 'Round 2 task (24 hours)',
  offer_sent: 'Offer letter sent',
  hold: 'On hold',
  reject: 'Not selected',
  pool: 'Keep in touch',
};

export function messageText(kind: MessageKind, name: string, position: string, link = ''): string {
  const first = name.trim().split(/\s+/)[0] || name;
  switch (kind) {
    case 'values_invite':
      return `Namaste ${first}, thank you for your interest in ${position} at A P Technologies, Kolhapur. The next step is a 30-minute online test about how you work, in English, Hindi or Marathi. Please do it on your phone in a quiet place, in one sitting: ${link}`;
    case 'l1_invite':
      return `Namaste ${first}, thank you for applying for ${position} at A P Technologies, Kolhapur. We would like to speak with you for about 20 minutes. Please reply with a time that suits you today or tomorrow.`;
    case 'l2_invite':
      return `Namaste ${first}, thank you for the call. We would like to meet you for round 2 for ${position} at A P Technologies. Please reply with a day this week that suits you, and we will share the address.`;
    case 'l2_task':
      return `Namaste ${first}, as discussed, here is your round 2 task for ${position} at A P Technologies. Please send it back on this WhatsApp number within 24 hours of this message. If anything is unclear, ask us before you start.`;
    case 'offer_sent':
      return `Namaste ${first}, congratulations! We are happy to offer you the position of ${position} at A P Technologies, Kolhapur. Your offer letter is attached. Please read it, and reply to confirm your acceptance${link ? ` by ${link}` : ''}. Call us if you have any questions.`;
    case 'hold':
      return `Namaste ${first}, thank you for your time. We are still speaking with other candidates for ${position} and will get back to you within a week.`;
    case 'reject':
      return `Namaste ${first}, thank you for your time and interest in A P Technologies. We have decided to go ahead with other candidates for ${position}. We wish you all the best.`;
    case 'pool':
      return `Namaste ${first}, thank you for speaking with us. We do not have the right opening for you just now, but we will keep your details and contact you when one comes up.`;
  }
}

/** Which message fits where the application is now. `testDone` = the values test is finished. */
export function messagesFor(stage: HiringStage, testDone = true): MessageKind[] {
  switch (stage) {
    case 'new':
      return testDone ? ['l1_invite', 'reject'] : ['values_invite', 'l1_invite', 'reject'];
    case 'values':
    case 'l1':
      return ['l1_invite', 'reject'];
    case 'l2':
      return ['l2_invite', 'l2_task'];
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
