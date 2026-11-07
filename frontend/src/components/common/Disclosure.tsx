import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface DisclosureProps {
  title: string;
  /** Short hint on the right of the header (a current reading or a count). */
  summary?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

/**
 * Expandable detail inside a panel. The body is not rendered until the first time it is opened, so heavy
 * detail (tables, extra charts) costs nothing until someone asks for it; afterwards it stays mounted.
 */
export default function Disclosure({ title, summary, defaultOpen = false, children }: DisclosureProps) {
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [seen, setSeen] = useState(defaultOpen);
  const toggle = () => {
    setSeen(true);
    setOpen((o) => !o);
  };

  return (
    <div className="border-t border-line">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={id}
        className="flex w-full items-center gap-3 py-3 text-left text-[12px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
        <span className="flex-1">{title}</span>
        {summary && <span className="num text-faint">{summary}</span>}
      </button>
      <div id={id} className="reveal" data-open={open}>
        <div>{seen && <div className="pb-3">{children}</div>}</div>
      </div>
    </div>
  );
}
