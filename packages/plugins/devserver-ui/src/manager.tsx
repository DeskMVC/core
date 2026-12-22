import { useEffect, useId, useRef, useState } from "react";
import { Button, Dialog } from "@deskmvc/ui";
import { devServerPresets, type PortMode, type ServerConfig } from "@deskmvc/devserver/config";
import type { ServersState } from "@deskmvc/devserver";
import type { Terminal } from "@deskmvc/terminal/renderer";

type Draft = Omit<ServerConfig, "id" | "args" | "port" | "portMode"> & { id?: string; args: string; preset: string; port: number; portMode: PortMode };
type ServerDraft = Omit<ServerConfig, "id"> & { id?: string };

export type ServerManagerProps = {
  servers: ServersState;
  defaultDirectory?: string;
  defaultPort?: number;
  showTitle?: boolean;
  onSave: (server: ServerDraft) => Promise<unknown>;
  onControl: (id: string, action: "start" | "stop" | "restart") => Promise<unknown>;
  onOpen: (id: string, path: string) => Promise<unknown>;
};

export function ServerManager({ servers, defaultDirectory = ".", defaultPort, showTitle = true, onSave, onControl, onOpen }: ServerManagerProps) {
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const formId = useId();

  function freePort(port: number) {
    while (servers.some(server => server.id !== draft?.id && server.portMode !== "auto" && server.port === port)) port++;
    return port;
  }

  function newServer() {
    const preset = devServerPresets[0];
    setError("");
    setDraft({ name: "", directory: defaultDirectory, command: preset.command, args: preset.args.join("\n"), port: freePort(defaultPort ?? preset.port), portMode: "auto", preset: preset.id });
  }

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try { await work(); return true; }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not update server."); return false; }
    finally { setBusy(false); }
  }

  return <section className="deskmvc-servers" aria-label="Development servers">
    <header className="deskmvc-server-heading">{showTitle && <h1>Servers</h1>}<Button variant="primary" disabled={busy} onClick={newServer}>+ New server</Button></header>
    <div className="deskmvc-server-list">
      {error && !draft && <p className="deskmvc-server-error" role="alert">{error}</p>}
      {!servers.length && <p>No servers configured.</p>}
      {servers.map(server => {
        const active = ["Starting", "Running", "Stopping"].includes(server.status);
        return <article className="deskmvc-server-card" key={server.id}>
          <div className="deskmvc-server-heading">
            <div><h2>{server.name}</h2><small className="deskmvc-server-status" data-status={server.status}>● {server.status}</small></div>
            <div className="deskmvc-server-actions">
              <Button disabled={busy || active} onClick={() => void run(() => onControl(server.id, "start"))}>Start</Button>
              <Button disabled={busy || !active || server.status === "Stopping"} onClick={() => void run(() => onControl(server.id, "stop"))}>Stop</Button>
              <Button disabled={busy || server.status === "Stopping"} onClick={() => void run(() => onControl(server.id, "restart"))}>Restart</Button>
              <Button disabled={busy || active} onClick={() => { setError(""); setDraft({
                id: server.id, name: server.name, directory: server.directory, command: server.command,
                args: server.args.join("\n"), port: server.port || defaultPort || 5173, portMode: server.portMode ?? "fixed", preset: "custom",
              }); }}>Edit</Button>
            </div>
          </div>
          {server.url ? <a href={server.url} onClick={event => { event.preventDefault(); void run(() => onOpen(server.id, "/")); }}>{server.url} ↗</a>
            : <small>Automatic port · assigned on start</small>}
          <small className="deskmvc-server-command">{server.directory} · {server.command} {server.args.join(" ")}</small>
          <ServerLogs name={server.name} output={server.output} />
        </article>;
      })}
    </div>
    <Dialog title={draft?.id ? "Edit server" : "New server"} open={!!draft} onOpenChange={open => { if (!open && !busy) setDraft(undefined); }}
      footer={<><Button disabled={busy} onClick={() => setDraft(undefined)}>Cancel</Button>
        <button className="ui-button" data-variant="primary" type="submit" form={formId} disabled={busy}>Save</button></>}>
      {draft && <form id={formId} className="deskmvc-server-form" onSubmit={async event => {
        event.preventDefault();
        const { preset: _preset, args, ...config } = draft;
        if (await run(() => onSave({ ...config, args: args.split("\n").map(arg => arg.trim()).filter(Boolean) }))) setDraft(undefined);
      }}>
        <label>Server type<select value={draft.preset} onChange={event => {
          const preset = devServerPresets.find(item => item.id === event.target.value);
          if (preset) setDraft({ ...draft, preset: preset.id, command: preset.command, args: preset.args.join("\n"), port: freePort(preset.port) });
        }}>{devServerPresets.map(preset => <option key={preset.id} value={preset.id}>{preset.name}</option>)}</select></label>
        <label>Name<input required value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label>Project-relative directory<input required value={draft.directory} onChange={event => setDraft({ ...draft, directory: event.target.value })} /></label>
        <label>Port assignment<select value={draft.portMode} onChange={event => setDraft({ ...draft, portMode: event.target.value as PortMode })}>
          <option value="auto">Automatic</option>
          <option value="fixed">Fixed</option>
        </select></label>
        {draft.portMode === "auto" && <small>Use PORT or {"{port}"} in commands that need a port argument.</small>}
        {draft.portMode === "fixed" && <label>Port<input type="number" required min={1024} max={65535} value={draft.port} onChange={event => setDraft({ ...draft, port: Number(event.target.value) })} /></label>}
        <label>Command<input required value={draft.command} onChange={event => setDraft({ ...draft, command: event.target.value })} /></label>
        <label>Arguments (one per line)<textarea rows={3} value={draft.args} onChange={event => setDraft({ ...draft, args: event.target.value })} /></label>
        {error && <p className="deskmvc-server-error" role="alert">{error}</p>}
      </form>}
    </Dialog>
  </section>;
}

