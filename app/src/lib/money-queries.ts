import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { addDaysIso, TRANSPORT_SAC } from './calc';
import type { CompanyId, CompanySettings, Despatch, DespatchItem, Invoice, InvoiceItem, Order, OrderItem, Party, Payment, PaymentMode, Product, PurchaseOrder, StockTransfer } from './database.types';
import { computeInvoice, type InvoiceLineInput } from './gst';
import { productName } from './queries';
import { supabase } from './supabase';

function unwrap<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R['data']> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<R['data']>;
}

export const PAYMENT_MODE_LABEL: Record<PaymentMode, string> = {
  bank_transfer: 'Bank transfer',
  upi: 'UPI',
  cheque: 'Cheque',
  cash: 'Cash',
  other: 'Other',
};

const invalidate = (qc: QueryClient) => {
  for (const k of ['invoices', 'invoice', 'uninvoiced', 'gst', 'stock', 'transfers']) qc.invalidateQueries({ queryKey: [k] });
};

// ───────────── Invoices ─────────────
export type InvoiceRow = { invoice: Invoice; party: Party | null; paid: number; balance: number; daysOverdue: number };

export function useInvoices() {
  return useQuery({
    queryKey: ['invoices'],
    queryFn: async (): Promise<InvoiceRow[]> => {
      const [inv, bal] = await Promise.all([
        supabase.from('invoices').select('*').order('invoice_date', { ascending: false }).order('created_at', { ascending: false }).limit(1000),
        supabase.from('invoice_balances').select('*').limit(1000),
      ]);
      const invoices = unwrap(inv);
      const balances = unwrap(bal);
      const partyIds = [...new Set(invoices.map((i) => i.party_id))];
      const parties = partyIds.length ? unwrap(await supabase.from('parties').select('*').in('id', partyIds)) : [];
      return invoices.map((invoice) => {
        const b = balances.find((x) => x.invoice_id === invoice.id);
        return {
          invoice,
          party: parties.find((p) => p.id === invoice.party_id) ?? null,
          paid: Number(b?.paid ?? 0),
          balance: invoice.status === 'issued' ? Number(b?.balance ?? invoice.total) : 0,
          daysOverdue: invoice.status === 'issued' ? Number(b?.days_overdue ?? 0) : 0,
        };
      });
    },
  });
}

export type InvoiceDetail = { invoice: Invoice; items: InvoiceItem[]; payments: Payment[]; party: Party | null; order: Order | null; despatch: Despatch | null; paid: number; balance: number; daysOverdue: number };

