import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function AdminCurrencies() {
  const [list, setList] = useState<any[]>([]);
  const load = async () => { const { data } = await supabase.from("currencies").select("*").order("code"); setList(data || []); };
  useEffect(() => { load(); }, []);
  const update = async (code: string, rate: number) => {
    await supabase.from("currencies").update({ rate_to_idr: rate }).eq("code", code);
    toast.success(`Kurs ${code} diperbarui`);
  };
  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Kurs Mata Uang</h1><p className="text-muted-foreground">Atur konversi ke IDR.</p></div>
      <div className="brutal bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted border-b-2 border-border"><tr><th className="p-3 text-left">Kode</th><th className="p-3 text-left">Nama</th><th className="p-3 text-left">Simbol</th><th className="p-3 text-left">Kurs ke IDR</th><th className="p-3"></th></tr></thead>
          <tbody className="divide-y-2 divide-border">
            {list.map((c) => (
              <tr key={c.code}>
                <td className="p-3 font-bold">{c.code}</td><td className="p-3">{c.name}</td><td className="p-3">{c.symbol}</td>
                <td className="p-3"><Input className="brutal-sm border-2 max-w-[160px]" defaultValue={c.rate_to_idr} id={`r-${c.code}`} type="number" step="any"/></td>
                <td className="p-3"><Button size="sm" className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent" onClick={() => update(c.code, Number((document.getElementById(`r-${c.code}`) as HTMLInputElement).value))}>Simpan</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
