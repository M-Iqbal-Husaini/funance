import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { z } from "zod";

const schema = z.object({
  title: z.string().trim().min(1, "Judul wajib").max(120),
  amount: z.number().positive("Jumlah harus > 0"),
});

export default function CatatUang() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [cats, setCats] = useState<{ id: string; name: string; type: string; color: string }[]>([]);
  const [currencies, setCurrencies] = useState<{ code: string; symbol: string; rate_to_idr: number }[]>([]);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const [f, setF] = useState({
    type: "expense" as "income" | "expense",
    title: "",
    description: "",
    note: "",
    payment_method: "cash",
    category_id: "",
    amount: "",
    currency: "IDR",
    fee: "0",
    tax: "0",
    occurred_at: new Date().toISOString().slice(0, 16),
    location: "",
    tags: "",
  });

  useEffect(() => {
    (async () => {
      const [{ data: c }, { data: cur }] = await Promise.all([
        supabase.from("categories").select("id,name,type,color"),
        supabase.from("currencies").select("code,symbol,rate_to_idr"),
      ]);
      setCats((c as any) || []); setCurrencies((cur as any) || []);
    })();
  }, []);

  const filteredCats = cats.filter((c) => c.type === f.type);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const amount = Number(f.amount);
      const fee = Number(f.fee || 0);
      const tax = Number(f.tax || 0);
      schema.parse({ title: f.title, amount });
      const final_amount = amount + fee + tax;
      const rate = currencies.find((x) => x.code === f.currency)?.rate_to_idr || 1;
      const amount_idr = final_amount * Number(rate);

      setSaving(true);
      let receipt_url: string | null = null;
      if (file) {
        const path = `${user.id}/${Date.now()}-${file.name}`;
        const { error: uerr } = await supabase.storage.from("receipts").upload(path, file);
        if (uerr) throw uerr;
        const { data: pub } = supabase.storage.from("receipts").getPublicUrl(path);
        receipt_url = pub.publicUrl;
      }
      const { error } = await supabase.from("transactions").insert({
        user_id: user.id,
        title: f.title.trim(),
        description: f.description || null,
        note: f.note || null,
        type: f.type,
        payment_method: f.payment_method as any,
        category_id: f.category_id || null,
        amount, fee, tax, final_amount,
        currency: f.currency,
        amount_idr,
        occurred_at: new Date(f.occurred_at).toISOString(),
        location: f.location || null,
        tags: f.tags ? f.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        receipt_url,
      });
      if (error) throw error;
      toast.success("Transaksi tercatat ✨");
      nav("/app");
    } catch (err: any) {
      toast.error(err?.errors?.[0]?.message || err?.message || "Gagal menyimpan");
    } finally { setSaving(false); }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Catat Uang</h1>
        <p className="text-muted-foreground">Catat pemasukan atau pengeluaranmu dengan detail.</p>
      </div>

      <form onSubmit={submit} className="space-y-5 brutal-lg p-6 bg-card">
        {/* Type */}
        <div className="grid grid-cols-2 gap-3">
          {(["expense", "income"] as const).map((t) => (
            <button type="button" key={t} onClick={() => setF({ ...f, type: t, category_id: "" })}
              className={cn("brutal-sm border-2 p-4 flex flex-col items-center gap-1 font-bold",
                f.type === t ? (t === "expense" ? "bg-warmOrange" : "bg-secondary") : "bg-card")}>
              {t === "expense" ? <ArrowUpRight className="w-5 h-5"/> : <ArrowDownLeft className="w-5 h-5"/>}
              {t === "expense" ? "Pengeluaran" : "Pemasukan"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Label>Judul *</Label>
            <Input className="brutal-sm border-2 mt-1.5" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Misal: Makan siang"/>
          </div>
          <div>
            <Label>Jumlah ({f.currency}) *</Label>
            <Input className="brutal-sm border-2 mt-1.5" type="number" step="any" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })}/>
          </div>
          <div>
            <Label>Mata Uang</Label>
            <Select value={f.currency} onValueChange={(v) => setF({ ...f, currency: v })}>
              <SelectTrigger className="brutal-sm border-2 mt-1.5"><SelectValue/></SelectTrigger>
              <SelectContent>{currencies.map((c) => <SelectItem key={c.code} value={c.code}>{c.code} ({c.symbol})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Biaya Tambahan</Label>
            <Input className="brutal-sm border-2 mt-1.5" type="number" step="any" value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value })}/>
          </div>
          <div>
            <Label>Pajak</Label>
            <Input className="brutal-sm border-2 mt-1.5" type="number" step="any" value={f.tax} onChange={(e) => setF({ ...f, tax: e.target.value })}/>
          </div>
          <div>
            <Label>Kategori</Label>
            <Select value={f.category_id} onValueChange={(v) => setF({ ...f, category_id: v })}>
              <SelectTrigger className="brutal-sm border-2 mt-1.5"><SelectValue placeholder="Pilih kategori"/></SelectTrigger>
              <SelectContent>{filteredCats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Metode Pembayaran</Label>
            <Select value={f.payment_method} onValueChange={(v) => setF({ ...f, payment_method: v })}>
              <SelectTrigger className="brutal-sm border-2 mt-1.5"><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Tunai</SelectItem>
                <SelectItem value="balance">Saldo</SelectItem>
                <SelectItem value="bank">Bank</SelectItem>
                <SelectItem value="ewallet">E-Wallet</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label>Tanggal & Waktu</Label>
            <Input className="brutal-sm border-2 mt-1.5" type="datetime-local" value={f.occurred_at} onChange={(e) => setF({ ...f, occurred_at: e.target.value })}/>
          </div>
          <div>
            <Label>Lokasi</Label>
            <Input className="brutal-sm border-2 mt-1.5" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="Opsional"/>
          </div>
          <div>
            <Label>Tag (pisahkan dengan koma)</Label>
            <Input className="brutal-sm border-2 mt-1.5" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} placeholder="liburan, keluarga"/>
          </div>
          <div className="md:col-span-2">
            <Label>Deskripsi</Label>
            <Textarea className="brutal-sm border-2 mt-1.5" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} rows={2}/>
          </div>
          <div className="md:col-span-2">
            <Label>Catatan Tambahan</Label>
            <Textarea className="brutal-sm border-2 mt-1.5" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} rows={2}/>
          </div>
          <div className="md:col-span-2">
            <Label>Bukti Transaksi</Label>
            <label className="brutal-sm border-2 mt-1.5 flex items-center gap-3 p-3 cursor-pointer bg-muted/50">
              <Upload className="w-5 h-5"/>
              <span className="text-sm">{file ? file.name : "Klik untuk upload (opsional)"}</span>
              <input type="file" accept="image/*,application/pdf" hidden onChange={(e) => setFile(e.target.files?.[0] || null)}/>
            </label>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" onClick={() => nav(-1)} className="brutal-sm border-2 flex-1">Batal</Button>
          <Button type="submit" disabled={saving} className="brutal brutal-press border-2 bg-accent text-accent-foreground hover:bg-accent flex-1 font-bold">
            {saving ? "Menyimpan…" : "Simpan Transaksi"}
          </Button>
        </div>
      </form>
    </div>
  );
}
