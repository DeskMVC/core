import ePub from "epubjs";
import generateEpub from "epub-gen-memory";

export const openBook = typeof ePub === "function" ? ePub : (ePub as { default: typeof ePub }).default;
export const createEpub = typeof generateEpub === "function" ? generateEpub : (generateEpub as { default: typeof generateEpub }).default;
