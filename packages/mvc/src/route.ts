export function parseRoute(route: string, hasController?: (name: string) => boolean) {
  const [path, query] = route.split(/\?(.*)/s, 2);
  const segments = path.split("/").filter(Boolean);
  const controllerPath = segments.join("/");
  if (controllerPath && hasController?.(controllerPath)) {
    return { controller: controllerPath, action: "index", query };
  }
  const parent = segments.slice(0, -1).join("/");
  if (parent && hasController?.(parent)) {
    return { controller: parent, action: segments.at(-1)!, query };
  }
  if (segments.length > 2) return;
  const [controller = "index", action = "index"] = segments;
  return { controller, action, query };
}

export function controllerRelativeFile(file: string) {
  const root = "/app/controllers/";
  const index = file.lastIndexOf(root);
  return index < 0 ? file.split("/").slice(-2).join("/") : file.slice(index + root.length);
}

export function controllerDirectory(file: string) {
  const relative = controllerRelativeFile(file);
  const slash = relative.lastIndexOf("/");
  return slash < 0 ? "" : relative.slice(0, slash);
}
