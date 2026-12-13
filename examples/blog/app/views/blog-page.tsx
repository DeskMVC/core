import { ApplicationShell, Container, Heading, Stack, Theme, TitleBar } from "@deskmvc/ui";
import type { ReactNode } from "react";

export function BlogPage({ title, actions, children }: { title: string; actions?: ReactNode; children?: ReactNode }) {
  return (
    <Theme>
      <ApplicationShell titleBar={<TitleBar title="Blog">{actions}</TitleBar>}>
        <Container width="reading">
          <Stack gap="lg">
            <Heading level={1}>{title}</Heading>
            {children}
          </Stack>
        </Container>
      </ApplicationShell>
    </Theme>
  );
}
