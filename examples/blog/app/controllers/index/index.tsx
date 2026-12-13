import { navigate } from "@deskmvc/mvc";
import { Button, ButtonGroup } from "@deskmvc/ui";
import { BlogPage } from "../../views/blog-page.tsx";

export default function Home({ title }: { title: string }) {
  return (
    <BlogPage title={title}>
      <ButtonGroup label="Blog">
        <Button variant="primary" onClick={() => navigate("/posts")}>View posts</Button>
        <Button onClick={() => navigate("/archives")}>Archives</Button>
      </ButtonGroup>
    </BlogPage>
  );
}
