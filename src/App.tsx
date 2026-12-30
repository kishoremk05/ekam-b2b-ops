import { Suspense, lazy, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './app/AuthContext';
import { AppShell } from './components/AppShell';
import { AuthPage } from './features/auth/AuthPage';
import { ErpProvider } from './lib/erpStore';
import { canAccessRoute } from './lib/routePermissions';

const TodayPage = lazy(() =>
  import('./features/dashboard/TodayPage').then((m) => ({ default: m.TodayPage })),
);
const EscalationsPage = lazy(() =>
  import('./features/dashboard/EscalationsPage').then((m) => ({ default: m.EscalationsPage })),
);
const AskEkamPage = lazy(() =>
  import('./features/dashboard/AskEkamPage').then((m) => ({ default: m.AskEkamPage })),
);
const OrdersPage = lazy(() =>
  import('./features/orders/OrdersPage').then((m) => ({ default: m.OrdersPage })),
);
const NewOrderPage = lazy(() =>
  import('./features/orders/NewOrderPage').then((m) => ({ default: m.NewOrderPage })),
);
const OrderDetailPage = lazy(() =>
  import('./features/orders/OrderDetailPage').then((m) => ({ default: m.OrderDetailPage })),
);
const DispatchPage = lazy(() =>
  import('./features/orders/DispatchPage').then((m) => ({ default: m.DispatchPage })),
);
const PartiesPage = lazy(() =>
  import('./features/parties/PartiesPage').then((m) => ({ default: m.PartiesPage })),
);
const PartyDetailPage = lazy(() =>
  import('./features/parties/PartyDetailPage').then((m) => ({ default: m.PartyDetailPage })),
);
const RadarPage = lazy(() =>
  import('./features/parties/RadarPage').then((m) => ({ default: m.RadarPage })),
);
const LeadsPage = lazy(() =>
  import('./features/parties/LeadsPage').then((m) => ({ default: m.LeadsPage })),
);
const WhatsappDeskPage = lazy(() =>
  import('./features/whatsapp/WhatsappDeskPage').then((m) => ({ default: m.WhatsappDeskPage })),
);
const ComplaintsPage = lazy(() =>
  import('./features/complaints/ComplaintsPage').then((m) => ({ default: m.ComplaintsPage })),
);
const ComplaintDetailPage = lazy(() =>
  import('./features/complaints/ComplaintDetailPage').then((m) => ({
    default: m.ComplaintDetailPage,
  })),
);
const ProductionPage = lazy(() =>
  import('./features/kitchen/ProductionPage').then((m) => ({ default: m.ProductionPage })),
);
const StockPage = lazy(() =>
  import('./features/kitchen/StockPage').then((m) => ({ default: m.StockPage })),
);
const RecipesPage = lazy(() =>
  import('./features/kitchen/RecipesPage').then((m) => ({ default: m.RecipesPage })),
);
const RecipeDetailPage = lazy(() =>
  import('./features/kitchen/RecipeDetailPage').then((m) => ({ default: m.RecipeDetailPage })),
);
const RawMaterialsPage = lazy(() =>
  import('./features/kitchen/RawMaterialsPage').then((m) => ({ default: m.RawMaterialsPage })),
);
const StockAuditPage = lazy(() =>
  import('./features/kitchen/StockAuditPage').then((m) => ({ default: m.StockAuditPage })),
);
const PurchaseBillsPage = lazy(() =>
  import('./features/kitchen/PurchaseBillsPage').then((m) => ({ default: m.PurchaseBillsPage })),
);
const InvoicesPage = lazy(() =>
  import('./features/finance/InvoicesPage').then((m) => ({ default: m.InvoicesPage })),
);
const InvoiceDetailPage = lazy(() =>
  import('./features/finance/InvoiceDetailPage').then((m) => ({ default: m.InvoiceDetailPage })),
);
const PaymentsPage = lazy(() =>
  import('./features/finance/PaymentsPage').then((m) => ({ default: m.PaymentsPage })),
);
const ExpensesPage = lazy(() =>
  import('./features/finance/ExpensesPage').then((m) => ({ default: m.ExpensesPage })),
);
const PnlPage = lazy(() =>
  import('./features/finance/PnlPage').then((m) => ({ default: m.PnlPage })),
);
const ReportsPage = lazy(() =>
  import('./features/finance/ReportsPage').then((m) => ({ default: m.ReportsPage })),
);
const TeamPage = lazy(() =>
  import('./features/team/TeamPage').then((m) => ({ default: m.TeamPage })),
);
const SettingsPage = lazy(() =>
  import('./features/team/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const FloorAppPage = lazy(() =>
  import('./features/floor/FloorAppPage').then((m) => ({ default: m.FloorAppPage })),
);
const CustomerTrackerPage = lazy(() =>
  import('./features/tracker/CustomerTrackerPage').then((m) => ({
    default: m.CustomerTrackerPage,
  })),
);
const DriverTripPage = lazy(() =>
  import('./features/floor/DriverTripPage').then((m) => ({
    default: m.DriverTripPage,
  })),
);

const queryClient = new QueryClient();

function PageFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-xs font-semibold text-[var(--mut)]">
      Loading module...
    </div>
  );
}