export function useInvoice(id: string | undefined) {
  return useQuery({
    queryKey: ['invoice', id],
    enabled: !!id,
    queryFn: async (): Promise<InvoiceDetail> => {
      const invoice = unwrap(await supabase.from('invoices').select('*').eq('id', id!).single());
      const [items, payments, party, order, despatch] = await Promise.all([
        supabase.from('invoice_items').select('*').eq('invoice_id', id!),
        supabase.from('payments').select('*').eq('invoice_id', id!).order('received_on'),
        supabase.from('parties').select('*').eq('id', invoice.party_id).maybeSingle(),
        invoice.order_id ? supabase.from('orders').select('*').eq('id', invoice.order_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
        invoice.despatch_id ? supabase.from('despatches').select('*').eq('id', invoice.despatch_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
      ]);
      const pay = unwrap(payments);
      const paid = pay.reduce((s, p) => s + Number(p.amount), 0);
      // Whole calendar days, the same way the Money list counts them.
      const today = new Date(new Date().toDateString()).getTime();
      const days = invoice.due_date ? Math.max(0, Math.round((today - new Date(invoice.due_date).getTime()) / 86400000)) : 0;
      return {
        invoice,
        items: unwrap(items),
        payments: pay,
        party: party.data ?? null,
        order: order.data ?? null,
        despatch: despatch.data ?? null,
        paid,
        balance: invoice.status === 'issued' ? Number(invoice.total) - paid : 0,
        daysOverdue: invoice.status === 'issued' && Number(invoice.total) - paid > 0 ? days : 0,
      };
    },
  });
}

// ───────────── Despatches waiting for an invoice ─────────────
export type Uninvoiced = {
  /** Transport to bill on this invoice, before GST (0 when ex-works or already billed). */
  transport: number;
  despatch: Despatch;
  order: Order;
  party: Party;
  items: DespatchItem[];
  orderItems: OrderItem[];
  products: Product[];
};

export function useUninvoiced() {
  return useQuery({
    queryKey: ['uninvoiced'],
    queryFn: async (): Promise<Uninvoiced[]> => {
      const [desp, inv] = await Promise.all([
        supabase.from('despatches').select('*').order('created_at', { ascending: false }).limit(300),
        supabase.from('invoices').select('despatch_id, order_id, status').not('despatch_id', 'is', null),
      ]);
      const live = unwrap(inv).filter((i) => i.status !== 'cancelled');
      const invoiced = new Set(live.map((i) => i.despatch_id));
      const ordersInvoiced = new Set(live.map((i) => i.order_id));
      const open = unwrap(desp).filter((d) => !invoiced.has(d.id));
      if (open.length === 0) return [];
      const [items, orders, products] = await Promise.all([
        supabase.from('despatch_items').select('*').in('despatch_id', open.map((d) => d.id)),
        supabase.from('orders').select('*').in('id', [...new Set(open.map((d) => d.order_id))]),
        supabase.from('products').select('*'),
      ]);
      const orderRows = unwrap(orders);
      const [parties, orderItems] = await Promise.all([
        supabase.from('parties').select('*').in('id', [...new Set(orderRows.map((o) => o.party_id))]),
        supabase.from('order_items').select('*').in('order_id', orderRows.map((o) => o.id)),
      ]);
      const itemRows = unwrap(items);
      const partyRows = unwrap(parties);
      const oiRows = unwrap(orderItems);
      const productRows = unwrap(products);
      return open.flatMap((despatch) => {
        const order = orderRows.find((o) => o.id === despatch.order_id);
        const party = partyRows.find((p) => p.id === order?.party_id);
        if (!order || !party) return [];
        // Transport is billed once, on the order's first invoice (the oldest despatch waiting, if several are).
        const firstOpen = open.filter((d) => d.order_id === order.id).at(-1)?.id === despatch.id;
        const transport = order.transport_charge && order.transport_charge > 0 && !ordersInvoiced.has(order.id) && firstOpen ? order.transport_charge : 0;
        return [{ despatch, order, party, items: itemRows.filter((i) => i.despatch_id === despatch.id), orderItems: oiRows.filter((i) => i.order_id === order.id), products: productRows, transport }];
      });
    },
  });
}

/** Lines for an invoice: what was despatched, at the rates on the order. */
export function linesFromDespatch(u: Uninvoiced): { lines: InvoiceLineInput[]; missing: string[] } {
  const lines: InvoiceLineInput[] = [];
  const missing: string[] = [];
  const byProduct = new Map<string, number>();
  for (const i of u.items) byProduct.set(i.product_id, (byProduct.get(i.product_id) ?? 0) + i.metres);
  for (const [pid, metres] of byProduct) {
    const p = u.products.find((x) => x.id === pid);
    const oi = u.orderItems.find((x) => x.product_id === pid);
    const name = p ? `GFRP rebar, ${productName(p)}` : 'GFRP rebar';
    if (!oi || oi.rate_per_kg == null || oi.kg_per_m == null || oi.gst_percent == null) {
      missing.push(`${name}: no rate on the order`);
      continue;
    }
    lines.push({ product_id: pid, description: name, hsn_code: p?.hsn_code ?? null, metres, kg_per_m: oi.kg_per_m, rate_per_kg: oi.rate_per_kg, gst_percent: oi.gst_percent });
  }
  if (u.transport > 0 && lines.length > 0) {
    // A service line: quantity 1 × amount, at the goods' GST rate.
    lines.push({ product_id: null, description: 'Transport to site', hsn_code: TRANSPORT_SAC, metres: 1, kg_per_m: 1, rate_per_kg: u.transport, gst_percent: Math.max(...lines.map((l) => l.gst_percent)) });
  }
  return { lines, missing };
}

export function useIssueInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: {
      orderId: string;
      despatchId: string;
      partyId: string;
      lines: InvoiceLineInput[];
      interstate: boolean;
      placeOfSupply: string | null;
      ewayBill: string | null;
      termsDays: number;
    }) => {
      if (a.lines.some((l) => !l.hsn_code?.trim())) throw new Error('Add the HSN code for every product in More › Products & rates first.');
      const calc = computeInvoice(a.lines, a.interstate);
      const date = addDaysIso(0);
      const draft = unwrap(
        await supabase
          .from('invoices')
          .insert({
            order_id: a.orderId,
            despatch_id: a.despatchId,
            party_id: a.partyId,
            invoice_date: date,
            due_date: addDaysIso(a.termsDays),
            terms_days: a.termsDays,
            taxable_value: calc.taxable,
            cgst: calc.cgst,
            sgst: calc.sgst,
            igst: calc.igst,
            round_off: calc.roundOff,
            total: calc.total,
            status: 'draft',
            place_of_supply: a.placeOfSupply,
            is_interstate: a.interstate,
            eway_bill_no: a.ewayBill,
          })
          .select()
          .single(),
      );
      try {
        unwrap(await supabase.from('invoice_items').insert(calc.lines.map((l) => ({ invoice_id: draft.id, ...l, ...(l.product_id == null ? { line_kind: 'service' as const, unit: 'trip' } : {}) }))).select());
      } catch (e) {
        await supabase.from('invoices').update({ status: 'cancelled' }).eq('id', draft.id);
        throw e;
      }
      const issued = unwrap(await supabase.from('invoices').update({ status: 'issued' }).eq('id', draft.id).select().single());
      return issued.id;
    },
    onSuccess: () => invalidate(qc),
  });
}

