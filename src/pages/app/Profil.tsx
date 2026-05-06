import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function Profil() {
  const { user } = useAuth();
  const [p, setP] = useState({ full_name: "", email: "", default_currency: "IDR" });

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) setP({ full_name: data.full_name, email: data.email, default_currency: data.default_currency });
    });
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ full_name: p.full_name, default_currency: p.default_currency }).eq("id", user.id);
    if (error) return toast.error(error.message);
    toast.success("Profil tersimpan");
  };

  return (
    <div className="max-w-xl space-y-6">
      <div><h1 className="text-3xl font-bold">Profil</h1><p className="text-muted-foreground">Kelola informasi akunmu.</p></div>
      <form onSubmit={save} className="brutal p-5 bg-card space-y-4">
        <div><Label>Nama Lengkap</Label><Input className="brutal-sm border-2 mt-1.5" value={p.full_name} onChange={(e) => setP({ ...p, full_name: e.target.value })}/></div>
        <div><Label>Email</Label><Input className="brutal-sm border-2 mt-1.5" value={p.email} disabled/></div>
        <div><Label>Mata Uang Default</Label><Input className="brutal-sm border-2 mt-1.5" value={p.default_currency} onChange={(e) => setP({ ...p, default_currency: e.target.value.toUpperCase() })}/></div>
        <Button className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent">Simpan</Button>
      </form>
    </div>
  );
}
