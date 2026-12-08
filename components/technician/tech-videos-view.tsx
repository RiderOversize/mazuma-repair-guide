"use client"

import { useState, useEffect, useMemo } from "react"
import {
  Play,
  Pause,
  Search,
  X,
  Bookmark,
  ThumbsUp,
  Share2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  RotateCw,
  Maximize2,
  Minimize2,
  ListVideo,
  Wrench,
  Clock,
  CheckCircle2,
  Flame,
  Filter,
  ShieldAlert,
  Cpu,
  Droplets,
  Volume2,
  VolumeX,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  usePortalData,
  VIDEO_CATEGORIES,
  type MockTechVideo,
  type VideoCategory,
} from "@/lib/mock-portal-data"
import { CustomYouTubePlayer } from "./custom-youtube-player"
import { showToast } from "@/lib/swal"

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = Math.floor(totalSeconds % 60)
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function extractYouTubeVideoId(url?: string): string {
  if (!url) return ""
  const trimmed = url.trim()
  if (!trimmed) return ""
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    const urlObj = new URL(normalized)
    if (urlObj.hostname.includes("youtube.com")) {
      if (urlObj.pathname === "/watch") {
        return urlObj.searchParams.get("v") || ""
      }
      if (urlObj.pathname.startsWith("/embed/")) {
        return urlObj.pathname.split("/embed/")[1]?.split("/")[0] || ""
      }
      if (urlObj.pathname.startsWith("/shorts/")) {
        return urlObj.pathname.split("/shorts/")[1]?.split("/")[0] || ""
      }
      if (urlObj.pathname.startsWith("/live/")) {
        return urlObj.pathname.split("/live/")[1]?.split("/")[0] || ""
      }
    } else if (urlObj.hostname === "youtu.be") {
      return urlObj.pathname.slice(1).split("/")[0] || ""
    }
  } catch {}
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed
  return ""
}

