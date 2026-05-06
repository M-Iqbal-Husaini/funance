import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Search, Shield, ShieldOff, UserX, UserCheck } from "lucide-react";

export default function AdminUsers() {
  const [list, setList] = useState<any[]>([]);
  const [roles, setRoles] = useState<Record<string, string[]>>({});
  const [q, setQ] = useState("");

  const load = async () => {
    const [{ data: p }, { data: r }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id,role"),
    ]);
    setList(p || []);
    const map: Record<string, string[]> = {};
    (r || []).forEach((x: any) => { (map[x.user_id] ||= []).push(x.role); });
    setRoles(map);
  };
  useEffect(() => { load(); }, []);

  const toggleAdmin = async (uid: string) => {
    const isAdmin = roles[uid]?.includes("admin");
    if (isAdmin) await supabase.from("user_roles").delete().eq("user_id", uid).eq("role", "admin");
    else await supabase.from("user_roles").insert({ user_id: uid, role: "admin" });
    toast.success("Peran diperbarui"); load();
  };
  const toggleSuspend = async (uid: string, status: string) => {
    const next = status === "suspended" ? "active" : "suspended";
    await supabase.from("profiles").update({ status: next }).eq("id", uid);
    toast.success(`Akun ${next === "active" ? "diaktifkan" : "ditangguhkan"}`); load();
  };

  const filtered = list.filter((u) => u.full_name?.toLowerCase().includes(q.toLowerCase()) || u.email?.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Kelola Pengguna</h1><p className="text-muted-foreground">{list.length} pengguna terdaftar.</p></div>
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground"/>
        <Input className="brutal-sm border-2 pl-9" placeholder="Cari nama/email…" value={q} onChange={(e) => setQ(e.target.value)}/>
      </div>
      <div className="brutal bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted border-b-2 border-border">
            <tr><th className="text-left p-3">Nama</th><th className="text-left p-3">Email</th><th className="text-left p-3">Peran</th><th className="text-left p-3">Status</th><th className="text-right p-3">Aksi</th></tr>
          </thead>
          <tbody className="divide-y-2 divide-border">
            {filtered.map((u) => (
              <tr key={u.id}>
                <td className="p-3 font-semibold">{u.full_name || "—"}</td>
                <td className="p-3 text-muted-foreground">{u.email}</td>
                <td className="p-3">
                  {(roles[u.id] || ["user"]).map((r) => <Badge key={r} variant="outline" className="border-2 mr-1">{r}</Badge>)}
                </td>
                <td className="p-3"><Badge className={u.status === "active" ? "bg-secondary text-secondary-foreground border-2 border-border" : "bg-destructive text-destructive-foreground border-2 border-border"}>{u.status}</Badge></td>
                <td className="p-3 text-right space-x-2 whitespace-nowrap">
                  <Button size="sm" variant="outline" className="brutal-sm border-2" onClick={() => toggleAdmin(u.id)}>
                    {roles[u.id]?.includes("admin") ? <><ShieldOff className="w-3 h-3 mr-1"/>Cabut Admin</> : <><Shield className="w-3 h-3 mr-1"/>Jadikan Admin</>}
                  </Button>
                  <Button size="sm" className="brutal-sm border-2 bg-warmOrange text-warmOrange-foreground hover:bg-warmOrange" onClick={() => toggleSuspend(u.id, u.status)}>
                    {u.status === "suspended" ? <><UserCheck className="w-3 h-3 mr-1"/>Aktifkan</> : <><UserX className="w-3 h-3 mr-1"/>Tangguhkan</>}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
