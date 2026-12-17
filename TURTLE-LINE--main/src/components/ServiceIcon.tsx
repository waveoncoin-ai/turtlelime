import React from "react";
import {
  Box,
  Code2,
  Layers,
  LayoutGrid,
  Megaphone,
  Palette,
  PenTool,
  Rocket,
  Settings,
  ShoppingCart,
  Sprout,
  Tag,
} from "lucide-react";
import type { ServiceItem } from "@/data/agency";

interface ServiceIconProps {
  name: ServiceItem["iconName"];
  className?: string;
}

export function ServiceIcon({
  name,
  className = "h-7 w-7 text-[#d2ff00]",
}: ServiceIconProps) {
  switch (name) {
    case "code":
      return <Code2 className={className} strokeWidth={2} aria-hidden="true" />;
    case "layout":
      return <LayoutGrid className={className} strokeWidth={2} aria-hidden="true" />;
    case "palette":
      return <Palette className={className} strokeWidth={2} aria-hidden="true" />;
    case "shopping-cart":
      return <ShoppingCart className={className} strokeWidth={2} aria-hidden="true" />;
    case "settings":
      return <Settings className={className} strokeWidth={2} aria-hidden="true" />;
    case "rocket":
      return <Rocket className={className} strokeWidth={2} aria-hidden="true" />;
    case "tag":
      return <Tag className={className} strokeWidth={2} aria-hidden="true" />;
    case "layers":
      return <Layers className={className} strokeWidth={2} aria-hidden="true" />;
    case "sprout":
      return <Sprout className={className} strokeWidth={2} aria-hidden="true" />;
    case "box":
      return <Box className={className} strokeWidth={2} aria-hidden="true" />;
    case "pen-tool":
      return <PenTool className={className} strokeWidth={2} aria-hidden="true" />;
    case "megaphone":
      return <Megaphone className={className} strokeWidth={2} aria-hidden="true" />;
  }
}
