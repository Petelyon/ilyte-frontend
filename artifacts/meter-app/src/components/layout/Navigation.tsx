import { Link, useLocation } from "wouter";
import { LayoutDashboard, Wallet, Zap, List, Info, Layers, Radio } from "lucide-react";
import { cn } from "@/lib/utils";

// Desktop sidebar — full set
const SIDEBAR_ITEMS = [
  { href: "/dashboard",   label: "Dashboard",   icon: LayoutDashboard },
  { href: "/wallet",      label: "Wallet",       icon: Wallet },
  { href: "/buy-units",   label: "Buy Units",    icon: Zap },
  { href: "/transactions",label: "History",      icon: List },
  { href: "/my-meters",   label: "My Meters",    icon: Layers },
  { href: "/grid-status", label: "Grid Status",  icon: Radio },
  { href: "/meter-info",  label: "Meter Info",   icon: Info },
];

// Mobile bottom tab — 5 most-used pages
const MOBILE_ITEMS = [
  { href: "/dashboard",   label: "Home",         icon: LayoutDashboard },
  { href: "/wallet",      label: "Wallet",       icon: Wallet },
  { href: "/buy-units",   label: "Buy Units",    icon: Zap },
  { href: "/grid-status", label: "Grid",         icon: Radio },
  { href: "/my-meters",   label: "My Meters",    icon: Layers },
];

interface NavigationProps {
  className?: string;
  itemClassName?: string;
  showLabelsOnMobile?: boolean;
}

export function Navigation({ className, itemClassName, showLabelsOnMobile = false }: NavigationProps) {
  const [location] = useLocation();

  const items = showLabelsOnMobile ? MOBILE_ITEMS : SIDEBAR_ITEMS;

  return (
    <nav className={className}>
      {items.map((item) => {
        const isActive = location === item.href;
        const Icon = item.icon;

        if (showLabelsOnMobile) {
          // Mobile bottom tab bar — pill wraps just the icon+label
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex-1 flex flex-col items-center justify-center py-2 transition-colors"
              data-testid={`nav-${item.label.toLowerCase().replace(" ", "-")}`}
            >
              <span
                className={cn(
                  "flex flex-col items-center justify-center gap-1 w-14 py-1.5 rounded-xl transition-colors",
                  isActive
                    ? "bg-primary/15 text-primary"
                    : "text-gray-400 hover:text-gray-700"
                )}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[10px] font-semibold leading-none">{item.label}</span>
              </span>
            </Link>
          );
        }

        // Desktop sidebar item
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              itemClassName,
              isActive
                ? "bg-primary/10 text-primary"
                : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            )}
            data-testid={`nav-${item.label.toLowerCase().replace(" ", "-")}`}
          >
            <Icon className={cn("w-5 h-5", isActive ? "text-primary" : "")} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
