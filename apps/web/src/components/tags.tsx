"use client";

import { MAX_TAGS, TAGS, type Tag } from "@/lib/types";

const KEYS = Object.keys(TAGS) as Tag[];

export function TagBadges({ tags }: { tags: Tag[] }) {
  return tags.map((t) => (
    <span key={t} className="rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-muted">{TAGS[t]}</span>
  ));
}

export function TagPicker({ legend, value, onChange }: { legend: string; value: Tag[]; onChange: (tags: Tag[]) => void }) {
  return (
    <fieldset>
      <legend className="label">{legend} <span className="font-normal text-muted">(hasta {MAX_TAGS})</span></legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {KEYS.map((t) => (
          <label key={t} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={value.includes(t)} disabled={!value.includes(t) && value.length >= MAX_TAGS} onChange={(e) => onChange(e.target.checked ? [...value, t] : value.filter((x) => x !== t))} />
            {TAGS[t]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
