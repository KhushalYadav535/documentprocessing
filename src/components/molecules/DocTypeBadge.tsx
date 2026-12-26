import React from "react";
import {
  FileSpreadsheet,
  FileText,
  Landmark,
  Receipt,
  ShieldCheck,
  Truck,
  Zap,
} from "lucide-react";
import { DocumentType } from "@/lib/types";
import { Badge, BadgeTone } from "@/components/atoms/Badge";

export interface DocTypeBadgeProps {
  type: DocumentType;
  className?: string;
}

const typeMeta: Record<DocumentType, { icon: React.ReactNode; tone: BadgeTone }> = {
  "Tax Invoice": { icon: <Receipt className="h-3 w-3" />, tone: "accent" },
  "Purchase Order": { icon: <FileSpreadsheet className="h-3 w-3" />, tone: "cyan" },
  "KYC / ID": { icon: <ShieldCheck className="h-3 w-3" />, tone: "success" },
  "Bank Statement": { icon: <Landmark className="h-3 w-3" />, tone: "neutral" },
  "Utility Bill": { icon: <Zap className="h-3 w-3" />, tone: "warning" },
  "Delivery Challan": { icon: <Truck className="h-3 w-3" />, tone: "cyan" },
  "Form / Application": { icon: <FileText className="h-3 w-3" />, tone: "neutral" },
};

export function DocTypeBadge({ type, className }: DocTypeBadgeProps) {
  const meta = typeMeta[type];
  return (
    <Badge tone={meta.tone} dot={false} className={className}>
      {meta.icon}
      <span>{type}</span>
    </Badge>
  );
}
