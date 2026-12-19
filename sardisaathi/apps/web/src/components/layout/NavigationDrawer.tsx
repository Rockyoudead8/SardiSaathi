'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

function MenuIcon() {
  return (
    <svg
      className="navigation-menu-icon"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M3 12h18" />
      <path d="M3 18h18" />
    </svg>
  );
}

export function NavigationDrawer({
  label,
  links,
}: {
  label: string;
  links: readonly (readonly [href: string, label: string])[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    dialog.current?.close();
  }, [path]);

  return (
    <>
      <button
        type="button"
        className="navigation-menu-button"
        aria-label={'Open ' + label.toLowerCase()}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <MenuIcon />
      </button>
      <dialog
        id={id}
        ref={dialog}
        className="navigation-drawer"
        aria-label={label}
        onClose={(event) => setOpen(event.currentTarget.open)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="navigation-drawer-surface">
          <button
            type="button"
            className="navigation-menu-button"
            aria-label={'Close ' + label.toLowerCase()}
            onClick={() => dialog.current?.close()}
          >
            <MenuIcon />
          </button>
          <nav aria-label={label}>
            <ul>
              {links.map(([href, label]) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={path === href || path.startsWith(href + '/') ? 'page' : undefined}
                    onClick={() => dialog.current?.close()}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  );
}
