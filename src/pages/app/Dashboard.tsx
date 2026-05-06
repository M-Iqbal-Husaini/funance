import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { StatCard } from "@/components/keuangaku/StatCard";
import { formatIDR, formatDate, dayName } from "@/lib/keuangaku/format";
import { ArrowDownLeft, ArrowUpRight, Wallet, TrendingUp, PlusCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell, Legend } from "recharts";

interface Tx { id: string; title: string; type: "income" | "expense"; amount_idr: number; occurred_at: string; category_id: string | null; }

export default function Dashboard() {
  const { user } = useAuth();
  const [txs, setTxs] = useState<Tx[]>([]);
  const [cats, setCats] = useState<{ id: string; name: string; color: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: t }, { data: c }] = await Promise.all([
        supabase.from("transactions").select("id,title,type,amount_idr,occurred_at,category_id").eq("user_id", user.id).order("occurred_at", { ascending: false }),
        supabase.from("categories").select("id,name,color"),
      ]);
      setTxs((t as any) || []);
      setCats((c as any) || []);
      setLoading(false);
    })();
  }, [user]);

  const now = new Date();
  const monthTxs = useMemo(() => txs.filter((x) => {
    const d = new Date(x.occurred_at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }), [txs]);
  const income = monthTxs.filter((x) => x.type === "income").reduce((a, b) => a + Number(b.amount_idr), 0);
  const expense = monthTxs.filter((x) => x.type === "expense").reduce((a, b) => a + Number(b.amount_idr), 0);
  const balance = txs.reduce((a, b) => a + (b.type === "income" ? Number(b.amount_idr) : -Number(b.amount_idr)), 0);

  const chartData = useMemo(() => {
    const map = new Map<string, { date: string; in: number; out: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = d.toISOString().slice(0, 10);
      map.set(k, { date: `${d.getDate()}/${d.getMonth() + 1}`, in: 0, out: 0 });
    }
    txs.forEach((t) => {
      const k = new Date(t.occurred_at).toISOString().slice(0, 10);
      const e = map.get(k); if (!e) return;
      if (t.type === "income") e.in += Number(t.amount_idr); else e.out += Number(t.amount_idr);
    });
    return Array.from(map.values());
  }, [txs]);

  const catData = useMemo(() => {
    const m = new Map<string, number>();
    monthTxs.filter((t) => t.type === "expense").forEach((t) => {
      const c = cats.find((x) => x.id === t.category_id);
      const name = c?.name || "Lainnya";
      m.set(name, (m.get(name) || 0) + Number(t.amount_idr));
    });
    return Array.from(m.entries()).map(([name, value]) => ({ name, value }));
  }, [monthTxs, cats]);

  const palette = ["#C7B8FF", "#A8E6CF", "#FFD8A8", "#FFB8D9", "#A8D8FF", "#FFE5A8", "#B8E6FF"];

  if (loading) return <div className="brutal p-6">Memuat data…</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Halo 👋</h1>
          <p className="text-muted-foreground">Berikut ringkasan keuanganmu bulan ini.</p>
        </div>
        <Button asChild className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent self-start md:self-auto">
          <Link to="/app/catat"><PlusCircle className="w-4 h-4 mr-2"/>Catat Uang</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Saldo" value={formatIDR(balance)} icon={<Wallet className="w-5 h-5"/>} tone="primary" hint="Akumulasi keseluruhan" />
        <StatCard label="Pemasukan Bulan Ini" value={formatIDR(income)} icon={<ArrowDownLeft className="w-5 h-5"/>} tone="secondary" />
        <StatCard label="Pengeluaran Bulan Ini" value={formatIDR(expense)} icon={<ArrowUpRight className="w-5 h-5"/>} tone="warm" />
        <StatCard label="Sisa Bulan Ini" value={formatIDR(income - expense)} icon={<TrendingUp className="w-5 h-5"/>} tone="accent"
          hint={income > 0 ? `${Math.round((expense / income) * 100)}% pengeluaran dari pemasukan` : "Belum ada pemasukan"} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="brutal p-5 lg:col-span-2 bg-card">
          <h3 className="font-bold text-lg mb-3">Arus Kas 14 Hari</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--secondary))" stopOpacity={0.9}/><stop offset="100%" stopColor="hsl(var(--secondary))" stopOpacity={0.2}/></linearGradient>
                  <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--warm-orange))" stopOpacity={0.9}/><stop offset="100%" stopColor="hsl(var(--warm-orange))" stopOpacity={0.2}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.2)"/>
                <XAxis dataKey="date" tick={{ fontSize: 11 }}/>
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`}/>
                <Tooltip formatter={(v: number) => formatIDR(v)} contentStyle={{ borderRadius: 12, border: "2px solid hsl(var(--border))" }}/>
                <Area type="monotone" dataKey="in" stroke="hsl(var(--border))" strokeWidth={2} fill="url(#gIn)" name="Pemasukan"/>
                <Area type="monotone" dataKey="out" stroke="hsl(var(--border))" strokeWidth={2} fill="url(#gOut)" name="Pengeluaran"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="brutal p-5 bg-card">
          <h3 className="font-bold text-lg mb-3">Pengeluaran per Kategori</h3>
          {catData.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada pengeluaran bulan ini.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={catData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} stroke="hsl(var(--border))" strokeWidth={2}>
                    {catData.map((_, i) => <Cell key={i} fill={palette[i % palette.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatIDR(v)} contentStyle={{ borderRadius: 12, border: "2px solid hsl(var(--border))" }}/>
                  <Legend wrapperStyle={{ fontSize: 11 }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="brutal p-5 bg-card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-lg">Transaksi Terbaru</h3>
          <Link to="/app/riwayat" className="text-sm font-semibold underline">Lihat semua</Link>
        </div>
        {txs.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-muted-foreground mb-3">Belum ada transaksi.</p>
            <Button asChild className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent"><Link to="/app/catat">Catat Pertama</Link></Button>
          </div>
        ) : (
          <ul className="divide-y-2 divide-border">
            {txs.slice(0, 6).map((t) => {
              const c = cats.find((x) => x.id === t.category_id);
              return (
                <li key={t.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl border-2 border-border flex items-center justify-center" style={{ background: c?.color || "hsl(var(--muted))" }}>
                      {t.type === "income" ? <ArrowDownLeft className="w-4 h-4"/> : <ArrowUpRight className="w-4 h-4"/>}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{t.title}</p>
                      <p className="text-xs text-muted-foreground">{dayName(t.occurred_at)}, {formatDate(t.occurred_at)} • {c?.name || "Tanpa kategori"}</p>
                    </div>
                  </div>
                  <span className={`font-bold ${t.type === "income" ? "text-success" : "text-destructive"}`}>
                    {t.type === "income" ? "+" : "-"}{formatIDR(Number(t.amount_idr))}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
