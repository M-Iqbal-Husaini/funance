import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Brand } from "@/components/keuangaku/Brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Home, PlusCircle, History, Target, Wallet, User as UserIcon, LogOut, Menu, X, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/app", icon: Home, label: "Dashboard", end: true },
  { to: "/app/catat", icon: PlusCircle, label: "Catat Uang" },
  { to: "/app/riwayat", icon: History, label: "Riwayat" },
  { to: "/app/anggaran", icon: Wallet, label: "Anggaran" },
  { to: "/app/target", icon: Target, label: "Target" },
  { to: "/app/profil", icon: UserIcon, label: "Profil" },
];

export default function UserLayout() {
  const { signOut, role } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const handleSignOut = async () => { await signOut(); nav("/auth"); };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-background border-b-2 border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Brand />
          <nav className="hidden md:flex items-center gap-1">
            {items.map((it) => (
              <NavLink key={it.to} to={it.to} end={it.end}
                className={({ isActive }) => cn(
                  "px-3 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 border-2 border-transparent",
                  isActive && "bg-accent border-border"
                )}>
                <it.icon className="w-4 h-4" />{it.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {role === "admin" && (
              <Button asChild size="sm" variant="outline" className="hidden md:inline-flex border-2 brutal-sm">
                <NavLink to="/admin"><ShieldCheck className="w-4 h-4 mr-1"/>Admin</NavLink>
              </Button>
            )}
            <Button size="sm" onClick={handleSignOut} className="hidden md:inline-flex brutal-sm border-2 bg-card text-foreground hover:bg-muted">
              <LogOut className="w-4 h-4 mr-1"/>Keluar
            </Button>
            <button onClick={() => setOpen(!open)} className="md:hidden brutal-sm border-2 p-2 bg-card">
              {open ? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}
            </button>
          </div>
        </div>
        {open && (
          <div className="md:hidden border-t-2 border-border bg-card">
            <div className="p-4 space-y-2">
              {items.map((it) => (
                <NavLink key={it.to} to={it.to} end={it.end} onClick={() => setOpen(false)}
                  className={({ isActive }) => cn("flex items-center gap-2 px-3 py-2 rounded-xl border-2 border-transparent font-semibold", isActive && "bg-accent border-border")}>
                  <it.icon className="w-4 h-4"/>{it.label}
                </NavLink>
              ))}
              {role === "admin" && (
                <NavLink to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl font-semibold bg-secondary border-2 border-border">
                  <ShieldCheck className="w-4 h-4"/>Panel Admin
                </NavLink>
              )}
              <button onClick={handleSignOut} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl font-semibold border-2 border-border bg-destructive text-destructive-foreground">
                <LogOut className="w-4 h-4"/>Keluar
              </button>
            </div>
          </div>
        )}
      </header>
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-10">
        <Outlet />
      </main>
    </div>
  );
}
