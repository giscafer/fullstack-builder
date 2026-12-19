"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { chapters } from "@/content/curriculum";
import SearchPalette from "@/components/search/SearchPalette";

type Theme = "light" | "dark";
type FontSize = "sm" | "md" | "lg" | "xl";

type StoredState = {
  completed: string[];
  lastRead: { slug: string; title: string; at: number } | null;
  fontSize: FontSize;
};

type ReaderContextValue = {
  hydrated: boolean;
  theme: Theme;
  toggleTheme: () => void;
  completed: string[];
  isComplete: (slug: string) => boolean;
  toggleComplete: (slug: string) => void;
  lastRead: StoredState["lastRead"];
  markRead: (slug: string, title: string) => void;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  focusMode: boolean;
  setFocusMode: (value: boolean) => void;
  toggleFocusMode: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  searchOpen: boolean;
  totalChapters: number;
};

const READER_KEY = "fsb-reader-v1";
const THEME_KEY = "fsb-theme";
const DEFAULT_STATE: StoredState = {
  completed: [],
  lastRead: null,
  fontSize: "md",
};

const ReaderContext = createContext<ReaderContextValue | null>(null);

function readStoredState(): StoredState {
  try {
    const raw = window.localStorage.getItem(READER_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const completed = Array.isArray(parsed.completed)
      ? parsed.completed.filter((item): item is string => typeof item === "string")
      : [];
    const fontSize: FontSize =
      parsed.fontSize === "sm" ||
      parsed.fontSize === "md" ||
      parsed.fontSize === "lg" ||
      parsed.fontSize === "xl"
        ? parsed.fontSize
        : "md";
    const lastRead =
      parsed.lastRead &&
      typeof parsed.lastRead.slug === "string" &&
      typeof parsed.lastRead.title === "string"
        ? {
            slug: parsed.lastRead.slug,
            title: parsed.lastRead.title,
            at: Number(parsed.lastRead.at) || Date.now(),
          }
        : null;
    return { completed, lastRead, fontSize };
  } catch {
    return DEFAULT_STATE;
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<StoredState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const [focusMode, setFocusModeState] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    setState(readStoredState());
    const currentTheme =
      document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    setTheme(currentTheme);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(READER_KEY, JSON.stringify(state));
    } catch {
      // Storage can be unavailable in private browsing. Reading still works.
    }
    document.documentElement.dataset.fontsize = state.fontSize;
  }, [state, hydrated]);

  useEffect(() => {
    setFocusModeState(false);
  }, [pathname]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  }, []);

  const toggleComplete = useCallback((slug: string) => {
    setState((current) => {
      const exists = current.completed.includes(slug);
      return {
        ...current,
        completed: exists
          ? current.completed.filter((item) => item !== slug)
          : [...current.completed, slug],
      };
    });
  }, []);

  const markRead = useCallback((slug: string, title: string) => {
    setState((current) => ({
      ...current,
      lastRead: { slug, title, at: Date.now() },
    }));
  }, []);

  const setFontSize = useCallback((fontSize: FontSize) => {
    setState((current) => ({ ...current, fontSize }));
  }, []);

  const setFocusMode = useCallback((value: boolean) => {
    setFocusModeState(value);
  }, []);

  const toggleFocusMode = useCallback(() => {
    setFocusModeState((current) => !current);
  }, []);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const isComplete = useCallback(
    (slug: string) => state.completed.includes(slug),
    [state.completed],
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
        return;
      }
      if (event.key === "Escape" && searchOpen) {
        setSearchOpen(false);
        return;
      }
      if (isTypingTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key === "/" && !searchOpen) {
        event.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (key === "t") {
        toggleTheme();
      }
      if (key === "f" && pathname.startsWith("/chapters/")) {
        setFocusModeState((current) => !current);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pathname, searchOpen, toggleTheme]);

  const value = useMemo<ReaderContextValue>(
    () => ({
      hydrated,
      theme,
      toggleTheme,
      completed: state.completed,
      isComplete,
      toggleComplete,
      lastRead: state.lastRead,
      markRead,
      fontSize: state.fontSize,
      setFontSize,
      focusMode,
      setFocusMode,
      toggleFocusMode,
      openSearch,
      closeSearch,
      searchOpen,
      totalChapters: chapters.length,
    }),
    [
      hydrated,
      theme,
      toggleTheme,
      state.completed,
      isComplete,
      toggleComplete,
      state.lastRead,
      markRead,
      state.fontSize,
      setFontSize,
      focusMode,
      setFocusMode,
      toggleFocusMode,
      openSearch,
      closeSearch,
      searchOpen,
    ],
  );

  return (
    <ReaderContext.Provider value={value}>
      {children}
      <SearchPalette />
    </ReaderContext.Provider>
  );
}

export function useReader(): ReaderContextValue {
  const context = useContext(ReaderContext);
  if (!context) {
    throw new Error("useReader must be used inside AppProviders");
  }
  return context;
}
