import { useEffect, useState, type KeyboardEvent, type PointerEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CarFront, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

interface Props {
  images: string[];
  name: string;
  /** Shown on the photo, e.g. the body type. */
  label?: string | null;
  /** Changing it (another colour) starts again from the first photo. */
  resetKey: string;
}

/** Main photo with arrows and hover zoom, thumbnails, and a full-screen viewer. */
export default function DetailsGallery({ images, name, label, resetKey }: Props) {
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const count = images.length;
  const active = Math.min(index, Math.max(0, count - 1));

  useEffect(() => { setIndex(0); setZoomed(false); }, [resetKey]);

  const go = (step: number) => { setIndex((current) => (current + step + count) % count); setZoomed(false); };
  const onKey = (event: KeyboardEvent) => {
    if (count < 2) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); go(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); go(1); }
  };

  // Zoom follows the pointer on devices with a precise pointer; touch taps open the viewer instead.
  const zoomAt = (event: PointerEvent<HTMLDivElement>) => {
    if (count === 0 || event.pointerType === "touch" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--zoom-x", `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
    event.currentTarget.style.setProperty("--zoom-y", `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
    if (!zoomed) setZoomed(true);
  };

  if (count === 0) {
    return <div className="cd-gallery"><div className="cd-gallery__stage cd-gallery__stage--empty"><CarFront aria-hidden="true" /><span>Photos coming soon</span></div></div>;
  }

  return (
    <Dialog.Root open={viewerOpen} onOpenChange={setViewerOpen}>
      <div className="cd-gallery" onKeyDown={onKey}>
        <div className="cd-gallery__stage" data-zoomed={zoomed} onPointerMove={zoomAt} onPointerLeave={() => setZoomed(false)} onClick={(event) => { if (!(event.target as HTMLElement).closest("button")) setViewerOpen(true); }}>
          {images.map((image, position) => (
            <img key={`${resetKey}-${position}`} src={image} alt={position === active ? `${name}, photo ${position + 1} of ${count}` : ""} aria-hidden={position !== active} data-active={position === active} loading={position === 0 ? "eager" : "lazy"} decoding="async" draggable={false} />
          ))}
          {label && <span className="cd-gallery__label"><CarFront aria-hidden="true" />{label}</span>}
          {count > 1 && (
            <>
              <button type="button" className="cd-gallery__arrow cd-gallery__arrow--prev" aria-label="Previous photo" onClick={() => go(-1)}><ChevronLeft aria-hidden="true" /></button>
              <button type="button" className="cd-gallery__arrow cd-gallery__arrow--next" aria-label="Next photo" onClick={() => go(1)}><ChevronRight aria-hidden="true" /></button>
            </>
          )}
          <Dialog.Trigger asChild>
            <button type="button" className="cd-gallery__expand"><Expand aria-hidden="true" />{count > 1 ? `All ${count} photos` : "Full screen"}</button>
          </Dialog.Trigger>
        </div>
        {count > 1 && (
          <div className="cd-gallery__thumbs" role="group" aria-label="Car photos">
            {images.map((image, position) => (
              <button key={`${resetKey}-${position}`} type="button" aria-label={`Photo ${position + 1}`} aria-pressed={position === active} onClick={() => { setIndex(position); setZoomed(false); }}>
                <img src={image} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>

      <Dialog.Portal>
        <Dialog.Overlay className="cd-viewer__overlay" />
        <Dialog.Content className="cd-viewer" onKeyDown={onKey} aria-describedby={undefined}>
          <Dialog.Title className="cd-viewer__title">{name} <span>{active + 1} / {count}</span></Dialog.Title>
          <Dialog.Close className="cd-viewer__close" aria-label="Close photos"><X aria-hidden="true" /></Dialog.Close>
          <div className="cd-viewer__stage">
            <img src={images[active]} alt={`${name}, photo ${active + 1} of ${count}`} />
            {count > 1 && (
              <>
                <button type="button" className="cd-gallery__arrow cd-gallery__arrow--prev" aria-label="Previous photo" onClick={() => go(-1)}><ChevronLeft aria-hidden="true" /></button>
                <button type="button" className="cd-gallery__arrow cd-gallery__arrow--next" aria-label="Next photo" onClick={() => go(1)}><ChevronRight aria-hidden="true" /></button>
              </>
            )}
          </div>
          {count > 1 && (
            <div className="cd-viewer__thumbs">
              {images.map((image, position) => (
                <button key={position} type="button" aria-label={`Photo ${position + 1}`} aria-pressed={position === active} onClick={() => setIndex(position)}><img src={image} alt="" loading="lazy" /></button>
              ))}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
