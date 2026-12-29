import {useState, type KeyboardEvent} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Activity,
  Bell,
  Cat,
  ClipboardList,
  Disc3,
  FolderInput,
  Languages,
  ListChecks,
  Music,
  SlidersVertical,
  type LucideIcon,
} from 'lucide-react';
import {ISLAND_SHOTS, type CaptionedShot} from '../data/skerryData';

/** One icon per entry of ISLAND_SHOTS, in order. */
const ICONS: LucideIcon[] = [
  Disc3,
  Cat,
  Bell,
  Music,
  ListChecks,
  Languages,
  FolderInput,
  Activity,
  SlidersVertical,
  ClipboardList,
];

/** The hero: a working copy of the island's own tab bar that switches between real captures. */
export function IslandStage({onInspect}: {onInspect: (shot: CaptionedShot) => void}) {
  const [index, setIndex] = useState(0);
  const current = ISLAND_SHOTS[index];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + ISLAND_SHOTS.length) % ISLAND_SHOTS.length;
    setIndex(next);
    (e.currentTarget.children[next] as HTMLElement).focus();
  };

  return (
    <div className="min-w-0">
      <div
        role="tablist"
        aria-label="What the island shows"
        onKeyDown={onKeyDown}
        className="island-bar mx-auto grid w-fit grid-cols-5 gap-1 rounded-[26px] border border-white/14 bg-[#15161D] p-1.5 sm:flex sm:rounded-full"
      >
        {ISLAND_SHOTS.map((shot, i) => {
          const Icon = ICONS[i];
          const selected = i === index;
          return (
            <button
              key={shot.src}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={shot.title}
              title={shot.title}
              tabIndex={selected ? 0 : -1}
              onClick={() => setIndex(i)}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
                selected ? 'bg-white text-[#15161D]' : 'text-white/70 hover:bg-white/12 hover:text-white'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <p className="mx-auto mt-3 min-h-[3rem] max-w-[62ch] text-center text-sm leading-relaxed text-[#4B5563] dark:text-[#A1AAB8]" aria-live="polite">
        <strong className="font-semibold text-[#111318] dark:text-[#F4F5F8]">{current.title}.</strong>{' '}
        {current.caption}
      </p>

      {/* Room for the tallest capture, so switching tabs never moves the page. */}
      <div role="tabpanel" className="mt-4 aspect-[1992/1617] w-full">
        <AnimatePresence mode="wait" initial={false}>
          <motion.button
            key={current.src}
            type="button"
            onClick={() => onInspect(current)}
            aria-label={`View ${current.title} full size`}
            initial={{opacity: 0, y: -10}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0}}
            transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
            className="block w-full cursor-zoom-in"
          >
            <img
              src={current.src}
              alt={current.alt}
              width={current.width}
              height={current.height}
              className="h-auto w-full rounded-[20px]"
            />
          </motion.button>
        </AnimatePresence>
      </div>
    </div>
  );
}
