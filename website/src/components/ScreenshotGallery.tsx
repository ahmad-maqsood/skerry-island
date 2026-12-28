import {ISLAND_SHOTS, type CaptionedShot} from '../data/skerryData';
import {ShotFigure} from './ShotFigure';

const EXTRAS = [
  {
    title: 'Pixel pets',
    text: 'A cat or a dog walks the island, chases your cursor, naps, and reacts to the charger and finished to-dos.',
  },
  {
    title: 'Game mode and privacy dot',
    text: 'The island hides while a full-screen game, video or slideshow is up. A dot shows when an app uses the microphone or camera.',
  },
  {
    title: 'Widgets and live wallpaper',
    text: 'A desktop clock, a focus timer widget, and your own video looping behind the desktop icons. Both are off by default.',
  },
];

export function ScreenshotGallery({onInspect}: {onInspect: (shot: CaptionedShot) => void}) {
  const group = (name: 'collapsed' | 'open') => ISLAND_SHOTS.filter((shot) => shot.group === name);

  return (
    <section id="screenshots" className="mx-auto max-w-[1200px] scroll-mt-16 px-6 py-20 sm:py-24">
      <h2 className="font-display text-3xl sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.1] text-balance">
        Closed, it stays out of the way
      </h2>
      <div className="mt-8 grid grid-cols-1 items-start gap-x-6 md:grid-cols-2">
        {group('collapsed').map((shot) => (
          <ShotFigure key={shot.src} shot={shot} onInspect={onInspect} />
        ))}
      </div>

      <h2 className="mt-8 font-display text-3xl sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.1] text-balance">
        Open, it has eight pages
      </h2>
      {/* Columns, so captures of different heights pack without cropping or gaps. */}
      <div className="mt-8 columns-1 gap-6 md:columns-2">
        {group('open').map((shot) => (
          <ShotFigure key={shot.src} shot={shot} onInspect={onInspect} />
        ))}
      </div>

      <dl className="mt-6 grid gap-8 border-t border-[#E2E6EC] pt-10 md:grid-cols-3 dark:border-white/10">
        {EXTRAS.map((item) => (
          <div key={item.title}>
            <dt className="font-display text-lg font-semibold">{item.title}</dt>
            <dd className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#A1AAB8]">
              {item.text}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