/** Writes a draft invoice with its lines, then issues it so it gets its number. */
async function writeInvoice(fields: Partial<Omit<Invoice, 'id' | 'number' | 'created_at' | 'updated_at'>> & { party_id: string; company_id: CompanyId }, lines: InvoiceLineInput[], interstate: boolean, extra: { line_kind?: 'goods' | 'service'; unit?: string | null }[] = []) {
  const calc = computeInvoice(lines, interstate);
  const draft = unwrap(
    await supabase
      .from('invoices')
      .insert({
        ...fields,
        taxable_value: calc.taxable,
        cgst: calc.cgst,
        sgst: calc.sgst,
        igst: calc.igst,
        round_off: calc.roundOff,
        total: calc.total,
        status: 'draft',
        is_interstate: interstate,
      })
      .select()
      .single(),
  );
  try {
    unwrap(await supabase.from('invoice_items').insert(calc.lines.map((l, n) => ({ invoice_id: draft.id, ...l, ...(extra[n] ?? {}) }))).select());
  } catch (e) {
    await supabase.from('invoices').update({ status: 'cancelled' }).eq('id', draft.id);
    throw e;
  }
  return unwrap(await supabase.from('invoices').update({ status: 'issued' }).eq('id', draft.id).select().single());
}

export type ServiceLine = { description: string; sac: string; qty: number; unit: string; rate: number; gst_percent: number };

