import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './app/AuthContext';
import { AppShell } from './components/AppShell';
import { AuthPage } from './features/auth/AuthPage';
import { ErpProvider } from './lib/erpStore';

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
                {/* Bilingual mobile-first Floor App */}
                <Route path="/m" element={<FloorAppPage />} />

                <Route element={<RequireAuth />}>
                  <Route path="/" element={<Navigate to="/today" replace />} />
                  <Route path="/today" element={<TodayPage />} />
                  <Route path="/team" element={<TeamPage />} />

                  <Route path="/orders" element={<OrdersPage />} />
                  <Route path="/neworder" element={<NewOrderPage />} />
                  <Route path="/order/:id" element={<OrderDetailPage />} />
                  <Route path="/wa" element={<WhatsappDeskPage />} />
                  <Route path="/dispatch" element={<DispatchPage />} />
                  <Route path="/parties" element={<PartiesPage />} />
                  <Route path="/party/:id" element={<PartyDetailPage />} />
                  <Route path="/radar" element={<RadarPage />} />
                  <Route path="/leads" element={<LeadsPage />} />
                  <Route path="/complaints" element={<ComplaintsPage />} />
                  <Route path="/complaint/:id" element={<ComplaintDetailPage />} />
                  <Route path="/production" element={<ProductionPage />} />
                  <Route path="/stock" element={<StockPage />} />
                  <Route path="/recipes" element={<RecipesPage />} />
                  <Route path="/recipe/:id" element={<RecipeDetailPage />} />
                  <Route path="/rm" element={<RawMaterialsPage />} />
                  <Route path="/audit" element={<StockAuditPage />} />
                  <Route path="/purchase" element={<PurchaseBillsPage />} />
                  <Route path="/invoices" element={<InvoicesPage />} />
                  <Route path="/invoice/:id" element={<InvoiceDetailPage />} />
                  <Route path="/payments" element={<PaymentsPage />} />
                  <Route path="/expenses" element={<ExpensesPage />} />
                  <Route path="/pnl" element={<PnlPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/escalations" element={<EscalationsPage />} />
                  <Route path="/ask" element={<AskEkamPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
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
