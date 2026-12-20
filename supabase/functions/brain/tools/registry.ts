// Departments, who can see them, and the tools in each.
//
// To teach the Brain something new: write one database function (brain_*), add one tool here
// in the right department. Nothing in brain.ts changes. The owner sees every department.
//
// Department access mirrors Control Centre's own roles. It is a convenience (the Brain is not
// offered tools that would come back empty); the real guard is the database's row rules.
import { factoryTools, orderTools } from './operations.ts';
import { marketingTools, teamTools } from './growth.ts';
import moneyTools from './money.ts';
import salesTools from './sales.ts';
import hiringTools from './hiring.ts';
import trainingTools from './training.ts';
import type { BrainTool, Role } from './types.ts';

export type Department = { key: string; name: string; roles: Role[]; tools: BrainTool[] };

export const DEPARTMENTS: Department[] = [
  { key: 'sales', name: 'Sales (leads, calls, quotes)', roles: ['sales'], tools: salesTools },
  { key: 'orders', name: 'Orders and despatch', roles: ['sales', 'despatch', 'factory'], tools: orderTools },
  { key: 'factory', name: 'Factory and stock', roles: ['sales', 'despatch', 'factory'], tools: factoryTools },
  { key: 'money', name: 'Money (invoices, payments)', roles: [], tools: moneyTools },
  { key: 'marketing', name: 'Marketing (sources, campaigns, spend)', roles: [], tools: marketingTools },
  { key: 'team', name: 'Team (scores, day reports, tasks)', roles: ['sales', 'despatch', 'factory'], tools: teamTools },
  { key: 'training', name: 'Training (Academy progress, scores, time, weak spots)', roles: ['sales', 'despatch', 'factory'], tools: trainingTools },
  { key: 'hiring', name: 'Hiring (candidates waiting, funnel, sources, time to hire)', roles: ['sales', 'despatch', 'factory'], tools: hiringTools },
];

const ALL_TOOLS = DEPARTMENTS.flatMap((d) => d.tools);
const names = new Set<string>();
for (const t of ALL_TOOLS) {
  if (names.has(t.name)) throw new Error(`Two Brain tools are called ${t.name}. Tool names must be unique.`);
  names.add(t.name);
}

/** The departments one role can see. The owner sees all of them. */
export function departmentsFor(role: Role): Department[] {
  return DEPARTMENTS.filter((d) => role === 'owner' || d.roles.includes(role));
}

/** The tools one role may use. */
export function toolsFor(role: Role): BrainTool[] {
  return departmentsFor(role)
    .flatMap((d) => d.tools)
    .filter((t) => !t.roles || t.roles.includes(role));
}
