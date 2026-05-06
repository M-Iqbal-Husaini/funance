import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatIDR, formatDate } from "@/lib/keuangaku/format";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Plus, Trash2, Target as TargetIcon } from "lucide-react";

export default function Target() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<any[]>([]);
  const [f, setF] = useState({ title: "", target_amount: "", current_amount: "", deadline: "" });

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("financial_goals").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setGoals(data || []);
  };
  useEffect(() => { load(); }, [user]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !f.title || !f.target_amount) return toast.error("Judul & target wajib diisi");
    const { error } = await supabase.from("financial_goals").insert({
      user_id: user.id, title: f.title, target_amount: Number(f.target_amount),
      current_amount: Number(f.current_amount || 0), deadline: f.deadline || null,
    });
    if (error) return toast.error(error.message);
    setF({ title: "", target_amount: "", current_amount: "", deadline: "" });
    toast.success("Target dibuat 🎯"); load();
  };
  const updateAmount = async (id: string, val: number) => {
    await supabase.from("financial_goals").update({ current_amount: val }).eq("id", id); load();
  };
  const remove = async (id: string) => { await supabase.from("financial_goals").delete().eq("id", id); load(); };

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Target Keuangan</h1><p className="text-muted-foreground">Wujudkan impian finansialmu, satu langkah setiap hari.</p></div>

      <form onSubmit={add} className="brutal p-5 bg-card grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2"><Label>Judul</Label><Input className="brutal-sm border-2 mt-1.5" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Liburan Bali"/></div>
        <div><Label>Target (IDR)</Label><Input className="brutal-sm border-2 mt-1.5" type="number" value={f.target_amount} onChange={(e) => setF({ ...f, target_amount: e.target.value })}/></div>
        <div><Label>Sudah Terkumpul</Label><Input className="brutal-sm border-2 mt-1.5" type="number" value={f.current_amount} onChange={(e) => setF({ ...f, current_amount: e.target.value })}/></div>
        <div className="md:col-span-3"><Label>Deadline</Label><Input className="brutal-sm border-2 mt-1.5" type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })}/></div>
        <div className="flex items-end"><Button className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent w-full"><Plus className="w-4 h-4 mr-1"/>Buat</Button></div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {goals.length === 0 && <div className="brutal p-8 text-center text-muted-foreground md:col-span-2">Belum ada target.</div>}
        {goals.map((g) => {
          const pct = Math.min(100, (Number(g.current_amount) / Number(g.target_amount)) * 100);
          return (
            <div key={g.id} className="brutal p-5 bg-card">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-xl border-2 border-border bg-secondary flex items-center justify-center"><TargetIcon className="w-5 h-5"/></div>
                  <div><p className="font-bold">{g.title}</p>{g.deadline && <p className="text-xs text-muted-foreground">Hingga {formatDate(g.deadline)}</p>}</div>
                </div>
                <button onClick={() => remove(g.id)} className="brutal-sm border-2 p-2 bg-card hover:bg-destructive hover:text-destructive-foreground"><Trash2 className="w-4 h-4"/></button>
              </div>
              <Progress value={pct} className="h-3 border-2 border-border mb-2"/>
              <p className="text-sm font-semibold mb-3">{formatIDR(Number(g.current_amount))} / {formatIDR(Number(g.target_amount))} ({pct.toFixed(0)}%)</p>
              <div className="flex gap-2">
                <Input type="number" placeholder="Tambah jumlah" className="brutal-sm border-2" id={`add-${g.id}`}/>
                <Button onClick={() => {
                  const el = document.getElementById(`add-${g.id}`) as HTMLInputElement;
                  const add = Number(el.value || 0);
                  updateAmount(g.id, Number(g.current_amount) + add); el.value = "";
                }} className="brutal-sm border-2 bg-secondary hover:bg-secondary">Catat</Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
