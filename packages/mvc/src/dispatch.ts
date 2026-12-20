import { parseRoute } from "./route.ts";

export type Request = {
  readonly params: Readonly<Record<string, string | undefined>>;
  readonly body: unknown;
};

export type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

export type ActionResult =
  | { kind: "view"; props: object }
  | { kind: "json"; data: Json };

export type Response = {
  send(props: object): void;
  json(data: Json): void;
};

export type Controller = new () => object;

export async function dispatch(
  controllers: Record<string, Controller>,
  route: string,
  body: unknown,
  send: (result: ActionResult) => void,
) {
  const target = parseRoute(route, name => Object.hasOwn(controllers, name));
  if (!target || !Object.hasOwn(controllers, target.controller)) return false;

  const ControllerClass = controllers[target.controller];
  const method = Object.getOwnPropertyDescriptor(
    ControllerClass.prototype,
    `${target.action}Action`,
  )?.value;
  if (typeof method !== "function") return false;

  const params = Object.assign(Object.create(null), Object.fromEntries(new URLSearchParams(target.query)));
  let responseKind: ActionResult["kind"] | undefined;
  const res: Response = {
    send(props) {
      if (responseKind === "json") throw new Error("The action already sent a JSON response.");
      responseKind = "view";
      send({ kind: "view", props });
    },
    json(data) {
      if (responseKind) throw new Error("JSON must be the only response from an action.");
      responseKind = "json";
      send({ kind: "json", data: JSON.parse(JSON.stringify(data)) });
    },
  };
  await method.call(new ControllerClass(), { params: Object.freeze(params), body }, res);
  return true;
}
