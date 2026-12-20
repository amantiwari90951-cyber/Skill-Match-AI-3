import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { ChevronDown } from "lucide-react";

/**
 * Reusable accessible dropdown menu for navbar items.
 */
export default function NavDropdown({ label, items = [] }) {
  const location = useLocation();
  const routeKey = `${location.pathname}${location.hash}`;
  const [menuState, setMenuState] = useState({ open: false, routeKey });
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);
  const menuId = useId();

  const open = menuState.open && menuState.routeKey === routeKey;

  const setOpen = (next) => {
    setMenuState((prev) => {
      const prevOpen = prev.open && prev.routeKey === routeKey;
      const nextOpen = typeof next === "function" ? next(prevOpen) : next;
      return { open: nextOpen, routeKey };
    });
  };

  useEffect(() => {
    if (!open) return undefined;

    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setMenuState((prev) => ({ ...prev, open: false }));
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuState((prev) => ({ ...prev, open: false }));
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const focusItem = (index) => {
    const target = itemRefs.current[index];
    if (target) target.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      window.requestAnimationFrame(() => focusItem(0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      window.requestAnimationFrame(() => focusItem(items.length - 1));
    }
  };

  const handleMenuKeyDown = (event, index) => {
    if (!items.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusItem((index + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusItem((index - 1 + items.length) % items.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusItem(items.length - 1);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  const isAnyChildActive = items.some((item) => location.pathname === item.to);

  return (
    <div ref={containerRef} className="nav-dropdown">
      <button
        ref={triggerRef}
        type="button"
        className={`site-nav__link nav-dropdown__trigger ${
          open || isAnyChildActive ? "nav-dropdown__trigger--active" : ""
        }`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span>{label}</span>
        <ChevronDown
          size={15}
          strokeWidth={1.75}
          aria-hidden="true"
          className={`nav-dropdown__chevron ${open ? "nav-dropdown__chevron--open" : ""}`}
        />
      </button>

      {open ? (
        <div id={menuId} role="menu" aria-label={label} className="nav-dropdown__menu">
          {items.map((item, index) => {
            const Icon = item.icon;
            const isCurrent = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                role="menuitem"
                to={item.to}
                className={`nav-dropdown__item ${isCurrent ? "nav-dropdown__item--active" : ""}`}
                onClick={() => setOpen(false)}
                onKeyDown={(e) => handleMenuKeyDown(e, index)}
              >
                {Icon ? (
                  <span className="nav-dropdown__icon" aria-hidden="true">
                    <Icon size={16} strokeWidth={1.75} />
                  </span>
                ) : null}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
