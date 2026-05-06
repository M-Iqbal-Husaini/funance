import { Wallet } from "lucide-react";
export const Brand = ({ className = "" }: { className?: string }) => (
  <div className={`flex items-center gap-2 ${className}`}>
    <div className="w-10 h-10 rounded-2xl bg-primary border-2 border-border flex items-center justify-center" style={{ boxShadow: "3px 3px 0 0 hsl(var(--border))" }}>
      <Wallet className="w-5 h-5 text-primary-foreground" />
    </div>
    <span className="text-2xl font-bold tracking-tight">Keuangaku</span>
  </div>
);
