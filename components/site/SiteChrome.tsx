"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Header, Footer } from "@/components/Layout";
import type { SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";

type Props = { config: SiteConfig; currentPath?: string };

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname + "/" === href || pathname.startsWith(href);
}

/** Brand mark: a page with one line scored red for AI, one left plain, beside the site's name (it may wrap). */
export function SiteBrand({ name }: { name: string }) {
  return (
    <Link href="/" className="ss-brand aid-brand" aria-label={name}>
      <span className="aid-brand-name">{name}</span>
    </Link>
  );
}

export function SiteHeader({ config, currentPath }: Props) {
  const ui = uiStringsFor();
  const pathname = usePathname() || currentPath || "/";
  const nav = config.nav;
  const links = nav.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      className="ss-header-link"
      aria-current={isActive(pathname, item.href) ? "page" : undefined}
    >
      {item.label}
    </Link>
  ));
  return (
    <Header
      className="aid-header"
      menuLabel={ui.menuLabel}
      brand={
        <>
          {config.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="brand-logo" src={config.brandLogo} alt="" width="30" height="30" />
          ) : null}
          <SiteBrand name={config.brandName} />
        </>
      }
      links={links}
      actions={
        <Link href="/#tool" className="aid-btn aid-btn-quiet aid-header-cta">
          {ui.freeChecker}
        </Link>
      }
    />
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const ui = uiStringsFor();
  const groups = config.footerGroups;
  const listed = new Set<string>(["/", ...(groups ?? []).flatMap((g) => g.links.map((l) => l.href.replace(/\/?$/, "/")))]);
  const extra = config.routes
    .filter((r) => r.path !== "/" && !listed.has(r.path.replace(/\/?$/, "/")))
    .map((r) => ({ label: r.title.split(/[:|—]/)[0].replace(/^AI Detector\s*/, "").trim() || r.title, href: r.path }));
  return (
    <Footer
      className="aid-footer"
      smallprint={
        <>
          {config.footerNote ? <p className="aid-footer-note">{config.footerNote}</p> : null}
          <p className="aid-footer-disclaimer">{ui.disclaimer}</p>
          <p className="aid-footer-small">
            © {new Date().getFullYear()} {config.brandName}
            {config.publicSalesAllowed ? null : (
              <>
                {" · "}
                <a href="https://shipsite.ai" target="_blank" rel="noopener">
                  {ui.madeWith}
                </a>
              </>
            )}
          </p>
        </>
      }
    >
      <div className="aid-brand aid-brand-footer">
        <SiteBrand name={config.brandName} />
      </div>
      {(groups ?? []).map((group) => (
        <div className="ss-footer-col" key={group.title}>
          <p className="aid-footer-title">{group.title}</p>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {extra.length ? (
        <div className="ss-footer-col" key="site">
          <ul>
            {extra.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Footer>
  );
}

export function SiteShell({ config, children }: { config: SiteConfig; children: ReactNode }) {
  const ui = uiStringsFor();
  return (
    <div className="aid-site" data-language="en">
      <a className="ss-skip" href="#main">
        {ui.skipToContent}
      </a>
      <SiteHeader config={config} />
      <main id="main" className="aid-main">
        {children}
      </main>
      <SiteFooter config={config} />
    </div>
  );
}
