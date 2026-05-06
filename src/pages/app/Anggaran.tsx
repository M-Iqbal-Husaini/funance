import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatIDR } from "@/lib/keuangaku/format";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export default function Anggaran() {
  const { user } = useAuth();
  const now = new Date();
  const [budgets, setBudgets] = useState<any[]>([]);
  const [cats, setCats] = useState<any[]>([]);
  const [txs, setTxs] = useState<any[]>([]);
  const [f, setF] = useState({ category_id: "", limit: "", month: now.getMonth() + 1, year: now.getFullYear() });

  const load = async () => {
    if (!user) return;
    const [{ data: b }, { data: c }, { data: t }] = await Promise.all([
      supabase.from("budget_plans").select("*").eq("user_id", user.id),
      supabase.from("categories").select("id,name,color,type").eq("type", "expense"),
      supabase.from("transactions").select("amount_idr,category_id,occurred_at,type").eq("user_id", user.id).eq("type", "expense"),
    ]);
    setBudgets(b || []); setCats(c || []); setTxs(t || []);
  };
  useEffect(() => { load(); }, [user]);

  const spentBy = useMemo(() => {
    const m = new Map<string, number>();
    txs.forEach((t) => {
      const d = new Date(t.occurred_at);
      const key = `${t.category_id}-${d.getMonth() + 1}-${d.getFullYear()}`;
      m.set(key, (m.get(key) || 0) + Number(t.amount_idr));
    });
    return m;
  }, [txs]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !f.category_id || !f.limit) return toast.error("Lengkapi semua field");
    const { error } = await supabase.from("budget_plans").insert({ user_id: user.id, category_id: f.category_id, limit_amount: Number(f.limit), month: f.month, year: f.year });
    if (error) return toast.error(error.message);
    setF({ ...f, category_id: "", limit: "" }); toast.success("Anggaran ditambahkan"); load();
  };
  const remove = async (id: string) => { await supabase.from("budget_plans").delete().eq("id", id); load(); };

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Anggaran</h1><p className="text-muted-foreground">Tetapkan batas pengeluaran per kategori.</p></div>

      <form onSubmit={add} className="brutal p-5 bg-card grid grid-cols-1 md:grid-cols-5 gap-3">
        <div className="md:col-span-2"><Label>Kategori</Label>
          <Select value={f.category_id} onValueChange={(v) => setF({ ...f, category_id: v })}>
            <SelectTrigger className="brutal-sm border-2 mt-1.5"><SelectValue placeholder="Pilih"/></SelectTrigger>
            <SelectContent>{cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Limit (IDR)</Label><Input className="brutal-sm border-2 mt-1.5" type="number" value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value })}/></div>
        <div><Label>Bulan</Label><Input className="brutal-sm border-2 mt-1.5" type="number" min={1} max={12} value={f.month} onChange={(e) => setF({ ...f, month: Number(e.target.value) })}/></div>
        <div className="flex items-end"><Button type="submit" className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent w-full"><Plus className="w-4 h-4 mr-1"/>Tambah</Button></div>
      </form>

      <div className="grid gap-3">
        {budgets.length === 0 && <div className="brutal p-8 text-center text-muted-foreground">Belum ada anggaran.</div>}
        {budgets.map((b) => {
          const c = cats.find((x) => x.id === b.category_id);
          const spent = spentBy.get(`${b.category_id}-${b.month}-${b.year}`) || 0;
          const pct = Math.min(100, (spent / Number(b.limit_amount)) * 100);
          return (
            <div key={b.id} className="brutal p-4 bg-card">
              <div className="flex items-center justify-between mb-2 gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-10 rounded-full" style={{ background: c?.color || "hsl(var(--muted))" }}/>
                  <div>
                    <p className="font-bold">{c?.name || "?"}</p>
                    <p className="text-xs text-muted-foreground">{b.month}/{b.year}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatIDR(spent)} <span className="text-muted-foreground font-normal">/ {formatIDR(Number(b.limit_amount))}</span></p>
                  <button onClick={() => remove(b.id)} className="text-xs text-destructive font-semibold inline-flex items-center gap-1"><Trash2 className="w-3 h-3"/>Hapus</button>
                </div>
              </div>
              <Progress value={pct} className="h-3 border-2 border-border"/>
              {pct >= 100 && <p className="text-xs text-destructive font-bold mt-2">⚠️ Anggaran terlampaui!</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
