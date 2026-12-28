import type {CaptionedShot} from '../data/skerryData';

/** One screenshot at its own shape (never cropped), opening full size on click. */
export function ShotFigure({
  shot,
  onInspect,
}: {
  shot: CaptionedShot;
  onInspect: (shot: CaptionedShot) => void;
}) {
  return (
    <figure className="break-inside-avoid pb-10">
      <button
        type="button"
        onClick={() => onInspect(shot)}
        aria-label={`View ${shot.title} full size`}
        className="block w-full overflow-hidden rounded-[18px] cursor-zoom-in"
      >
        <img
          src={shot.src}
          alt={shot.alt}
          width={shot.width}
          height={shot.height}
          loading="lazy"
          className="h-auto w-full"
        />
      </button>
      <figcaption className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#A1AAB8]">
        <h3 className="font-display text-base font-semibold text-[#111318] dark:text-[#F4F5F8]">
          {shot.title}
        </h3>
        <p className="mt-1 max-w-[60ch]">{shot.caption}</p>
      </figcaption>
    </figure>
  );
}
