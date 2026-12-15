import { Heading, Link, Row, Stack, Text } from "@deskmvc/ui";

export default function Home({ message, links }: { message: string; links: Record<string, string> }) {
  return (
    <Stack>
      <Heading level={1}>{message}</Heading>
      <Text>Build desktop apps with Electron, TypeScript, and React.</Text>
      <nav aria-label="DeskMVC resources">
        <Row wrap>
          {Object.entries(links).map(([label, href]) => (
            <Link key={label} href={href}>{label}</Link>
          ))}
        </Row>
      </nav>
    </Stack>
  );
}
