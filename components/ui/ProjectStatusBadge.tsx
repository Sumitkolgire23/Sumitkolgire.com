"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type ProjectStatus = "active" | "building" | "completed" | "archived" | "experimental";

interface ProjectStatusBadgeProps {
  status: ProjectStatus;
  className?: string;
}

export function ProjectStatusBadge({ status, className = "" }: ProjectStatusBadgeProps) {
  const getStatusConfig = () => {
    switch (status) {
      case "active":
        return {
          label: "Active",
          colorClass: "border-moss/40 text-moss bg-moss/5 hover:border-moss/60 hover:shadow-moss/5",
          dotColor: "bg-moss",
        };
      case "building":
      case "experimental":
        return {
          label: status === "experimental" ? "Experimental" : "Building",
          colorClass: "border-amber/40 text-amber bg-amber/5 hover:border-amber/60 hover:shadow-amber/5",
          dotColor: "bg-amber",
        };
      case "completed":
        return {
          label: "Completed",
          colorClass: "border-seal/40 text-seal bg-seal/5 hover:border-seal/60 hover:shadow-seal/5",
          dotColor: "bg-seal",
        };
      case "archived":
      default:
        return {
          label: "Archived",
          colorClass: "border-border text-text4 bg-bg2/40 hover:border-border3 hover:shadow-black/5",
          dotColor: "bg-text4",
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 border rounded-full font-mono text-[9px] font-semibold uppercase tracking-wider select-none transition-all duration-300 shadow-sm",
        config.colorClass,
        className
      )}
    >
      {/* Small pulsing status indicator dot */}
      <span className="relative flex h-1.5 w-1.5">
        {(status === "active" || status === "building" || status === "experimental") && (
          <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", config.dotColor)} />
        )}
        <span className={cn("relative inline-flex rounded-full h-1.5 w-1.5", config.dotColor)} />
      </span>
      <span>{config.label}</span>
    </div>
  );
}