function RequireAuth() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-xs font-semibold text-[var(--mut)]">
        Checking session...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <AuthPage />;
  }
  return <AppShell />;
}

function RequirePermission({ route, children }: { route: string; children: ReactNode }) {
  const { can } = useAuth();
  if (!canAccessRoute(route, can)) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <Lock className="mx-auto mb-3 h-10 w-10 text-[var(--mut)]" />
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">Access restricted</h2>
        <p className="mt-1 text-xs text-[var(--mut)]">
          Your role does not have permission to view this module.
        </p>
        <Link
          to="/today"
          className="mt-4 inline-flex items-center rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white"
        >
          Back to Today
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 text-center">
      <h2 className="font-display text-lg font-bold text-[var(--ink)]">Page not found</h2>
      <p className="mt-1 text-xs text-[var(--mut)]">
        The page you requested does not exist or has moved.
      </p>
      <Link
        to="/today"
        className="mt-4 inline-flex items-center rounded-xl bg-[var(--pri)] px-4 py-2 text-xs font-bold text-white"
      >
        Back to Today
      </Link>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ErpProvider>
          <BrowserRouter>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                {/* Public login-free customer order tracker */}
                <Route path="/t/:token" element={<CustomerTrackerPage />} />
                {/* Driver QR Scan + Live GPS Tracking */}
                <Route path="/d" element={<DriverTripPage />} />
                <Route path="/d/:token" element={<DriverTripPage />} />
                {/* Bilingual mobile-first Floor App */}
                <Route path="/m" element={<FloorAppPage />} />

                <Route element={<RequireAuth />}>
                  <Route path="/" element={<Navigate to="/today" replace />} />
                  <Route path="/today" element={<TodayPage />} />
                  <Route path="/team" element={<RequirePermission route="/team"><TeamPage /></RequirePermission>} />

                  <Route path="/orders" element={<RequirePermission route="/orders"><OrdersPage /></RequirePermission>} />
                  <Route path="/neworder" element={<RequirePermission route="/neworder"><NewOrderPage /></RequirePermission>} />
                  <Route path="/order/:id" element={<RequirePermission route="/order"><OrderDetailPage /></RequirePermission>} />
                  <Route path="/wa" element={<RequirePermission route="/wa"><WhatsappDeskPage /></RequirePermission>} />
                  <Route path="/dispatch" element={<RequirePermission route="/dispatch"><DispatchPage /></RequirePermission>} />
                  <Route path="/parties" element={<RequirePermission route="/parties"><PartiesPage /></RequirePermission>} />
                  <Route path="/party/:id" element={<RequirePermission route="/party"><PartyDetailPage /></RequirePermission>} />
                  <Route path="/radar" element={<RequirePermission route="/radar"><RadarPage /></RequirePermission>} />
                  <Route path="/leads" element={<RequirePermission route="/leads"><LeadsPage /></RequirePermission>} />
                  <Route path="/complaints" element={<RequirePermission route="/complaints"><ComplaintsPage /></RequirePermission>} />
                  <Route path="/complaint/:id" element={<RequirePermission route="/complaint"><ComplaintDetailPage /></RequirePermission>} />
                  <Route path="/production" element={<RequirePermission route="/production"><ProductionPage /></RequirePermission>} />
                  <Route path="/stock" element={<RequirePermission route="/stock"><StockPage /></RequirePermission>} />
                  <Route path="/recipes" element={<RequirePermission route="/recipes"><RecipesPage /></RequirePermission>} />
                  <Route path="/recipe/:id" element={<RequirePermission route="/recipe"><RecipeDetailPage /></RequirePermission>} />
                  <Route path="/rm" element={<RequirePermission route="/rm"><RawMaterialsPage /></RequirePermission>} />
                  <Route path="/audit" element={<RequirePermission route="/audit"><StockAuditPage /></RequirePermission>} />
                  <Route path="/purchase" element={<RequirePermission route="/purchase"><PurchaseBillsPage /></RequirePermission>} />
                  <Route path="/invoices" element={<RequirePermission route="/invoices"><InvoicesPage /></RequirePermission>} />
                  <Route path="/invoice/:id" element={<RequirePermission route="/invoice"><InvoiceDetailPage /></RequirePermission>} />
                  <Route path="/payments" element={<RequirePermission route="/payments"><PaymentsPage /></RequirePermission>} />
                  <Route path="/expenses" element={<RequirePermission route="/expenses"><ExpensesPage /></RequirePermission>} />
                  <Route path="/pnl" element={<RequirePermission route="/pnl"><PnlPage /></RequirePermission>} />
                  <Route path="/reports" element={<RequirePermission route="/reports"><ReportsPage /></RequirePermission>} />
                  <Route path="/escalations" element={<EscalationsPage />} />
                  <Route path="/ask" element={<RequirePermission route="/ask"><AskEkamPage /></RequirePermission>} />
                  <Route path="/settings" element={<RequirePermission route="/settings"><SettingsPage /></RequirePermission>} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ErpProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
