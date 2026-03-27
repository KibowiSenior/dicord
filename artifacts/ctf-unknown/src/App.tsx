import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import AuthPage from "@/pages/auth";
import AppPage from "@/pages/app";
import InvitePage from "@/pages/invite";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

function AuthGate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center" style={{ backgroundColor: "#313338" }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-lg font-black" style={{ backgroundColor: "#5865F2" }}>
            CTF
          </div>
          <div className="w-5 h-5 rounded-full border-2 animate-spin" style={{ borderColor: "#5865F2", borderTopColor: "transparent" }} />
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage />;
  return <AppPage />;
}

function Router() {
  return (
    <Switch>
      <Route path="/invite/:code">
        {(params) => <InvitePage code={params.code} />}
      </Route>
      <Route path="/" component={AuthGate} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
