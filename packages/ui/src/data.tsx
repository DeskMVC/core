import { useId, useState, type ReactNode } from "react";
import { Button } from "./controls";
import { Heading, Icon, type IconName } from "./content";
import { ProgressBar } from "./feedback";

type Children = { children?: ReactNode };
export type TableColumn<T> = { id: string; label: string; cell: (row: T) => ReactNode; sortValue?: (row: T) => string | number };
type TableProps<T> = { columns: readonly TableColumn<T>[]; rows: readonly T[]; rowKey: (row: T) => string; label?: string };
/** Presents tabular data with semantic headers. */
export function Table<T>({ columns, rows, rowKey, label = "Table" }: TableProps<T>) {
  return <div className="ui-table-scroll"><table className="ui-table" aria-label={label}>
    <thead><tr>{columns.map(column => <th key={column.id} scope="col">{column.label}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={rowKey(row)}>{columns.map(column => <td key={column.id}>{column.cell(row)}</td>)}</tr>)}</tbody>
  </table>{rows.length === 0 && <p className="ui-data-empty">No rows.</p>}</div>;
}
/** A sortable, paginated data table with optional single-row selection. */
export function DataGrid<T>({ columns, rows, rowKey, label = "Data grid", pageSize = 15, selected, onSelect }:
  TableProps<T> & { pageSize?: number; selected?: string; onSelect?: (row: T) => void }) {
  const selectionId = useId();
  const [sort, setSort] = useState<{ id: string; direction: 1 | -1 }>();
  const [page, setPage] = useState(1);
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 15;
  const column = columns.find(item => item.id === sort?.id);
  const value = column?.sortValue;
  const sorted = value && sort ? [...rows].sort((a, b) => {
    const first = value(a), second = value(b);
    return sort.direction * (typeof first === "number" && typeof second === "number"
      ? first - second : String(first).localeCompare(String(second)));
  }) : rows;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  return <div className="ui-data-grid">
    <div className="ui-table-scroll"><table className="ui-table" aria-label={label}>
      <thead><tr>{onSelect && <th scope="col">Select</th>}{columns.map(item => <th key={item.id} scope="col"
        aria-sort={sort?.id === item.id ? sort.direction === 1 ? "ascending" : "descending" : undefined}>
        {item.sortValue ? <Button size="sm" variant="quiet" onClick={() => {
          setPage(1);
          setSort({ id: item.id, direction: sort?.id === item.id && sort.direction === 1 ? -1 : 1 });
        }}>{item.label}{sort?.id === item.id && (sort.direction === 1 ? " ↑" : " ↓")}</Button> : item.label}</th>)}</tr></thead>
      <tbody>{sorted.slice((current - 1) * size, current * size).map(row => <tr key={rowKey(row)}
        data-selected={selected === rowKey(row)}>
        {onSelect && <td><input type="radio" name={selectionId} aria-label={`Select ${rowKey(row)}`}
          checked={selected === rowKey(row)} onChange={() => onSelect(row)} /></td>}
        {columns.map(item => <td key={item.id}>{item.cell(row)}</td>)}</tr>)}</tbody>
    </table>{rows.length === 0 && <p className="ui-data-empty">No rows.</p>}</div>
    {pages > 1 && <Pagination page={current} pages={pages} onChange={setPage} />}
  </div>;
}
/** A semantic list with optional numbering. */
export function List({ children, ordered = false }: Children & { ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return <Tag className="ui-list">{children}</Tag>;
}
/** A list row with optional secondary content. */
export function ListItem({ children, end }: Children & { end?: ReactNode }) {
  return <li className="ui-list-item"><div>{children}</div>{end}</li>;
}
/** Presents labeled values as a definition list. */
export function DescriptionList({ items }: { items: readonly { term: string; value: ReactNode }[] }) {
  return <dl className="ui-description-list">{items.map((item, index) => <div key={index}>
    <dt>{item.term}</dt><dd>{item.value}</dd>
  </div>)}</dl>;
}
/** A bordered surface for related content. */
export function Card({ children, title, actions }: Children & { title?: string; actions?: ReactNode }) {
  return <section className="ui-card">{(title || actions) && <header>{title && <Heading level={3}>{title}</Heading>}{actions}</header>}
    {children}</section>;
}
/** A labeled numeric or textual metric. */
export function Stat({ label, value, description }: { label: string; value: ReactNode; description?: string }) {
  return <dl className="ui-stat"><dt>{label}</dt><dd>{value}</dd>{description && <dd>{description}</dd>}</dl>;
}
/** A progress bar with an optional numeric caption. */
export function Progress({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  return <div className="ui-progress-group"><span>{label}</span><span>{value} / {max}</span>
    <ProgressBar value={value} max={max} label={label} /></div>;
}
/** An ordered list of dated events. */
export function Timeline({ items }: { items: readonly { title: string; time: string; description?: string }[] }) {
  return <ol className="ui-timeline">{items.map((item, index) => <li key={index}>
    <strong>{item.title}</strong><time>{item.time}</time>{item.description && <p>{item.description}</p>}</li>)}</ol>;
}
/** Previous and next navigation for a bounded page count. */
export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  return <nav className="ui-pagination" aria-label="Pagination">
    <Button size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
    <span aria-live="polite">{page} of {pages}</span>
    <Button size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Button>
  </nav>;
}
/** Explains an empty view and offers an optional recovery action. */
export function EmptyState({ title, description, icon, action }: {
  title: string; description?: string; icon?: IconName; action?: ReactNode;
}) {
  return <section className="ui-empty">{icon && <Icon name={icon} size="lg" />}
    <Heading level={3}>{title}</Heading>{description && <p>{description}</p>}{action}</section>;
}
