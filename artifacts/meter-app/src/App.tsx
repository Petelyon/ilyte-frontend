import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, Redirect } from 'wouter';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { MeterProvider } from '@/context/MeterContext';
import { Shell } from '@/components/layout/Shell';
import { Landing } from '@/pages/Landing';
import { Login } from '@/pages/Login';
import { SignUp } from '@/pages/SignUp';
import { Dashboard } from '@/pages/Dashboard';
import { Wallet } from '@/pages/Wallet';
import { BuyUnits } from '@/pages/BuyUnits';
import { Transactions } from '@/pages/Transactions';
import { MeterInfo } from '@/pages/MeterInfo';
import { GridStatus } from '@/pages/GridStatus';
import { MyMeters } from '@/pages/MyMeters';
import { Merchant } from '@/pages/Merchant';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isLoggedIn, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isLoggedIn) return <Redirect to="/login" />;
  return <Component />;
}

function Router() {
  const { isLoggedIn, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-2 border-gray-200 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Switch>
      {/* The shared app link opens the sign-in screen first. The marketing page
          remains available at /welcome for visitors who want more information. */}
      <Route path="/">
        {isLoggedIn ? <Redirect to="/dashboard" /> : <Login />}
      </Route>
      <Route path="/welcome" component={Landing} />
      <Route path="/login">
        {isLoggedIn ? <Redirect to="/dashboard" /> : <Login />}
      </Route>
      <Route path="/signup">
        {isLoggedIn ? <Redirect to="/dashboard" /> : <SignUp />}
      </Route>
      <Route path="/dashboard">
        <Shell><ProtectedRoute component={Dashboard} /></Shell>
      </Route>
      <Route path="/wallet">
        <Shell><ProtectedRoute component={Wallet} /></Shell>
      </Route>
      <Route path="/buy-units">
        <Shell><ProtectedRoute component={BuyUnits} /></Shell>
      </Route>
      <Route path="/transactions">
        <Shell><ProtectedRoute component={Transactions} /></Shell>
      </Route>
      <Route path="/meter-info">
        <Shell><ProtectedRoute component={MeterInfo} /></Shell>
      </Route>
      <Route path="/grid-status">
        <Shell><ProtectedRoute component={GridStatus} /></Shell>
      </Route>
      <Route path="/my-meters">
        <Shell><ProtectedRoute component={MyMeters} /></Shell>
      </Route>
      <Route path="/merchant">
        <Shell><ProtectedRoute component={Merchant} /></Shell>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <MeterProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
          </MeterProvider>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
