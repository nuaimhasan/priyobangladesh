import { useEffect, useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaPlay } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { useGetShortsQuery } from "../../redux/shorts/shortsApi";
import Spinner from "../Spinner/Spinner";

export default function ShortsSlider() {
  const sliderRef = useRef(null);
  const [activeShort, setActiveShort] = useState(null);
  const { data, isLoading, isError, error } = useGetShortsQuery();
  const shorts = data?.data || [];

  useEffect(() => {
    if (!activeShort) return undefined;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setActiveShort(null);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [activeShort]);

  const scrollSlider = (direction) => {
    sliderRef.current?.scrollBy({
      left: direction * 300,
      behavior: "smooth",
    });
  };

  if (isLoading) return <Spinner />;
  if (isError) {
    return (
      <p className="container py-4 text-sm text-red-600" role="alert">
        {error?.data?.message || "Shorts could not be loaded."}
      </p>
    );
  }
  if (!shorts.length) return null;

  return (
    <section className="container py-6" aria-labelledby="shorts-heading">
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="shorts-heading"
          className="flex items-center gap-2 text-2xl font-semibold"
        >
          <span className="h-3 w-3 rounded-full bg-red-600" />
          শর্টস
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => scrollSlider(-1)}
            aria-label="Previous shorts"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow hover:bg-gray-100"
          >
            <FaChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => scrollSlider(1)}
            aria-label="Next shorts"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow hover:bg-gray-100"
          >
            <FaChevronRight />
          </button>
        </div>
      </div>

      <div
        ref={sliderRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
        style={{ scrollbarWidth: "none" }}
      >
        {shorts.map((short) => (
          <button
            key={short._id}
            type="button"
            onClick={() => setActiveShort(short)}
            className="group relative aspect-[9/16] w-[72vw] max-w-[280px] shrink-0 snap-start overflow-hidden rounded-2xl bg-gray-900 text-left sm:w-[240px]"
            aria-label={`Play ${short.title || "YouTube Short"}`}
          >
            <img
              src={`https://img.youtube.com/vi/${short.videoId}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/40" />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white">
              <FaPlay className="ml-1" />
            </span>
            {short.title && (
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-4 pt-12 text-sm font-medium text-white">
                {short.title}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeShort && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveShort(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeShort.title || "YouTube Short"}
            className="relative max-h-[92vh] w-full max-w-[420px]"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveShort(null)}
              aria-label="Close video"
              className="absolute -right-2 -top-12 flex h-10 w-10 items-center justify-center rounded-full bg-white text-2xl text-black"
            >
              <IoClose />
            </button>
            <div className="aspect-[9/16] max-h-[85vh] overflow-hidden rounded-xl bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeShort.videoId}?autoplay=1&rel=0`}
                title={activeShort.title || "YouTube Short"}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
