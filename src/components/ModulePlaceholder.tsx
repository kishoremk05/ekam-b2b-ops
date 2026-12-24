import React from 'react';
import { Calendar, Layers } from 'lucide-react';

interface ModulePlaceholderProps {
  title: string;
  sprint: string;
  description: string;
  items: string[];
}

export const ModulePlaceholder: React.FC<ModulePlaceholderProps> = ({
  title,
  sprint,
  description,
  items,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-[var(--pri-50)] px-2.5 py-0.5 font-mono-code text-[11px] font-semibold text-[var(--pri-d)]">
            <Calendar className="h-3 w-3" /> {sprint}
          </div>
          <h1 className="text-[24px] font-semibold leading-tight">{title}</h1>
          <p className="mt-1 max-w-2xl text-[var(--ink2)]">{description}</p>
        </div>
      </div>

      <div className="rounded-[14px] border border-[var(--line)] bg-[var(--card)] p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-[14px] font-semibold">
          <Layers className="h-4 w-4 text-[var(--pri)]" />
          Planned deliverables in this module
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-[13.5px] text-[var(--ink2)]">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
