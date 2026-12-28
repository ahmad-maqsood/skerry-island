import {useCallback, useEffect, useState} from 'react';
import {ArrowUpRight, Download, Mail, Moon, ShieldCheck, Sun} from 'lucide-react';
import {ArchitectureAndPrivacy} from './components/ArchitectureAndPrivacy';
import {DownloadSection} from './components/DownloadSection';
import {IslandStage} from './components/IslandStage';
import {MaterialStudio} from './components/MaterialStudio';
import {ScreenshotGallery} from './components/ScreenshotGallery';
import {ScreenshotLightbox} from './components/ScreenshotLightbox';
import {
  BRAND_MARK,
  CONTACT_EMAIL,
  MICROSOFT_STORE_URL,
  PLUGIN_GUIDE_URL,
  REPO_URL,
  SECURITY_URL,
  type CaptionedShot,
} from './data/skerryData';
import {useLatestRelease} from './hooks/useLatestRelease';

type SiteTheme = 'dark' | 'light';
const THEME_STORAGE_KEY = 'skerry_site_theme';

export default function App() {
  const [inspected, setInspected] = useState<CaptionedShot | null>(null);
  const closeLightbox = useCallback(() => setInspected(null), []);

  const [theme, setTheme] = useState<SiteTheme>(() => {
    if (typeof window === 'undefined') return 'dark';
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore storage failures
    }
    return 'dark';
  });

  const release = useLatestRelease();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F6F7F9] text-[#111318] dark:bg-[#090B10] dark:text-[#F4F5F8] transition-colors duration-200">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#E4E7EC]/90 bg-[#F6F7F9]/86 dark:border-white/8 dark:bg-[#090B10]/84 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-6 sm:gap-8">
          {/* Zone 1: Single clean brand wordmark */}
          <a
            href="#"
            className="font-display text-lg font-bold tracking-tight text-[#111318] dark:text-[#F4F5F8] whitespace-nowrap shrink-0"
          >
            Skerry
          </a>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4B5563] dark:text-[#9AA4B4]"
          >
            <a
              href="#screenshots"
              className="hover:text-[#111318] dark:hover:text-white hover:underline underline-offset-4 decoration-[#CBD5E1] dark:decoration-white/30 transition-colors whitespace-nowrap shrink-0"
            >
              Screenshots
            </a>
            <a
              href="#materials"
              className="hover:text-[#111318] dark:hover:text-white hover:underline underline-offset-4 decoration-[#CBD5E1] dark:decoration-white/30 transition-colors whitespace-nowrap shrink-0"
            >
              Materials
            </a>
            <a
              href="#architecture"
              className="hover:text-[#111318] dark:hover:text-white hover:underline underline-offset-4 decoration-[#CBD5E1] dark:decoration-white/30 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href="#download"
              className="hover:text-[#111318] dark:hover:text-white hover:underline underline-offset-4 decoration-[#CBD5E1] dark:decoration-white/30 transition-colors whitespace-nowrap shrink-0"
            >
              Download
            </a>
          </nav>

          {/* Zone 3: repository link + 1 primary action */}
          {/* On phones the email icon and the Download button fit; GitHub stays reachable from the hero and footer. */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-[#D4DAE3] bg-white px-3 py-2 text-xs font-semibold text-[#111318] hover:border-[#94A3B8] dark:border-white/14 dark:bg-[#131722] dark:text-[#F4F5F8] dark:hover:border-white/28 transition-colors whitespace-nowrap shrink-0"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4DAE3] bg-white hover:border-[#94A3B8] dark:border-white/14 dark:bg-[#131722] dark:hover:border-white/28 transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              aria-label={`Email ${CONTACT_EMAIL}`}
              title={CONTACT_EMAIL}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4DAE3] bg-white text-[#111318] hover:border-[#94A3B8] dark:border-white/14 dark:bg-[#131722] dark:text-[#F4F5F8] dark:hover:border-white/28 transition-colors shrink-0"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#download"
              className="inline-flex items-center gap-2 rounded-lg bg-[#111318] px-3.5 sm:px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#F8FAFC] dark:text-[#090B10] dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>Download</span>
            </a>
          </div>
        </div>
      </header>

      <main className="skerry-hero-atmosphere">
        <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-12 sm:py-16 lg:grid-cols-[5fr_7fr]">
          <div className="min-w-0">
            <img
              src={BRAND_MARK}
              alt=""
              className="h-12 w-12 rounded-[13px] border border-black/10 dark:border-white/14"
            />
            <h1 className="mt-6 font-display text-[clamp(2.4rem,4.6vw,3.75rem)] font-bold tracking-[-0.035em] leading-[1.04] text-balance">
              A Dynamic Island for your Windows PC
            </h1>
            <p className="mt-5 max-w-[52ch] text-base sm:text-[18px] leading-relaxed text-[#4B5563] dark:text-[#A1AAB8]">
              Notifications, music with lyrics, clipboard history, to-dos, a file shelf and system
              controls, in one small strip at the top of the screen.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#download"
                className="inline-flex items-center gap-2 rounded-full bg-[#1E40AF] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] dark:bg-[#F8FAFC] dark:text-[#090B10] dark:hover:bg-white transition-colors"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>Download for Windows</span>
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D4DAE3] bg-white px-5 py-3 text-sm font-semibold hover:border-[#94A3B8] dark:border-white/14 dark:bg-[#121621] dark:hover:border-white/28 transition-colors"
              >
                <span>View on GitHub</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </a>
            </div>
            <p className="mt-4 text-sm text-[#525B69] dark:text-[#8E98A8] tabular-nums">
              Free and open source for Windows 10 and 11. Latest version {release.tagName},{' '}
              {release.nsis.sizeLabel}.
            </p>
          </div>
          <IslandStage onInspect={setInspected} />
        </section>

        <ScreenshotGallery onInspect={setInspected} />

        {/* Real 4K Materials Comparison & Settings Window */}
        <MaterialStudio
          materialCount={release.repoMeta.materialCount}
          onInspectImage={setInspected}
        />

        {/* Native Architecture, Privacy & Plugin API v1 */}
        <ArchitectureAndPrivacy release={release} />

        {/* Download & Installation */}
        <DownloadSection release={release} />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E4E7EC] bg-[#F6F7F9] dark:border-white/8 dark:bg-[#090B10] py-12">
        <div className="mx-auto max-w-[1200px] px-6 flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <img
              src={BRAND_MARK}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-[8px] border border-black/10 dark:border-white/12 shrink-0"
            />
            <div>
              <p className="font-display text-sm font-bold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
                Skerry
              </p>
              <p className="mt-0.5 text-xs text-[#525B69] dark:text-[#8E98A8]">
                Built by Ahmad Maqsood. Based on Fly Island. Licensed under GPL-3.0-only.
              </p>
            </div>
          </div>

          <a
            href={`${import.meta.env.BASE_URL}privacy/`}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-[#1E40AF]/40 bg-white px-5 py-2.5 text-sm font-semibold text-[#1E40AF] hover:bg-[#1E40AF] hover:text-white dark:border-[#7AA7F7]/45 dark:bg-[#131722] dark:text-[#A9C5FA] dark:hover:bg-[#F8FAFC] dark:hover:text-[#090B10] transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Privacy Policy
          </a>

          <nav
            aria-label="Footer links"
            className="flex flex-wrap items-center gap-x-6 text-xs font-medium text-[#4B5563] dark:text-[#9AA4B4]"
          >
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111318] dark:hover:text-white transition-colors py-1.5 break-all sm:break-normal sm:whitespace-nowrap"
            >
              GitHub Repository
            </a>
            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111318] dark:hover:text-white transition-colors py-1.5 break-all sm:break-normal sm:whitespace-nowrap"
            >
              Releases ({release.tagName})
            </a>
            <a
              href={MICROSOFT_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111318] dark:hover:text-white transition-colors py-1.5 break-all sm:break-normal sm:whitespace-nowrap"
            >
              Microsoft Store
            </a>
            <a
              href={PLUGIN_GUIDE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111318] dark:hover:text-white transition-colors py-1.5 break-all sm:break-normal sm:whitespace-nowrap"
            >
              Plugin SDK
            </a>
            <a
              href={SECURITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111318] dark:hover:text-white transition-colors py-1.5 break-all sm:break-normal sm:whitespace-nowrap"
            >
              Security Policy
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="hover:text-[#111318] dark:hover:text-white transition-colors py-1.5 break-all sm:break-normal sm:whitespace-nowrap"
            >
              {CONTACT_EMAIL}
            </a>
          </nav>
        </div>
      </footer>

      {/* Full-Resolution Screenshot Lightbox */}
      <ScreenshotLightbox image={inspected} onClose={closeLightbox} />
    </div>
  );
}
