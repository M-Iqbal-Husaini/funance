import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime } from "@/lib/keuangaku/format";

export default function AdminLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  useEffect(() => { supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(200).then(({ data }) => setLogs(data || [])); }, []);
  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Aktivitas</h1><p className="text-muted-foreground">200 aktivitas terakhir.</p></div>
      <div className="brutal p-4 bg-card">
        {logs.length === 0 ? <p className="text-muted-foreground p-6 text-center">Belum ada aktivitas.</p> :
          <ul className="divide-y-2 divide-border">{logs.map((l) => (
            <li key={l.id} className="py-3"><p className="font-semibold">{l.action}</p><p className="text-xs text-muted-foreground">{formatDateTime(l.created_at)}</p></li>
          ))}</ul>}
      </div>
    </div>
  );
}
