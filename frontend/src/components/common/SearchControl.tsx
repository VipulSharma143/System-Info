import { Search } from 'lucide-react';

interface SearchControlProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function SearchControl({ value, onChange, placeholder }: SearchControlProps) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-8 w-full min-w-[200px] rounded-[var(--r-md)] border border-line bg-surface-2 pl-8.5 pr-3 text-[12.5px] text-ink placeholder:text-faint transition-colors focus:border-[var(--accent)] focus:outline-none"
      />
    </div>
  );
}
