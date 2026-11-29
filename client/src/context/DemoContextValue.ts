import { createContext } from "react";

export const DemoContext = createContext<{
  isDemo: boolean;
  isDemoResolved: boolean;
}>({
  isDemo: false,
  isDemoResolved: false,
});
