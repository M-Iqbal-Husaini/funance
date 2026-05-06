import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Brand } from "@/components/keuangaku/Brand";
import { useAuth } from "@/context/AuthContext";
import { LayoutDashboard, Users, Tags, Coins, ScrollText, Settings, LogOut, ArrowLeftCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const items = [
  { to: "/admin", icon: LayoutDashboard, label: "Dashboard", end: true },
  { to: "/admin/users", icon: Users, label: "Pengguna" },
  { to: "/admin/categories", icon: Tags, label: "Kategori" },
  { to: "/admin/currencies", icon: Coins, label: "Kurs Mata Uang" },
  { to: "/admin/logs", icon: ScrollText, label: "Aktivitas" },
  { to: "/admin/settings", icon: Settings, label: "Pengaturan" },
];

export default function AdminLayout() {
  const { signOut } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen bg-background flex">
      <aside className="hidden lg:flex w-64 flex-col border-r-2 border-border bg-card sticky top-0 h-screen">
        <div className="p-5 border-b-2 border-border"><Brand /></div>
        <nav className="flex-1 p-3 space-y-1">
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end}
              className={({ isActive }) => cn("flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold border-2 border-transparent",
                isActive ? "bg-accent border-border" : "hover:bg-muted")}>
              <it.icon className="w-4 h-4"/>{it.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t-2 border-border space-y-2">
          <Button asChild variant="outline" className="w-full border-2 brutal-sm justify-start"><NavLink to="/app"><ArrowLeftCircle className="w-4 h-4 mr-2"/>Mode Pengguna</NavLink></Button>
          <Button onClick={async () => { await signOut(); nav("/auth"); }} className="w-full brutal-sm border-2 bg-destructive text-destructive-foreground justify-start"><LogOut className="w-4 h-4 mr-2"/>Keluar</Button>
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="lg:hidden sticky top-0 z-40 bg-background border-b-2 border-border px-4 h-16 flex items-center justify-between">
          <Brand />
          <Button onClick={async () => { await signOut(); nav("/auth"); }} size="sm" className="brutal-sm border-2 bg-destructive text-destructive-foreground">Keluar</Button>
        </header>
        <nav className="lg:hidden flex gap-2 overflow-x-auto px-4 py-3 border-b-2 border-border bg-card">
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end}
              className={({ isActive }) => cn("flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold border-2 border-transparent whitespace-nowrap",
                isActive ? "bg-accent border-border" : "bg-card border-border")}>
              <it.icon className="w-4 h-4"/>{it.label}
            </NavLink>
          ))}
        </nav>
        <main className="p-4 md:p-8 max-w-7xl"><Outlet /></main>
      </div>
    </div>
  );
}
