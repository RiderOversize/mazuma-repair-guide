// ---------------------------------------------------------------------------
// Portal Types, Categories, Presets, and Sorting Helpers
// Kept free of React / server-only imports so both client & server can share.
// ---------------------------------------------------------------------------

export type AnnouncementType = "urgent" | "news" | "update" | "training"

export interface MockAnnouncement {
  id: string
  type: AnnouncementType
  badgeLabel: string
  title: string
  summary: string
  content: string[]
  dateLabel: string
  createdAt: string
  author: string
  isPinned?: boolean
  relatedModelCodes?: string[]
  checklist?: string[]
  pdfUrl?: string
  pdfLabel?: string
}

export interface VideoChapter {
  timeSeconds: number
  timeLabel: string
  title: string
}

export type VideoCategory =
  | "ทั้งหมด"
  | "เครื่องทำน้ำอุ่น-ร้อน"
  | "เครื่องกรองน้ำ"
  | "เทคนิคตรวจเช็ค"
  | "ความปลอดภัย"

export interface MockTechVideo {
  id: string
  title: string
  description: string
  category: Exclude<VideoCategory, "ทั้งหมด">
  duration: string
  durationSeconds: number
  viewsLabel: string
  publishedAt: string
  createdAt?: string
  instructor: string
  instructorRole: string
  badgeText?: string
  thumbnailVariant: "heater" | "filter" | "elcb" | "pump" | "ro" | "wiring"
  accentFrom: string
  accentTo: string
  /** Optional real YouTube URL */
  youtubeUrl?: string
  likes: number
  relatedTools: string[]
  chapters: VideoChapter[]
}

export const VIDEO_CATEGORIES: VideoCategory[] = [
  "ทั้งหมด",
  "เครื่องทำน้ำอุ่น-ร้อน",
  "เครื่องกรองน้ำ",
  "เทคนิคตรวจเช็ค",
  "ความปลอดภัย",
]

export const VIDEO_ACCENT_PRESETS: {
  label: string
  from: string
  to: string
  variant: MockTechVideo["thumbnailVariant"]
}[] = [
  { label: "น้ำเงิน-ฟ้า (น้ำอุ่น/ร้อน)", from: "#1d4ed8", to: "#0ea5e9", variant: "heater" },
  { label: "ฟ้าอมเขียว (กรองน้ำ RO/UF)", from: "#0891b2", to: "#2563eb", variant: "ro" },
  { label: "แดง-ส้ม (ความปลอดภัย/ELCB)", from: "#dc2626", to: "#f97316", variant: "elcb" },
  { label: "ม่วง-คราม (บอร์ด/เซนเซอร์)", from: "#4f46e5", to: "#7c3aed", variant: "wiring" },
  { label: "ฟ้าใส (เปลี่ยนไส้กรอง)", from: "#0284c7", to: "#06b6d4", variant: "filter" },
]

export function sortAnnouncementsForDisplay(list: MockAnnouncement[]): MockAnnouncement[] {
  return [...list].sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
      return a.isPinned ? -1 : 1
    }
    return (b.createdAt || "").localeCompare(a.createdAt || "")
  })
}

export function sortVideosForDisplay(list: MockTechVideo[]): MockTechVideo[] {
  return [...list].sort((a, b) => {
    return (b.createdAt || "").localeCompare(a.createdAt || "")
  })
}

export function parseDurationToSeconds(mmss: string): number {
  const parts = mmss.trim().split(":").map((n) => parseInt(n, 10))
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] * 60 + parts[1]
  }
  if (parts.length === 3 && parts.every((p) => !Number.isNaN(p))) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2]
  }
  return 300
}