/** Consulting or other service invoice, not tied to an order. Quantity × rate, SAC code per line. */
export function useIssueServiceInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: { companyId: CompanyId; partyId: string; lines: ServiceLine[]; interstate: boolean; placeOfSupply: string | null; termsDays: number; notes: string | null }) => {
      if (a.lines.length === 0) throw new Error('Add at least one line.');
      if (a.lines.some((l) => !l.sac.trim())) throw new Error('Enter the SAC code on every line. Your CA can confirm it.');
      const lines: InvoiceLineInput[] = a.lines.map((l) => ({ product_id: null, description: l.description.trim(), hsn_code: l.sac.trim(), metres: l.qty, kg_per_m: 1, rate_per_kg: l.rate, gst_percent: l.gst_percent }));
      const inv = await writeInvoice(
        { party_id: a.partyId, company_id: a.companyId, invoice_date: addDaysIso(0), due_date: addDaysIso(a.termsDays), terms_days: a.termsDays, place_of_supply: a.placeOfSupply, notes: a.notes },
        lines,
        a.interstate,
        a.lines.map((l) => ({ line_kind: 'service' as const, unit: l.unit.trim() || null })),
      );
      return inv.id;
    },
    onSuccess: () => invalidate(qc),
  });
}

/** The other business as a customer record, found by GSTIN or added once. */
async function partyForCompany(c: CompanySettings): Promise<Party> {
  if (c.gstin) {
    const found = unwrap(await supabase.from('parties').select('*').eq('gstin', c.gstin).limit(1));
    if (found[0]) return found[0];
  }
  return unwrap(
    await supabase
      .from('parties')
      .insert({ name: c.name, type: 'customer', gstin: c.gstin, address: c.works_address || c.address, city: c.city, state: c.state, phone: c.phone, notes: 'Our other business. Used for transfers between the two businesses.' })
      .select()
      .single(),
  );
}

export type TransferLine = { product: Product; metres: number; rate_per_kg: number; gst_percent: number };

/**
 * Moves bars from one business's unit to the other. Because the two have different GSTINs,
 * the sending business raises a GST invoice on the receiving one.
 */
export function useCreateTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: { from: CompanySettings; to: CompanySettings; lines: TransferLine[]; vehicleNo: string | null; note: string | null }) => {
      if (a.lines.length === 0) throw new Error('Add at least one product.');
      if (!a.from.gstin || !a.to.gstin) throw new Error('Both businesses need a GSTIN in More › Company details.');
      if (a.lines.some((l) => !l.product.hsn_code?.trim())) throw new Error('Add the HSN code for every product in More › Products & rates first.');
      const party = await partyForCompany(a.to);
      const transfer = unwrap(await supabase.from('stock_transfers').insert({ from_company: a.from.id as CompanyId, to_company: a.to.id as CompanyId, vehicle_no: a.vehicleNo, note: a.note }).select().single());
      let invoiceId: string | null = null;
      try {
        unwrap(await supabase.from('stock_transfer_items').insert(a.lines.map((l) => ({ transfer_id: transfer.id, product_id: l.product.id, metres: l.metres }))).select());
        const lines: InvoiceLineInput[] = a.lines.map((l) => ({
          product_id: l.product.id,
          description: `${productName(l.product)} · transfer ${transfer.number}`,
          hsn_code: l.product.hsn_code,
          metres: l.metres,
          kg_per_m: l.product.kg_per_m,
          rate_per_kg: l.rate_per_kg,
          gst_percent: l.gst_percent,
        }));
        const interstate = a.from.state_code != null && a.to.state_code != null && a.from.state_code !== a.to.state_code;
        const inv = await writeInvoice(
          { party_id: party.id, company_id: a.from.id as CompanyId, invoice_date: addDaysIso(0), due_date: addDaysIso(30), terms_days: 30, place_of_supply: a.to.state, notes: `Transfer ${transfer.number} to ${a.to.name}` },
          lines,
          interstate,
        );
        invoiceId = inv.id;
        unwrap(await supabase.from('stock_transfers').update({ invoice_id: inv.id }).eq('id', transfer.id).select().single());
        return { transfer: transfer.id, invoice: inv.id };
      } catch (e) {
        // Undo: cancel any invoice made, and take the transfer back out so the stock is not moved.
        if (invoiceId) await supabase.from('invoices').update({ status: 'cancelled' }).eq('id', invoiceId);
        await supabase.from('stock_transfers').delete().eq('id', transfer.id);
        throw e;
      }
    },
    onSuccess: () => invalidate(qc),
  });
}

