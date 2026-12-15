import { ApplicationShell, Theme } from "@deskmvc/ui";
import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Theme>
      <div className="starter-shell">
        <ApplicationShell>{children}</ApplicationShell>
      </div>
    </Theme>
  );
}
