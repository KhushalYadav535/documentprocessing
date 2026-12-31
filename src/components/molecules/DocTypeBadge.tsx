import React from "react";
import {
  Briefcase,
  FileSpreadsheet,
  FileText,
  Landmark,
  Receipt,
  Scale,
  ShieldCheck,
  Sliders,
  Stethoscope,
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
  "Contract / Legal": { icon: <Scale className="h-3 w-3" />, tone: "accent" },
  "Resume / CV": { icon: <Briefcase className="h-3 w-3" />, tone: "cyan" },
  "Medical Report": { icon: <Stethoscope className="h-3 w-3" />, tone: "success" },
  "Custom Schema": { icon: <Sliders className="h-3 w-3" />, tone: "accent" },
};

export function DocTypeBadge({ type, className }: DocTypeBadgeProps) {
  const meta = typeMeta[type] ?? typeMeta["Form / Application"];
  return (
    <Badge tone={meta.tone} dot={false} className={className}>
      {meta.icon}
      <span>{type}</span>
    </Badge>
  );
}
