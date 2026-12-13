import { navigate } from "@deskmvc/mvc";
import { ApplicationShell, Button, Container, Theme, TitleBar } from "@deskmvc/ui";
import type { ReactNode } from "react";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <Theme>
      <ApplicationShell titleBar={
        <TitleBar title="Settings">
          <Button size="sm" variant="quiet" onClick={() => navigate("/")}>Back to dashboard</Button>
        </TitleBar>
      }>
        <Container width="reading">{children}</Container>
      </ApplicationShell>
    </Theme>
  );
}
