// ---------------------------------------------------------------------------
// Portal Data Hook (Google Sheets + cross-tab sync, no hardcoded mockup)
// ---------------------------------------------------------------------------

import { useState, useEffect, useCallback } from "react"
import { getAnnouncements, getTechVideos } from "./data-service"
import {
  type MockAnnouncement,
  type MockTechVideo,
  sortAnnouncementsForDisplay,
  sortVideosForDisplay,
} from "./portal-types"

export * from "./portal-types"

const ANNOUNCEMENTS_CACHE_KEY = "mazuma_sheets_announcements_v1"
const VIDEOS_CACHE_KEY = "mazuma_sheets_videos_v1"
const LEGACY_MOCK_ANN_KEY = "mazuma_mock_announcements_v1"
const LEGACY_MOCK_VID_KEY = "mazuma_mock_videos_v1"
const PORTAL_SYNC_EVENT = "mazuma-portal-data-updated"

function readCachedAnnouncements(): MockAnnouncement[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(ANNOUNCEMENTS_CACHE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return sortAnnouncementsForDisplay(parsed)
    }
  } catch {}
  return []
}

function writeCachedAnnouncements(list: MockAnnouncement[]) {
  if (typeof window === "undefined") return
  try {
    const sorted = sortAnnouncementsForDisplay(list)
    localStorage.setItem(ANNOUNCEMENTS_CACHE_KEY, JSON.stringify(sorted))
    window.dispatchEvent(new Event(PORTAL_SYNC_EVENT))
  } catch {}
}

function readCachedVideos(): MockTechVideo[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(VIDEOS_CACHE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return sortVideosForDisplay(parsed)
    }
  } catch {}
  return []
}

function writeCachedVideos(list: MockTechVideo[]) {
  if (typeof window === "undefined") return
  try {
    const sorted = sortVideosForDisplay(list)
    localStorage.setItem(VIDEOS_CACHE_KEY, JSON.stringify(sorted))
    window.dispatchEvent(new Event(PORTAL_SYNC_EVENT))
  } catch {}
}

export function usePortalData() {
  const [announcements, setAnnouncementsState] = useState<MockAnnouncement[]>([])
  const [videos, setVideosState] = useState<MockTechVideo[]>([])
  const [loading, setLoading] = useState(true)

  const syncFromCache = useCallback(() => {
    setAnnouncementsState(readCachedAnnouncements())
    setVideosState(readCachedVideos())
  }, [])

  const fetchFromSheets = useCallback(async (force = false) => {
    setLoading(true)
    try {
      const [anns, vids] = await Promise.all([
        getAnnouncements(force),
        getTechVideos(force),
      ])
      const sortedAnns = sortAnnouncementsForDisplay(anns)
      const sortedVids = sortVideosForDisplay(vids)
      setAnnouncementsState(sortedAnns)
      setVideosState(sortedVids)
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(ANNOUNCEMENTS_CACHE_KEY, JSON.stringify(sortedAnns))
          localStorage.setItem(VIDEOS_CACHE_KEY, JSON.stringify(sortedVids))
        } catch {}
      }
    } catch (err) {
      console.error("Failed to fetch portal data from Google Sheets:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Clean up legacy mockup localStorage keys
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(LEGACY_MOCK_ANN_KEY)
        localStorage.removeItem(LEGACY_MOCK_VID_KEY)
      } catch {}
    }
    syncFromCache()
    fetchFromSheets(false)
    const handleSync = () => syncFromCache()
    window.addEventListener(PORTAL_SYNC_EVENT, handleSync)
    window.addEventListener("storage", handleSync)
    return () => {
      window.removeEventListener(PORTAL_SYNC_EVENT, handleSync)
      window.removeEventListener("storage", handleSync)
    }
  }, [syncFromCache, fetchFromSheets])

  return {
    announcements,
    videos,
    loading,
    refresh: () => fetchFromSheets(true),
    setAnnouncements: (next: MockAnnouncement[]) => {
      writeCachedAnnouncements(next)
      setAnnouncementsState(sortAnnouncementsForDisplay(next))
    },
    setVideos: (next: MockTechVideo[]) => {
      writeCachedVideos(next)
      setVideosState(sortVideosForDisplay(next))
    },
  }
}
