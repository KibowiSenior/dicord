import { cn } from "@/lib/utils";
import { Signal, SignalHigh, SignalLow, SignalMedium } from "lucide-react";

interface PingBadgeProps {
  ping: number;
  className?: string;
  showText?: boolean;
}

export function PingBadge({ ping, className, showText = true }: PingBadgeProps) {
  let colorClass = "text-emerald-400";
  let Icon = Signal;

  if (ping >= 100) {
    colorClass = "text-destructive";
    Icon = SignalLow;
  } else if (ping >= 50) {
    colorClass = "text-yellow-400";
    Icon = SignalMedium;
  } else {
    Icon = SignalHigh;
  }

  return (
    <div className={cn("flex items-center gap-1 text-xs font-medium", colorClass, className)} title={`${ping}ms`}>
      <Icon className="w-3.5 h-3.5" />
      {showText && <span>{ping}ms</span>}
    </div>
  );
}
