"use client";

import { useEffect, useState, useRef, KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";

export type AutocompleteOption = { id: string; label: string; sublabel?: string };

function namesMatch(a: string, b: string) {
  return a.localeCompare(b, "tr", { sensitivity: "base" }) === 0;
}

function pickBestMatch(query: string, items: AutocompleteOption[]) {
  const trimmed = query.trim();
  if (!trimmed || items.length === 0) return null;
  const exact = items.find((item) => namesMatch(item.label, trimmed));
  if (exact) return exact;
  if (items.length === 1) return items[0];
  return null;
}

export function Autocomplete({
  name,
  placeholder,
  onSearch,
  required,
  defaultValue,
  value,
  onSelect,
  onChange,
  onQueryChange,
}: {
  name: string;
  placeholder: string;
  onSearch: (query: string) => Promise<AutocompleteOption[]>;
  required?: boolean;
  defaultValue?: AutocompleteOption;
  value?: AutocompleteOption | null;
  onSelect?: (option: AutocompleteOption) => void;
  onChange?: (option: AutocompleteOption | null) => void;
  onQueryChange?: (query: string) => void;
}) {
  const [query, setQuery] = useState(value?.label ?? defaultValue?.label ?? "");
  const [selectedId, setSelectedId] = useState(value?.id ?? defaultValue?.id ?? "");
  const [results, setResults] = useState<AutocompleteOption[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (value === undefined) return;
    setQuery(value?.label ?? "");
    setSelectedId(value?.id ?? "");
  }, [value?.id, value?.label, value]);

  async function handleSearch(value: string) {
    setQuery(value);
    onQueryChange?.(value);
    if (selectedId) {
      setSelectedId("");
      onChange?.(null);
    }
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

  function selectOption(option: AutocompleteOption) {
    setQuery(option.label);
    setSelectedId(option.id);
    setOpen(false);
    setError(null);
    onChange?.(option);
    onSelect?.(option);
  }

  async function tryAutoSelect(currentQuery: string) {
    const trimmed = currentQuery.trim();
    if (!trimmed || selectedId) return;
    const items = results.length > 0 ? results : await onSearch(trimmed);
    const match = pickBestMatch(trimmed, items);
    if (match) selectOption(match);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (open && results.length > 0) {
      selectOption(results[0]);
      return;
    }
    void tryAutoSelect(query);
  }

  function handleBlur() {
    setTimeout(() => {
      setOpen(false);
      void tryAutoSelect(query);
    }, 200);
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
        onBlur={handleBlur}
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
