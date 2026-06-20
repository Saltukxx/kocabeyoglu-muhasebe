"use client";

import { useState, useRef, KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";

type Option = { id: string; label: string; sublabel?: string };

export function Autocomplete({
  name,
  placeholder,
  onSearch,
  required,
  defaultValue,
  onSelect,
}: {
  name: string;
  placeholder: string;
  onSearch: (query: string) => Promise<Option[]>;
  required?: boolean;
  defaultValue?: Option;
  onSelect?: (option: Option) => void;
}) {
  const [query, setQuery] = useState(defaultValue?.label ?? "");
  const [selectedId, setSelectedId] = useState(defaultValue?.id ?? "");
  const [results, setResults] = useState<Option[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleSearch(value: string) {
    setQuery(value);
    setSelectedId("");
    setError(null);
    if (value.length < 1) {
      setResults([]);
      setOpen(false);
      return;
    }
    const items = await onSearch(value);
    setResults(items);
    setOpen(true);
  }

  function selectOption(option: Option) {
    setQuery(option.label);
    setSelectedId(option.id);
    setOpen(false);
    setError(null);
    onSelect?.(option);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && open && results.length > 0) {
      e.preventDefault();
      selectOption(results[0]);
    }
  }

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selectedId} required={required} />
      <Input
        ref={inputRef}
        value={query}
        placeholder={placeholder}
        onChange={(e) => handleSearch(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => query && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        autoComplete="off"
      />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      {open && results.length > 0 ? (
        <div className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          {results.map((option) => (
            <button
              key={option.id}
              type="button"
              className="flex w-full flex-col items-start px-4 py-3 text-left hover:bg-slate-50"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectOption(option)}
            >
              <span className="font-medium text-slate-900">{option.label}</span>
              {option.sublabel ? <span className="text-sm text-slate-500">{option.sublabel}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function validateAutocompleteSelected(id: string, label: string): string | null {
  if (!id && label) return "Listeden bir seçenek seçin (Enter veya tıklayın)";
  if (!id) return "Seçim gerekli";
  return null;
}
