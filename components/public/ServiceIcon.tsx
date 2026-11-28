import {
  BarChart3,
  Bot,
  Cpu,
  DatabaseZap,
  MessageSquare,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { AgencyServiceItem } from "@/lib/data/agencyContent";

const ICON_MAP: Record<AgencyServiceItem["iconName"], LucideIcon> = {
  Bot,
  Workflow,
  MessageSquare,
  DatabaseZap,
  BarChart3,
  Cpu,
};

export function ServiceIcon({
  name,
  className = "h-5 w-5",
}: {
  name: AgencyServiceItem["iconName"];
  className?: string;
}) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} />;
}
