import { app } from "electron";
import { registerDeskMVCLoader } from "./loader.mjs";

registerDeskMVCLoader(app.getAppPath());
await import("./desktop.ts");
