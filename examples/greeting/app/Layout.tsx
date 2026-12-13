import { ApplicationShell, Container, Theme } from "@deskmvc/ui";
import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Theme>
      <ApplicationShell>
        <Container width="reading">{children}</Container>
      </ApplicationShell>
    </Theme>
  );
}