function ServerLogs({ name, output }: { name: string; output: string }) {
  const [open, setOpen] = useState(false);
  return <details onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Logs</summary>
    {open && <LogTerminal name={name} output={output} />}
  </details>;
}

function LogTerminal({ name, output }: { name: string; output: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [terminal, setTerminal] = useState<Terminal>();
  const [error, setError] = useState(false);
  const previous = useRef("");

  useEffect(() => {
    let active = true;
    let instance: Terminal | undefined;
    let observer: ResizeObserver | undefined;
    void import("@deskmvc/terminal/renderer").then(({ Terminal, FitAddon }) => {
      if (!active || !host.current) return;
      instance = new Terminal({
        disableStdin: true,
        convertEol: true,
        cursorInactiveStyle: "none",
        screenReaderMode: true,
        fontSize: 12,
        theme: { background: "#131520", foreground: "#ebedf6" },
      });
      const fit = new FitAddon();
      instance.loadAddon(fit);
      instance.open(host.current);
      fit.fit();
      observer = new ResizeObserver(() => fit.fit());
      observer.observe(host.current);
      setTerminal(instance);
    }).catch(() => {
      if (active) {
        observer?.disconnect();
        instance?.dispose();
        instance = undefined;
        setError(true);
      }
    });
    return () => {
      active = false;
      observer?.disconnect();
      instance?.dispose();
    };
  }, []);

  useEffect(() => {
    if (!terminal) return;
    const text = output || "No output yet.";
    if (text.startsWith(previous.current)) {
      const added = text.slice(previous.current.length);
      if (added) terminal.write(added);
    } else {
      terminal.write(`\x1bc${text}`);
    }
    previous.current = text;
  }, [terminal, output]);

  if (error) return <>
    <p className="deskmvc-server-error" role="alert">Could not initialize the terminal.</p>
    <pre role="log" aria-label={`${name} logs`}>{output || "No output yet."}</pre>
  </>;
  return <div className="deskmvc-server-terminal" ref={host} role="region" aria-label={`${name} logs`} />;
}
