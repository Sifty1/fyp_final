"use client";

import type React from "react";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  GraduationCap,
  BookOpen,
  Users,
  FileText,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";

interface Bubble {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  opacity: number;
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubblesRef = useRef<Bubble[]>([]);

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        if (profile) {
          router.push(`/${profile.role}/dashboard`);
        }
      }
    };
    checkAuth();
  }, [supabase, router]);

  // Initialize canvas bubbles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      // Adjust bubble count and size based on screen size
      const isMobile = window.innerWidth < 768;
      const bubbleCount = isMobile ? 12 : 20;

      // Recreate bubbles on resize for mobile
      bubblesRef.current = Array.from({ length: bubbleCount }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: isMobile
          ? Math.random() * 40 + 15 // Smaller bubbles on mobile
          : Math.random() * 60 + 20,
        speedX: (Math.random() - 0.5) * (isMobile ? 0.3 : 0.5),
        speedY: (Math.random() - 0.5) * (isMobile ? 0.3 : 0.5),
        opacity: Math.random() * 0.3 + 0.1,
      }));
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Initial bubble creation
    const isMobile = window.innerWidth < 768;
    const bubbleCount = isMobile ? 12 : 20;
    bubblesRef.current = Array.from({ length: bubbleCount }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: isMobile
        ? Math.random() * 40 + 15 // Smaller bubbles on mobile
        : Math.random() * 60 + 20,
      speedX: (Math.random() - 0.5) * (isMobile ? 0.3 : 0.5),
      speedY: (Math.random() - 0.5) * (isMobile ? 0.3 : 0.5),
      opacity: Math.random() * 0.3 + 0.1,
    }));

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      bubblesRef.current.forEach((bubble) => {
        bubble.x += bubble.speedX;
        bubble.y += bubble.speedY;

        // Wrap around edges
        if (bubble.x < 0) bubble.x = canvas.width;
        if (bubble.x > canvas.width) bubble.x = 0;
        if (bubble.y < 0) bubble.y = canvas.height;
        if (bubble.y > canvas.height) bubble.y = 0;

        // Draw bubble
        ctx.beginPath();
        ctx.arc(bubble.x, bubble.y, bubble.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 0, 0, ${bubble.opacity})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(0, 0, 0, ${bubble.opacity * 0.5})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      toast({
        title: "Logging in...",
        description: "Please wait while we authenticate your account.",
      });

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        const errorMessage =
          error.message?.trim() ||
          "Invalid email or password. Please try again.";
        setError(errorMessage);
        toast({
          title: "Login Failed",
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }

      if (!data.user) {
        const errorMessage = "Authentication failed. Please try again.";
        setError(errorMessage);
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      const redirectPath = profile?.role
        ? `/${profile.role}/dashboard`
        : "/login";

      toast({
        title: "Success",
        description: `You have been logged in successfully! Redirecting to ${profile?.role} dashboard...`,
      });

      setTimeout(() => {
        router.push(redirectPath);
      }, 500);
    } catch (err) {
      const errorMessage =
        err instanceof Error && err.message?.trim()
          ? err.message.trim()
          : "An unexpected error occurred. Please try again.";
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: GraduationCap,
      title: "Student Management",
      description: "Track student progress and performance",
    },
    {
      icon: BookOpen,
      title: "Lesson Planning",
      description: "Create and organize educational content",
    },
    {
      icon: Users,
      title: "Teacher Portal",
      description: "Manage classes and assignments",
    },
    {
      icon: FileText,
      title: "Reports & Analytics",
      description: "Generate insights and reports",
    },
  ];

  return (
    <div className="min-h-screen flex bg-white relative overflow-hidden">
      {/* Animated Canvas Background */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none"
        style={{ zIndex: 0 }}
      />

      {/* Left Side - Project Overview */}
      <div className="hidden lg:flex lg:w-1/2 relative z-10 bg-linear-to-br from-black to-gray-900 text-white p-8 xl:p-12 flex-col justify-between">
        <div>
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-12 xl:mb-16"
          >
            <div className="flex items-center gap-3 mb-4">
              <GraduationCap className="w-7 h-7 xl:w-8 xl:h-8" />
              <h1 className="text-2xl xl:text-3xl font-bold">
                Academic Management
              </h1>
            </div>
            <p className="text-gray-400 text-base xl:text-lg">
              Comprehensive platform for educational institutions
            </p>
          </motion.div>

          <div className="space-y-6 xl:space-y-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="flex items-start gap-3 xl:gap-4"
                >
                  <div className="p-2.5 xl:p-3 bg-white/10 rounded-lg backdrop-blur-sm shrink-0">
                    <Icon className="w-5 h-5 xl:w-6 xl:h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg xl:text-xl font-semibold mb-1">
                      {feature.title}
                    </h3>
                    <p className="text-gray-400 text-sm xl:text-base">
                      {feature.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="text-gray-400 text-xs xl:text-sm"
        >
          <p>© 2025 Academic Management System</p>
          <p className="mt-1">All rights reserved</p>
        </motion.div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 relative z-10 flex items-center justify-center p-4 sm:p-6 md:p-8 bg-white min-h-screen">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="mb-6 sm:mb-8 text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start gap-2 sm:gap-3 mb-3 sm:mb-4">
              <GraduationCap className="w-7 h-7 sm:w-8 sm:h-8 text-black" />
              <h1 className="text-2xl sm:text-3xl font-bold text-black">
                Welcome Back
              </h1>
            </div>
            <p className="text-sm sm:text-base text-gray-600">
              Sign in to continue to your account
            </p>
          </div>

          <Card className="border-2 border-black shadow-lg">
            <CardHeader className="pb-4 sm:pb-6">
              <CardTitle className="text-xl sm:text-2xl text-black">
                Login
              </CardTitle>
              <CardDescription className="text-sm sm:text-base text-gray-600">
                Enter your credentials to access your dashboard
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-black block"
                  >
                    Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={loading}
                    className="border-2 border-black focus:border-black focus:ring-2 focus:ring-black/20 h-11 text-base sm:text-sm"
                    autoComplete="email"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-black block"
                  >
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={loading}
                    className="border-2 border-black focus:border-black focus:ring-2 focus:ring-black/20 h-11 text-base sm:text-sm"
                    autoComplete="current-password"
                  />
                </div>
                {error && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs sm:text-sm text-red-600 bg-red-50 p-2.5 sm:p-3 rounded border border-red-200"
                  >
                    {error}
                  </motion.p>
                )}
                <Button
                  type="submit"
                  className="w-full bg-black text-white hover:bg-gray-900 h-11 sm:h-12 text-sm sm:text-base font-semibold touch-manipulation"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Logging in...
                    </>
                  ) : (
                    "Login"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
