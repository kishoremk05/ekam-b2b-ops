import { getSupabaseAdmin } from '../supabaseAdmin.js';

export async function runRadarAndEscalationsJob(): Promise<{
  ok: boolean;
  escalatedComplaints: number;
  skipped?: boolean;
}> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: true, escalatedComplaints: 0, skipped: true };
  }

  const { data: openComplaints } = await supabase
    .from('complaints')
    .select('id, complaint_no, sla_due_at')
    .neq('status', 'resolved')
    .lt('sla_due_at', new Date().toISOString());

  for (const cmp of openComplaints ?? []) {
    await supabase.from('escalation_instances').insert({
      entity_ref: cmp.complaint_no,
      title: `Complaint ${cmp.complaint_no} breached 2-hour SLA`,
      severity: 'high',
      assigned_to: 'Owner',
      status: 'open',
    });
  }

  return { ok: true, escalatedComplaints: openComplaints?.length ?? 0 };
}
