import { Heading } from "@deskmvc/ui";

export default function Home({ message }: { message: string }) {
  return <Heading level={1}>{message}</Heading>;
}
