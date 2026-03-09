"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  LogOut,
  Users,
  BookOpen,
  Calendar,
  BarChart3,
  Home,
  Activity,
  GraduationCap,
  ListCheck,
  FileText,
  Menu,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface SidebarProps {
  userRole?: string;
}

export function Sidebar({ userRole = "student" }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // Check online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    setIsOnline(navigator.onLine);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
  };

  const isActive = (path: string) => pathname === path;

  // Check if a route should be disabled when offline
  const isRouteDisabled = (href: string) => {
    if (isOnline) return false;
    
    // Student role - always enable: dashboard, lessons, quizzes
    if (userRole === "student") {
      const alwaysEnabled = [
        "/student/dashboard",
        "/student/lessons",
        "/student/quizzes",
      ];
      
      if (alwaysEnabled.includes(href)) return false;
      
      // Disable when offline: attendance, records
      return true;
    }
    
    // Teacher role - always enable: dashboard only
    if (userRole === "teacher") {
      const alwaysEnabled = [
        "/teacher/dashboard",
      ];
      
      if (alwaysEnabled.includes(href)) return false;
      
      // Disable when offline: attendance, lessons, students, quizzes, reports
      return true;
    }
    
    // Admin role - always enable: dashboard only
    if (userRole === "admin") {
      const alwaysEnabled = [
        "/admin/dashboard",
      ];
      
      if (alwaysEnabled.includes(href)) return false;
      
      // Disable when offline: users, logs, teachers
      return true;
    }
    
    return false;
  };

  const navItems =
    userRole === "admin"
      ? [
          { href: "/admin/dashboard", label: "Dashboard", icon: Home },
          { href: "/admin/users", label: "Users", icon: Users },
          { href: "/admin/logs", label: "Logs", icon: Activity },
          { href: "/admin/teachers", label: "Teachers", icon: GraduationCap },
        ]
      : userRole === "teacher"
      ? [
          { href: "/teacher/dashboard", label: "Dashboard", icon: Home },
          { href: "/teacher/attendance", label: "Attendance", icon: Activity },
          { href: "/teacher/lessons", label: "Lessons", icon: Users },
          { href: "/teacher/students", label: "Students", icon: BarChart3 },
          { href: "/teacher/quizzes", label: "Quizzes", icon: ListCheck },
          { href: "/teacher/reports", label: "Reports", icon: FileText },
        ]
      : [
          { href: "/student/dashboard", label: "Dashboard", icon: Home },
          { href: "/student/attendance", label: "Attendance", icon: Activity },
          { href: "/student/lessons", label: "Lessons", icon: BookOpen },
          { href: "/student/quizzes", label: "Quizzes", icon: ListCheck },
          { href: "/student/records", label: "Records", icon: FileText },
        ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 sm:p-6 border-b border-border">
        <h1 className="text-lg sm:text-xl font-bold text-primary">AMS</h1>
        <p className="text-xs text-muted-foreground capitalize">{userRole}</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-1 sm:space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const disabled = isRouteDisabled(item.href);
          
          if (disabled) {
            return (
              <Button
                key={item.href}
                variant="ghost"
                disabled
                className="w-full justify-start gap-2 text-sm sm:text-base h-10 sm:h-9 opacity-50 cursor-not-allowed"
                title="This page requires an internet connection"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Button>
            );
          }
          
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
            >
              <Button
                variant={isActive(item.href) ? "default" : "ghost"}
                className="w-full justify-start gap-2 text-sm sm:text-base h-10 sm:h-9"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Button>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3 sm:p-4">
        <Button
          variant="outline"
          className="w-full justify-start gap-2 bg-transparent text-sm sm:text-base h-10 sm:h-9"
          onClick={handleLogout}
          disabled={!isOnline}
          title={!isOnline ? "Logout requires an internet connection" : ""}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="fixed top-4 left-4 z-50 lg:hidden h-10 w-10 bg-background border shadow-md"
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0 sm:w-72">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <div className="hidden lg:flex fixed left-0 top-0 h-screen w-64 border-r border-border bg-card shadow-sm z-40">
        <SidebarContent />
      </div>
    </>
  );
}
