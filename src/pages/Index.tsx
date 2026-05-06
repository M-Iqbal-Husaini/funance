import { Link } from "react-router-dom";
import { Brand } from "@/components/keuangaku/Brand";
import { Button } from "@/components/ui/button";
import { ArrowRight, Wallet, TrendingUp, Target, ShieldCheck, BarChart3, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const features = [
  { icon: Wallet, title: "Catat Cepat", desc: "Tambah pemasukan & pengeluaran dalam hitungan detik.", tone: "bg-secondary" },
  { icon: BarChart3, title: "Insight Visual", desc: "Grafik harian dan bulanan yang mudah dipahami.", tone: "bg-accent" },
  { icon: Target, title: "Target Finansial", desc: "Tetapkan dan lacak impian keuanganmu.", tone: "bg-warmOrange" },
  { icon: ShieldCheck, title: "Aman & Pribadi", desc: "Datamu terenkripsi dan hanya milikmu.", tone: "bg-primary" },
];

export default function Index() {
  const { session } = useAuth();
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b-2 border-border">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Brand />
          <div className="flex gap-2">
            {session ? (
              <Button asChild className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent"><Link to="/app">Buka App</Link></Button>
            ) : (
              <>
                <Button asChild variant="outline" className="brutal-sm border-2"><Link to="/auth">Masuk</Link></Button>
                <Button asChild className="brutal-sm border-2 bg-accent text-accent-foreground hover:bg-accent"><Link to="/auth">Daftar</Link></Button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 py-16 md:py-24 text-center">
        <div className="inline-flex items-center gap-2 brutal-sm px-3 py-1.5 bg-accent text-sm font-semibold mb-6">
          <Sparkles className="w-4 h-4"/> Aplikasi keuangan pribadi yang ramah
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight mb-6">
          Catat keuanganmu, <br/><span className="bg-secondary px-3 inline-block border-2 border-border rounded-2xl">raih targetmu</span>.
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
          Keuangaku membantumu mengelola pemasukan, pengeluaran, anggaran, dan target finansial dengan cara yang sederhana dan menyenangkan.
        </p>
        <Button asChild size="lg" className="brutal brutal-press border-2 bg-accent text-accent-foreground hover:bg-accent text-base font-bold h-14 px-8">
          <Link to="/auth">Mulai Gratis <ArrowRight className="w-5 h-5 ml-2"/></Link>
        </Button>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f) => (
            <div key={f.title} className={`brutal p-6 brutal-hover ${f.tone}`}>
              <div className="w-12 h-12 rounded-xl bg-card border-2 border-border flex items-center justify-center mb-4"><f.icon className="w-6 h-6"/></div>
              <h3 className="font-bold text-lg mb-1">{f.title}</h3>
              <p className="text-sm opacity-80">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t-2 border-border py-8 text-center text-sm text-muted-foreground">
        Dibuat dengan ❤️ untuk membantu finansialmu lebih sehat.
      </footer>
    </div>
  );
}
