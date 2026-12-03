"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import ThemeToggle from "./ThemeToggle";
import styles from "./SiteNav.module.scss";

const LINKS = [
  { href: "#about", label: "Обо мне" },
  { href: "#projects", label: "Проекты" },
  { href: "#contacts", label: "Контакты" },
] as const;

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const previousOverflow = useRef("");
  const listId = useId();

  const closeMenu = useCallback((returnFocus = true) => {
    document.body.style.overflow = previousOverflow.current;
    setOpen(false);
    if (returnFocus) {
      buttonRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const toggleMenu = useCallback(() => {
    setOpen((current) => {
      if (current) {
        document.body.style.overflow = previousOverflow.current;
        return false;
      }
      previousOverflow.current = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return true;
    });
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, closeMenu]);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        closeMenu(false);
      }
    };

    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, [closeMenu]);

  useEffect(() => {
    return () => {
      document.body.style.overflow = previousOverflow.current;
    };
  }, []);

  const handleLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    event.preventDefault();
    closeMenu(false);

    const target = document.querySelector<HTMLElement>(href);
    target?.scrollIntoView({ block: "start" });
    window.history.pushState(null, "", href);

    buttonRef.current?.focus({ preventScroll: true });
  };

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <button
          ref={buttonRef}
          type="button"
          className={`${styles.burger} ${open ? styles.burgerOpen : ""}`}
          aria-expanded={open}
          aria-controls={listId}
          aria-label={open ? "Закрыть меню" : "Открыть меню"}
          onClick={toggleMenu}
        >
          <span className={styles.burgerLine} aria-hidden="true" />
          <span className={styles.burgerLine} aria-hidden="true" />
          <span className={styles.burgerLine} aria-hidden="true" />
        </button>

        <nav aria-label="Основная навигация">
          <ul
            id={listId}
            className={`${styles.list} ${open ? styles.listOpen : ""}`}
          >
            {LINKS.map((link) => (
              <li key={link.href} className={styles.item}>
                <a
                  className={styles.link}
                  href={link.href}
                  onClick={(event) => handleLinkClick(event, link.href)}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.toggle}>
          <ThemeToggle />
        </div>
      </div>

      <div
        className={`${styles.overlay} ${open ? styles.overlayOpen : ""}`}
        onClick={() => closeMenu()}
        aria-hidden="true"
      />
    </header>
  );
}
