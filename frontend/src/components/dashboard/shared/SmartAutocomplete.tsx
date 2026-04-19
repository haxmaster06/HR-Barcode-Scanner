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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
          className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-medium pr-10"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant text-[18px] pointer-events-none">
          {loading ? 'sync' : 'search'}
        </span>
      </div>

      {isOpen && (searchTerm.length > 0 || options.length > 0) && (
        <div className="absolute z-50 w-full mt-2 bg-surface-container-lowest border border-outline-variant/20 rounded-2xl shadow-2xl overflow-hidden max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
          <div className="p-2 space-y-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelect(opt)}
                  className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-primary/5 hover:text-primary transition-all text-sm font-medium flex items-center justify-between group"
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
                      className="w-full bg-white border-none rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary font-medium"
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
