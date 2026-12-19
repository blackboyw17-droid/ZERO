import React, { useState } from 'react';
import {
  Globe,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Bookmark,
  ExternalLink,
  X,
  Plus,
  Trash2,
} from 'lucide-react';
import { languageSystem } from '../core/languageSystem';
import { validateSafeHttpUrl } from '../core/security';

interface BrowserBookmark {
  id: string;
  title: string;
  url: string;
}

const BOOKMARKS_KEY = 'zero_browser_bookmarks_v1';

const DEFAULT_BOOKMARKS: BrowserBookmark[] = [
  { id: 'bm-wiki', title: 'Wikipedia', url: 'https://ar.wikipedia.org' },
  { id: 'bm-mdn', title: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
  { id: 'bm-khan', title: 'Khan Academy', url: 'https://www.khanacademy.org' },
];

function sanitizeBookmarkList(parsed: unknown): BrowserBookmark[] {
  if (!Array.isArray(parsed)) return DEFAULT_BOOKMARKS;
  const cleaned = parsed
    .filter(
      (item): item is { id?: unknown; title?: unknown; url?: unknown } =>
        Boolean(item && typeof item === 'object')
    )
    .map((item, idx) => {
      const safeUrl = validateSafeHttpUrl(item.url, true);
      if (!safeUrl) return null;
      const title =
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 60)
          : 'Bookmark';
      const id =
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 64)
          : `bm_${idx}`;
      return { id, title, url: safeUrl };
    })
    .filter((b): b is BrowserBookmark => b !== null);
  return cleaned.length > 0 ? cleaned.slice(0, 12) : DEFAULT_BOOKMARKS;
}

interface InternalBrowserModalProps {
  open: boolean;
  onClose: () => void;
}

export const InternalBrowserModal: React.FC<InternalBrowserModalProps> = ({ open, onClose }) => {
  const isAr = languageSystem.isRTL();
  const [bookmarks, setBookmarks] = useState<BrowserBookmark[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      return raw ? sanitizeBookmarkList(JSON.parse(raw)) : DEFAULT_BOOKMARKS;
    } catch {
      return DEFAULT_BOOKMARKS;
    }
  });
  const [history, setHistory] = useState<string[]>([DEFAULT_BOOKMARKS[0].url]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [urlInput, setUrlInput] = useState(DEFAULT_BOOKMARKS[0].url);
  const [reloadNonce, setReloadNonce] = useState(0);

  if (!open) return null;

  const rawActiveUrl = history[historyIdx] || DEFAULT_BOOKMARKS[0].url;
  const activeUrl = validateSafeHttpUrl(rawActiveUrl, true) || DEFAULT_BOOKMARKS[0].url;

  const normalizeUrl = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return activeUrl;
    const lower = trimmed.toLowerCase();
    // Reject dangerous non-web schemes immediately
    if (
      lower.startsWith('javascript:') ||
      lower.startsWith('data:') ||
      lower.startsWith('vbscript:') ||
      lower.startsWith('file:')
    ) {
      return activeUrl;
    }
    if (lower.startsWith('http://') || lower.startsWith('https://')) {
      return validateSafeHttpUrl(trimmed, true) || activeUrl;
    }
    if (trimmed.includes('.') && !trimmed.includes(' ')) {
      return validateSafeHttpUrl(`https://${trimmed}`, true) || activeUrl;
    }
    return `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`;
  };

  const navigateTo = (raw: string) => {
    const nextUrl = normalizeUrl(raw);
    const nextHist = [...history.slice(0, historyIdx + 1), nextUrl];
    setHistory(nextHist);
    setHistoryIdx(nextHist.length - 1);
    setUrlInput(nextUrl);
  };

  const saveBookmark = () => {
    const safeActive = validateSafeHttpUrl(activeUrl, true);
    if (!safeActive) return;
    let hostTitle = safeActive;
    try {
      hostTitle = new URL(safeActive).hostname.replace('www.', '');
    } catch {
      // Keep string
    }
    const next = [
      { id: `bm_${Date.now()}`, title: hostTitle, url: safeActive },
      ...bookmarks.filter((b) => b.url !== safeActive),
    ].slice(0, 12);
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const removeBookmark = (id: string) => {
    const next = bookmarks.filter((b) => b.id !== id);
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const ForwardIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-0 md:p-6"
      onClick={onClose}
    >
      <div
        className="w-full h-full md:max-w-5xl md:h-[88vh] md:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Browser Chrome */}
        <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => {
                if (historyIdx > 0) {
                  const idx = historyIdx - 1;
                  setHistoryIdx(idx);
                  setUrlInput(history[idx]);
                }
              }}
              disabled={historyIdx === 0}
              aria-label="Back"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
            >
              <BackIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (historyIdx < history.length - 1) {
                  const idx = historyIdx + 1;
                  setHistoryIdx(idx);
                  setUrlInput(history[idx]);
                }
              }}
              disabled={historyIdx >= history.length - 1}
              aria-label="Forward"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
            >
              <ForwardIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setReloadNonce((n) => n + 1)}
              aria-label="Reload"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateTo(urlInput);
            }}
            className="flex-1 flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-1.5 min-w-0"
          >
            <Globe className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              dir="ltr"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://..."
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </form>

          <button
            onClick={saveBookmark}
            title={isAr ? 'حفظ في المفضلة' : 'Bookmark'}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <Bookmark className="w-4 h-4" />
          </button>

          <a
            href={activeUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={isAr ? 'فتح خارجي' : 'Open externally'}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
          </a>

          <button
            onClick={onClose}
            aria-label={languageSystem.t('close')}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Bookmarks Bar */}
        <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar bg-slate-50/70 dark:bg-slate-950/60">
          <span className="text-[11px] font-medium text-slate-400 shrink-0">
            {isAr ? 'إشارات:' : 'Bookmarks:'}
          </span>
          {bookmarks.map((bm) => (
            <div
              key={bm.id}
              className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 shrink-0"
            >
              <button
                onClick={() => navigateTo(bm.url)}
                className="text-xs font-medium text-slate-700 dark:text-slate-200 hover:underline whitespace-nowrap"
              >
                {bm.title}
              </button>
              <button
                onClick={() => removeBookmark(bm.id)}
                aria-label="Remove bookmark"
                className="text-slate-400 hover:text-red-500"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
          <button
            onClick={saveBookmark}
            className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 shrink-0"
          >
            <Plus className="w-3 h-3" />
            <span>{isAr ? 'إضافة' : 'Add'}</span>
          </button>
        </div>

        {/* Embedded Browser Frame + Security Fallback Notice */}
        <div className="relative flex-1 bg-slate-100 dark:bg-slate-950">
          <iframe
            key={`${activeUrl}_${reloadNonce}`}
            src={activeUrl}
            title="ZERO Internal Browser"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="w-full h-full border-0 bg-white"
          />
          <div className="absolute bottom-3 inset-x-3 pointer-events-none flex justify-center">
            <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/85 text-white text-[11px] backdrop-blur-md shadow">
              <span>
                {isAr
                  ? 'إذا منع الموقع العرض داخل التطبيق لأسباب أمان، يمكنك فتحه خارجيًا.'
                  : 'If a site blocks embedded viewing, open it externally.'}
              </span>
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-cyan-300"
              >
                {isAr ? 'فتح الرابط' : 'Open'}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
