"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { loadAcroxTvFeedClient, loadProgramFeedClient } from "@/application/acroxtv-feed.client";
import SocialCarousel from "@/components/SocialCarousel";
import { InstagramIcon, TvGhostIcon, YouTubeIcon } from "@/components/icons";
import type { AcroxTvFeedResponse, EpisodeItem, MediaSurface, ProgramFeedResponse } from "@/domain/acroxtv-feed";
import type { SocialContentItem } from "@/domain/social-content";
import { publicEnv } from "@/lib/public-env";
import mostViewedStyles from "./ProgramMostViewed.module.css";
import styles from "./ProgramPage.module.css";

const EMPTY_FEED: AcroxTvFeedResponse = {
  liveItem: null,
  latestEpisode: null,
  topEpisode: null,
  episodes: [],
  instagram: [],
  youtubeError: false,
  instagramError: false
};

const mapEpisodeToSocialItem = (item: EpisodeItem): SocialContentItem => ({
  id: `youtube-${item.videoId}`,
  platform: "youtube",
  title: item.title,
  url: item.watchUrl,
  thumbnailUrl: item.thumbnailUrl,
  publishedAt: item.publishedAt
});

const AcroxTvMediaSection = () => {
  const [data, setData] = useState<AcroxTvFeedResponse>(EMPTY_FEED);
  const [loading, setLoading] = useState(true);
  const [isLatestPreviewOpen, setIsLatestPreviewOpen] = useState(false);
  const streamingPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const parsed = await loadAcroxTvFeedClient();
        if (!cancelled) {
          setData(parsed);
        }
      } catch {
        if (!cancelled) {
          setData({
            ...EMPTY_FEED,
            youtubeError: true,
            instagramError: true
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const topEpisodeItems = useMemo(
    () => (data.topEpisode ? [mapEpisodeToSocialItem(data.topEpisode)] : []),
    [data.topEpisode]
  );
  const episodeItems = useMemo(
    () => data.episodes.slice(0, 5).map(mapEpisodeToSocialItem),
    [data.episodes]
  );
  const instagramItems = useMemo(() => data.instagram.slice(0, 5), [data.instagram]);

  const latestFallback = !data.liveItem && data.latestEpisode ? data.latestEpisode : null;
  const activeVideo = data.liveItem ?? latestFallback;
  const isLatestEpisodeMode = Boolean(latestFallback && !data.liveItem);
  const shouldRenderInlinePlayer = Boolean(data.liveItem) || (isLatestEpisodeMode && isLatestPreviewOpen);

  useEffect(() => {
    setIsLatestPreviewOpen(false);
  }, [latestFallback?.videoId, data.liveItem?.videoId]);

  useEffect(() => {
    if (!isLatestEpisodeMode || !isLatestPreviewOpen) return;

    const closePreview = () => setIsLatestPreviewOpen(false);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePreview();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const root = streamingPanelRef.current;
      if (!root) return;
      const target = event.target as Node | null;
      if (!target) return;
      if (!root.contains(target)) {
        closePreview();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, { capture: true });
    };
  }, [isLatestEpisodeMode, isLatestPreviewOpen]);

  if (loading) {
    return (
      <div className="live-stream-panel loading">
        <p>Cargando stream de YouTube...</p>
      </div>
    );
  }

  return (
    <>
      {latestFallback ? (
        <p className="content-kicker-line live-episode-kicker">
          ULTIMO EPISODIO
        </p>
      ) : null}
      <div
        ref={streamingPanelRef}
        className={`live-stream-panel${activeVideo ? "" : " empty"}${isLatestEpisodeMode ? " is-latest-episode" : ""}`}
      >
        {activeVideo ? (
          shouldRenderInlinePlayer ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${activeVideo.videoId}?rel=0&modestbranding=1`}
              title={activeVideo.title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              className="live-stream-preview-trigger"
              onClick={() => setIsLatestPreviewOpen(true)}
              aria-label={`Reproducir ${activeVideo.title}`}
              aria-expanded={isLatestPreviewOpen}
            >
              <span className="live-stream-preview-media">
                <Image
                  src={activeVideo.thumbnailUrl}
                  alt={activeVideo.title}
                  fill
                  sizes="(max-width: 900px) 100vw, 980px"
                  priority
                  loading="eager"
                />
                <span className="inline-play-badge">Reproducir</span>
              </span>
              <span className="sr-only">Presiona Escape para cerrar el reproductor.</span>
            </button>
          )
        ) : (
          <div className="live-fallback">
            <div className="live-fallback-copy">
              <h3>
                <TvGhostIcon className="live-fallback-tv-icon" />
                Streaming en vivo
              </h3>
              <p>Ahora no hay transmisión disponible. Ve al canal para ver nuestro contenido reciente.</p>
            </div>
            <a
              href={publicEnv.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="live-fallback-cta"
            >
              <YouTubeIcon />
              <span>Ir al canal de YouTube</span>
            </a>
          </div>
        )}
      </div>

      <div className="social-feeds-stack social-feeds-stack--three" data-reveal>
        <SocialCarousel
          title="MAS VISTO"
          platform="youtube"
          items={topEpisodeItems}
          isLoading={false}
          emptyMessage="Todavía no hay contenido disponible."
          integrationErrorMessage="No pudimos cargar el contenido en este momento."
          hasIntegrationError={data.youtubeError}
          fallbackHref={publicEnv.youtubeUrl}
          fallbackCtaLabel="Ir al canal de YouTube"
          showIndicators={false}
        />
        <SocialCarousel
          title="EPISODIOS"
          platform="youtube"
          items={episodeItems}
          isLoading={false}
          emptyMessage="Todavía no hay contenido disponible."
          integrationErrorMessage="No pudimos cargar el contenido en este momento."
          hasIntegrationError={data.youtubeError}
          fallbackHref={publicEnv.youtubeUrl}
          fallbackCtaLabel="Ir al canal de YouTube"
          showIndicators={false}
        />
        <SocialCarousel
          title="INSTAGRAM"
          platform="instagram"
          items={instagramItems}
          isLoading={false}
          emptyMessage="Todavía no hay contenido disponible."
          integrationErrorMessage="No pudimos cargar el contenido en este momento."
          hasIntegrationError={data.instagramError}
          fallbackHref={publicEnv.instagramUrl}
          fallbackCtaLabel="Ir al perfil de Instagram"
          showIndicators={false}
        />
      </div>
    </>
  );
};

export default AcroxTvMediaSection;

type ProgramMediaSectionProps = { programSlug: string };

const episodeItems = (surface: MediaSurface<EpisodeItem[]>) => ("items" in surface ? surface.items : []);

const unavailableProgramFeed = (programSlug: string): ProgramFeedResponse => ({
  programSlug,
  episodes: { state: "unavailable" },
  instagram: { state: "unavailable" },
  live: { state: "unavailable" }
});

const youtubeEmbedUrl = (episode: EpisodeItem) =>
  `https://www.youtube-nocookie.com/embed/${episode.videoId}?rel=0&modestbranding=1&autoplay=1`;

type ProgramEpisodePreviewProps = {
  episode: EpisodeItem;
  isOpen: boolean;
  playerRef: RefObject<HTMLDivElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
};

const ProgramEpisodePreview = ({ episode, isOpen, playerRef, triggerRef, onOpen }: ProgramEpisodePreviewProps) => (
  <div id="program-featured-player" ref={playerRef} className="program-latest-preview">
    {isOpen ? (
      <iframe
        key={episode.videoId}
        src={youtubeEmbedUrl(episode)}
        title={episode.title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    ) : (
      <button
        ref={triggerRef}
        type="button"
        onClick={onOpen}
        aria-label={`Reproducir ${episode.title}`}
        aria-expanded={isOpen}
      >
        <Image src={episode.thumbnailUrl} alt={episode.title} fill sizes="(max-width: 700px) 100vw, 800px" loading="lazy" />
        <span className="inline-play-badge">Reproducir</span>
      </button>
    )}
  </div>
);

const ProgramInstagramUnavailableCard = () => (
  <section className="platform-block instagram" aria-label="Instagram" aria-live="polite">
    <article className="social-card program-instagram-unavailable-card">
      <div className="social-image-wrap program-instagram-unavailable-media">
        <span className="media-platform-badge instagram">Instagram</span>
        <span className="program-instagram-unavailable-icon" aria-hidden="true"><InstagramIcon /></span>
        <p>Instagram aún no está disponible para este programa.</p>
      </div>
    </article>
  </section>
);

export const ProgramMediaSection = ({ programSlug }: ProgramMediaSectionProps) => {
  const [feed, setFeed] = useState<ProgramFeedResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadProgramFeedClient(programSlug).then((response) => {
      if (!cancelled) setFeed(response.programSlug === programSlug ? response : unavailableProgramFeed(programSlug));
    });
    return () => { cancelled = true; };
  }, [programSlug]);

  if (feed?.programSlug !== programSlug) return <section id="ultimo-programa" className="program-media" aria-label="Último episodio"><p className="program-media-loading">Cargando programación...</p></section>;
  return <ScopedProgramMedia key={programSlug} feed={feed} />;
};

const ScopedProgramMedia = ({ feed }: { feed: ProgramFeedResponse }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<"closed" | "featured" | "ranking">("closed");
  const playerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLButtonElement | null>(null);
  const rankingRef = useRef<HTMLElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  const episodes = episodeItems(feed.episodes);
  const latestEpisode = episodes[0];
  const mostViewed = useMemo(() => [...episodes].sort((left, right) => right.viewCount - left.viewCount), [episodes]);
  const isEpisodeState = feed.episodes.state === "available" || feed.episodes.state === "stale";
  const featuredEpisode = episodes.find((episode) => episode.videoId === selectedId) ?? latestEpisode;
  const isArchive = featuredEpisode?.videoId !== latestEpisode?.videoId;
  const isOpen = playback !== "closed";
  const showClose = isOpen && (playback === "ranking" || isArchive);

  const closePreview = useCallback(() => {
    setPlayback("closed");
    requestAnimationFrame(() => {
      const origin = returnFocusRef.current;
      (origin?.isConnected ? origin : triggerRef.current)?.focus();
    });
  }, []);

  const playRankedEpisode = (episode: EpisodeItem, origin: HTMLButtonElement) => {
    returnFocusRef.current = origin;
    setSelectedId(episode.videoId);
    setPlayback("ranking");
    requestAnimationFrame(() => closeRef.current?.focus());
  };

  const resetLatest = () => {
    setSelectedId(null);
    setPlayback("closed");
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePreview();
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && ![playerRef, rankingRef, actionsRef].some((ref) => ref.current?.contains(target))) closePreview();
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, { capture: true });
    };
  }, [isOpen, closePreview]);

  return (
    <section className="program-media" aria-label="Programación del programa">
      <section className="program-media-row" aria-label="Medios del programa">
        <section id="ultimo-programa" className="program-latest-section" aria-label="Último episodio">
          <div className={mostViewedStyles.featuredHeading}>
            <p className={`${styles.latestEyebrow} program-media-heading`}>{isArchive ? "Episodio seleccionado" : "Último episodio"}</p>
            {showClose || isArchive ? (
              <div className={mostViewedStyles.actions} ref={actionsRef}>
                {showClose ? <button ref={closeRef} type="button" onClick={closePreview}>Cerrar reproductor</button> : null}
                {isArchive ? <button type="button" onClick={resetLatest}>Volver al último</button> : null}
              </div>
            ) : null}
          </div>
          <div className="program-latest" data-reveal="program-latest">
            {feed.episodes.state === "error" ? (
              <p className="program-media-error" role="alert">
                No pudimos cargar la programación de YouTube para este programa.
              </p>
            ) : featuredEpisode ? (
              <ProgramEpisodePreview
                episode={featuredEpisode}
                isOpen={isOpen}
                playerRef={playerRef}
                triggerRef={triggerRef}
                onOpen={() => {
                  returnFocusRef.current = null;
                  setPlayback("featured");
                  if (isArchive) requestAnimationFrame(() => closeRef.current?.focus());
                }}
              />
            ) : (
              <p className="program-empty-message">{isEpisodeState ? "No hay episodios atribuidos a este programa." : "La programación de YouTube aún no está disponible para este programa."}</p>
            )}
          </div>
          {isArchive ? <p className={mostViewedStyles.featuredTitle} role="status">{featuredEpisode.title}</p> : null}
        </section>
        <div className="social-feeds-stack social-feeds-stack--three program-media-row__cards">
         {isEpisodeState && mostViewed.length ? (
           <section ref={rankingRef} className={mostViewedStyles.section} aria-label="Más visto" data-reveal="program-most-viewed">
             <h2 className="program-media-heading">Más visto</h2>
             <ol
               className={mostViewedStyles.list}
               role="list"
               aria-label="Ranking por reproducciones"
               tabIndex={mostViewed.length > 3 ? 0 : undefined}
             >
               {mostViewed.map((episode, index) => (
                 <li key={episode.videoId}>
                   <button
                     type="button"
                     className={mostViewedStyles.row}
                     aria-label={`Reproducir ${episode.title}`}
                     aria-controls="program-featured-player"
                     aria-current={selectedId === episode.videoId || undefined}
                     onClick={(event) => playRankedEpisode(episode, event.currentTarget)}
                   >
                     <span className={mostViewedStyles.rank} aria-hidden="true">{index + 1}</span>
                     <span className={mostViewedStyles.cover} aria-hidden="true">
                       <Image src={episode.thumbnailUrl} alt="" fill sizes="(max-width: 860px) 64px, 112px" loading="lazy" />
                       <span className={mostViewedStyles.play}>
                         <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" focusable="false"><path d="M5 3v10l8-5z" /></svg>
                       </span>
                     </span>
                     <span className={mostViewedStyles.title}>{episode.title}</span>
                   </button>
                 </li>
               ))}
             </ol>
           </section>
         ) : (
           <SocialCarousel
             title="Más visto"
             platform="youtube"
             items={[]}
             isLoading={false}
             emptyMessage="No hay episodios atribuidos a este programa."
             integrationErrorMessage="No pudimos cargar la programación de YouTube para este programa."
             hasIntegrationError={feed.episodes.state === "error"}
             fallbackHref={publicEnv.youtubeUrl}
             fallbackCtaLabel="Ir al canal de YouTube"
             showIndicators={false}
             dataReveal="program-most-viewed"
             ariaLabel="Más visto"
           />
         )}
         <SocialCarousel
           title="Episodios"
           platform="youtube"
           items={isEpisodeState ? episodes.slice(0, 4).map(mapEpisodeToSocialItem) : []}
           isLoading={false}
           emptyMessage="No hay episodios atribuidos a este programa."
           integrationErrorMessage="No pudimos cargar la programación de YouTube para este programa."
           hasIntegrationError={feed.episodes.state === "error"}
           fallbackHref={publicEnv.youtubeUrl}
           fallbackCtaLabel="Ir al canal de YouTube"
           showIndicators={false}
           lazyImages
           dataReveal="program-episodes"
           ariaLabel="Episodios"
         />
         <div data-reveal="program-instagram"><ProgramInstagramUnavailableCard /></div>
        </div>
      </section>
    </section>
  );
};
