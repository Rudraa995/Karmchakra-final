"use client";

import { createContext, useContext } from "react";

export type DashboardUser = {
  id?: number;
  name: string;
  email: string;
  username?: string;
};

type DashboardUserContextValue = {
  user: DashboardUser;
  setUser: (user: DashboardUser) => void;
};

export const DashboardUserContext = createContext<DashboardUserContextValue | null>(null);

export function useDashboardUser(): DashboardUserContextValue {
  const value = useContext(DashboardUserContext);
  if (!value) {
    throw new Error("useDashboardUser must be used inside DashboardShell");
  }
  return value;
}
