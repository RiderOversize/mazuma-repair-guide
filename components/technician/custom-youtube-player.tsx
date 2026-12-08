"use client"

import { useEffect, useRef, useState } from "react"
import { Play, Pause, VolumeX, Volume2, Maximize2, Minimize2, Loader2 } from "lucide-react"

interface CustomYouTubePlayerProps {
  videoUrl: string
}

interface YTPlayerInstance {
  playVideo: () => void
  pauseVideo: () => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  mute: () => void
  unMute: () => void
  isMuted: () => boolean
  getCurrentTime: () => number
  getDuration: () => number
  getPlayerState: () => number
  getIframe: () => HTMLIFrameElement
  destroy: () => void
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string
          width?: string | number
          height?: string | number
          playerVars?: Record<string, string | number>
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void
            onError?: (event: { data: number }) => void
          }
        }
      ) => YTPlayerInstance
    }
    onYouTubeIframeAPIReady?: () => void
    __ytApiCallbacks?: Array<() => void>
  }
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00"
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, "0")}`
}

function loadYouTubeIframeAPI(callback: () => void) {
  if (typeof window === "undefined") return
  if (window.YT && window.YT.Player) {
    callback()
    return
  }

  if (!window.__ytApiCallbacks) {
    window.__ytApiCallbacks = []
  }
  window.__ytApiCallbacks.push(callback)

  const prevReady = window.onYouTubeIframeAPIReady
  window.onYouTubeIframeAPIReady = () => {
    if (prevReady && prevReady !== window.onYouTubeIframeAPIReady) {
      try {
        prevReady()
      } catch {}
    }
    const cbs = window.__ytApiCallbacks || []
    window.__ytApiCallbacks = []
    cbs.forEach((cb) => {
      try {
        cb()
      } catch {}
    })
  }

  if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
    const tag = document.createElement("script")
    tag.src = "https://www.youtube.com/iframe_api"
    tag.async = true
    document.head.appendChild(tag)
  }
}

export function extractYouTubeId(videoUrl: string): string {
  let videoId = ""
  try {
    const trimmed = (videoUrl || "").trim()
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    const urlObj = new URL(normalized)
    if (urlObj.hostname.includes("youtube.com")) {
      if (urlObj.pathname === "/watch") {
        videoId = urlObj.searchParams.get("v") || ""
      } else if (urlObj.pathname.startsWith("/embed/")) {
        videoId = urlObj.pathname.split("/embed/")[1]?.split("/")[0]?.split("?")[0] || ""
      } else if (urlObj.pathname.startsWith("/shorts/")) {
        videoId = urlObj.pathname.split("/shorts/")[1]?.split("/")[0]?.split("?")[0] || ""
      } else if (urlObj.pathname.startsWith("/live/")) {
        videoId = urlObj.pathname.split("/live/")[1]?.split("/")[0]?.split("?")[0] || ""
      }
    } else if (urlObj.hostname === "youtu.be") {
      videoId = urlObj.pathname.slice(1).split("/")[0]?.split("?")[0] || ""
    }
  } catch {
    videoId = ""
  }
  if (!videoId && /^[a-zA-Z0-9_-]{11}$/.test((videoUrl || "").trim())) {
    videoId = (videoUrl || "").trim()
  }
  return videoId
}

export function CustomYouTubePlayer({ videoUrl }: CustomYouTubePlayerProps) {
  const videoId = extractYouTubeId(videoUrl)
  const containerRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YTPlayerInstance | null>(null)
  const wantsToPlayRef = useRef(false)
  const playerStateRef = useRef<number>(-1)
  const muteFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [apiReady, setApiReady] = useState(false)
  const [apiFailed, setApiFailed] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Block clipboard copy while player is active
  useEffect(() => {
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault()
      if (e.clipboardData) {
        e.clipboardData.setData("text/plain", "")
      }
    }
    document.addEventListener("copy", handleCopy, true)

    let originalWriteText: ((text: string) => Promise<void>) | null = null
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      originalWriteText = navigator.clipboard.writeText.bind(navigator.clipboard)
      navigator.clipboard.writeText = async () => Promise.resolve()
    }

    return () => {
      document.removeEventListener("copy", handleCopy, true)
      if (originalWriteText && typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText = originalWriteText
      }
    }
  }, [])

  // Sync native fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false)
      }
    }
    document.addEventListener("fullscreenchange", onFsChange)
    return () => document.removeEventListener("fullscreenchange", onFsChange)
  }, [])

  // Poll playback progress while playing
  useEffect(() => {
    if (!hasStarted || !apiReady) return
    const interval = setInterval(() => {
      const player = playerRef.current
      if (!player) return
      try {
        const cur = player.getCurrentTime?.() || 0
        const dur = player.getDuration?.() || 0
        if (dur > 0) setDuration(dur)
        setCurrentTime(cur)
      } catch {}
    }, 300)
    return () => clearInterval(interval)
  }, [hasStarted, apiReady])

  useEffect(() => {
    if (!videoId) return

    let cancelled = false
    wantsToPlayRef.current = false
    playerStateRef.current = -1
    setApiReady(false)
    setApiFailed(false)
    setHasStarted(false)
    setIsPlaying(false)
    setIsMuted(false)
    setCurrentTime(0)
    setDuration(0)

    const apiTimeout = setTimeout(() => {
      if (!cancelled && !playerRef.current) {
        setApiFailed(true)
      }
    }, 4500)

    loadYouTubeIframeAPI(() => {
      if (cancelled || !wrapperRef.current || !window.YT?.Player) return
      clearTimeout(apiTimeout)

      wrapperRef.current.innerHTML = ""
      const targetEl = document.createElement("div")
      targetEl.style.width = "100%"
      targetEl.style.height = "100%"
      wrapperRef.current.appendChild(targetEl)

      try {
        playerRef.current = new window.YT.Player(targetEl, {
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            enablejsapi: 1,
            origin: typeof window !== "undefined" ? window.location.origin : "",
          },
          events: {
            onReady: (event) => {
              if (cancelled) return
              setApiReady(true)
              try {
                const dur = event.target.getDuration?.() || 0
                if (dur > 0) setDuration(dur)
                const iframe = event.target.getIframe()
                if (iframe) {
                  iframe.style.width = "100%"
                  iframe.style.height = "100%"
                  iframe.style.border = "0"
                  iframe.style.display = "block"
                  // Disable all pointer/touch events on the YouTube iframe itself
                  iframe.style.pointerEvents = "none"
                  iframe.setAttribute("tabindex", "-1")
                  iframe.setAttribute(
                    "allow",
                    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  )
                }
              } catch {}

              if (wantsToPlayRef.current) {
                try {
                  event.target.playVideo()
                } catch {}
              }
            },
            onStateChange: (event) => {
              if (cancelled) return
              playerStateRef.current = event.data
              if (event.data === 1) {
                setIsPlaying(true)
                setHasStarted(true)
                try {
                  const dur = event.target.getDuration?.() || 0
                  if (dur > 0) setDuration(dur)
                } catch {}
                if (muteFallbackTimerRef.current) {
                  clearTimeout(muteFallbackTimerRef.current)
                  muteFallbackTimerRef.current = null
                }
              } else if (event.data === 3) {
                setHasStarted(true)
              } else if (event.data === 2 || event.data === 0) {
                setIsPlaying(false)
              }
            },
            onError: () => {
              if (!cancelled) {
                setApiFailed(true)
              }
            },
          },
        })
      } catch {
        setApiFailed(true)
      }
    })

    return () => {
      cancelled = true
      clearTimeout(apiTimeout)
      if (muteFallbackTimerRef.current) {
        clearTimeout(muteFallbackTimerRef.current)
        muteFallbackTimerRef.current = null
      }
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {}
        playerRef.current = null
      }
    }
  }, [videoId])

  if (!videoId) {
    return (
      <div className="flex w-full h-full items-center justify-center bg-zinc-900 text-zinc-400 text-xs">
        ไม่พบวิดีโอหรือลิงก์ไม่ถูกต้อง
      </div>
    )
  }

  const handlePosterPlay = () => {
    wantsToPlayRef.current = true
    setHasStarted(true)

    const player = playerRef.current
    if (player && apiReady) {
      try {
        player.playVideo()
      } catch {}

      if (muteFallbackTimerRef.current) clearTimeout(muteFallbackTimerRef.current)
      muteFallbackTimerRef.current = setTimeout(() => {
        if (playerStateRef.current !== 1 && playerStateRef.current !== 3) {
          try {
            player.mute()
            player.playVideo()
            setIsMuted(true)
          } catch {}
        }
      }, 650)
    }
  }

  const handleTogglePlayPause = () => {
    const player = playerRef.current
    if (!player) return
    try {
      const state = player.getPlayerState()
      if (state === 1) {
        player.pauseVideo()
      } else {
        player.playVideo()
      }
    } catch {}
  }

  const handleToggleMute = () => {
    const player = playerRef.current
    if (!player) return
    try {
      if (isMuted || player.isMuted()) {
        player.unMute()
        setIsMuted(false)
      } else {
        player.mute()
        setIsMuted(true)
      }
    } catch {}
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value)
    setCurrentTime(nextTime)
    try {
      playerRef.current?.seekTo(nextTime, true)
    } catch {}
  }

  const handleToggleFullscreen = async () => {
    const el = containerRef.current as any
    if (!el) return
    try {
      if (!document.fullscreenElement && !isFullscreen) {
        if (el.requestFullscreen) {
          await el.requestFullscreen()
          setIsFullscreen(true)
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen()
          setIsFullscreen(true)
        } else {
          setIsFullscreen(true)
        }
      } else {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen()
        }
        setIsFullscreen(false)
      }
    } catch {
      setIsFullscreen((prev) => !prev)
    }
  }

  // Fallback if YouTube IFrame API script is blocked: render locked-down embed with full shields
  if (apiFailed) {
    return (
      <div
        ref={containerRef}
        className="relative w-full h-full bg-black overflow-hidden select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <iframe
          key={videoId}
          src={`https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1&fs=0`}
          className="w-full h-full border-0 block"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          title="วิดีโอเทคนิคช่าง Mazuma"
        />
        <div
          className="absolute top-0 inset-x-0 h-16 bg-transparent z-20 pointer-events-auto"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-40 h-14 bg-transparent z-20 pointer-events-auto"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
        />
        <div
          className="absolute bottom-0 right-0 w-40 h-14 bg-transparent z-20 pointer-events-auto"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
        />
      </div>
    )
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  return (
    <div
      ref={containerRef}
      key={videoId}
      className={
        isFullscreen
          ? "fixed inset-0 z-[200] bg-black overflow-hidden select-none"
          : "relative w-full h-full bg-black overflow-hidden select-none"
      }
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* YouTube Iframe Container (pointer-events disabled so no YouTube links/share can ever be clicked) */}
      <div ref={wrapperRef} className="w-full h-full pointer-events-none" />

      {/* Full-Screen Transparent Interaction Shield (toggles Play/Pause on tap; blocks 100% of iframe clicks) */}
      {hasStarted && (
        <div
          role="button"
          tabIndex={0}
          onClick={handleTogglePlayPause}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault()
              handleTogglePlayPause()
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="absolute inset-0 z-20 bg-transparent cursor-pointer flex items-center justify-center"
          aria-label={isPlaying ? "หยุดชั่วคราว" : "เล่นต่อ"}
        >
          {!isPlaying && apiReady && (
            <div className="flex size-14 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md shadow-xl border border-white/20">
              <Play className="size-7 fill-white ml-0.5" />
            </div>
          )}
        </div>
      )}

      {/* Click-to-Play Poster Overlay (works 100% on Mobile, Tablet & Desktop) */}
      {!hasStarted && (
        <button
          type="button"
          onClick={handlePosterPlay}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black group cursor-pointer focus:outline-none"
          aria-label="เล่นวิดีโอ"
        >
          <img
            src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
            alt="Video thumbnail"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:opacity-75 transition-opacity"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/40" />
          <div className="relative z-10 flex items-center justify-center size-16 rounded-2xl bg-rose-600 text-white shadow-2xl group-hover:scale-105 group-active:scale-95 transition-transform">
            {!apiReady && wantsToPlayRef.current ? (
              <Loader2 className="size-7 animate-spin" />
            ) : (
              <Play className="size-8 fill-white ml-1" />
            )}
          </div>
          <span className="relative z-10 mt-2.5 rounded-full bg-black/65 backdrop-blur-md px-3.5 py-1 text-xs font-bold text-white border border-white/15">
            แตะเพื่อเล่นวิดีโอ
          </span>
        </button>
      )}

      {/* Custom In-App Bottom Control Bar (replaces YouTube's Share/YouTube-link bar completely) */}
      {hasStarted && apiReady && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-0 inset-x-0 z-30 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pt-6 pb-2 space-y-1.5"
        >
          {/* Seek Bar */}
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.5}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1.5 accent-rose-600 cursor-pointer rounded-full block"
            style={{
              background: `linear-gradient(to right, #e11d48 ${progressPct}%, rgba(255,255,255,0.3) ${progressPct}%)`,
            }}
            aria-label="แถบเวลาวิดีโอ"
          />

          {/* Controls Row */}
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlayPause}
                className="flex size-7 items-center justify-center rounded-full hover:bg-white/15 transition-colors"
                aria-label={isPlaying ? "หยุดชั่วคราว" : "เล่นต่อ"}
              >
                {isPlaying ? (
                  <Pause className="size-4 fill-white" />
                ) : (
                  <Play className="size-4 fill-white ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="flex items-center gap-1 rounded-full px-1.5 py-1 text-[11px] font-bold hover:bg-white/15 transition-colors"
                aria-label={isMuted ? "เปิดเสียง" : "ปิดเสียง"}
              >
                {isMuted ? (
                  <>
                    <VolumeX className="size-4 text-rose-400" />
                    <span className="text-rose-300">เปิดเสียง</span>
                  </>
                ) : (
                  <Volume2 className="size-4" />
                )}
              </button>

              <span className="text-[11px] font-mono text-white/90">
                {formatSeconds(currentTime)} / {formatSeconds(duration)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="flex size-7 items-center justify-center rounded-full hover:bg-white/15 transition-colors"
              aria-label={isFullscreen ? "ย่อหน้าจอ" : "เต็มหน้าจอ"}
            >
              {isFullscreen ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
