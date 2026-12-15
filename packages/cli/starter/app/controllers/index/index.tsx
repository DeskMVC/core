import { Button } from "@deskmvc/ui";
import type { resourceLinks } from "../../models/greeting.ts";

export default function Home({ message, links }: { message: string; links: typeof resourceLinks }) {
  return (
    <section className="welcome" aria-labelledby="welcome-heading">
      <div className="welcome-illustration" aria-hidden="true">
        <span className="welcome-laptop welcome-laptop-back" />
        <span className="welcome-laptop welcome-laptop-front" />
      </div>
      <h1 id="welcome-heading">{message}</h1>
      <p>Build desktop apps with Electron, TypeScript, and React.</p>
      <div className="welcome-actions" role="group" aria-label="DeskMVC resources">
        <Button size="lg" variant="primary" onClick={() => window.open(links.Documentation, "_blank", "noopener,noreferrer")}>
          Documentation <span className="welcome-external" aria-hidden="true">↗</span>
        </Button>
        <Button size="lg" onClick={() => window.open(links.GitHub, "_blank", "noopener,noreferrer")}>
          <span className="welcome-github" aria-hidden="true" /> GitHub
        </Button>
      </div>
    </section>
  );
}
