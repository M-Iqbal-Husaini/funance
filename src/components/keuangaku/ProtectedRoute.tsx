import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ReactNode } from "react";

export const ProtectedRoute = ({ children, requireRole }: { children: ReactNode; requireRole?: "admin" | "user" }) => {
  const { session, role, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="brutal p-6 bg-card">Memuat…</div></div>;
  if (!session) return <Navigate to="/auth" replace />;
  if (requireRole === "admin" && role !== "admin") return <Navigate to="/app" replace />;
  return <>{children}</>;
};
