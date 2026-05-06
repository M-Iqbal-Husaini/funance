import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatIDR, formatDate, dayName } from "@/lib/keuangaku/format";
import { ArrowDownLeft, ArrowUpRight, Download, Search, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { StatCard } from "@/components/keuangaku/StatCard";

interface Tx {
  id: string; title: string; description: string | null; type: "income" | "expense";
  amount: number; final_amount: number; amount_idr: number; currency: string;
  occurred_at: string; category_id: string | null; payment_method: string;
}

export default function Riwayat() {
  const { user } = useAuth();
  const [txs, setTxs] = useState<Tx[]>([]);
  const [cats, setCats] = useState<{ id: string; name: string; color: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | "income" | "expense">("all");
  const [cat, setCat] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<"new" | "old">("new");
  const [page, setPage] = useState(1);
  const PER = 12;

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase.from("transactions").select("*").eq("user_id", user.id).order("occurred_at", { ascending: false });
    setTxs((data as any) || []);
    const { data: c } = await supabase.from("categories").select("id,name,color");
    setCats((c as any) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, [user]);

  const filtered = useMemo(() => {
    let r = [...txs];
    if (q) r = r.filter((t) => t.title.toLowerCase().includes(q.toLowerCase()) || (t.description || "").toLowerCase().includes(q.toLowerCase()));
    if (type !== "all") r = r.filter((t) => t.type === type);
    if (cat !== "all") r = r.filter((t) => t.category_id === cat);
    if (from) r = r.filter((t) => new Date(t.occurred_at) >= new Date(from));
    if (to) r = r.filter((t) => new Date(t.occurred_at) <= new Date(to + "T23:59:59"));
    r.sort((a, b) => sort === "new" ? +new Date(b.occurred_at) - +new Date(a.occurred_at) : +new Date(a.occurred_at) - +new Date(b.occurred_at));
    return r;
  }, [txs, q, type, cat, from, to, sort]);

  const totalIn = filtered.filter((t) => t.type === "income").reduce((a, b) => a + Number(b.amount_idr), 0);
  const totalOut = filtered.filter((t) => t.type === "expense").reduce((a, b) => a + Number(b.amount_idr), 0);

  const pageData = filtered.slice((page - 1) * PER, page * PER);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER));

  const remove = async (id: string) => {
    if (!confirm("Hapus transaksi ini?")) return;
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Terhapus"); load();
  };

  const exportExcel = () => {
    const rows = filtered.map((t) => ({
      Tanggal: formatDate(t.occurred_at),
      Hari: dayName(t.occurred_at),
      Judul: t.title, Tipe: t.type === "income" ? "Pemasukan" : "Pengeluaran",
      Kategori: cats.find((c) => c.id === t.category_id)?.name || "-",
      Metode: t.payment_method, Mata_Uang: t.currency, Jumlah: t.amount,
      Total_Akhir: t.final_amount, Setara_IDR: t.amount_idr,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transaksi");
    XLSX.writeFile(wb, `keuangaku-${Date.now()}.xlsx`);
  };

  const printReport = () => window.print();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Riwayat Transaksi</h1>
          <p className="text-muted-foreground">Cari, filter, dan ekspor catatan keuanganmu.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={exportExcel} className="brutal-sm border-2 bg-secondary hover:bg-secondary"><Download className="w-4 h-4 mr-1"/>Excel</Button>
          <Button onClick={printReport} variant="outline" className="brutal-sm border-2"><FileText className="w-4 h-4 mr-1"/>Print/PDF</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Hasil Filter" value={filtered.length} tone="primary" />
        <StatCard label="Pemasukan" value={formatIDR(totalIn)} tone="secondary" />
        <StatCard label="Pengeluaran" value={formatIDR(totalOut)} tone="warm" />
      </div>

      <div className="brutal p-4 bg-card grid grid-cols-1 md:grid-cols-6 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground"/>
          <Input className="brutal-sm border-2 pl-9" placeholder="Cari judul/deskripsi…" value={q} onChange={(e) => setQ(e.target.value)}/>
        </div>
        <Select value={type} onValueChange={(v: any) => setType(v)}>
          <SelectTrigger className="brutal-sm border-2"><SelectValue placeholder="Tipe"/></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tipe</SelectItem>
            <SelectItem value="income">Pemasukan</SelectItem>
            <SelectItem value="expense">Pengeluaran</SelectItem>
          </SelectContent>
        </Select>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="brutal-sm border-2"><SelectValue placeholder="Kategori"/></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kategori</SelectItem>
            {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input className="brutal-sm border-2" type="date" value={from} onChange={(e) => setFrom(e.target.value)}/>
        <Input className="brutal-sm border-2" type="date" value={to} onChange={(e) => setTo(e.target.value)}/>
        <Select value={sort} onValueChange={(v: any) => setSort(v)}>
          <SelectTrigger className="brutal-sm border-2 md:col-start-6"><SelectValue/></SelectTrigger>
          <SelectContent>
            <SelectItem value="new">Terbaru</SelectItem>
            <SelectItem value="old">Terlama</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="brutal bg-card overflow-hidden">
        {loading ? <div className="p-8 text-center">Memuat…</div> : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-muted-foreground">Tidak ada transaksi yang cocok.</p>
          </div>
        ) : (
          <ul className="divide-y-2 divide-border">
            {pageData.map((t) => {
              const c = cats.find((x) => x.id === t.category_id);
              return (
                <li key={t.id} className="p-4 flex items-center justify-between gap-3 hover:bg-muted/30">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl border-2 border-border flex items-center justify-center" style={{ background: c?.color || "hsl(var(--muted))" }}>
                      {t.type === "income" ? <ArrowDownLeft className="w-4 h-4"/> : <ArrowUpRight className="w-4 h-4"/>}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{t.title}</p>
                      <p className="text-xs text-muted-foreground">{dayName(t.occurred_at)}, {formatDate(t.occurred_at)} • {c?.name || "Tanpa kategori"} • {t.payment_method}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`font-bold ${t.type === "income" ? "text-success" : "text-destructive"}`}>
                      {t.type === "income" ? "+" : "-"}{formatIDR(Number(t.amount_idr))}
                    </span>
                    <button onClick={() => remove(t.id)} className="brutal-sm border-2 p-2 bg-card hover:bg-destructive hover:text-destructive-foreground"><Trash2 className="w-4 h-4"/></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" className="brutal-sm border-2" disabled={page === 1} onClick={() => setPage(page - 1)}>Sebelumnya</Button>
          <span className="font-semibold">Hal {page} / {totalPages}</span>
          <Button variant="outline" className="brutal-sm border-2" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Berikutnya</Button>
        </div>
      )}
    </div>
  );
}