export function VideoThumbnailArt({
  video,
  compact = false,
}: {
  video: MockTechVideo
  compact?: boolean
}) {
  const ytId = extractYouTubeVideoId(video.youtubeUrl)
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [video.youtubeUrl])

  const Icon =
    video.thumbnailVariant === "heater"
      ? Flame
      : video.thumbnailVariant === "elcb"
        ? ShieldAlert
        : video.thumbnailVariant === "wiring"
          ? Cpu
          : video.thumbnailVariant === "ro"
            ? Droplets
            : Filter

  return (
    <div
      className="relative w-full h-full overflow-hidden flex items-center justify-center select-none"
      style={{
        background: `linear-gradient(135deg, ${video.accentFrom}, ${video.accentTo})`,
      }}
    >
      {ytId && !imgError ? (
        <>
          <img
            src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`}
            alt={video.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/20" />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className={cn(
                "flex items-center justify-center rounded-2xl bg-black/60 backdrop-blur-md border border-white/30 text-white shadow-xl transition-all",
                compact ? "size-8 rounded-lg" : "size-12"
              )}
            >
              <Play className={cn("fill-white ml-0.5", compact ? "size-4" : "size-6")} />
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Subtle technical grid overlay */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)",
              backgroundSize: compact ? "10px 10px" : "16px 16px",
            }}
          />
          <div className="absolute -right-6 -bottom-6 size-28 rounded-full bg-white/10 blur-xl" />
          <div className="absolute -left-4 -top-4 size-20 rounded-full bg-black/15 blur-lg" />

          {/* Center technical icon + graphic badge */}
          <div className="relative z-10 flex flex-col items-center gap-1.5 text-white px-3 text-center">
            <div
              className={cn(
                "flex items-center justify-center rounded-2xl bg-white/18 backdrop-blur-md border border-white/25 shadow-lg",
                compact ? "size-9 rounded-xl" : "size-14"
              )}
            >
              <Icon className={compact ? "size-4.5" : "size-7"} />
            </div>
            {!compact && (
              <span className="rounded-full bg-black/30 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase">
                {video.category}
              </span>
            )}
          </div>
        </>
      )}

      {/* Badge top-left */}
      {video.badgeText && !compact && (
        <span className="absolute top-2.5 left-2.5 z-10 rounded-lg bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
          {video.badgeText}
        </span>
      )}

      {/* Duration pill bottom-right (authentic YouTube style) */}
      <span
        className={cn(
          "absolute z-10 rounded-md bg-black/80 font-bold text-white tracking-tight",
          compact ? "bottom-1 right-1 px-1 py-0.5 text-[9px]" : "bottom-2.5 right-2.5 px-1.5 py-0.5 text-[11px]"
        )}
      >
        {video.duration}
      </span>
    </div>
  )
}

export function TechVideosView({ headerRight }: { headerRight?: React.ReactNode }) {
  const { videos } = usePortalData()
  const [selectedCategory, setSelectedCategory] = useState<VideoCategory>("ทั้งหมด")
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [savedOnly, setSavedOnly] = useState(false)

  const [savedIds, setSavedIds] = useState<string[]>([])
  const [likedIds, setLikedIds] = useState<string[]>([])
  const [subscribed, setSubscribed] = useState(true)

  // Active Watch / Mini-player state
  const [activeVideo, setActiveVideo] = useState<MockTechVideo | null>(null)
  const [isMinimized, setIsMinimized] = useState(false)
  const [isPlaying, setIsPlaying] = useState(true)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25 | 1.5>(1)
  const [showControls, setShowControls] = useState(true)
  const [descExpanded, setDescExpanded] = useState(false)

  // Load saved & liked videos from localStorage
  useEffect(() => {
    try {
      const s = localStorage.getItem("mazuma_saved_videos")
      if (s) setSavedIds(JSON.parse(s))
      const l = localStorage.getItem("mazuma_liked_videos")
      if (l) setLikedIds(JSON.parse(l))
    } catch {}
  }, [])

  const toggleSave = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation()
    const next = savedIds.includes(id)
      ? savedIds.filter((v) => v !== id)
      : [...savedIds, id]
    setSavedIds(next)
    try {
      localStorage.setItem("mazuma_saved_videos", JSON.stringify(next))
    } catch {}
    showToast(
      savedIds.includes(id) ? "นำออกจากวิดีโอที่บันทึกแล้ว" : "บันทึกวิดีโอไว้ดูภายหลังแล้ว",
      "success"
    )
  }

  const toggleLike = (id: string) => {
    const next = likedIds.includes(id)
      ? likedIds.filter((v) => v !== id)
      : [...likedIds, id]
    setLikedIds(next)
    try {
      localStorage.setItem("mazuma_liked_videos", JSON.stringify(next))
    } catch {}
  }

  // Simulated timer for mock video player when playing
  useEffect(() => {
    if (!activeVideo || activeVideo.youtubeUrl || !isPlaying) return
    const timer = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + playbackRate
        if (next >= activeVideo.durationSeconds) {
          setIsPlaying(false)
          return activeVideo.durationSeconds
        }
        return next
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [activeVideo, isPlaying, playbackRate])

  const openVideo = (video: MockTechVideo) => {
    setActiveVideo(video)
    setIsMinimized(false)
    setCurrentTime(0)
    setIsPlaying(true)
    setShowControls(true)
    setDescExpanded(false)
  }

  const allCategories = useMemo(() => {
    const base = VIDEO_CATEGORIES.filter((c) => c !== "ทั้งหมด")
    const extra = Array.from(new Set(videos.map((v) => v.category).filter(Boolean))).filter(
      (c) => !base.includes(c)
    )
    return ["ทั้งหมด", ...base, ...extra]
  }, [videos])

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      if (savedOnly && !savedIds.includes(v.id)) return false
      if (selectedCategory !== "ทั้งหมด" && v.category !== selectedCategory) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        return (
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.instructor.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [videos, selectedCategory, searchQuery, savedOnly, savedIds])

  const upNextVideos = useMemo(() => {
    if (!activeVideo) return []
    return videos.filter((v) => v.id !== activeVideo.id)
  }, [videos, activeVideo])

  const currentChapter = useMemo(() => {
    if (!activeVideo) return null
    let matched = activeVideo.chapters[0]
    for (const ch of activeVideo.chapters) {
      if (currentTime >= ch.timeSeconds) matched = ch
    }
    return matched
  }, [activeVideo, currentTime])

  // ---------------------------------------------------------------------------
  // YOUTUBE WATCH PAGE VIEW (when a video is open and not minimized)
  // ---------------------------------------------------------------------------
  if (activeVideo && !isMinimized) {
    const isLiked = likedIds.includes(activeVideo.id)
    const isSaved = savedIds.includes(activeVideo.id)
    const progressPct = Math.min(100, (currentTime / activeVideo.durationSeconds) * 100)

    return (
      <div className="mx-auto w-full max-w-3xl pb-24 bg-background min-h-screen">
        {/* Sticky 16:9 YouTube Player */}
        <div
          className={cn(
            "sticky top-0 z-40 w-full bg-black shadow-lg",
            isFullscreen ? "fixed inset-0 z-[120] flex flex-col justify-center" : ""
          )}
        >
          <div
            className={cn(
              "relative w-full bg-black overflow-hidden",
              isFullscreen ? "h-full" : "aspect-video"
            )}
          >
            {/* Top-left Minimize button (always accessible) */}
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false)
                setIsMinimized(true)
              }}
              className="absolute top-2.5 left-2.5 z-30 flex size-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-black/80 transition-colors shadow-lg"
              title="ย่อตัวเล่น"
              aria-label="ย่อตัวเล่น"
            >
              <ChevronDown className="size-5" />
            </button>

            {activeVideo.youtubeUrl ? (
              <CustomYouTubePlayer videoUrl={activeVideo.youtubeUrl} />
            ) : (
              <>
                <VideoThumbnailArt video={activeVideo} />

                {/* Live simulated video caption overlay */}
                <div className="absolute inset-x-0 top-12 flex justify-center px-4 pointer-events-none">
                  <div className="rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-semibold text-white/95 flex items-center gap-1.5">
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        isPlaying ? "bg-rose-500 animate-pulse" : "bg-amber-400"
                      )}
                    />
                    <span>{currentChapter?.title || activeVideo.title}</span>
                  </div>
                </div>

                {/* Top Controls (Minimize to mini-player + Mock badge) */}
                <div
                  className={cn(
                    "absolute top-0 inset-x-0 flex items-center justify-between p-2.5 bg-gradient-to-b from-black/75 to-transparent transition-opacity duration-200 z-20",
                    showControls ? "opacity-100" : "opacity-0 pointer-events-none"
                  )}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsFullscreen(false)
                      setIsMinimized(true)
                    }}
                    className="flex size-8 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70 transition-colors"
                    title="ย่อตัวเล่น"
                    aria-label="ย่อตัวเล่น"
                  >
                    <ChevronDown className="size-5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-black/50 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white/90">
                      สไลด์บทเรียน (ยังไม่ได้แนบลิงก์ YouTube)
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className="flex size-8 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70 transition-colors"
                      aria-label="เปิด/ปิดเสียง"
                    >
                      {isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPlaybackRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 1.5 : 1))
                      }
                      className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-black/70 transition-colors"
                    >
                      {playbackRate}x
                    </button>
                  </div>
                </div>

                {/* Center Transport Controls (-10s, Play/Pause, +10s) */}
                <div
                  className={cn(
                    "absolute inset-0 flex items-center justify-center gap-8 transition-opacity duration-200 z-10",
                    showControls ? "opacity-100" : "opacity-0 pointer-events-none"
                  )}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setCurrentTime((t) => Math.max(0, t - 10))}
                    className="flex size-10 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70 active:scale-90 transition-all"
                    aria-label="ถอยหลัง 10 วินาที"
                  >
                    <RotateCcw className="size-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="flex size-14 items-center justify-center rounded-full bg-black/65 border border-white/25 text-white hover:bg-black/80 active:scale-95 transition-all shadow-xl"
                    aria-label={isPlaying ? "หยุดชั่วคราว" : "เล่นวิดีโอ"}
                  >
                    {isPlaying ? (
                      <Pause className="size-7 fill-white" />
                    ) : (
                      <Play className="size-7 fill-white ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentTime((t) => Math.min(activeVideo.durationSeconds, t + 10))
                    }
                    className="flex size-10 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70 active:scale-90 transition-all"
                    aria-label="เดินหน้า 10 วินาที"
                  >
                    <RotateCw className="size-5" />
                  </button>
                </div>

                {/* Bottom Timeline Scrubber (Red YouTube Progress Bar) */}
                <div
                  className="absolute bottom-0 inset-x-0 px-3 pb-2 pt-6 bg-gradient-to-t from-black/85 via-black/40 to-transparent z-20"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-white/95 mb-1.5">
                    <span>
                      {formatTime(currentTime)}{" "}
                      <span className="text-white/60">/ {activeVideo.duration}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsFullscreen((f) => !f)}
                      className="flex size-7 items-center justify-center rounded-full hover:bg-white/15 transition-colors"
                      aria-label="เต็มหน้าจอ"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="size-4" />
                      ) : (
                        <Maximize2 className="size-4" />
                      )}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={activeVideo.durationSeconds}
                    value={currentTime}
                    onChange={(e) => setCurrentTime(Number(e.target.value))}
                    className="w-full h-1.5 accent-rose-600 cursor-pointer rounded-full"
                    style={{
                      background: `linear-gradient(to right, #e11d48 ${progressPct}%, rgba(255,255,255,0.3) ${progressPct}%)`,
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Watch Details (YouTube App Layout) */}
        <div className="px-4 pt-3.5 space-y-4">
          {/* Video Title & Expandable Description */}
          <div>
            <button
              type="button"
              onClick={() => setDescExpanded((e) => !e)}
              className="w-full text-left group"
            >
              <h1 className="font-display text-[17px] font-extrabold text-foreground leading-snug">
                {activeVideo.title}
              </h1>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
                <span>การดู {activeVideo.viewsLabel}</span>
                <span>•</span>
                <span>{activeVideo.publishedAt}</span>
                <span>•</span>
                <span className="font-bold text-foreground inline-flex items-center gap-0.5">
                  {descExpanded ? "ซ่อน" : "...เพิ่มเติม"}
                  {descExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                </span>
              </div>
            </button>

            {descExpanded && (
              <div className="mt-3 rounded-2xl bg-muted/60 border border-border/50 p-3.5 space-y-2.5 text-xs text-foreground/90 leading-relaxed animate-in fade-in duration-150">
                <p>{activeVideo.description}</p>
                {activeVideo.relatedTools.length > 0 && (
                  <div className="pt-1 border-t border-border/40">
                    <p className="font-bold text-foreground flex items-center gap-1.5 mb-1.5">
                      <Wrench className="size-3.5 text-primary" /> เครื่องมือที่ต้องเตรียม
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeVideo.relatedTools.map((tool) => (
                        <span
                          key={tool}
                          className="rounded-full bg-background border border-border/60 px-2.5 py-0.5 text-[11px] font-semibold"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Channel / Academy Bar */}
          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9.5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 font-display text-sm font-black text-white shadow-sm">
                M
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground truncate flex items-center gap-1">
                  {activeVideo.instructorRole}
                  <CheckCircle2 className="size-3.5 text-primary shrink-0" />
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {activeVideo.instructor} • {videos.length} วิดีโอ
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubscribed((s) => !s)}
              className={cn(
                "shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition-all",
                subscribed
                  ? "bg-muted text-foreground hover:bg-muted/80"
                  : "bg-foreground text-background hover:opacity-90"
              )}
            >
              {subscribed ? "ติดตามแล้ว" : "ติดตาม"}
            </button>
          </div>

          {/* YouTube Action Pill Row */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => toggleLike(activeVideo.id)}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition-all",
                isLiked
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-muted/60 border-border/50 text-foreground hover:bg-muted"
              )}
            >
              <ThumbsUp className={cn("size-3.5", isLiked && "fill-current")} />
              <span>{activeVideo.likes + (isLiked ? 1 : 0)}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleSave(activeVideo.id)}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition-all",
                isSaved
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300"
                  : "bg-muted/60 border-border/50 text-foreground hover:bg-muted"
              )}
            >
              <Bookmark className={cn("size-3.5", isSaved && "fill-current")} />
              <span>{isSaved ? "บันทึกแล้ว" : "บันทึก"}</span>
            </button>

            <button
              type="button"
              onClick={() => showToast("วิดีโอภายในองค์กร ไม่อนุญาตให้แชร์ลิงก์ภายนอก", "info")}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold bg-muted/60 border border-border/50 text-foreground hover:bg-muted transition-all"
            >
              <Share2 className="size-3.5" />
              <span>แชร์ภายใน</span>
            </button>

            <button
              type="button"
              onClick={() => setDescExpanded(true)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold bg-muted/60 border border-border/50 text-foreground hover:bg-muted transition-all"
            >
              <Wrench className="size-3.5" />
              <span>อุปกรณ์ ({activeVideo.relatedTools.length})</span>
            </button>
          </div>

          {/* Video Chapters (Timestamps) */}
          <div className="rounded-2xl border border-border/60 bg-card p-3.5 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-foreground flex items-center gap-1.5">
                <Clock className="size-4 text-primary" />
                ขั้นตอนในวิดีโอ (Chapters)
              </h2>
              <span className="text-[11px] text-muted-foreground">
                {activeVideo.chapters.length} ช่วง
              </span>
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {activeVideo.chapters.map((ch, idx) => {
                const isCurrent = currentChapter?.timeSeconds === ch.timeSeconds
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCurrentTime(ch.timeSeconds)
                      setIsPlaying(true)
                    }}
                    className={cn(
                      "shrink-0 w-44 rounded-xl border p-2.5 text-left transition-all",
                      isCurrent
                        ? "border-primary bg-primary/8 ring-1 ring-primary/20"
                        : "border-border/50 bg-muted/30 hover:bg-muted/60"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold mb-1",
                        isCurrent
                          ? "bg-primary text-primary-foreground"
                          : "bg-background text-primary border border-border/50"
                      )}
                    >
                      {ch.timeLabel}
                    </span>
                    <p className="text-xs font-semibold text-foreground line-clamp-2 leading-snug">
                      {ch.title}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Up Next (YouTube Watch Feed) */}
          <div className="space-y-2.5 pt-1">
            <h2 className="font-display text-sm font-extrabold text-foreground">
              วิดีโอคู่มือถัดไป
            </h2>
            <div className="space-y-2.5">
              {upNextVideos.map((v) => (
                <div
                  key={v.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openVideo(v)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") openVideo(v)
                  }}
                  className="flex gap-3 rounded-2xl border border-border/50 bg-card p-2 hover:bg-muted/40 transition-colors cursor-pointer active:scale-[0.99]"
                >
                  <div className="w-36 aspect-video shrink-0 rounded-xl overflow-hidden shadow-2xs">
                    <VideoThumbnailArt video={v} compact />
                  </div>
                  <div className="min-w-0 flex-1 py-0.5 flex flex-col justify-between">
                    <p className="font-display text-[13px] font-bold text-foreground leading-snug line-clamp-2">
                      {v.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate mt-1">
                      {v.instructor} • {v.viewsLabel}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // YOUTUBE FEED VIEW (Default "คู่มือและเทคนิค" Screen)
  // ---------------------------------------------------------------------------
  return (
    <div className="mx-auto w-full max-w-3xl pb-28">
      {/* YouTube-style Sticky Top Bar */}
      <div className="sticky top-0 z-30 border-b border-border/50 bg-card/95 backdrop-blur-2xl px-4 pt-3 pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-rose-600 to-red-500 text-white shadow-sm shadow-rose-500/30">
              <Play className="size-4 fill-white ml-0.5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-[17px] font-extrabold tracking-tight text-foreground leading-none truncate">
                คู่มือและเทคนิค
              </h1>
              <p className="text-[10.5px] font-medium text-muted-foreground mt-0.5">
                Mazuma TechTube • เชื่อมต่อ Google Sheets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSavedOnly((s) => !s)}
              className={cn(
                "flex size-8 items-center justify-center rounded-full border transition-colors",
                savedOnly
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-600"
                  : "bg-muted/50 border-border/60 text-muted-foreground hover:text-foreground"
              )}
              title="วิดีโอที่บันทึกไว้"
              aria-label="วิดีโอที่บันทึกไว้"
            >
              <Bookmark className={cn("size-4", savedOnly && "fill-current")} />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((o) => !o)}
              className={cn(
                "flex size-8 items-center justify-center rounded-full border transition-colors",
                searchOpen
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-muted/50 border-border/60 text-muted-foreground hover:text-foreground"
              )}
              title="ค้นหาวิดีโอ"
              aria-label="ค้นหาวิดีโอ"
            >
              <Search className="size-4" />
            </button>
            {headerRight}
          </div>
        </div>

        {/* Expandable Search Input */}
        {searchOpen && (
          <div className="relative mt-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาวิดีโอเทคนิคซ่อม, ฮีตเตอร์, ELCB, RO..."
              className="w-full rounded-full border border-border bg-muted/40 py-2 pl-10 pr-9 text-sm outline-none focus:border-primary/50 focus:bg-background"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        )}

        {/* YouTube Category Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5 pb-0.5">
          {allCategories.map((cat) => {
            const active = selectedCategory === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition-all",
                  active
                    ? "bg-foreground text-background shadow-xs"
                    : "bg-muted/70 text-foreground/80 hover:bg-muted"
                )}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </div>

      {/* Video Feed List */}
      <div className="px-4 pt-4 space-y-5">
        {filteredVideos.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card/50 p-10 text-center">
            <ListVideo className="size-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="font-display text-sm font-bold text-foreground">
              {savedOnly ? "ยังไม่มีวิดีโอที่บันทึกไว้" : "ไม่พบวิดีโอที่ค้นหา"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {savedOnly
                ? "กดไอคอน Bookmark ที่วิดีโอเพื่อบันทึกไว้ดูหน้างาน"
                : "ลองเปลี่ยนหมวดหมู่หรือคำค้นหาอื่น"}
            </p>
          </div>
        ) : (
          filteredVideos.map((video) => {
            const isSaved = savedIds.includes(video.id)
            return (
              <div
                key={video.id}
                role="button"
                tabIndex={0}
                onClick={() => openVideo(video)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") openVideo(video)
                }}
                className="group cursor-pointer space-y-2.5"
              >
                {/* 16:9 Thumbnail */}
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border/50 shadow-sm group-hover:shadow-md transition-all">
                  <VideoThumbnailArt video={video} />
                </div>

                {/* Metadata Row (YouTube Mobile Style) */}
                <div className="flex items-start gap-3 px-0.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 font-display text-xs font-black text-white shadow-xs mt-0.5">
                    M
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[14.5px] font-bold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                      {video.title}
                    </h3>
                    <p className="text-[11.5px] text-muted-foreground mt-1 truncate">
                      {video.instructor} • {video.viewsLabel} • {video.publishedAt}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => toggleSave(video.id, e)}
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full transition-colors",
                      isSaved
                        ? "text-amber-500 bg-amber-500/10"
                        : "text-muted-foreground hover:bg-muted"
                    )}
                    title="บันทึกวิดีโอ"
                    aria-label="บันทึกวิดีโอ"
                  >
                    <Bookmark className={cn("size-4", isSaved && "fill-current")} />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Floating YouTube Mini-Player when minimized */}
      {activeVideo && isMinimized && (
        <div
          onClick={() => setIsMinimized(false)}
          className="fixed bottom-18 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-[720px] z-40 flex items-center gap-3 rounded-2xl border border-border bg-card/95 backdrop-blur-xl p-2 shadow-xl cursor-pointer animate-in slide-in-from-bottom-4 duration-200"
        >
          <div className="w-24 aspect-video shrink-0 rounded-xl overflow-hidden">
            <VideoThumbnailArt video={activeVideo} compact />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-foreground truncate">{activeVideo.title}</p>
            <p className="text-[10.5px] text-muted-foreground truncate">
              {activeVideo.instructor}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="flex size-8 items-center justify-center rounded-full hover:bg-muted text-foreground"
              aria-label={isPlaying ? "หยุด" : "เล่น"}
            >
              {isPlaying ? <Pause className="size-4" /> : <Play className="size-4 fill-current" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveVideo(null)}
              className="flex size-8 items-center justify-center rounded-full hover:bg-muted text-muted-foreground"
              aria-label="ปิดตัวเล่น"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
