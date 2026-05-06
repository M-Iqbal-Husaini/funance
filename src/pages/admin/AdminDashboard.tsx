import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { StatCard } from "@/components/keuangaku/StatCard";
import { formatIDR } from "@/lib/keuangaku/format";
import { Users, Receipt, TrendingUp, TrendingDown } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function AdminDashboard() {
  const [s, setS] = useState({ users: 0, tx: 0, income: 0, expense: 0 });
  const [chart, setChart] = useState<{ name: string; in: number; out: number }[]>([]);

  useEffect(() => {
    (async () => {
      const [{ count: uc }, { data: txs }] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("transactions").select("type,amount_idr,occurred_at"),
      ]);
      const income = (txs || []).filter((t: any) => t.type === "income").reduce((a, b: any) => a + Number(b.amount_idr), 0);
      const expense = (txs || []).filter((t: any) => t.type === "expense").reduce((a, b: any) => a + Number(b.amount_idr), 0);
      setS({ users: uc || 0, tx: (txs || []).length, income, expense });

      const m = new Map<string, { name: string; in: number; out: number }>();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        const k = `${d.getFullYear()}-${d.getMonth()}`;
        m.set(k, { name: d.toLocaleDateString("id-ID", { month: "short" }), in: 0, out: 0 });
      }
      (txs || []).forEach((t: any) => {
        const d = new Date(t.occurred_at); const k = `${d.getFullYear()}-${d.getMonth()}`;
        const e = m.get(k); if (!e) return;
        if (t.type === "income") e.in += Number(t.amount_idr); else e.out += Number(t.amount_idr);
      });
      setChart(Array.from(m.values()));
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Dashboard Admin</h1><p className="text-muted-foreground">Statistik sistem global Keuangaku.</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Pengguna" value={s.users} icon={<Users className="w-5 h-5"/>} tone="primary"/>
        <StatCard label="Total Transaksi" value={s.tx} icon={<Receipt className="w-5 h-5"/>} tone="accent"/>
        <StatCard label="Pemasukan Global" value={formatIDR(s.income)} icon={<TrendingUp className="w-5 h-5"/>} tone="secondary"/>
        <StatCard label="Pengeluaran Global" value={formatIDR(s.expense)} icon={<TrendingDown className="w-5 h-5"/>} tone="warm"/>
      </div>
      <div className="brutal p-5 bg-card">
        <h3 className="font-bold text-lg mb-3">Tren 6 Bulan Terakhir</h3>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.2)"/>
              <XAxis dataKey="name"/><YAxis tickFormatter={(v) => `${(v/1_000_000).toFixed(0)}jt`}/>
              <Tooltip formatter={(v: number) => formatIDR(v)} contentStyle={{ borderRadius: 12, border: "2px solid hsl(var(--border))" }}/>
              <Bar dataKey="in" fill="hsl(var(--secondary))" stroke="hsl(var(--border))" strokeWidth={2} name="Pemasukan"/>
              <Bar dataKey="out" fill="hsl(var(--warm-orange))" stroke="hsl(var(--border))" strokeWidth={2} name="Pengeluaran"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
