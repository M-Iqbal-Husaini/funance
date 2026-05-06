import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Trash2, Plus } from "lucide-react";

export default function AdminCategories() {
  const [cats, setCats] = useState<any[]>([]);
  const [f, setF] = useState({ name: "", type: "expense", color: "#C7B8FF", icon: "Tag" });
  const load = async () => { const { data } = await supabase.from("categories").select("*").order("name"); setCats(data || []); };
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!f.name) return toast.error("Nama wajib");
    const { error } = await supabase.from("categories").insert({ ...f, is_default: true } as any);
    if (error) return toast.error(error.message);
    setF({ ...f, name: "" }); toast.success("Ditambahkan"); load();
  };
  const remove = async (id: string) => { await supabase.from("categories").delete().eq("id", id); load(); };

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Kategori Default</h1><p className="text-muted-foreground">Kategori yang tersedia untuk semua user.</p></div>
      <div className="brutal p-5 bg-card grid grid-cols-1 md:grid-cols-5 gap-3">
        <div className="md:col-span-2"><Label>Nama</Label><Input className="brutal-sm border-2 mt-1.5" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })}/></div>
        <div><Label>Tipe</Label>
          <Select value={f.type} onValueChange={(v) => setF({ ...f, type: v })}>
            <SelectTrigger className="brutal-sm border-2 mt-1.5"><SelectValue/></SelectTrigger>
            <SelectContent><SelectItem value="expense">Pengeluaran</SelectItem><SelectItem value="income">Pemasukan</SelectItem></SelectContent>
          </Select>
        </div>
        <div><Label>Warna</Label><Input className="brutal-sm border-2 mt-1.5 h-10" type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })}/></div>
        <div className="flex items-end"><Button onClick={add} className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent w-full"><Plus className="w-4 h-4 mr-1"/>Tambah</Button></div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {cats.map((c) => (
          <div key={c.id} className="brutal-sm p-3 bg-card flex items-center justify-between">
            <div className="flex items-center gap-2"><div className="w-6 h-6 rounded-md border-2 border-border" style={{ background: c.color }}/><div><p className="font-semibold text-sm">{c.name}</p><p className="text-xs text-muted-foreground">{c.type}</p></div></div>
            <button onClick={() => remove(c.id)} className="brutal-sm border-2 p-1.5 hover:bg-destructive hover:text-destructive-foreground"><Trash2 className="w-3 h-3"/></button>
          </div>
        ))}
      </div>
    </div>
  );
}
