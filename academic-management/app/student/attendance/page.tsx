"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/sidebar";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2,
  QrCode,
  Calendar,
  CheckCircle2,
  RefreshCw,
  Clock,
  AlertCircle,
  Camera,
  X,
  ScanLine,
} from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/user-avatar";
import { Html5Qrcode } from "html5-qrcode";

interface AttendanceRecord {
  id: string;
  date: string;
  status: string;
  method: string;
  created_at: string;
  profiles: {
    id: string;
    full_name: string;
    email: string;
  };
}

export default function StudentAttendancePage() {
  const [submitting, setSubmitting] = useState(false);
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [scannerActive, setScannerActive] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [qrDetected, setQrDetected] = useState(false);
  const [processing, setProcessing] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const qrReaderRef = useRef<HTMLDivElement | null>(null);
  const isProcessingRef = useRef<boolean>(false);
  const processedSessionIdRef = useRef<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchRecentAttendance();
    return () => {
      // Cleanup scanner on unmount
      if (scannerRef.current) {
        stopScanner();
      }
    };
  }, []);

  // Initialize scanner when scannerActive becomes true and element is mounted
  useEffect(() => {
    if (!scannerActive) {
      return;
    }

    // Only initialize if scanner is not already active
    if (scannerRef.current) {
      return;
    }

    // Wait for DOM to be ready
    let retryTimer: NodeJS.Timeout | null = null;
    const timer = setTimeout(() => {
      const element = document.getElementById("qr-reader");
      if (element) {
        initializeCameraScanner();
      } else {
        // Retry after a bit longer if element not found
        retryTimer = setTimeout(() => {
          const retryElement = document.getElementById("qr-reader");
          if (retryElement) {
            initializeCameraScanner();
          } else {
            toast({
              title: "Camera Error",
              description: "Scanner element not ready. Please try again.",
              variant: "destructive",
            });
            setScannerActive(false);
          }
        }, 300);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      if (retryTimer) {
        clearTimeout(retryTimer);
      }
    };
  }, [scannerActive]);

  // Add CSS to hide default html5-qrcode UI elements
  useEffect(() => {
    if (scannerActive) {
      const style = document.createElement("style");
      style.textContent = `
        #qr-reader {
          width: 100% !important;
          min-height: 400px !important;
        }
        #qr-reader__dashboard {
          display: none !important;
        }
        #qr-reader__camera_selection {
          display: none !important;
        }
        #qr-reader__scan_region {
          width: 100% !important;
          height: 100% !important;
        }
        #qr-reader__dashboard_section_csr {
          display: none !important;
        }
        #qr-reader__dashboard_section_swaplink {
          display: none !important;
        }
        #qr-reader__status_span {
          display: none !important;
        }
        video {
          width: 100% !important;
          height: auto !important;
          object-fit: cover !important;
        }
      `;
      document.head.appendChild(style);

      return () => {
        document.head.removeChild(style);
      };
    }
  }, [scannerActive]);

  const initializeCameraScanner = async () => {
    // Check if element exists
    if (!qrReaderRef.current) {
      toast({
        title: "Camera Error",
        description: "Scanner element not ready. Please try again.",
        variant: "destructive",
      });
      setScannerActive(false);
      return;
    }

    // Clear existing scanner if any
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (error) {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }

    try {
      const html5QrCode = new Html5Qrcode("qr-reader");
      scannerRef.current = html5QrCode;

      // Configure better scanning options
      const config = {
        fps: 30, // Higher FPS for better scanning
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
          // Use 80% of the smaller dimension
          const minEdgePercentage = 0.8;
          const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight);
          const qrboxSize = Math.floor(minEdgeSize * minEdgePercentage);
          return {
            width: qrboxSize,
            height: qrboxSize,
          };
        },
        aspectRatio: 1.0,
        disableFlip: false, // Allow flipping for better detection
        verbose: false, // Disable verbose logging
      };

      // Start camera scanning
      await html5QrCode.start(
        { facingMode: "environment" }, // Use back camera on mobile
        config,
        async (decodedText: string, decodedResult: any) => {
          // QR code scanned successfully
          const trimmedSessionId = decodedText?.trim();

          // Prevent multiple scans using ref (synchronous check)
          if (
            !trimmedSessionId ||
            isProcessingRef.current ||
            processedSessionIdRef.current === trimmedSessionId
          ) {
            return; // Already processing or same session ID processed
          }

          // Mark as processing immediately (synchronous)
          isProcessingRef.current = true;
          processedSessionIdRef.current = trimmedSessionId;

          // Stop scanner immediately to prevent multiple detections
          try {
            await html5QrCode.stop();
            html5QrCode.clear();
            scannerRef.current = null;
            setScannerActive(false);
            setScanning(false);
            setCameraReady(false);
          } catch (error) {
            console.error("Error stopping scanner:", error);
          }

          // Show QR detected feedback
          setQrDetected(true);
          setProcessing(true);

          // Show success message for 1.5-2 seconds before processing
          await new Promise((resolve) => setTimeout(resolve, 1500));

          // Mark attendance
          await handleScannedSessionId(trimmedSessionId);

          // Reset states after processing
          setQrDetected(false);
          setProcessing(false);
          isProcessingRef.current = false;
        },
        (errorMessage: string) => {
          // Scanning continues, ignore common errors
          // Only log actual errors
          if (!errorMessage.includes("No QR code found")) {
            // Ignore "No QR code found" messages as they're normal
          }
        }
      );

      setScanning(true);
      setCameraReady(true);
    } catch (error: any) {
      console.error("Error initializing camera scanner:", error);
      toast({
        title: "Camera Error",
        description:
          error?.message ||
          "Failed to access camera. Please check permissions and try again.",
        variant: "destructive",
      });
      setScannerActive(false);
      setScanning(false);
      setCameraReady(false);
      if (scannerRef.current) {
        scannerRef.current = null;
      }
    }
  };

  const startCamera = () => {
    setScannerActive(true);
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
        scannerRef.current = null;
      } catch (error) {
        console.error("Error stopping scanner:", error);
      }
    }
    setScannerActive(false);
    setScanning(false);
    setCameraReady(false);
    // Reset processing flags when stopping scanner
    isProcessingRef.current = false;
    processedSessionIdRef.current = null;
  };

  const handleScannedSessionId = async (scannedSessionId: string) => {
    if (!scannedSessionId.trim()) {
      toast({
        title: "Error",
        description: "Invalid QR code. No session ID found.",
        variant: "destructive",
      });
      setScanning(false);
      setQrDetected(false);
      setProcessing(false);
      isProcessingRef.current = false;
      processedSessionIdRef.current = null;
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/student/attendance/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: scannedSessionId }),
      });

      const data = await res.json();

      if (res.ok) {
        toast({
          title: "Success!",
          description: data.message || "Attendance marked successfully",
        });
        fetchRecentAttendance();
      } else {
        toast({
          title: "Error",
          description:
            data.error?.trim() ||
            "Failed to mark attendance. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to mark attendance",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
      setScanning(false);
      setQrDetected(false);
      setProcessing(false);
      // Note: We keep processedSessionIdRef to prevent re-scanning same QR in same session
      // Only reset isProcessingRef so user can scan a different QR code
      isProcessingRef.current = false;
    }
  };

  const fetchRecentAttendance = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/records");
      const data = await res.json();

      if (res.ok && data.attendance) {
        setRecentAttendance((data.attendance || []).slice(0, 10));
      }
    } catch (error) {
      console.error("Error fetching attendance:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      present: {
        label: "Present",
        icon: CheckCircle2,
        className: "bg-green-500 hover:bg-green-600",
      },
      absent: {
        label: "Absent",
        icon: AlertCircle,
        className: "bg-red-500 hover:bg-red-600",
      },
      late: {
        label: "Late",
        icon: Clock,
        className: "bg-yellow-500 hover:bg-yellow-600",
      },
      excused: {
        label: "Excused",
        icon: Clock,
        className: "bg-blue-500 hover:bg-blue-600",
      },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || {
      label: status,
      icon: Clock,
      className: "bg-gray-500",
    };

    const Icon = config.icon;

    return (
      <Badge variant="default" className={config.className}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen">
      <Sidebar userRole="student" />
      <div className="lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8 w-full max-w-full overflow-x-hidden">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-4 md:mb-6"
        >
          <h1 className="text-2xl md:text-3xl font-bold">Mark Attendance</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">
            Scan QR code from your teacher to mark attendance
          </p>
        </motion.div>

        {/* QR Scanner Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="mb-4 md:mb-6"
        >
          <Card className="w-full overflow-hidden">
            <CardHeader className="pb-3 md:pb-4">
              <CardTitle className="flex items-center space-x-2 text-lg md:text-xl">
                <Camera className="w-5 h-5" />
                <span>QR Code Scanner</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!scannerActive ? (
                <div className="flex flex-col items-center justify-center py-12 md:py-16 space-y-4 px-4">
                  <div className="p-6 md:p-8 bg-linear-to-br from-primary/10 to-primary/5 rounded-full">
                    <QrCode className="w-16 h-16 md:w-20 md:h-20 text-primary" />
                  </div>
                  <div className="text-center space-y-2 max-w-md">
                    <p className="text-lg md:text-xl font-semibold">
                      Ready to Scan QR Code
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Click the button below to start your camera and scan the
                      QR code displayed by your teacher
                    </p>
                  </div>
                  <Button
                    onClick={startCamera}
                    disabled={submitting || scanning}
                    size="lg"
                    className="w-full md:w-auto min-w-[200px]"
                  >
                    <Camera className="mr-2 h-5 w-5" />
                    Start Camera
                  </Button>
                </div>
              ) : (
                <div className="space-y-0">
                  {/* Scanner Container - Full Screen Style */}
                  <div className="relative w-full bg-black overflow-hidden">
                    <div
                      id="qr-reader"
                      ref={qrReaderRef}
                      className="w-full min-h-[400px] md:min-h-[500px]"
                    ></div>

                    {/* Scanning Overlay */}
                    {cameraReady && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                        {/* QR Detected Success Overlay */}
                        {qrDetected && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="absolute inset-0 bg-black/80 flex items-center justify-center z-30"
                          >
                            <div className="text-center space-y-4">
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{
                                  type: "spring",
                                  stiffness: 200,
                                  damping: 15,
                                }}
                                className="mx-auto w-20 h-20 bg-green-500 rounded-full flex items-center justify-center"
                              >
                                <CheckCircle2 className="w-12 h-12 text-white" />
                              </motion.div>
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                                className="space-y-2"
                              >
                                <p className="text-xl md:text-2xl font-bold text-white">
                                  QR Code Detected!
                                </p>
                                <p className="text-sm md:text-base text-white/80">
                                  Processing attendance...
                                </p>
                              </motion.div>
                            </div>
                          </motion.div>
                        )}
                        {/* Scanning Frame */}
                        <div className="relative w-64 h-64 md:w-80 md:h-80">
                          {/* Corner Indicators */}
                          <div
                            className={`absolute inset-0 border-4 ${
                              qrDetected
                                ? "border-green-500"
                                : "border-primary/50"
                            } rounded-lg transition-colors duration-300`}
                          >
                            {/* Top-left corner */}
                            <div
                              className={`absolute -top-1 -left-1 w-12 h-12 border-t-4 border-l-4 ${
                                qrDetected
                                  ? "border-green-500"
                                  : "border-primary"
                              } rounded-tl-lg transition-colors duration-300`}
                            ></div>
                            {/* Top-right corner */}
                            <div
                              className={`absolute -top-1 -right-1 w-12 h-12 border-t-4 border-r-4 ${
                                qrDetected
                                  ? "border-green-500"
                                  : "border-primary"
                              } rounded-tr-lg transition-colors duration-300`}
                            ></div>
                            {/* Bottom-left corner */}
                            <div
                              className={`absolute -bottom-1 -left-1 w-12 h-12 border-b-4 border-l-4 ${
                                qrDetected
                                  ? "border-green-500"
                                  : "border-primary"
                              } rounded-bl-lg transition-colors duration-300`}
                            ></div>
                            {/* Bottom-right corner */}
                            <div
                              className={`absolute -bottom-1 -right-1 w-12 h-12 border-b-4 border-r-4 ${
                                qrDetected
                                  ? "border-green-500"
                                  : "border-primary"
                              } rounded-br-lg transition-colors duration-300`}
                            ></div>
                          </div>

                          {/* Scanning Line Animation */}
                          {!qrDetected && (
                            <div className="absolute inset-0 overflow-hidden rounded-lg">
                              <motion.div
                                className="absolute left-0 right-0 h-1 bg-linear-to-r from-transparent via-primary to-transparent opacity-80"
                                animate={{
                                  y: [0, 256, 0],
                                }}
                                transition={{
                                  duration: 2,
                                  repeat: Infinity,
                                  ease: "linear",
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Loading Overlay */}
                    {scanning && !cameraReady && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-30">
                        <div className="text-center space-y-4">
                          <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary" />
                          <p className="text-white font-medium">
                            Starting Camera...
                          </p>
                          <p className="text-white/70 text-sm">
                            Please allow camera permissions
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Controls Section */}
                  <div className="p-4 md:p-6 space-y-4 bg-card border-t">
                    {/* Scanning Status */}
                    {cameraReady && (
                      <div className="text-center space-y-2">
                        <div className="flex items-center justify-center gap-2">
                          <ScanLine className="w-5 h-5 text-primary animate-pulse" />
                          <p className="text-sm font-medium">
                            Scanning QR Code...
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Point your camera at the QR code displayed by your
                          teacher
                        </p>
                      </div>
                    )}

                    {submitting && (
                      <div className="text-center space-y-2 py-2">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                        <p className="text-base font-medium">
                          Marking Attendance...
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Please wait while we process your attendance
                        </p>
                      </div>
                    )}

                    {/* Stop Button */}
                    <Button
                      variant="outline"
                      onClick={stopScanner}
                      disabled={submitting}
                      className="w-full"
                      size="lg"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Stop Camera
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Attendance Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="flex justify-between items-center mb-3 md:mb-4">
            <h2 className="text-lg md:text-xl font-semibold">
              Recent Attendance
            </h2>
            <Button
              onClick={fetchRecentAttendance}
              variant="outline"
              size="sm"
              disabled={loading}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
          <DataTable
            title={`Last ${recentAttendance.length} Records`}
            columns={[
              {
                key: "date",
                label: "Date",
                className: "min-w-[120px]",
                render: (record) => (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm">
                      {new Date(record.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                ),
              },
              {
                key: "status",
                label: "Status",
                className: "min-w-[100px]",
                render: (record) => getStatusBadge(record.status),
              },
              {
                key: "method",
                label: "Method",
                className: "min-w-[80px]",
                render: (record) => (
                  <Badge variant="outline" className="text-xs">
                    {record.method === "qr" ? (
                      <>
                        <QrCode className="w-3 h-3 mr-1" />
                        QR
                      </>
                    ) : (
                      "Manual"
                    )}
                  </Badge>
                ),
              },
              {
                key: "teacher",
                label: "Teacher",
                className: "min-w-[150px] hidden md:table-cell",
                render: (record) => (
                  <UserAvatar
                    name={record.profiles?.full_name || "Unknown"}
                    email={record.profiles?.email || ""}
                    variant="secondary"
                  />
                ),
              },
            ]}
            data={recentAttendance}
            loading={loading}
            emptyMessage="No attendance records found"
            emptyIcon={<Calendar className="w-12 h-12 text-muted-foreground" />}
          />
        </motion.div>
      </div>
    </div>
  );
}
