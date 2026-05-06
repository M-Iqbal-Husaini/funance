import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brand } from "@/components/keuangaku/Brand";
import { toast } from "sonner";
import { Sparkles, TrendingUp, Wallet, Target } from "lucide-react";

const loginSchema = z.object({ email: z.string().email("Email tidak valid"), password: z.string().min(6, "Min 6 karakter") });
const regSchema = z.object({
  full_name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Password tidak sama" });

export default function Auth() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm: "" });
  const nav = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        const v = loginSchema.parse({ email: form.email, password: form.password });
        const { error } = await supabase.auth.signInWithPassword(v);
        if (error) throw error;
        toast.success("Selamat datang kembali!");
        nav("/app");
      } else {
        const v = regSchema.parse(form);
        const { error } = await supabase.auth.signUp({
          email: v.email, password: v.password,
          options: { emailRedirectTo: `${window.location.origin}/app`, data: { full_name: v.full_name } },
        });
        if (error) throw error;
        toast.success("Akun berhasil dibuat! Silakan masuk.");
        setMode("login");
      }
    } catch (err: any) {
      toast.error(err?.errors?.[0]?.message || err?.message || "Terjadi kesalahan");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-background grid lg:grid-cols-2">
      {/* Hero side */}
      <div className="hidden lg:flex flex-col justify-between p-10 bg-primary border-r-2 border-border">
        <Brand />
        <div className="space-y-6">
          <h1 className="text-5xl font-bold leading-tight">Catat keuanganmu, <br/>raih targetmu.</h1>
          <p className="text-lg opacity-80 max-w-md">Aplikasi keuangan pribadi yang sederhana, modern, dan jujur — tanpa ribet.</p>
          <div className="grid grid-cols-2 gap-4 max-w-md">
            {[
              { i: <Wallet className="w-5 h-5"/>, t: "Catat cepat" },
              { i: <TrendingUp className="w-5 h-5"/>, t: "Insight pintar" },
              { i: <Target className="w-5 h-5"/>, t: "Target jelas" },
              { i: <Sparkles className="w-5 h-5"/>, t: "Tampilan ramah" },
            ].map((f) => (
              <div key={f.t} className="brutal-sm p-3 bg-card flex items-center gap-2">{f.i}<span className="font-semibold text-sm">{f.t}</span></div>
            ))}
          </div>
        </div>
        <p className="text-sm opacity-70">© Keuangaku 2026</p>
      </div>

      {/* Form side */}
      <div className="flex items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-md brutal-lg p-8 bg-card">
          <div className="lg:hidden mb-6"><Brand /></div>
          <h2 className="text-3xl font-bold">{mode === "login" ? "Masuk ke akunmu" : "Buat akun baru"}</h2>
          <p className="text-muted-foreground mt-1 mb-6">{mode === "login" ? "Senang melihatmu lagi 👋" : "Mulai perjalanan keuanganmu hari ini"}</p>

          <form onSubmit={submit} className="space-y-4">
            {mode === "register" && (
              <div>
                <Label>Nama lengkap</Label>
                <Input className="brutal-sm border-2 mt-1.5" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Nama lengkap" />
              </div>
            )}
            <div>
              <Label>Email</Label>
              <Input className="brutal-sm border-2 mt-1.5" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="kamu@email.com" />
            </div>
            <div>
              <Label>Password</Label>
              <Input className="brutal-sm border-2 mt-1.5" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
            </div>
            {mode === "register" && (
              <div>
                <Label>Konfirmasi password</Label>
                <Input className="brutal-sm border-2 mt-1.5" type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} placeholder="Ulangi password" />
              </div>
            )}

            <Button disabled={loading} type="submit" className="w-full h-12 text-base font-bold brutal brutal-hover brutal-press bg-accent text-accent-foreground hover:bg-accent">
              {loading ? "Mohon tunggu…" : mode === "login" ? "Masuk" : "Daftar"}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            {mode === "login" ? (
              <>Belum punya akun? <button onClick={() => setMode("register")} className="font-bold underline">Daftar gratis</button></>
            ) : (
              <>Sudah punya akun? <button onClick={() => setMode("login")} className="font-bold underline">Masuk</button></>
            )}
          </div>
          <Link to="/" className="block text-center text-xs text-muted-foreground mt-4">← Kembali ke beranda</Link>
        </div>
      </div>
    </div>
  );
}
