'use client';

import React, { useState, useEffect, useRef } from 'react';

interface Option {
  id: number | string;
  name: string;
  [key: string]: any;
}

interface SmartAutocompleteProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: any) => void;
  onSelect?: (item: Option) => void;
  apiEndpoint: string;
  storeEndpoint: string;
  fieldName?: string; // used for creating new item, e.g. { name: value }
  onNewCreated?: (item: Option) => void;
  required?: boolean;
  allowNew?: boolean;
  extraStoreData?: Record<string, any>;
  showCategoryDialog?: boolean; // toggle special UI for skills
  valueKey?: 'name' | 'id';
}

export default function SmartAutocomplete({
  label,
  placeholder,
  value,
  onChange,
  onSelect,
  apiEndpoint,
  storeEndpoint,
  fieldName = 'name',
  onNewCreated,
  required = false,
  allowNew = true,
  extraStoreData = {},
  showCategoryDialog = false,
  valueKey = 'name'
}: SmartAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value);
  const [isCreating, setIsCreating] = useState(false);
  const [showCategoryInput, setShowCategoryInput] = useState(false);
  const [skillCategory, setSkillCategory] = useState('');
  
  const wrapperRef = useRef<HTMLDivElement>(null);

  const handleBlurOrClickOutside = async () => {
    if (!searchTerm || !searchTerm.trim()) {
      onChange('');
      return;
    }

    const trimmedSearch = searchTerm.trim();
    // Check if it's an exact match in existing options
    const match = options.find(opt => opt.name.toLowerCase() === trimmedSearch.toLowerCase());
    
    if (match) {
      onChange(match[valueKey]);
      onSelect?.(match);
      setSearchTerm(match.name);
    } else if (allowNew) {
      // For valueKey === 'name', update immediately to ensure form submission works
      if (valueKey === 'name') {
        onChange(trimmedSearch);
      }

      setIsCreating(true);
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api${storeEndpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            [fieldName]: trimmedSearch,
            ...extraStoreData,
            ...(showCategoryDialog ? { category: skillCategory } : {})
          }),
        });

        if (response.ok) {
          const result = await response.json();
          const newItem = result.data;
          onChange(newItem[valueKey]);
          onSelect?.(newItem);
          setSearchTerm(newItem.name);
          if (onNewCreated) onNewCreated(newItem);
          fetchOptions(); // Refresh list
        }
      } catch (err) {
        console.error('Auto-create master data error:', err);
      } finally {
        setIsCreating(false);
      }
    } else {
      // If not allowed to create, and there's no match:
      // For valueKey === 'name', we can still set the parent state to the typed text
      // For valueKey === 'id', reset it because it must be a valid option ID.
      if (valueKey === 'name') {
        onChange(trimmedSearch);
      } else {
        onChange('');
        setSearchTerm('');
      }
    }
  };

  useEffect(() => {
    const isOutside = (target: Node | null) =>
      wrapperRef.current && target && !wrapperRef.current.contains(target);

    const handleClickOutside = (event: MouseEvent) => {
      if (isOutside(event.target as Node)) {
        setIsOpen(false);
        handleBlurOrClickOutside();
      }
    };
    // Tutup dropdown saat fokus pindah ke input/elemen lain (mis. klik field lain,
    // atau berpindah dengan Tab) — bukan hanya saat klik di luar.
    const handleFocusIn = (event: FocusEvent) => {
      if (isOutside(event.target as Node)) {
        setIsOpen(false);
      }
    };
    // Fase capture (true) agar handler selalu jalan lebih dulu, kebal jika ada
    // komponen di atasnya yang menghentikan propagasi event.
    document.addEventListener('mousedown', handleClickOutside, true);
    document.addEventListener('focusin', handleFocusIn, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside, true);
      document.removeEventListener('focusin', handleFocusIn, true);
    };
  }, [searchTerm, options, allowNew, valueKey, extraStoreData, showCategoryDialog, skillCategory]);

  useEffect(() => {
    if (isOpen) {
      fetchOptions();
    }
  }, [isOpen]);

  // Sync searchTerm with value prop when value changes from outside
  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  const fetchOptions = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api${apiEndpoint}?per_page=1000`);
      if (response.ok) {
        const result = await response.json();
        // Handle pagination or direct array
        setOptions(result.data.data || result.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch options:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredOptions = options.filter(opt => 
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exactMatch = options.find(opt => opt.name.toLowerCase() === searchTerm.toLowerCase());

  const handleSelect = (opt: Option) => {
    onChange(opt[valueKey]);
    onSelect?.(opt);
    setSearchTerm(opt.name);
    setIsOpen(false);
  };

  const handleCreateNew = async () => {
    if (showCategoryDialog && !showCategoryInput) {
      setShowCategoryInput(true);
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api${storeEndpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          [fieldName]: searchTerm,
          ...extraStoreData,
          ...(showCategoryDialog ? { category: skillCategory } : {})
        }),
      });

      if (response.ok) {
        const result = await response.json();
        const newItem = result.data;
        onChange(newItem[valueKey]);
        onSelect?.(newItem);
        setSearchTerm(newItem.name);
        setIsOpen(false);
        setShowCategoryInput(false);
        if (onNewCreated) onNewCreated(newItem);
        fetchOptions(); // Refresh list
      } else {
        const error = await response.json();
        alert(error.message || 'Gagal menambahkan data master.');
      }
    } catch (err) {
      console.error('Create error:', err);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <label className="block text-[10px] font-bold uppercase tracking-widest text-outline-variant mb-2 ml-1">{label}</label>
      <div className="relative">
        <input
          required={required}
          type="text"
          placeholder={placeholder}
          autoComplete="off"
          className="input-modern pr-10"
          value={searchTerm}
          onChange={(e) => {
            const val = e.target.value;
            setSearchTerm(val);
            if (valueKey === 'name') {
              onChange(val);
            }
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={(e) => {
            // Jangan tutup bila fokus pindah ke elemen DI DALAM komponen ini
            // (item dropdown / input kategori). Klik area kosong → relatedTarget
            // null → dropdown ditutup.
            if (wrapperRef.current && e.relatedTarget && wrapperRef.current.contains(e.relatedTarget as Node)) {
              return;
            }
            setTimeout(() => setIsOpen(false), 120);
          }}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant text-[18px] pointer-events-none">
          {loading ? 'sync' : 'search'}
        </span>
      </div>

      {isOpen && (searchTerm.length > 0 || options.length > 0) && (
        <div className="absolute z-50 w-full mt-2 bg-surface-container-lowest border border-outline-variant/20 rounded-2xl shadow-2xl overflow-hidden max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
          <div className="p-1.5 space-y-0.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(opt)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-primary/5 hover:text-primary transition-colors text-sm font-medium flex items-center justify-between group"
                >
                  <span>{opt.name}</span>
                  <span className="material-symbols-outlined opacity-0 group-hover:opacity-100 text-[16px]">check_circle</span>
                </button>
              ))
            ) : !loading && (
              <div className="px-3 py-4 text-center">
                <p className="text-xs text-on-surface-variant italic mb-3">Tidak ditemukan data master.</p>
              </div>
            )}

            {allowNew && searchTerm.length > 0 && !exactMatch && !loading && (
              <div className="pt-2 mt-1 border-t border-outline-variant/10">
                {!showCategoryInput ? (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleCreateNew}
                    disabled={isCreating}
                    className="w-full text-left px-3 py-2.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-all text-xs font-bold flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    {isCreating ? 'Menyimpan...' : `Simpan "${searchTerm}" ke Master Data`}
                  </button>
                ) : (
                  <div className="p-3 bg-primary/5 rounded-xl space-y-3 animate-in fade-in slide-in-from-top-2">
                    <p className="text-[10px] font-black uppercase text-primary tracking-widest">Pilih Kategori Skill</p>
                    <input 
                      type="text" 
                      placeholder="e.g. Technical, Soft Skills, Design"
                      className="w-full bg-surface-container-lowest border-none rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary font-medium"
                      value={skillCategory}
                      onChange={(e) => setSkillCategory(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleCreateNew()}
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <button 
                        type="button"
                        onClick={() => setShowCategoryInput(false)}
                        className="flex-1 py-2 text-[10px] font-bold text-on-surface-variant hover:bg-surface-container rounded-lg"
                      >
                        Batal
                      </button>
                      <button 
                        type="button"
                        onClick={handleCreateNew}
                        disabled={isCreating || !skillCategory}
                        className="flex-1 py-2 text-[10px] font-bold bg-primary text-white rounded-lg shadow-sm disabled:opacity-50"
                      >
                        {isCreating ? 'Pros...' : 'Simpan Skill'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
