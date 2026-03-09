"use client";

import { Badge } from "@/components/ui/badge";
import { cn, getRoleBadgeVariant } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  email: string;
  role?: string;
  variant?: "default" | "primary" | "secondary";
  showBadge?: boolean;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "w-7 h-7 sm:w-8 sm:h-8 text-xs",
  md: "w-9 h-9 sm:w-10 sm:h-10 text-xs sm:text-sm",
  lg: "w-11 h-11 sm:w-12 sm:h-12 text-sm sm:text-base",
};

const variantClasses = {
  default: "bg-muted/50 border-muted",
  primary: "bg-primary/10 border-primary/20 text-primary",
  secondary: "bg-secondary/10 border-secondary/20 text-secondary-foreground",
};

export function UserAvatar({
  name,
  email,
  role,
  variant = "default",
  showBadge = false,
  size = "md",
}: UserAvatarProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="flex items-center space-x-2 sm:space-x-3">
      <div
        className={cn(
          "shrink-0 rounded-full border-2 flex items-center justify-center shadow-sm font-bold",
          sizeClasses[size],
          variantClasses[variant]
        )}
      >
        {initials}
      </div>
      <div className="flex flex-col min-w-0 flex-1">
        <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1 flex-wrap">
          <span className="font-semibold text-xs sm:text-sm truncate text-foreground">
            {name}
          </span>
          {role && showBadge && (
            <Badge
              variant={getRoleBadgeVariant(role)}
              className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 shrink-0 h-4 sm:h-5 font-semibold"
            >
              {role}
            </Badge>
          )}
        </div>
        <span className="text-[10px] sm:text-xs text-muted-foreground truncate">
          {email}
        </span>
      </div>
    </div>
  );
}
