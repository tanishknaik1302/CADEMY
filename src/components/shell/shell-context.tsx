'use client';

/**
 * What the app shell shares with pages: Home's full view asks it to step aside (no sidebar)
 * while the floating tabs in the 3D space take over the menu.
 */
import { createContext, useContext } from 'react';

export interface ShellApi {
  /** Home's 3D space covers the whole window; the sidebar is not shown. */
  setImmersive: (on: boolean) => void;
  userName: string;
  isAdmin: boolean;
  signOut: () => void;
  signingOut: boolean;
}

export const ShellContext = createContext<ShellApi | null>(null);

export function useShell(): ShellApi | null {
  return useContext(ShellContext);
}
