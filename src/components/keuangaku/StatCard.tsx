import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: "primary" | "secondary" | "accent" | "warm" | "destructive";
  hint?: ReactNode;
}
const toneMap: Record<string, string> = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  accent: "bg-accent",
  warm: "bg-warmOrange",
  destructive: "bg-destructive text-destructive-foreground",
};
export const StatCard = ({ label, value, icon, tone = "primary", hint }: Props) => (
  <div className={cn("brutal p-5 brutal-hover", toneMap[tone])}>
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold opacity-80">{label}</p>
        <p className="text-2xl md:text-3xl font-bold mt-1">{value}</p>
        {hint && <p className="text-xs mt-2 opacity-70">{hint}</p>}
      </div>
      {icon && <div className="w-11 h-11 rounded-xl border-2 border-border bg-card text-foreground flex items-center justify-center">{icon}</div>}
    </div>
  </div>
);
