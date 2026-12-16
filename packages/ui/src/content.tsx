import { lexer, type Tokens } from "marked";
import type { CSSProperties, ReactNode } from "react";
import type { Size } from "./layout";

type Tone = "neutral" | "muted" | "accent" | "success" | "warning" | "danger";
type Content = { children?: ReactNode };

/** Sets the dark theme and optional accent for an application subtree. */
export function Theme({ children, accent }: Content & { accent?: string }) {
  return <div className="ui-theme" style={accent ? { "--ui-accent": accent } as CSSProperties : undefined}>{children}</div>;
}
/** Standard body or supporting text. */
export function Text({ children, as: Tag = "p", size = "md", tone = "neutral" }:
  Content & { as?: "p" | "span" | "div"; size?: Size; tone?: Tone }) {
  return <Tag className="ui-text" data-size={size} data-tone={tone}>{children}</Tag>;
}
/** A semantic heading with the framework's text hierarchy. */
export function Heading({ children, level = 2 }: Content & { level?: 1 | 2 | 3 | 4 | 5 | 6 }) {
  const Tag = `h${level}` as const;
  return <Tag className="ui-heading">{children}</Tag>;
}
/** A visible form label associated with a control. */
export function Label({ children, htmlFor }: Content & { htmlFor?: string }) {
  return <label className="ui-label" htmlFor={htmlFor}>{children}</label>;
}
/** A short description beneath a label or group heading. */
export function Description(props: Content) { return <Text {...props} size="sm" tone="muted" />; }
/** Inline or block monospace text. */
export function Code({ children, block = false }: Content & { block?: boolean }) {
  return block ? <pre className="ui-code"><code>{children}</code></pre> : <code className="ui-code">{children}</code>;
}

function safeHref(href: string) { return /^(?:https?:\/\/|mailto:|#|\/(?!\/))/i.test(href) ? href : undefined; }
/** A link with consistent color and keyboard focus. */
export function Link({ href, children }: Content & { href: string }) {
  return <a className="ui-link" href={safeHref(href)}>{children}</a>;
}

function renderMarkdown(tokens: Tokens.Generic[], links: boolean): ReactNode {
  return tokens.map((token, index) => {
    const children = token.tokens ? renderMarkdown(token.tokens, links) : token.text;
    switch (token.type) {
      case "space": return null;
      case "text": case "escape": return children;
      case "heading": return <Heading key={index} level={token.depth}>{children}</Heading>;
      case "paragraph": return <p key={index}>{children}</p>;
      case "strong": return <strong key={index}>{children}</strong>;
      case "em": return <em key={index}>{children}</em>;
      case "del": return <del key={index}>{children}</del>;
      case "br": return <br key={index} />;
      case "hr": return <hr key={index} />;
      case "codespan": return <Code key={index}>{token.text}</Code>;
      case "code": return <Code key={index} block>{token.text}</Code>;
      case "link": return links
        ? <Link key={index} href={token.href}>{children}</Link>
        : <span key={index}>{children}{token.href !== token.text && token.href ? ` (${token.href})` : null}</span>;
      case "blockquote": return <blockquote key={index}>{children}</blockquote>;
      case "list": {
        const Tag = token.ordered ? "ol" : "ul";
        return <Tag key={index} start={token.ordered ? token.start : undefined}>
          {token.items.map((item: Tokens.ListItem, i: number) => <li key={i}>{renderMarkdown(item.tokens, links)}</li>)}
        </Tag>;
      }
      case "table": {
        const cells = (row: Tokens.TableCell[], head = false) => row.map((cell, i) => {
          const Tag = head ? "th" : "td";
          return <Tag key={i}>{renderMarkdown(cell.tokens, links)}</Tag>;
        });
        return <div key={index} className="ui-table-scroll"><table><thead><tr>{cells(token.header, true)}</tr></thead>
          <tbody>{token.rows.map((row: Tokens.TableCell[], i: number) => <tr key={i}>{cells(row)}</tr>)}</tbody></table></div>;
      }
      default: return <span key={index}>{children}</span>;
    }
  });
}

/** Renders Markdown with React elements and inert raw HTML. */
export function Markdown({ source, links = true }: { source: string; links?: boolean }) {
  return <div className="ui-markdown">{renderMarkdown(lexer(source), links)}</div>;
}

const icons = {
  add: "+", close: "×", search: "⌕", menu: "☰", more: "⋯", "more-vertical": "⋮", file: "▤", folder: "▸",
  chevron: "›", back: "‹", check: "✓", settings: "⚙", code: "‹/›", terminal: "›_",
  chat: "☏", panel: "▣", grid: "▦", info: "ⓘ", warning: "△", trash: "⌫",
  upload: "↑", download: "↓", refresh: "↻", send: "➤", chart: "▥",
} as const;
export type IconName = keyof typeof icons;

/** Renders a built-in symbol at the requested size. */
export function Icon({ name, size = "md", label }: { name: IconName; size?: Size; label?: string }) {
  return <span className="ui-icon" data-size={size} role={label ? "img" : undefined} aria-label={label}
    aria-hidden={label ? undefined : true}>{icons[name]}</span>;
}
/** A compact status or category marker. */
export function Badge({ children, tone = "neutral" }: Content & { tone?: Tone }) {
  return <span className="ui-badge" data-tone={tone}>{children}</span>;
}
/** An avatar with initials as a fallback when an image is unavailable. */
export function Avatar({ name, src, size = "md" }: { name: string; src?: string; size?: Size }) {
  return <span className="ui-avatar" data-size={size} role="img" aria-label={name}>
    {src ? <img src={src} alt="" onError={event => { event.currentTarget.hidden = true; }} /> : null}
    {name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}
  </span>;
}
