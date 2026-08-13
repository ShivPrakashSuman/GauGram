import { useSession } from "@/lib/auth-client";
import { canAccessDashboard } from "@/lib/dashboard/role-nav";

export function isStaffRole(role?: string) {
  return ["super_admin", "admin", "employee", "farmer"].includes(role || "");
}

interface AuthState {
  user: any;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  bootstrap: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: any) => void;
  fetchMe: () => Promise<void>;
}

export function useAuthStore(): AuthState;
export function useAuthStore<T>(selector: (state: AuthState) => T): T;
export function useAuthStore<T>(selector?: (state: AuthState) => T): any {
  const { data: session, isPending } = useSession();
  
  const state: AuthState = {
    user: (session?.user as any) || null,
    isAuthenticated: !!session?.user,
    isLoading: isPending,
    isInitialized: !isPending,
    bootstrap: async () => {}, // No-op, better-auth handles this automatically
    logout: async () => {
      const { signOut } = await import("@/lib/auth-client");
      await signOut();
      window.location.href = "/login";
    },
    setUser: () => {}, // No-op for now, session updates handle it
    fetchMe: async () => {} // No-op, useSession automatically refetches on focus
  };

  return selector ? selector(state) : state;
}

export { canAccessDashboard };
