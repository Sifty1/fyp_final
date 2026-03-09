"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      const registerSW = async () => {
        try {
          const registration = await navigator.serviceWorker.register(
            "/sw.js",
            {
              scope: "/",
            }
          );

          console.log(
            "Service Worker registered successfully:",
            registration.scope
          );

          // Check for updates
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (
                  newWorker.state === "installed" &&
                  navigator.serviceWorker.controller
                ) {
                  // New service worker available
                  console.log("New service worker available");
                }
              });
            }
          });

          // Listen for controller change
          navigator.serviceWorker.addEventListener(
            "controllerchange",
            () => {
              window.location.reload();
            }
          );
        } catch (error) {
          console.error("Service Worker registration failed:", error);
        }
      };

      registerSW();

      // Periodic sync when online
      if ("serviceWorker" in navigator && "sync" in ServiceWorkerRegistration.prototype) {
        navigator.serviceWorker.ready.then((registration) => {
          // Register periodic background sync
          if ("periodicSync" in registration) {
            // @ts-ignore - periodicSync is experimental
            registration.periodicSync
              .register("sync-analytics", {
                minInterval: 60 * 60 * 1000, // 1 hour
              })
              .catch((err: unknown) => {
                console.log("Periodic sync not supported:", err);
              });
          }
        });
      }
    }
  }, []);

  return null;
}

