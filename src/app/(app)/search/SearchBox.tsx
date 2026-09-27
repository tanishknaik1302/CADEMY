'use client';

import { useEffect, useRef } from 'react';
import { IconSearch } from '@/components/icons';
import s from './search.module.css';

/** The search field; focused on arrival so the "/" shortcut lands the cursor in it. */
export function SearchBox({ defaultValue }: { defaultValue: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div className={s.box}>
      <IconSearch size={18} />
      <input ref={ref} type="search" name="q" defaultValue={defaultValue} placeholder="Search projects, lessons, skills and features" aria-label="Search" maxLength={100} />
    </div>
  );
}