export type TransferRow = StockTransfer & { items: { product_id: string; metres: number }[]; invoice: Invoice | null };

export function useTransfers() {
  return useQuery({
    queryKey: ['transfers'],
    queryFn: async (): Promise<TransferRow[]> => {
      const rows = unwrap(await supabase.from('stock_transfers').select('*').order('created_at', { ascending: false }).limit(100));
      if (rows.length === 0) return [];
      const [items, invs] = await Promise.all([
        supabase.from('stock_transfer_items').select('*').in('transfer_id', rows.map((r) => r.id)),
        supabase.from('invoices').select('*').in('id', rows.map((r) => r.invoice_id).filter((x): x is string => !!x)),
      ]);
      const it = unwrap(items);
      const iv = unwrap(invs);
      return rows.map((r) => ({ ...r, items: it.filter((i) => i.transfer_id === r.id), invoice: iv.find((i) => i.id === r.invoice_id) ?? null }));
    },
  });
}

export function useRecordPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: { invoice_id: string; party_id: string; amount: number; received_on: string; mode: PaymentMode; reference: string | null }) =>
      unwrap(await supabase.from('payments').insert(p).select().single()),
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...fields }: { id: string } & Partial<Pick<Invoice, 'status' | 'eway_bill_no' | 'last_reminder_at' | 'reminders_sent' | 'notes' | 'promised_on' | 'promise_note'>>) =>
      unwrap(await supabase.from('invoices').update(fields).eq('id', id).select().single()),
    onSuccess: () => invalidate(qc),
  });
}

// ───────────── GST sheet ─────────────
export function useGstMonth(from: string, to: string) {
  return useQuery({
    queryKey: ['gst', from, to],
    queryFn: async () => {
      const invoices = unwrap(
        await supabase.from('invoices').select('*').eq('status', 'issued').gte('invoice_date', from).lt('invoice_date', to).order('invoice_date').order('number'),
      );
      // Supplier bills counted in the month the bill is dated. Money-wise: goods received on a purchase order.
      const purchases = unwrap(
        await supabase.from('purchase_orders').select('*').eq('status', 'received').gte('supplier_bill_date', from).lt('supplier_bill_date', to).order('supplier_bill_date'),
      );
      const partyIds = [...new Set([...invoices.map((i) => i.party_id), ...purchases.map((p) => p.supplier_id)])];
      const [items, parties] = await Promise.all([
        invoices.length ? supabase.from('invoice_items').select('*').in('invoice_id', invoices.map((i) => i.id)) : Promise.resolve({ data: [] as InvoiceItem[], error: null }),
        partyIds.length ? supabase.from('parties').select('*').in('id', partyIds) : Promise.resolve({ data: [] as Party[], error: null }),
      ]);
      // Bars bought from our other business are a supplier bill for the receiving one.
      const transfers = invoices.length
        ? unwrap(await supabase.from('stock_transfers').select('*').in('invoice_id', invoices.map((i) => i.id)))
        : [];
      return { invoices, purchases, transfers, items: unwrap(items), parties: unwrap(parties) };
    },
  });
}

/** A transfer invoice seen from the receiving business, shaped like a received purchase order. */
export function transferAsPurchase(inv: Invoice, t: StockTransfer): PurchaseOrder {
  return {
    id: inv.id, number: t.number, supplier_id: inv.party_id, status: 'received', order_date: inv.invoice_date, expected_date: null, notes: null,
    received_on: inv.invoice_date, supplier_bill_no: inv.number, supplier_bill_date: inv.invoice_date, is_interstate: inv.is_interstate,
    taxable_value: inv.taxable_value, cgst: inv.cgst, sgst: inv.sgst, igst: inv.igst, total: inv.total, paid_on: null,
    company_id: t.to_company, created_by: null, created_at: inv.created_at, updated_at: inv.updated_at,
  };
}
