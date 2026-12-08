import { createContext, useContext } from "react";
import type { Profile } from "./types";

export const ProfileContext = createContext<{ profile: Profile; setProfile: (p: Profile) => void } | null>(null);

export function useProfile() {
  const c = useContext(ProfileContext);
  if (!c) throw new Error("useProfile fora do ProfileContext");
  return c;
}
