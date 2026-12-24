import type { ServerResponse } from 'node:http';
import { getSupabaseAdmin } from '../supabaseAdmin.js';

export async function handleInvoicePdf(
  invoiceId: string,
  res: ServerResponse,
): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error: 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required on the Node server.',
      }),
    );
    return;
  }

  const { data: invoice, error } = await supabase
    .from('invoices')
    .select('*, orders(*), parties(*)')
    .eq('id', invoiceId)
    .single();

  if (error || !invoice) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invoice not found' }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      ok: true,
      invoiceNo: invoice.invoice_no,
      totalAmount: invoice.total_amount,
      taxSplit: invoice.is_interstate
        ? { igst: invoice.igst_amount }
        : { cgst: invoice.cgst_amount, sgst: invoice.sgst_amount },
    }),
  );
}
