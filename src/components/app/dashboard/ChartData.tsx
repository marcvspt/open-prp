import { useState } from "react";

interface Props {
  title: string;
  label: string;
  columns: string[];
  getRows: () => string[][];
}

export default function ChartData({ title, label, columns, getRows }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer py-3 text-sm font-medium text-primary-text">
        {label}<span className="sr-only"> · {title}</span>
      </summary>
      {open && (
        <div role="region" aria-label={title} tabIndex={0} className="max-h-80 overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead className="sticky top-0 bg-surface">
              <tr>{columns.map((column, index) => (
                <th key={index} scope="col" className="p-2 text-end first:text-start">{column}</th>
              ))}</tr>
            </thead>
            <tbody>
              {getRows().map(([name, ...values], index) => (
                <tr key={index} className="border-t border-border">
                  <th scope="row" className="p-2 text-start font-medium wrap-anywhere">{name}</th>
                  {values.map((value, i) => <td key={i} className="p-2 text-end whitespace-nowrap">{value}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
