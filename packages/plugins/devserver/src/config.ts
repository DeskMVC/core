export type PortMode = "auto" | "fixed";

export type ServerConfig = {
  id: string;
  name: string;
  directory: string;
  command: string;
  args: string[];
  port?: number;
  portMode?: PortMode;
};

export type TestLink = { serverId: string; path: string };

export function validateServerPath(path: string) {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || /[\u0000-\u001f\u007f]/.test(path)) {
    throw new Error("Expected a server-relative URL.");
  }
  const base = new URL("http://127.0.0.1/");
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new Error("Expected a URL on the selected server.");
}

export function serverUrl(server: { port: number }, path = "/") {
  validateServerPath(path);
  if (!Number.isInteger(server.port) || server.port < 1 || server.port > 65535) throw new Error("Start the server to assign a valid port.");
  const base = new URL(`http://127.0.0.1:${server.port}/`);
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new Error("Expected a URL on the selected server.");
  return url.href;
}

export type DevServerPreset = {
  id: string;
  name: string;
  command: string;
  args: string[];
  port: number;
};

export const devServerPresets: readonly DevServerPreset[] = [
  { id: "vite", name: "Vite / React / Vue / SvelteKit", command: "vite", args: ["--host", "{host}", "--strictPort", "--port", "{port}"], port: 5173 },
  { id: "angular", name: "Angular", command: "ng", args: ["serve", "--host", "{host}", "--port", "{port}"], port: 4200 },
  { id: "next", name: "Next.js", command: "next", args: ["dev", "--hostname", "{host}", "--port", "{port}"], port: 3000 },
  { id: "nuxt", name: "Nuxt", command: "nuxt", args: ["dev", "--host", "{host}", "--port", "{port}"], port: 3000 },
  { id: "astro", name: "Astro", command: "astro", args: ["dev", "--host", "{host}", "--port", "{port}"], port: 4321 },
  { id: "npm", name: "npm run dev", command: "npm", args: ["run", "dev"], port: 3000 },
  { id: "pnpm", name: "pnpm dev", command: "pnpm", args: ["run", "dev"], port: 3000 },
  { id: "node", name: "Node.js", command: "node", args: ["--watch", "server.js"], port: 3000 },
  { id: "django", name: "Django", command: "python", args: ["manage.py", "runserver", "{host}:{port}"], port: 8000 },
  { id: "flask", name: "Flask", command: "flask", args: ["run", "--debug", "--host", "{host}", "--port", "{port}"], port: 5000 },
  { id: "fastapi", name: "FastAPI / Uvicorn", command: "uvicorn", args: ["main:app", "--reload", "--host", "{host}", "--port", "{port}"], port: 8000 },
  { id: "rails", name: "Ruby on Rails", command: "bin/rails", args: ["server", "-b", "{host}", "-p", "{port}"], port: 3000 },
  { id: "laravel", name: "Laravel", command: "php", args: ["artisan", "serve", "--host={host}", "--port={port}"], port: 8000 },
  { id: "php", name: "PHP", command: "php", args: ["-S", "{host}:{port}"], port: 8000 },
  { id: "dotnet", name: "ASP.NET Core", command: "dotnet", args: ["watch", "run", "--urls", "http://{host}:{port}"], port: 5000 },
  { id: "go", name: "Go", command: "go", args: ["run", "."], port: 8080 },
  { id: "spring", name: "Spring Boot (Maven)", command: "mvn", args: ["spring-boot:run", "-Dspring-boot.run.arguments=--server.address={host} --server.port={port}"], port: 8080 },
  { id: "static", name: "Python static files", command: "python", args: ["-m", "http.server", "{port}", "--bind", "{host}"], port: 8000 },
  { id: "custom", name: "Custom command", command: "", args: [], port: 3000 },
];
