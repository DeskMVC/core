import { navigate, requestJson } from "@deskmvc/mvc";
import {
  ActivityBar, ApplicationShell, Breadcrumbs, Button, CommandButton, CommandPalette, Container,
  DescriptionList, IconButton, Inspector, LogViewer, MenuBar, NavigationItem, NavigationList,
  Panel, PanelHeader, Sidebar, StatusBar, Tabs, Theme, TitleBar, Toolbar,
  type IconName, type LogEntry,
} from "@deskmvc/ui";
import { useEffect, useState, type ReactNode } from "react";
import type { Settings } from "./models/settings.ts";

const sections: { label: string; path: string; icon: IconName; purpose: string }[] = [
  { label: "Dashboard", path: "/", icon: "grid", purpose: "Review workspace totals" },
  { label: "Members", path: "/members", icon: "folder", purpose: "Browse member access" },
  { label: "Activity", path: "/activity", icon: "terminal", purpose: "Review workspace events" },
];

export default function Layout({ children }: { children: ReactNode }) {
  const [section, setSection] = useState(sections[0]);
  const [commands, setCommands] = useState(false);
  const [settings, setSettings] = useState<Settings>();
  const [settingsUnavailable, setSettingsUnavailable] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([{ id: "start", message: "Admin workspace opened", level: "info" }]);
  const workspace = settings?.workspaceName ?? "Administration";

  useEffect(() => {
    let active = true;
    void requestJson<{ settings: Settings }>("/settings/current")
      .then(({ settings }) => { if (active) setSettings(settings); })
      .catch(() => { if (active) setSettingsUnavailable(true); });
    return () => { active = false; };
  }, []);

  function record(message: string) {
    const entry: LogEntry = { id: crypto.randomUUID(), level: "info", message };
    setLog(current => [...current.slice(-49), entry]);
  }

  function open(next: typeof section) {
    setSection(next);
    record(`Opened ${next.label}`);
    navigate(next.path);
  }

  function refresh() {
    record(`Refreshed ${section.label}`);
    navigate(section.path);
  }

  const destinations = sections.map(item => ({
    id: item.path, label: item.label, icon: item.icon, onSelect: () => open(item),
  }));
  const settingsAction = { id: "settings", label: "Settings", icon: "settings" as const, onSelect: () => navigate("/settings") };
  const refreshAction = { id: "refresh", label: "Refresh current page", icon: "refresh" as const, onSelect: refresh };

  return (
    <Theme>
      <ApplicationShell
        layoutKey="layouts-admin-shell"
        titleBar={<TitleBar title={workspace}><CommandButton onClick={() => setCommands(true)} /></TitleBar>}
        menuBar={<MenuBar menus={[
          { label: "Go", items: [...destinations, settingsAction] },
          { label: "View", items: [refreshAction] },
        ]} />}
        activityBar={
          <ActivityBar>
            {sections.map(item => (
              <IconButton key={item.path} icon={item.icon} label={`Open ${item.label}`}
                selected={section.path === item.path} onClick={() => open(item)} />
            ))}
            <IconButton icon="settings" label="Open settings" onClick={settingsAction.onSelect} />
          </ActivityBar>
        }
        primarySidebar={
          <Sidebar title="Workspace">
            <NavigationList label="Admin sections">
              {sections.map(item => (
                <NavigationItem key={item.path} icon={item.icon} selected={section.path === item.path} onClick={() => open(item)}>
                  {item.label}
                </NavigationItem>
              ))}
              <NavigationItem icon="settings" onClick={settingsAction.onSelect}>Settings</NavigationItem>
            </NavigationList>
          </Sidebar>
        }
        secondarySidebar={
          <Inspector title="Page details">
            <DescriptionList items={[
              { term: "Section", value: section.label },
              { term: "Purpose", value: section.purpose },
            ]} />
          </Inspector>
        }
        tabBar={<Tabs label="Admin pages" items={sections.map(item => ({ id: item.path, label: item.label }))}
          value={section.path} onChange={path => {
            const next = sections.find(item => item.path === path);
            if (next) open(next);
          }} />}
        breadcrumbs={<Breadcrumbs items={[{ label: workspace, onClick: () => open(sections[0]) }, { label: section.label }]} />}
        toolbar={<Toolbar>
          <IconButton icon="refresh" label="Refresh current page" onClick={refresh} />
          <Button size="sm" variant="quiet" onClick={settingsAction.onSelect}>Workspace settings</Button>
        </Toolbar>}
        bottomPanel={(settings?.showActivityPanel ?? true) ? (
          <Panel header={<PanelHeader title="Session log" />}><LogViewer entries={log} /></Panel>
        ) : undefined}
        statusBar={<StatusBar>{settingsUnavailable ? "Could not load workspace settings" : "Sample admin data"}</StatusBar>}
      >
        <Container width="full">{children}</Container>
      </ApplicationShell>
      <CommandPalette items={[...destinations, settingsAction, refreshAction]} open={commands} onOpenChange={setCommands} />
    </Theme>
  );
}
