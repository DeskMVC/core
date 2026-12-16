import { Theme } from "@deskmvc/ui";
import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
  return <Theme>{children}</Theme>;
}
