import type { MenuItemConstructorOptions } from "electron";

export type WindowConfig = {
  title?: string;
  icon?: string;
  width?: number;
  height?: number;
  minWidth?: number;
  minHeight?: number;
  themeSource?: "system" | "dark" | "light";
  quitOnClose?: boolean;
  confirmUnsavedChanges?: boolean;
  externalLinks?: string[];
};

export type DesktopConfig = {
  window?: WindowConfig;
  settings?: Record<string, unknown>;
  menu?: MenuItemConstructorOptions[];
  commands?: readonly string[];
  about?: Parameters<typeof import("electron").app.setAboutPanelOptions>[0];
  lifecycle?: {
    ready?: () => void | Promise<void>;
    suspend?: () => void;
    resume?: () => void;
    beforeQuit?: () => void | Promise<void>;
  };
};
