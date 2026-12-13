export function parseRoute(route: string) {
  const [path, query] = route.split(/\?(.*)/s, 2);
  const segments = path.split("/").filter(Boolean);
  if (segments.length > 2) return;
  const [controller = "index", action = "index"] = segments;
  return { controller, action, query };
}
