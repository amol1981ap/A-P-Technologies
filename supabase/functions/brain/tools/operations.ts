// Orders, despatch, factory and stock.
import { type BrainTool, LIMIT, NO_INPUT, rpc } from './types.ts';

export const orderTools: BrainTool[] = [
  {
    name: 'orders_overview',
    description:
      'Orders right now: count in each stage (new, in_production, ready, dispatched, delivered, cancelled), open order value, late orders, orders due in the next 7 days, orders won this month, and despatches by status. Start here for any order or delivery question.',
    input_schema: NO_INPUT,
    run: rpc('brain_orders_overview'),
  },
  {
    name: 'find_orders',
    description:
      'List orders with customer, city, PO number, stage, due date, days late, metres, value incl. GST, products and despatches. Earliest due date first.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        stage: { type: 'string', enum: ['new', 'in_production', 'ready', 'dispatched', 'delivered', 'cancelled'] },
        late_only: { type: 'boolean', description: 'Only open orders past their due date.' },
        customer: { type: 'string', description: 'Part of the customer name.' },
        limit: LIMIT,
      },
    },
    run: rpc('brain_find_orders'),
  },
];

export const factoryTools: BrainTool[] = [
  {
    name: 'factory_overview',
    description:
      'Factory and stock: metres produced and scrap % in the last 7 and 30 days, resin and roving used, last production date, finished stock per product (metres on hand vs reorder level), raw material stock with days left, batch tests in the last 30 days and open purchase orders.',
    input_schema: NO_INPUT,
    run: rpc('brain_factory_overview'),
  },
];
