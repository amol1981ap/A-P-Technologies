/**
 * The left sidebar on a computer: every part of the business, grouped, so any page is one
 * click away. Phones keep the tab bar. Each item lists who can see it.
 */
import type { AppRole } from '@/lib/database.types';

export type NavItem = {
  label: string;
  path: string;
  /** Extra query, e.g. { view: 'board' } for the Leads board. */
  params?: Record<string, string>;
  roles: AppRole[];
  /** Other pages that should light up this item (detail pages). */
  also?: string[];
  badge?: 'calls' | 'recovery';
  /** Shown only to the owner and the hiring team. */
  hiring?: boolean;
};
export type NavGroup = { label: string; items: NavItem[] };

const ALL: AppRole[] = ['owner', 'sales', 'despatch', 'factory'];
const SALES: AppRole[] = ['owner', 'sales'];
const OWNER: AppRole[] = ['owner'];

export const NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Today', path: '/', roles: ALL },
      { label: 'Businesses', path: '/more/business', roles: OWNER },
      { label: 'Business Brain', path: '/more/brain', roles: ALL },
    ],
  },
  {
    label: 'Sales',
    items: [
      { label: 'Leads', path: '/leads', params: { view: 'leads' }, roles: SALES, also: ['/leads/lead'], badge: 'calls' },
      { label: 'Board', path: '/leads', params: { view: 'board' }, roles: SALES },
      { label: 'Quotes', path: '/leads', params: { view: 'quotes' }, roles: SALES, also: ['/leads/quote'] },
      { label: 'Prospects', path: '/leads/prospects', roles: SALES },
      { label: 'Funnel', path: '/leads', params: { view: 'funnel' }, roles: SALES },
      { label: 'Growth', path: '/leads', params: { view: 'growth' }, roles: SALES },
      { label: 'Steel vs GFRP', path: '/leads/calculator', roles: SALES },
    ],
  },
  {
    label: 'Orders',
    items: [{ label: 'Orders & despatch', path: '/orders', roles: ['owner', 'sales', 'despatch'], also: ['/orders/order', '/orders/despatch'] }],
  },
  {
    label: 'Factory',
    items: [
      { label: 'Stock & factory', path: '/factory', roles: ['owner', 'factory'] },
      { label: 'Today’s production', path: '/factory/production', roles: ['owner', 'factory'] },
      { label: 'Receive material', path: '/factory/receive', roles: ['owner', 'factory'] },
      { label: 'Purchase orders', path: '/factory/purchases', roles: OWNER, also: ['/factory/po'] },
      { label: 'Quality', path: '/factory/tests', roles: ['owner', 'factory'] },
    ],
  },
  {
    label: 'Money',
    items: [
      { label: 'Receivables', path: '/money', roles: OWNER, also: ['/money/invoice', '/money/new-invoice'], badge: 'recovery' },
      { label: 'GST sheet', path: '/money/gst', roles: OWNER },
      { label: 'Incentives', path: '/money/incentives', roles: OWNER },
    ],
  },
  {
    label: 'Academy',
    items: [
      { label: 'My training', path: '/academy', roles: ALL, also: ['/academy/lesson', '/academy/test', '/academy/result', '/academy/rewards', '/academy/certificate', '/academy/ask'] },
      { label: 'Transparency Centre', path: '/academy/transparency', roles: ALL },
      { label: 'Training dashboard', path: '/academy/dashboard', roles: OWNER },
      { label: 'Questions to answer', path: '/academy/doubts', roles: OWNER },
      { label: 'Studio', path: '/academy/studio', roles: OWNER, also: ['/academy/path', '/academy/module', '/academy/lesson-edit', '/academy/questions', '/academy/levels'] },
    ],
  },
  {
    label: 'Hiring',
    items: [
      { label: 'Pipeline', path: '/more/hiring', roles: ALL, hiring: true, also: ['/more/hiring/add', '/more/hiring/candidate', '/more/hiring/call'] },
      { label: 'Positions', path: '/more/hiring/positions', roles: ALL, hiring: true, also: ['/more/hiring/position', '/more/hiring/position-edit', '/more/hiring/question-edit'] },
      { label: 'Insights', path: '/more/hiring/insights', roles: OWNER },
      { label: 'Interviewers', path: '/more/hiring/team', roles: OWNER },
      { label: 'Reference library', path: '/more/hiring/reference', roles: OWNER, also: ['/more/hiring/reference-view'] },
    ],
  },
  {
    label: 'Team',
    items: [
      { label: 'Day reports', path: '/more/day-reports', roles: OWNER },
      { label: 'Day report', path: '/more/day-report', roles: ['sales'] },
      { label: 'Tasks', path: '/more/tasks', roles: ALL, also: ['/more/task'] },
      { label: 'Team', path: '/more/team', roles: OWNER },
    ],
  },
  {
    label: 'Setup',
    items: [
      { label: 'Products & rates', path: '/more/products', roles: ALL },
      { label: 'Parties', path: '/more/parties', roles: ['owner', 'sales', 'despatch'], also: ['/more/party'] },
      { label: 'Company details', path: '/more/company', roles: ALL },
      { label: 'Brain profile', path: '/more/brain-profile', roles: OWNER },
      { label: 'Change password', path: '/more/password', roles: ALL },
    ],
  },
];

export function navFor(role: AppRole | null, opts: { hiring?: boolean } = {}): NavGroup[] {
  if (!role) return [];
  const show = (i: NavItem) => i.roles.includes(role) && (!i.hiring || role === 'owner' || !!opts.hiring);
  return NAV.map((g) => ({ ...g, items: g.items.filter(show) })).filter((g) => g.items.length > 0);
}

/** Screens at least this wide get the sidebar. */
export const SIDEBAR_MIN_WIDTH = 1000;
