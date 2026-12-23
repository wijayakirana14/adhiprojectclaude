"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Admin } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { LogoMark } from "@/components/ui/Logo";
import { Spinner } from "@/components/ui/Spinner";
import { IconBars, IconCard, IconGrid, IconList, IconMail, IconMenu, IconSliders } from "@/components/ui/Icons";
import { Drawer } from "@/components/user/Drawer";
import { cx } from "@/components/ui/cx";

const NAV = [
  { href: "/admin", label: "Overview", icon: IconGrid },
  { href: "/admin/jobs", label: "Jobs", icon: IconList },
  { href: "/admin/usage", label: "Usage", icon: IconBars },
  { href: "/admin/plans", label: "Plans", icon: IconCard },
  { href: "/admin/emails", label: "Email log", icon: IconMail },
  { href: "/admin/settings", label: "Settings", icon: IconSliders },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <LogoMark size={26} inverted />
      <span className="text-[15px] font-semibold tracking-[-0.02em] text-white">RecordCraft</span>
      <span className="rounded-[5px] border border-deep-muted px-1.5 py-0.5 text-[11px] font-medium text-night-text">Admin</span>
    </div>
  );
}

function SideNav({ admin, onNavigate, onSignOut }: { admin: Admin; onNavigate?: () => void; onSignOut: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col gap-6">
      <Brand />
      <nav aria-label="Admin" className="flex flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium no-underline transition-colors lg:min-h-10",
                active ? "bg-night-2 text-white hover:text-white" : "text-night-text hover:bg-night-2/60 hover:text-white",
              )}
            >
              <Icon />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-night-line px-2.5 pt-3 text-[13px]">
        <span className="truncate text-night-text">{admin.email}</span>
        <button type="button" onClick={onSignOut} className="inline-flex min-h-11 cursor-pointer items-center self-start font-medium text-white hover:underline lg:min-h-8">
          Sign out
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    api
      .adminMe()
      .then((r) => setAdmin(r.admin))
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) router.replace("/admin/login");
      });
  }, [router]);

  const signOut = async () => {
    try {
      await api.adminLogout();
    } finally {
      router.replace("/admin/login");
    }
  };

  if (!admin) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 text-sm text-subtle" role="status">
        <Spinner /> Loading…
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <header className="sticky top-0 z-30 flex items-center gap-2 bg-night px-3 py-2 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="admin-nav"
          className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-white hover:bg-night-2"
        >
          <IconMenu size={20} />
        </button>
        <Brand />
      </header>
      <Drawer open={open} onClose={close} id="admin-nav" label="Admin menu" dark>
        <SideNav admin={admin} onNavigate={close} onSignOut={() => void signOut()} />
      </Drawer>

      <aside className="sticky top-0 hidden h-dvh w-[248px] flex-none bg-night px-3 py-5 text-night-text lg:block">
        <SideNav admin={admin} onSignOut={() => void signOut()} />
      </aside>

      <main id="main" className="flex min-w-0 flex-1 flex-col gap-6 px-4 pb-12 pt-6 sm:px-8 lg:px-10 lg:pt-8">
        {children}
      </main>
    </div>
  );
}

export function PageHead({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
      <div className="flex max-w-[840px] flex-col gap-1.5">
        <h1 className="text-[22px] font-medium tracking-[-0.025em] text-ink sm:text-[26px]">{title}</h1>
        {children && <p className="text-sm leading-normal text-subtle">{children}</p>}
      </div>
      {aside && <span className="text-[13px] text-subtle">{aside}</span>}
    </div>
  );
}
