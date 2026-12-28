import {ShotFigure} from './ShotFigure';
import {MATERIAL_LIST, SCREENSHOTS, type CaptionedShot, type MaterialSpecItem} from '../data/skerryData';

interface MaterialStudioProps {
  materialCount: number;
  onInspectImage: (img: CaptionedShot) => void;
}

const SWATCH_CLASS: Record<MaterialSpecItem['id'], string> = {
  onyx: 'swatch-onyx',
  midnight: 'swatch-midnight',
  graphite: 'swatch-graphite',
  liquid: 'swatch-liquid',
  frosted: 'swatch-frosted',
  aurora: 'swatch-aurora',
  prism: 'swatch-prism',
};

export function MaterialStudio({materialCount, onInspectImage}: MaterialStudioProps) {
  const themes: CaptionedShot = {
    ...SCREENSHOTS.themes,
    title: 'Visual styles',
    caption: 'Graphite, Liquid Glass and Frosted Glass, side by side.',
    alt: 'The island in Graphite, Liquid Glass and Frosted Glass materials',
  };
  const settings: CaptionedShot = {
    ...SCREENSHOTS.settings,
    title: 'Settings window',
    caption: 'Searchable settings for behaviour, appearance, shortcuts and startup.',
    alt: 'Skerry Settings window on the Appearance page',
  };

  return (
    <section
      id="materials"
      className="border-y border-[#E2E6EC] bg-[#EEF1F5]/75 dark:border-white/8 dark:bg-[#0D1018] py-24 sm:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl sm:text-[40px] font-semibold tracking-[-0.025em] leading-[1.1] text-[#111318] dark:text-[#F8FAFC] text-balance">
            Make it look the way you like
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#4B5563] dark:text-[#A1AAB8]">
            Pick one of {materialCount} materials and a pill or notch design, then adjust colours,
            fonts, size and corners. Every material except Onyx, which stays black, follows Dark,
            Light or your system setting.
          </p>
        </div>

        <div className="mt-10">
          <ShotFigure shot={themes} onInspect={onInspectImage} />
          <div className="mx-auto max-w-[720px]">
            <ShotFigure shot={settings} onInspect={onInspectImage} />
          </div>
        </div>

        {/* The default across the top, then the other six in an even grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MATERIAL_LIST.map((item) => (
            <div
              key={item.name}
              className={`rounded-2xl border p-5 ${
                item.id === 'graphite'
                  ? 'sm:col-span-2 lg:col-span-3'
                  : ''
              } ${
                item.id === 'graphite'
                  ? 'border-[#111318]/25 bg-white dark:border-[#7C5CFF]/40 dark:bg-[#131624] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'border-[#DCE1E8] bg-white dark:border-white/9 dark:bg-[#121620] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
              }`}
            >
              <div
                aria-hidden="true"
                className={`h-8 w-full rounded-[8px] border border-black/10 dark:border-white/12 ${SWATCH_CLASS[item.id]}`}
              />
              <div className="mt-4 flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-[#111318] dark:text-[#F4F5F8]">
                  {item.name}
                </h3>
                <span
                  className={`text-xs ${
                    item.id === 'graphite'
                      ? 'font-medium text-[#1E40AF] dark:text-[#A5B4FC]'
                      : 'text-[#64748B] dark:text-[#8E98A8]'
                  }`}
                >
                  {item.tag}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#A1AAB8]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
