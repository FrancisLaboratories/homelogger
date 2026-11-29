import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { SERVER_URL } from "@/config";
import { DemoContext } from "./DemoContextValue";

const configuredDemoMode =
  import.meta.env.VITE_DEMO_MODE === "true" ||
  import.meta.env.VITE_DEMO_MODE === "1";

export const DemoProvider = ({ children }: { children: ReactNode }) => {
  const [isDemo, setIsDemo] = useState(configuredDemoMode);
  const [isDemoResolved, setIsDemoResolved] = useState(configuredDemoMode);

  useEffect(() => {
    let mounted = true;
    const fetchHealth = async () => {
      try {
        const res = await fetch(`${SERVER_URL}/health`);
        if (!res.ok) return;
        const j = await res.json();
        if (mounted) {
          setIsDemo(!!j.demo);
          setIsDemoResolved(true);
        }
      } catch {
        // ignore network errors
      }
    };
    void fetchHealth();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <DemoContext.Provider value={{ isDemo, isDemoResolved }}>
      {children}
    </DemoContext.Provider>
  );
};
