import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const workbench = new URL("../../../examples/ui-workbench/dist/index.html", import.meta.url).href;
const registry = JSON.parse(readFileSync(new URL("../registry.json", import.meta.url), "utf8"));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.deskMVC = {
      async dispatch(_path, _body, onData) {
        onData?.({});
        return { kind: "view", props: {} };
      },
    };
  });
  await page.goto(workbench);
  await expect(page.getByRole("heading", { level: 1, name: "Button" })).toBeVisible();
});

async function preview(page, name) {
  await page.getByRole("searchbox", { name: "Find components" }).fill(name);
  await page.getByRole("button", { name, exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
}

test("the prompt expands for wrapped and multiline text and keeps its footer usable", async ({ page }) => {
  await preview(page, "PromptInput");
  const composer = page.locator(".ui-prompt");
  const input = composer.getByRole("textbox");
  const toolbar = composer.getByRole("toolbar", { name: "Prompt actions" });
  const send = composer.getByRole("button", { name: "Send" });
  await expect(input).toHaveAttribute("rows", "2");
  const restingBorder = await composer.evaluate(element => getComputedStyle(element).borderColor);
  await input.clear();
  await input.focus();
  await expect(input).toHaveCSS("outline-style", "none");
  await expect(composer).toHaveCSS("border-color", restingBorder);
  const initialHeight = await input.evaluate(element => element.offsetHeight);
  await input.fill("A long message wraps across the available width. ".repeat(12));
  await expect.poll(() => input.evaluate(element => element.offsetHeight)).toBeGreaterThan(initialHeight);
  await input.fill("A new line\n".repeat(80));
  await expect.poll(() => input.evaluate(element => element.scrollHeight - element.clientHeight)).toBeGreaterThan(0);
  await expect(send).toBeInViewport();
  const toolbarBox = await toolbar.boundingBox();
  const sendBox = await send.boundingBox();
  expect(toolbarBox.x + toolbarBox.width).toBeLessThanOrEqual(sendBox.x);
  await input.clear();
  await expect.poll(() => input.evaluate(element => element.offsetHeight)).toBe(initialHeight);
  await toolbar.getByRole("button", { name: "Insert context" }).click();
  await expect(input).toHaveValue("Context: ");
  await send.click();
  await expect(input).toHaveValue("");
});

test("Markdown editor formats selections and switches between all three views", async ({ page }) => {
  await preview(page, "MarkdownEditor");
  const editor = page.locator(".ui-markdown-editor");
  const source = editor.getByRole("textbox", { name: "Markdown source" });
  const rendered = editor.getByRole("region", { name: "Markdown preview" });
  const formatting = editor.getByRole("toolbar", { name: "Markdown formatting" });
  const views = editor.getByRole("toolbar", { name: "Markdown view" });
  await expect(views.getByRole("button", { name: "Split" })).toHaveAttribute("aria-pressed", "true");
  await source.fill("First\nSecond");
  await source.evaluate(input => input.setSelectionRange(0, 5));
  await formatting.getByRole("button", { name: "Bold" }).click();
  await expect(source).toHaveValue("**First**\nSecond");
  await expect(rendered.locator("strong")).toHaveText("First");
  await source.evaluate(input => input.select());
  await formatting.getByRole("button", { name: "Checklist" }).click();
  await expect(source).toHaveValue("- [ ] **First**\n- [ ] Second");
  await expect(rendered.getByRole("checkbox")).toHaveCount(2);
  await views.getByRole("button", { name: "Code" }).click();
  await expect(source).toBeVisible();
  await expect(rendered).toBeHidden();
  await views.getByRole("button", { name: "Preview" }).click();
  await expect(source).toBeHidden();
  await expect(rendered).toBeVisible();
  await expect(formatting.getByRole("button", { name: "Bold" })).toBeDisabled();
  await views.getByRole("button", { name: "Split" }).click();
  await expect(source).toBeVisible();
  await expect(source).toHaveValue("- [ ] **First**\n- [ ] Second");
  await editor.evaluate(element => { element.style.width = "260px"; });
  await expect.poll(() => editor.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test("select pickers and dropdown menus open toward the available space", async ({ page }) => {
  for (const name of ["Select", "DropdownMenu"]) {
    await preview(page, name);
    const trigger = name === "Select"
      ? page.getByRole("combobox", { name, exact: true })
      : page.getByRole("button", { name, exact: true }).last();
    const firstItem = name === "Select"
      ? trigger.locator("option").first()
      : page.getByRole("menuitem", { name: "Copy link" });
    for (const edge of ["top", "bottom"]) {
      await trigger.evaluate((element, edge) => {
        element.style.setProperty("position", "fixed");
        element.style.setProperty("inset", edge === "top" ? "80px auto auto 300px" : "auto auto 45px 300px");
      }, edge);
      await trigger.click();
      const surface = name === "Select" ? trigger : page.locator(".ui-flyout:popover-open");
      if (edge === "bottom") await expect(surface).toHaveAttribute("data-open-up", "");
      else await expect(surface).not.toHaveAttribute("data-open-up", "");
      const box = await trigger.boundingBox();
      await expect.poll(async () => {
        const item = await firstItem.boundingBox();
        return item !== null && item.height > 0 && (edge === "bottom" ? item.y + item.height <= box.y : item.y >= box.y + box.height);
      }).toBe(true);
      await page.keyboard.press("Escape");
    }
  }
});

test("icons accept runtime Lucide names and keep legacy aliases", async ({ page }) => {
  await preview(page, "DynamicIcon");
  const name = page.getByRole("textbox", { name: "Icon name" });
  await expect(page.locator("svg.lucide-rocket")).toBeVisible();
  await name.fill("calendar-days");
  await expect(page.locator("svg.lucide-calendar-days")).toBeVisible();
  await name.fill("file");
  await expect(page.locator("svg.lucide-file")).toBeVisible();
  await name.fill("not-an-icon");
  await expect(page.locator("svg.lucide-circle-question-mark")).toBeVisible();

  await preview(page, "Icon");
  await name.fill("file");
  await expect(page.locator("svg.lucide-file-text")).toBeVisible();
  await name.fill("cloud-download");
  await expect(page.locator("svg.lucide-cloud-download")).toBeVisible();
});

test("all registered components can open their preview without runtime errors", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const { name } of registry.components) {
    await preview(page, name);
    await expect(page.getByRole("heading", { name: "Preview", exact: true })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("controls, menus, keyboard navigation, and modal focus respond to interaction", async ({ page }) => {
  const button = page.getByRole("button", { name: "Button", exact: true }).last();
  await page.getByRole("checkbox", { name: "Loading" }).check();
  await expect(button).toBeDisabled();
  await page.getByRole("checkbox", { name: "Loading" }).uncheck();
  await expect(button).toBeEnabled();
  await page.getByRole("checkbox", { name: "Disabled" }).check();
  await expect(button).toBeDisabled();
  await page.getByRole("checkbox", { name: "Disabled" }).uncheck();
  const controls = page.getByRole("tab", { name: "Controls" });
  await controls.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Properties" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tabpanel")).toContainText("UI.Button");

  await preview(page, "DropdownMenu");
  await page.getByRole("button", { name: "DropdownMenu", exact: true }).last().click();
  await expect(page.getByRole("menuitem", { name: "Copy link" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Rename selected")).toBeVisible();

  await preview(page, "Dialog");
  const trigger = page.getByRole("button", { name: "Open dialog" });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Dialog" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Dialog" })).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.keyboard.press("Control+k");
  const query = page.getByRole("searchbox", { name: "Search commands" });
  await query.fill("MarkdownEditor");
  await query.press("Enter");
  await expect(page.getByRole("heading", { name: "MarkdownEditor", level: 1 })).toBeVisible();
});

test("resizable shell regions retain layout across reloads", async ({ page }) => {
  const sash = page.getByRole("separator", { name: "Resize primary sidebar" });
  await sash.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(sash).toHaveAttribute("aria-valuenow", "32");
  await page.reload();
  await expect(sash).toHaveAttribute("aria-valuenow", "32");
  await page.getByRole("button", { name: "Hide primary sidebar" }).click();
  await expect(sash).toHaveCount(0);
  await page.getByRole("button", { name: "Show primary sidebar" }).click();
  await expect(sash).toHaveAttribute("aria-valuenow", "32");
});

test("example layouts demonstrate data, chat, settings, file editing, and analytics", async ({ page }) => {
  await page.getByRole("button", { name: "Application layouts" }).click();
  await page.getByRole("searchbox", { name: "Filter projects" }).fill("plugin");
  await expect(page.getByRole("cell", { name: "Desktop app" })).toHaveCount(0);
  await expect(page.getByRole("cell", { name: "Plugin SDK" })).toBeVisible();
  await page.getByRole("tab", { name: "AI workspace" }).click();
  await page.getByRole("textbox", { name: "Prompt" }).fill("Hello");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Received a 5-character prompt.")).toBeVisible();
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByLabel("Workspace name").fill("New name");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved for this preview")).toBeVisible();
  await page.getByRole("tab", { name: "File manager" }).click();
  await page.getByRole("button", { name: "config.json" }).click();
  await expect(page.getByRole("textbox", { name: "Code editor" })).toHaveValue(/local-workspace/);
  await page.getByRole("tab", { name: "Analytics" }).click();
  await page.getByRole("radio", { name: "Month" }).check();
  await expect(page.getByText("326")).toBeVisible();
});

test("compact views contain long controls without overflowing the window", async ({ page }) => {
  await page.setViewportSize({ width: 520, height: 600 });
  await page.getByRole("button", { name: "Hide primary sidebar" }).click();
  await page.getByRole("textbox", { name: "Label or content" }).fill("A deliberately long action label ".repeat(8));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(520);
});

for (const viewport of [{ width: 1180, height: 740 }, { width: 760, height: 620 }]) {
  test.describe(`Visual regression at ${viewport.width}px`, () => {
    test.use({ viewport });
    test("component states and long labels", async ({ page }) => {
      await page.getByRole("textbox", { name: "Label or content" }).fill("Save the workspace and all changes");
      await page.getByRole("checkbox", { name: "Loading" }).check();
      await expect(page).toHaveScreenshot(`component-loading-${viewport.width}.png`);
    });
    test("all five application layouts", async ({ page }) => {
      await page.getByRole("button", { name: "Application layouts" }).click();
      for (const name of ["Data management", "AI workspace", "Settings", "File manager", "Analytics"]) {
        const tab = page.getByRole("tab", { name, exact: true });
        await tab.click();
        await expect(tab).toHaveAttribute("aria-selected", "true");
        await expect(page).toHaveScreenshot(`${name.toLowerCase().replaceAll(" ", "-")}-${viewport.width}.png`);
      }
    });
  });
}
