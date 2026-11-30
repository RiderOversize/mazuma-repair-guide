"use client"

import { useEffect, useRef, useState } from "react"
import { Play, Pause, VolumeX, Volume2, Loader2 } from "lucide-react"

interface CustomYouTubePlayerProps {
  videoUrl: string
}

interface YTPlayerInstance {
  playVideo: () => void
  pauseVideo: () => void
  mute: () => void
  unMute: () => void
  isMuted: () => boolean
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

    // Fallback if YouTube IFrame API script is blocked or slow
    const apiTimeout = setTimeout(() => {
      if (!cancelled && !playerRef.current) {
        setApiFailed(true)
      }
    }, 4500)

    loadYouTubeIframeAPI(() => {
      if (cancelled || !wrapperRef.current || !window.YT?.Player) return
      clearTimeout(apiTimeout)

      // Create a fresh inner mount element because YT.Player replaces it with <iframe>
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
            controls: 1,
            enablejsapi: 1,
            origin: typeof window !== "undefined" ? window.location.origin : "",
          },
          events: {
            onReady: (event) => {
              if (cancelled) return
              setApiReady(true)
              try {
                const iframe = event.target.getIframe()
                if (iframe) {
                  iframe.style.width = "100%"
                  iframe.style.height = "100%"
                  iframe.style.border = "0"
                  iframe.style.display = "block"
                  iframe.setAttribute(
                    "allow",
                    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  )
                  iframe.setAttribute("allowfullscreen", "true")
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
                // PLAYING
                setIsPlaying(true)
                setHasStarted(true)
                if (muteFallbackTimerRef.current) {
                  clearTimeout(muteFallbackTimerRef.current)
                  muteFallbackTimerRef.current = null
                }
              } else if (event.data === 3) {
                // BUFFERING
                setHasStarted(true)
              } else if (event.data === 2 || event.data === 0) {
                // PAUSED or ENDED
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

      // If mobile Safari/WebView blocks unmuted postMessage autoplay, auto-fallback to muted play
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

  // Fallback standard iframe if YT.Player script couldn't load
  if (apiFailed) {
    return (
      <div className="w-full h-full bg-black">
        <iframe
          key={videoId}
          src={`https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1`}
          className="w-full h-full border-0 block"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          title="วิดีโอเทคนิคช่าง Mazuma"
        />
      </div>
    )
  }

  return (
    <div key={videoId} className="relative w-full h-full bg-black overflow-hidden">
      {/* YouTube Iframe Container */}
      <div ref={wrapperRef} className="w-full h-full" />

      {/* Click-to-Play Poster Overlay (works 100% on Mobile & Chrome DevTools Mobile Emulation) */}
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

      {/* Top-Right Compact Play/Pause Control (accessible even when iframe touch is quirky in simulators) */}
      {hasStarted && apiReady && (
        <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleMute}
            className="flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-md hover:bg-black/90 transition-colors shadow-lg"
            title={isMuted ? "เปิดเสียง" : "ปิดเสียง"}
            aria-label={isMuted ? "เปิดเสียง" : "ปิดเสียง"}
          >
            {isMuted ? (
              <>
                <VolumeX className="size-3.5 text-rose-400" />
                <span>เปิดเสียง</span>
              </>
            ) : (
              <Volume2 className="size-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={handleTogglePlayPause}
            className="flex size-8 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-md hover:bg-black/90 transition-colors shadow-lg"
            title={isPlaying ? "หยุดชั่วคราว" : "เล่นต่อ"}
            aria-label={isPlaying ? "หยุดชั่วคราว" : "เล่นต่อ"}
          >
            {isPlaying ? (
              <Pause className="size-4 fill-white" />
            ) : (
              <Play className="size-4 fill-white ml-0.5" />
            )}
          </button>
        </div>
      )}
    </div>
  )
}
