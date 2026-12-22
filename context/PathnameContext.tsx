"use client";

import { createContext, useContext, useState } from "react";
import { usePathname } from "next/navigation";

type PathnameContextType = {
  currentPathname: string;
  setCurrentPathname: (pathname: string) => void;
};

const PathnameContext = createContext<PathnameContextType | null>(null);

export function PathnameProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [currentPathname, setCurrentPathname] = useState(pathname);

  return (
    <PathnameContext.Provider value={{ currentPathname, setCurrentPathname }}>
      {children}
    </PathnameContext.Provider>
  );
}

export function usePathnameContext() {
  const context = useContext(PathnameContext);
  if (!context) {
    throw new Error(
      "usePathnameContext must be used within a PathnameProvider",
    );
  }
  return context;
}
