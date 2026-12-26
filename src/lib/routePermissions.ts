import type { AccessLevel, PermissionKey } from '../types/erp';

export type CanFn = (key: PermissionKey) => AccessLevel;

/**
 * Single source of truth for back-office route visibility & access control.
 * Used by both AppShell (sidebar filtering) and App.tsx (route guards).
 */
export function canAccessRoute(route: string, can: CanFn): boolean {
  switch (route) {
    case '/today':
    case '/escalations':
    case '/m':
      return true;
    case '/ask':
      return can('pricing') !== 'none';
    case '/orders':
    case '/order':
    case '/complaints':
    case '/complaint':
      return can('orders') !== 'none' || can('dispatch') !== 'none';
    case '/neworder':
    case '/wa':
    case '/radar':
      return can('orders') === 'full' || can('orders') === 'city';
    case '/dispatch':
      return can('dispatch') !== 'none' || can('orders') === 'full';
    case '/parties':
    case '/party':
      return can('party_names') !== 'none';
    case '/leads':
      return can('leads') !== 'none';
    case '/production':
    case '/stock':
      return can('production') !== 'none';
    case '/recipes':
    case '/recipe':
      return can('recipes') !== 'none';
    case '/rm':
      return can('raw_material') !== 'none';
    case '/audit':
    case '/purchase':
      return can('raw_material') !== 'none' && can('pricing') !== 'none';
    case '/invoices':
    case '/invoice':
    case '/payments':
      return can('invoices_payments') !== 'none';
    case '/expenses':
    case '/pnl':
    case '/reports':
      return can('reports_gst') !== 'none';
    case '/team':
    case '/settings':
      return can('team') !== 'none';
    default:
      return false;
  }
}
