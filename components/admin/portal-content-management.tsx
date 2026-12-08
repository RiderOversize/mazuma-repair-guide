"use client"

import { useState, useMemo } from "react"
import {
  Megaphone,
  PlaySquare,
  Play,
  Plus,
  Search,
  Edit2,
  Trash2,
  Pin,
  PinOff,
  RotateCcw,
  X,
  AlertTriangle,
  Sparkles,
  PlayCircle,
  CheckCircle2,
  Clock,
  Wrench,
  Video as Youtube,
  Loader2,
  ListChecks,
  Tag,
  Database,
  FileText,
  ExternalLink,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { AuthUser } from "@/lib/auth"
import { showToast, confirmDelete } from "@/lib/swal"
import { logActivity } from "@/lib/activity-service"
import {
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  createTechVideo,
  updateTechVideo,
  deleteTechVideo,
} from "@/lib/data-service"
import {
  usePortalData,
  VIDEO_CATEGORIES,
  VIDEO_ACCENT_PRESETS,
  parseDurationToSeconds,
  type MockAnnouncement,
  type AnnouncementType,
  type MockTechVideo,
} from "@/lib/mock-portal-data"
import { getAnnouncementStyle } from "@/components/technician/announcements-view"
import { VideoThumbnailArt, extractYouTubeVideoId } from "@/components/technician/tech-videos-view"
import { CustomYouTubePlayer } from "@/components/technician/custom-youtube-player"

const ANNOUNCEMENT_TYPE_OPTIONS: {
  value: AnnouncementType
  label: string
  defaultBadge: string
}[] = [
    { value: "urgent", label: "ประกาศด่วน", defaultBadge: "ด่วน" },
    { value: "news", label: "ข่าวสารทั่วไป", defaultBadge: "ข่าวสาร" },
    { value: "update", label: "อัปเดตมาตรฐาน", defaultBadge: "อัปเดต" },
    { value: "training", label: "อบรม / คู่มือใหม่", defaultBadge: "อบรม" },
  ]

interface YouTubeLibraryItem {
  id: string
  name: string
  url: string
}

export function PortalContentManagement({ user }: { user: AuthUser }) {
  const {
    announcements,
    videos,
    loading,
    refresh,
    setAnnouncements,
    setVideos,
  } = usePortalData()

  const [activeTab, setActiveTab] = useState<"announcements" | "videos">("announcements")

  // Announcements state
  const [annSearch, setAnnSearch] = useState("")
  const [annFilter, setAnnFilter] = useState<"all" | AnnouncementType>("all")
  const [editingAnn, setEditingAnn] = useState<MockAnnouncement | null>(null)
  const [isAnnModalOpen, setIsAnnModalOpen] = useState(false)
  const [savingAnn, setSavingAnn] = useState(false)

  // Announcement form state
  const [annType, setAnnType] = useState<AnnouncementType>("news")
  const [annBadgeLabel, setAnnBadgeLabel] = useState("")
  const [annTitle, setAnnTitle] = useState("")
  const [annSummary, setAnnSummary] = useState("")
  const [annContentText, setAnnContentText] = useState("")
  const [annDateLabel, setAnnDateLabel] = useState("")
  const [annAuthor, setAnnAuthor] = useState("")
  const [annIsPinned, setAnnIsPinned] = useState(false)
  const [annModelCodesText, setAnnModelCodesText] = useState("")
  const [annChecklist, setAnnChecklist] = useState<string[]>([])
  const [newChecklistItem, setNewChecklistItem] = useState("")
  const [annPdfUrl, setAnnPdfUrl] = useState("")
  const [annPdfLabel, setAnnPdfLabel] = useState("")

  // Videos state
  const [vidSearch, setVidSearch] = useState("")
  const [vidCategoryFilter, setVidCategoryFilter] = useState<string>("ทั้งหมด")
  const [editingVid, setEditingVid] = useState<MockTechVideo | null>(null)
  const [isVidModalOpen, setIsVidModalOpen] = useState(false)
  const [savingVid, setSavingVid] = useState(false)
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null)

  // Video form state
  const [vidTitle, setVidTitle] = useState("")
  const [vidDesc, setVidDesc] = useState("")
  const [vidCategory, setVidCategory] = useState<string>("")
  const [isCustomVidCategory, setIsCustomVidCategory] = useState(false)
  const [customVidCategory, setCustomVidCategory] = useState("")
  const [vidDuration, setVidDuration] = useState("")
  const [vidInstructor, setVidInstructor] = useState("")
  const [vidInstructorRole, setVidInstructorRole] = useState("Mazuma Technical Academy")
  const [vidBadgeText, setVidBadgeText] = useState("")
  const [isCustomVidBadge, setIsCustomVidBadge] = useState(false)
  const [customVidBadge, setCustomVidBadge] = useState("")
  const [vidPresetIndex, setVidPresetIndex] = useState(0)
  const [vidYoutubeUrl, setVidYoutubeUrl] = useState("")
  const [vidToolsText, setVidToolsText] = useState("")
  const [vidChapters, setVidChapters] = useState<{ timeLabel: string; title: string }[]>([
    { timeLabel: "", title: "" },
  ])
  const [ytLibrary, setYtLibrary] = useState<YouTubeLibraryItem[]>([])
  const [ytLoading, setYtLoading] = useState(false)
  const [showYtPicker, setShowYtPicker] = useState(false)

  // ---------------------------------------------------------------------------
  // Filtered lists
  // ---------------------------------------------------------------------------
  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      if (annFilter !== "all" && a.type !== annFilter) return false
      if (annSearch.trim()) {
        const q = annSearch.toLowerCase()
        return (
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.author.toLowerCase().includes(q) ||
          a.relatedModelCodes?.some((c) => c.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [announcements, annFilter, annSearch])

  const allVideoCategories = useMemo(() => {
    const base = VIDEO_CATEGORIES.filter((c) => c !== "ทั้งหมด")
    const extra = Array.from(new Set(videos.map((v) => v.category).filter(Boolean))).filter(
      (c) => !base.includes(c)
    )
    return ["ทั้งหมด", ...base, ...extra]
  }, [videos])

  const allBadgeOptions = useMemo(() => {
    const base = ["ใหม่", "ยอดนิยม", "แนะนำ", "สำคัญ", "อัปเดต"]
    const extra = Array.from(
      new Set(videos.map((v) => (v.badgeText || "").trim()).filter(Boolean))
    ).filter((b) => !base.includes(b))
    return [...base, ...extra]
  }, [videos])

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      if (vidCategoryFilter !== "ทั้งหมด" && v.category !== vidCategoryFilter) return false
      if (vidSearch.trim()) {
        const q = vidSearch.toLowerCase()
        return (
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.instructor.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [videos, vidCategoryFilter, vidSearch])

  // ---------------------------------------------------------------------------
  // Announcement CRUD handlers
  // ---------------------------------------------------------------------------
  const openCreateAnnouncement = () => {
    setEditingAnn(null)
    setAnnType("urgent")
    setAnnBadgeLabel("")
    setAnnTitle("")
    setAnnSummary("")
    setAnnContentText("")
    setAnnDateLabel("")
    setAnnAuthor("")
    setAnnIsPinned(false)
    setAnnModelCodesText("")
    setAnnChecklist([])
    setNewChecklistItem("")
    setAnnPdfUrl("")
    setAnnPdfLabel("")
    setIsAnnModalOpen(true)
  }

  const openEditAnnouncement = (ann: MockAnnouncement) => {
    setEditingAnn(ann)
    setAnnType(ann.type)
    setAnnBadgeLabel(ann.badgeLabel)
    setAnnTitle(ann.title)
    setAnnSummary(ann.summary)
    setAnnContentText(ann.content.join("\n\n"))
    setAnnDateLabel(ann.dateLabel)
    setAnnAuthor(ann.author)
    setAnnIsPinned(Boolean(ann.isPinned))
    setAnnModelCodesText((ann.relatedModelCodes || []).join(", "))
    setAnnChecklist(ann.checklist || [])
    setNewChecklistItem("")
    setAnnPdfUrl(ann.pdfUrl || "")
    setAnnPdfLabel(ann.pdfLabel || "")
    setIsAnnModalOpen(true)
  }

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !annTitle.trim() ||
      !annSummary.trim() ||
      !annContentText.trim() ||
      !annAuthor.trim() ||
      !annDateLabel.trim()
    ) {
      showToast("กรุณากรอกข้อมูลและเพิ่มข้อปฏิบัติให้ครบทุกช่อง", "warning")
      return
    }

    const contentLines = annContentText
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)

    const relatedModelCodes = annModelCodesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    const payload: MockAnnouncement = {
      id: editingAnn?.id || `ann-${Date.now()}`,
      type: annType,
      badgeLabel: annBadgeLabel.trim() || "ข่าวสาร",
      title: annTitle.trim(),
      summary: annSummary.trim(),
      content: contentLines.length > 0 ? contentLines : [annSummary.trim()],
      dateLabel: annDateLabel.trim() || "วันนี้",
      createdAt: editingAnn?.createdAt || new Date().toISOString(),
      author: annAuthor.trim() || user.name || "ทีมเทคนิค Mazuma",
      isPinned: annIsPinned,
      relatedModelCodes,
      checklist: annChecklist,
      pdfUrl: annPdfUrl.trim(),
      pdfLabel: annPdfLabel.trim(),
    }

    setSavingAnn(true)
    try {
      if (editingAnn) {
        const saved = await updateAnnouncement(editingAnn.id, payload)
        setAnnouncements(announcements.map((a) => (a.id === editingAnn.id ? saved : a)))
        setIsAnnModalOpen(false)
        showToast("บันทึกการแก้ไขลง Google Sheets แล้ว", "success")
        logActivity(user, "update", "guide", saved.title, saved.id, "แก้ไขประกาศช่าง").catch(() => { })
      } else {
        const created = await createAnnouncement(payload)
        setAnnouncements([created, ...announcements])
        setIsAnnModalOpen(false)
        showToast("เพิ่มประกาศลง Google Sheets แล้ว", "success")
        logActivity(user, "create", "guide", created.title, created.id, "เพิ่มประกาศช่างใหม่").catch(() => { })
      }
    } catch (err) {
      console.error("Failed to save announcement to Google Sheets:", err)
      showToast("บันทึกข้อมูลลง Google Sheets ไม่สำเร็จ", "error")
    } finally {
      setSavingAnn(false)
    }
  }

  const handleTogglePin = async (ann: MockAnnouncement) => {
    const prevList = announcements
    const nextPinned = !ann.isPinned
    setAnnouncements(
      announcements.map((a) => (a.id === ann.id ? { ...a, isPinned: nextPinned } : a))
    )
    try {
      const saved = await updateAnnouncement(ann.id, { isPinned: nextPinned })
      setAnnouncements(prevList.map((a) => (a.id === ann.id ? saved : a)))
      showToast(nextPinned ? "ปักหมุดประกาศขึ้นหน้าแรกแล้ว" : "เลิกปักหมุดประกาศแล้ว", "success")
    } catch (err) {
      console.error("Failed to toggle pin:", err)
      setAnnouncements(prevList)
      showToast("อัปเดตสถานะปักหมุดไม่สำเร็จ", "error")
    }
  }

  const handleDeleteAnnouncement = async (ann: MockAnnouncement) => {
    const ok = await confirmDelete("ลบประกาศ", `ต้องการลบประกาศ "${ann.title}" ใช่หรือไม่?`)
    if (!ok) return
    const prevList = announcements
    setAnnouncements(announcements.filter((a) => a.id !== ann.id))
    try {
      await deleteAnnouncement(ann.id)
      showToast("ลบประกาศออกจาก Google Sheets แล้ว", "success")
      logActivity(user, "delete", "guide", ann.title, ann.id, "ลบประกาศช่าง").catch(() => { })
    } catch (err) {
      console.error("Failed to delete announcement:", err)
      setAnnouncements(prevList)
      showToast("ลบประกาศไม่สำเร็จ", "error")
    }
  }

  // ---------------------------------------------------------------------------
  // Video CRUD handlers
  // ---------------------------------------------------------------------------
  const openCreateVideo = () => {
    setEditingVid(null)
    setVidTitle("")
    setVidDesc("")
    setVidCategory("")
    setIsCustomVidCategory(false)
    setCustomVidCategory("")
    setVidDuration("")
    setVidInstructor("")
    setVidInstructorRole("Mazuma Technical Academy")
    setVidBadgeText("")
    setIsCustomVidBadge(false)
    setCustomVidBadge("")
    setVidPresetIndex(0)
    setVidYoutubeUrl("")
    setVidToolsText("")
    setVidChapters([{ timeLabel: "", title: "" }])
    setShowYtPicker(false)
    setIsVidModalOpen(true)
  }

  const openEditVideo = (vid: MockTechVideo) => {
    setEditingVid(vid)
    setVidTitle(vid.title)
    setVidDesc(vid.description)
    setVidCategory(vid.category)
    setIsCustomVidCategory(false)
    setCustomVidCategory("")
    setVidDuration(vid.duration)
    setVidInstructor(vid.instructor)
    setVidInstructorRole(vid.instructorRole)
    setVidBadgeText(vid.badgeText || "")
    setIsCustomVidBadge(false)
    setCustomVidBadge("")
    const presetIdx = VIDEO_ACCENT_PRESETS.findIndex((p) => p.variant === vid.thumbnailVariant)
    setVidPresetIndex(presetIdx >= 0 ? presetIdx : 0)
    setVidYoutubeUrl(vid.youtubeUrl || "")
    setVidToolsText(vid.relatedTools.join(", "))
    setVidChapters(
      vid.chapters.length > 0
        ? vid.chapters.map((c) => ({ timeLabel: c.timeLabel, title: c.title }))
        : [{ timeLabel: "00:00", title: "บทนำ" }]
    )
    setShowYtPicker(false)
    setIsVidModalOpen(true)
  }

  const loadYouTubeLibrary = async () => {
    setShowYtPicker((prev) => !prev)
    if (ytLibrary.length > 0 || ytLoading) return
    setYtLoading(true)
    try {
      const res = await fetch("/api/media/youtube")
      const data = await res.json()
      if (Array.isArray(data.files)) {
        setYtLibrary(
          data.files.map((f: any) => ({
            id: f.id,
            name: f.name,
            url: f.url || `https://www.youtube.com/watch?v=${f.id}`,
          }))
        )
      }
    } catch {
      showToast("ไม่สามารถโหลดคลัง YouTube ได้", "error")
    } finally {
      setYtLoading(false)
    }
  }

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault()
    const finalCategory = (isCustomVidCategory ? customVidCategory : vidCategory).trim()
    const finalBadgeText = (isCustomVidBadge ? customVidBadge : vidBadgeText).trim()
    if (
      !vidTitle.trim() ||
      !finalCategory ||
      !vidDuration.trim() ||
      !finalBadgeText ||
      !vidYoutubeUrl.trim() ||
      !vidDesc.trim() ||
      !vidInstructor.trim() ||
      !vidToolsText.trim() ||
      vidChapters.some((c) => !c.timeLabel.trim() || !c.title.trim())
    ) {
      showToast("กรุณากรอกข้อมูลวิดีโอและช่วงเวลาให้ครบทุกช่อง", "warning")
      return
    }

    const preset = VIDEO_ACCENT_PRESETS[vidPresetIndex] || VIDEO_ACCENT_PRESETS[0]
    const cleanChapters = vidChapters
      .filter((c) => c.title.trim())
      .map((c) => ({
        timeLabel: c.timeLabel.trim() || "00:00",
        timeSeconds: parseDurationToSeconds(c.timeLabel.trim() || "00:00"),
        title: c.title.trim(),
      }))
      .sort((a, b) => a.timeSeconds - b.timeSeconds)

    const tools = vidToolsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)

    const durationStr = vidDuration.trim() || "05:00"
    const payload: MockTechVideo = {
      id: editingVid?.id || `vid-${Date.now()}`,
      title: vidTitle.trim(),
      description: vidDesc.trim() || vidTitle.trim(),
      category: finalCategory,
      duration: durationStr,
      durationSeconds: parseDurationToSeconds(durationStr),
      viewsLabel: editingVid?.viewsLabel || "ใหม่ • 1 ครั้ง",
      publishedAt: editingVid?.publishedAt || "วันนี้",
      createdAt: editingVid?.createdAt || new Date().toISOString(),
      instructor: vidInstructor.trim() || "ทีมช่างเทคนิค Mazuma",
      instructorRole: vidInstructorRole.trim() || "Mazuma Technical Academy",
      badgeText: finalBadgeText,
      thumbnailVariant: preset.variant,
      accentFrom: preset.from,
      accentTo: preset.to,
      youtubeUrl: vidYoutubeUrl.trim(),
      likes: editingVid?.likes ?? 0,
      relatedTools: tools.length > 0 ? tools : ["มัลติมิเตอร์"],
      chapters:
        cleanChapters.length > 0
          ? cleanChapters
          : [{ timeSeconds: 0, timeLabel: "00:00", title: "เริ่มต้นวิดีโอ" }],
    }

    setSavingVid(true)
    try {
      if (editingVid) {
        const saved = await updateTechVideo(editingVid.id, payload)
        setVideos(videos.map((v) => (v.id === editingVid.id ? saved : v)))
        setIsVidModalOpen(false)
        showToast("แก้ไขวิดีโอเทคนิคลง Google Sheets แล้ว", "success")
        logActivity(user, "update", "guide", saved.title, saved.id, "แก้ไขวิดีโอเทคนิคช่าง").catch(() => { })
      } else {
        const created = await createTechVideo(payload)
        setVideos([created, ...videos])
        setIsVidModalOpen(false)
        showToast("เพิ่มวิดีโอเทคนิคลง Google Sheets แล้ว", "success")
        logActivity(user, "create", "guide", created.title, created.id, "เพิ่มวิดีโอเทคนิคช่าง").catch(() => { })
      }
    } catch (err) {
      console.error("Failed to save tech video:", err)
      showToast("บันทึกวิดีโอลง Google Sheets ไม่สำเร็จ", "error")
    } finally {
      setSavingVid(false)
    }
  }

  const handleDeleteVideo = async (vid: MockTechVideo) => {
    const ok = await confirmDelete("ลบวิดีโอเทคนิค", `ต้องการลบวิดีโอ "${vid.title}" ใช่หรือไม่?`)
    if (!ok) return
    const prevList = videos
    setVideos(videos.filter((v) => v.id !== vid.id))
    try {
      await deleteTechVideo(vid.id)
      showToast("ลบวิดีโอออกจาก Google Sheets แล้ว", "success")
      logActivity(user, "delete", "guide", vid.title, vid.id, "ลบวิดีโอเทคนิคช่าง").catch(() => { })
    } catch (err) {
      console.error("Failed to delete tech video:", err)
      setVideos(prevList)
      showToast("ลบวิดีโอไม่สำเร็จ", "error")
    }
  }

  const handleRefreshFromSheets = async () => {
    await refresh()
    showToast("ซิงก์ข้อมูลล่าสุดจาก Google Sheets แล้ว", "success")
  }

  const previewAnnStyle = getAnnouncementStyle(annType)
  const PreviewAnnIcon = previewAnnStyle.icon

  return (
    <div className="mx-auto w-full max-w-6xl px-4 md:px-6 space-y-5">
      {/* Header Banner */}
      <div className="rounded-3xl border border-border/60 bg-gradient-to-r from-card via-card to-primary/5 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <Database className="size-3" />
              เชื่อมต่อ Google Sheets แล้ว (Announcements & TechVideos)
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-foreground">
              จัดการประกาศและวิดีโอเทคนิคช่าง
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              เพิ่ม แก้ไข ลบ และปักหมุดประกาศหน้าแรก รวมถึงจัดการคลิปคู่มือเทคนิคแบบ YouTube
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleRefreshFromSheets}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            >
              <RotateCcw className={cn("size-3.5", loading && "animate-spin")} />
              รีเฟรชข้อมูล
            </button>
            <button
              type="button"
              onClick={activeTab === "announcements" ? openCreateAnnouncement : openCreateVideo}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs sm:text-sm font-bold shadow-md shadow-primary/20 hover:bg-primary/95 active:scale-[0.98] transition-all"
            >
              <Plus className="size-4" />
              {activeTab === "announcements" ? "เพิ่มประกาศใหม่" : "เพิ่มวิดีโอเทคนิค"}
            </button>
          </div>
        </div>

        {/* Main Sub-Tabs */}
        <div className="flex items-center gap-2 mt-5 pt-4 border-t border-border/50">
          <button
            type="button"
            onClick={() => setActiveTab("announcements")}
            className={cn(
              "inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all",
              activeTab === "announcements"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <Megaphone className="size-4" />
            <span>จัดการประกาศ</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10.5px] font-extrabold",
                activeTab === "announcements"
                  ? "bg-white/20 text-white"
                  : "bg-background text-foreground"
              )}
            >
              {announcements.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("videos")}
            className={cn(
              "inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold transition-all",
              activeTab === "videos"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <PlaySquare className="size-4" />
            <span>วิดีโอเทคนิคช่าง</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10.5px] font-extrabold",
                activeTab === "videos"
                  ? "bg-white/20 text-white"
                  : "bg-background text-foreground"
              )}
            >
              {videos.length}
            </span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: ANNOUNCEMENTS MANAGEMENT                                       */}
      {/* ===================================================================== */}
      {activeTab === "announcements" && (
        <div className="space-y-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-3.5">
              <p className="text-[11px] font-semibold text-muted-foreground">ประกาศทั้งหมด</p>
              <p className="font-display text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
                {announcements.length}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5">
              <p className="text-[11px] font-semibold text-muted-foreground">ปักหมุดหน้าแรก</p>
              <p className="font-display text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                {announcements.filter((a) => a.isPinned).length}
              </p>
            </div>
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-3.5">
              <p className="text-[11px] font-semibold text-muted-foreground">ประกาศด่วน</p>
              <p className="font-display text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
                {announcements.filter((a) => a.type === "urgent").length}
              </p>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={annSearch}
                onChange={(e) => setAnnSearch(e.target.value)}
                placeholder="ค้นหาหัวข้อประกาศ, รหัสสินค้า, ผู้ประกาศ..."
                className="w-full rounded-xl border border-border bg-card py-2 pl-10 pr-4 text-sm outline-none focus:border-primary/50"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: "all", label: "ทั้งหมด" },
                { id: "urgent", label: "ด่วน" },
                { id: "news", label: "ข่าวสาร" },
                { id: "update", label: "อัปเดต" },
                { id: "training", label: "อบรม" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAnnFilter(t.id as any)}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                    annFilter === t.id
                      ? "bg-foreground text-background"
                      : "bg-card border border-border/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Announcement Cards */}
          <div className="space-y-2.5">
            {filteredAnnouncements.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card/50 p-10 text-center">
                <Megaphone className="size-10 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm font-bold text-foreground">ยังไม่มีประกาศในหมวดนี้</p>
              </div>
            ) : (
              filteredAnnouncements.map((ann) => {
                const style = getAnnouncementStyle(ann.type)
                const Icon = style.icon
                return (
                  <div
                    key={ann.id}
                    className="rounded-2xl border border-border/60 bg-card p-4 shadow-2xs hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 shrink-0 text-xs font-bold mt-0.5",
                          style.pillBg
                        )}
                      >
                        <Icon className="size-3.5" />
                        {ann.badgeLabel}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display text-[15px] font-bold text-foreground">
                            {ann.title}
                          </h3>
                          {ann.isPinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 border border-amber-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                              <Pin className="size-2.5" />
                              ปักหมุดหน้าแรก
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">{ann.summary}</p>
                        <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px] text-muted-foreground">
                          <span className="rounded-md bg-muted px-2 py-0.5 font-semibold">
                            {ann.dateLabel}
                          </span>
                          <span>• {ann.author}</span>
                          {ann.checklist && ann.checklist.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-primary font-medium">
                              • <ListChecks className="size-3" /> {ann.checklist.length} ข้อปฏิบัติ
                            </span>
                          )}
                          {ann.pdfUrl && (
                            <a
                              href={ann.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors"
                            >
                              <FileText className="size-2.5" />
                              {ann.pdfLabel || "PDF"}
                              <ExternalLink className="size-2.5" />
                            </a>
                          )}
                          {ann.relatedModelCodes?.map((code) => (
                            <span
                              key={code}
                              className="rounded-md border border-border/60 bg-background px-1.5 py-0.5 text-[10px] font-semibold"
                            >
                              {code}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(ann)}
                        className={cn(
                          "flex size-9 items-center justify-center rounded-xl border transition-colors",
                          ann.isPinned
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20"
                            : "border-border/60 bg-background text-muted-foreground hover:text-foreground"
                        )}
                        title={ann.isPinned ? "เลิกปักหมุด" : "ปักหมุดหน้าแรก"}
                      >
                        {ann.isPinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditAnnouncement(ann)}
                        className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-background text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors"
                        title="แก้ไขประกาศ"
                      >
                        <Edit2 className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncement(ann)}
                        className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-background text-muted-foreground hover:text-destructive hover:border-destructive/30 transition-colors"
                        title="ลบประกาศ"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: TECH VIDEOS MANAGEMENT                                         */}
      {/* ===================================================================== */}
      {activeTab === "videos" && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={vidSearch}
                onChange={(e) => setVidSearch(e.target.value)}
                placeholder="ค้นหาชื่อวิดีโอ, ผู้สอน, เนื้อหา..."
                className="w-full rounded-xl border border-border bg-card py-2 pl-10 pr-4 text-sm outline-none focus:border-primary/50"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {allVideoCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setVidCategoryFilter(cat)}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                    vidCategoryFilter === cat
                      ? "bg-foreground text-background"
                      : "bg-card border border-border/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Videos Grid */}
          {filteredVideos.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-card/50 p-10 text-center">
              <PlaySquare className="size-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm font-bold text-foreground">ยังไม่มีวิดีโอในหมวดนี้</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredVideos.map((vid) => (
                <div
                  key={vid.id}
                  className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                >
                  <div className="aspect-video w-full overflow-hidden relative bg-black">
                    {playingVideoId === vid.id && vid.youtubeUrl ? (
                      <div className="relative w-full h-full">
                        <CustomYouTubePlayer videoUrl={vid.youtubeUrl} />
                        <button
                          type="button"
                          onClick={() => setPlayingVideoId(null)}
                          className="absolute top-2.5 right-2.5 z-30 flex size-8 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black transition-colors shadow-lg"
                          title="ปิดตัวเล่นวิดีโอ"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (vid.youtubeUrl) setPlayingVideoId(vid.id)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && vid.youtubeUrl) setPlayingVideoId(vid.id)
                        }}
                        className={cn(
                          "w-full h-full relative group",
                          vid.youtubeUrl ? "cursor-pointer" : ""
                        )}
                        title={vid.youtubeUrl ? "คลิกเพื่อเปิดเล่นวิดีโอ" : undefined}
                      >
                        <VideoThumbnailArt video={vid} />
                        {vid.youtubeUrl && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/45 transition-colors pointer-events-none">
                            <div className="flex size-12 items-center justify-center rounded-2xl bg-rose-600/90 text-white shadow-xl group-hover:scale-110 group-hover:bg-rose-600 transition-all">
                              <Play className="size-6 fill-white ml-0.5" />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-[11px] font-bold">
                          {vid.category}
                        </span>
                        {vid.youtubeUrl ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 px-2 py-0.5 text-[10.5px] font-bold">
                            <Youtube className="size-3" /> เชื่อมลิงก์ YouTube
                          </span>
                        ) : (
                          <span className="rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[10.5px] font-semibold">
                            สไลด์บทเรียน
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-[15px] font-bold text-foreground leading-snug line-clamp-2">
                        {vid.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2">{vid.description}</p>
                    </div>

                    <div className="pt-2 border-t border-border/40 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-muted-foreground space-y-0.5 min-w-0">
                        <p className="font-semibold text-foreground/85 truncate">{vid.instructor}</p>
                        <p className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" /> {vid.chapters.length} Chapters
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Wrench className="size-3" /> {vid.relatedTools.length} อุปกรณ์
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {vid.youtubeUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setPlayingVideoId(playingVideoId === vid.id ? null : vid.id)
                            }
                            className={cn(
                              "flex size-9 items-center justify-center rounded-xl border transition-colors",
                              playingVideoId === vid.id
                                ? "border-rose-500 bg-rose-500 text-white shadow-sm"
                                : "border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                            )}
                            title={playingVideoId === vid.id ? "ปิดวิดีโอ" : "เล่นวิดีโอ"}
                          >
                            <Play className="size-4 fill-current ml-0.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditVideo(vid)}
                          className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-background text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors"
                          title="แก้ไขวิดีโอ"
                        >
                          <Edit2 className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVideo(vid)}
                          className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-background text-muted-foreground hover:text-destructive hover:border-destructive/30 transition-colors"
                          title="ลบวิดีโอ"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CREATE / EDIT ANNOUNCEMENT                                     */}
      {/* ===================================================================== */}
      {isAnnModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-card border border-border shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/50">
              <h2 className="font-display text-lg font-extrabold text-foreground">
                {editingAnn ? "แก้ไขประกาศ" : "เพิ่มประกาศใหม่"}
              </h2>
              <button
                type="button"
                onClick={() => setIsAnnModalOpen(false)}
                className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAnnouncement} className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
              {/* Live Home Card Preview */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  ตัวอย่างการแสดงผลหน้าแรกแอปช่าง
                </p>
                <div className="rounded-2xl border border-border/60 bg-background px-3 py-2.5 flex items-center gap-3 shadow-2xs">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 shrink-0 text-xs font-bold",
                      previewAnnStyle.pillBg
                    )}
                  >
                    <PreviewAnnIcon className="size-3.5" />
                    <span>{annBadgeLabel || "ข่าวสาร"}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-[13.5px] font-bold text-foreground truncate">
                        {annTitle || "หัวข้อประกาศจะแสดงตรงนี้"}
                      </p>
                      <span className="shrink-0 rounded-lg bg-muted px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                        {annDateLabel || "วันนี้"}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-muted-foreground truncate mt-0.5">
                      {annSummary || "คำอธิบายสั้นสำหรับหน้าแรก"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">ประเภทประกาศ</label>
                  <select
                    value={annType}
                    onChange={(e) => {
                      const next = e.target.value as AnnouncementType
                      setAnnType(next)
                      const matched = ANNOUNCEMENT_TYPE_OPTIONS.find((o) => o.value === next)
                      if (matched) setAnnBadgeLabel(matched.defaultBadge)
                    }}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    {ANNOUNCEMENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">ข้อความป้ายกำกับ (ไม่บังคับ)</label>
                  <input
                    type="text"
                    value={annBadgeLabel}
                    onChange={(e) => setAnnBadgeLabel(e.target.value)}
                    placeholder="เช่น ด่วน, ข่าวสาร, อัปเดต"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">หัวข้อประกาศ *</label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="เช่น อัปเดตอะไหล่เครื่องทำน้ำอุ่นรุ่นใหม่"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">สรุปย่อ 1 บรรทัด (โชว์หน้าแรก) *</label>
                <input
                  type="text"
                  required
                  value={annSummary}
                  onChange={(e) => setAnnSummary(e.target.value)}
                  placeholder="เช่น ตรวจสอบรหัสอะไหล่ทดแทนรอบเดือนนี้"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">รายละเอียดเนื้อหาประกาศ *</label>
                <textarea
                  rows={4}
                  required
                  value={annContentText}
                  onChange={(e) => setAnnContentText(e.target.value)}
                  placeholder="เช่น สำหรับงานติดตั้งเครื่องทำน้ำร้อน 6,000W ขึ้นไป... (ขึ้นบรรทัดใหม่เพื่อแบ่งย่อหน้า)"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">ผู้ประกาศ / หน่วยงาน *</label>
                  <input
                    type="text"
                    required
                    value={annAuthor}
                    onChange={(e) => setAnnAuthor(e.target.value)}
                    placeholder="เช่น ฝ่ายวิศวกรรมบริการ Mazuma"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">ป้ายเวลา (Date Label) *</label>
                  <input
                    type="text"
                    required
                    value={annDateLabel}
                    onChange={(e) => setAnnDateLabel(e.target.value)}
                    placeholder="เช่น วันนี้, 29 พ.ย."
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Checklist Editor */}
              <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-3.5">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <ListChecks className="size-4 text-primary" />
                  ข้อปฏิบัติสำหรับช่าง (Checklist) (ไม่บังคับ)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newChecklistItem}
                    onChange={(e) => setNewChecklistItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        if (newChecklistItem.trim()) {
                          setAnnChecklist([...annChecklist, newChecklistItem.trim()])
                          setNewChecklistItem("")
                        }
                      }
                    }}
                    placeholder="เช่น วัดแรงดันน้ำก่อนเปิดเครื่อง แล้วกด + เพิ่ม"
                    className="flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newChecklistItem.trim()) {
                        setAnnChecklist([...annChecklist, newChecklistItem.trim()])
                        setNewChecklistItem("")
                      }
                    }}
                    className="rounded-xl bg-primary text-primary-foreground px-3 py-1.5 text-xs font-bold"
                  >
                    + เพิ่ม
                  </button>
                </div>
                {annChecklist.length > 0 && (
                  <ul className="space-y-1.5 pt-1">
                    {annChecklist.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-xl bg-background border border-border/50 px-3 py-1.5 text-xs"
                      >
                        <span className="truncate">{item}</span>
                        <button
                          type="button"
                          onClick={() => setAnnChecklist(annChecklist.filter((_, i) => i !== idx))}
                          className="text-destructive hover:opacity-80 shrink-0"
                        >
                          <X className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Tag className="size-3.5 text-primary" />
                  รหัสสินค้าที่เกี่ยวข้อง (คั่นด้วยลูกน้ำ ,) (ไม่บังคับ)
                </label>
                <input
                  type="text"
                  value={annModelCodesText}
                  onChange={(e) => setAnnModelCodesText(e.target.value)}
                  placeholder="เช่น 10-13968-F, 10-15252-F"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <FileText className="size-4 text-rose-500" />
                    ลิงก์เปิดเอกสาร PDF แนบ (ไม่บังคับ)
                  </label>
                  {annPdfUrl.trim() && (
                    <a
                      href={annPdfUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      ทดสอบเปิด PDF <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
                <input
                  type="url"
                  value={annPdfUrl}
                  onChange={(e) => setAnnPdfUrl(e.target.value)}
                  placeholder="เช่น https://drive.google.com/file/d/..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={annPdfLabel}
                  onChange={(e) => setAnnPdfLabel(e.target.value)}
                  placeholder="เช่น คู่มือตรวจเช็คแรงดันน้ำ.pdf"
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-primary"
                />
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={annIsPinned}
                  onChange={(e) => setAnnIsPinned(e.target.checked)}
                  className="size-4 accent-primary rounded"
                />
                <div>
                  <p className="text-xs font-bold text-foreground">ปักหมุดแสดงบนหน้าแรก (2 อันดับแรก)</p>
                  <p className="text-[11px] text-muted-foreground">
                    ประกาศที่ปักหมุดจะถูกจัดลำดับขึ้นมาแสดงในกล่อง &ldquo;ประกาศล่าสุด&rdquo; หน้าแรก
                  </p>
                </div>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setIsAnnModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingAnn}
                  className="rounded-xl bg-primary text-primary-foreground px-5 py-2 text-xs font-bold shadow-md shadow-primary/20 hover:bg-primary/95 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {savingAnn ? "กำลังบันทึก..." : editingAnn ? "บันทึกการแก้ไข" : "สร้างประกาศ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CREATE / EDIT TECH VIDEO                                       */}
      {/* ===================================================================== */}
      {isVidModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-card border border-border shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/50">
              <h2 className="font-display text-lg font-extrabold text-foreground">
                {editingVid ? "แก้ไขวิดีโอเทคนิคช่าง" : "เพิ่มวิดีโอเทคนิคช่างใหม่"}
              </h2>
              <button
                type="button"
                onClick={() => setIsVidModalOpen(false)}
                className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVideo} className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">ชื่อวิดีโอเทคนิค *</label>
                <input
                  type="text"
                  required
                  value={vidTitle}
                  onChange={(e) => setVidTitle(e.target.value)}
                  placeholder="เช่น วิธีตรวจเช็คฮีตเตอร์และเทอร์โมสตัท เครื่องทำน้ำอุ่น"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">หมวดหมู่วิดีโอ *</label>
                  {isCustomVidCategory ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        required
                        autoFocus
                        value={customVidCategory}
                        onChange={(e) => setCustomVidCategory(e.target.value)}
                        placeholder="เช่น ปั๊มน้ำอัตโนมัติ"
                        className="w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setIsCustomVidCategory(false)
                          setCustomVidCategory("")
                        }}
                        className="shrink-0 rounded-xl border border-border px-2.5 py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
                        title="กลับไปเลือกหมวดที่มีอยู่"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <select
                      required
                      value={vidCategory}
                      onChange={(e) => {
                        if (e.target.value === "__custom__") {
                          setIsCustomVidCategory(true)
                          setCustomVidCategory("")
                        } else {
                          setVidCategory(e.target.value)
                        }
                      }}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                    >
                      <option value="">-- เลือกหมวดหมู่ --</option>
                      {allVideoCategories
                        .filter((c) => c !== "ทั้งหมด")
                        .map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      <option value="__custom__">+ เพิ่มหมวดใหม่...</option>
                    </select>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">ความยาว (นาที:วินาที)</label>
                  <input
                    type="text"
                    value={vidDuration}
                    onChange={(e) => setVidDuration(e.target.value)}
                    placeholder="เช่น 08:42"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">ป้ายมุมปก *</label>
                  {isCustomVidBadge ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        required
                        autoFocus
                        value={customVidBadge}
                        onChange={(e) => setCustomVidBadge(e.target.value)}
                        placeholder="เช่น เทคนิคพิเศษ"
                        className="w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setIsCustomVidBadge(false)
                          setCustomVidBadge("")
                        }}
                        className="shrink-0 rounded-xl border border-border px-2.5 py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
                        title="กลับไปเลือกป้ายที่มีอยู่"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <select
                      required
                      value={vidBadgeText}
                      onChange={(e) => {
                        if (e.target.value === "__custom__") {
                          setIsCustomVidBadge(true)
                          setCustomVidBadge("")
                        } else {
                          setVidBadgeText(e.target.value)
                        }
                      }}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                    >
                      <option value="">-- เลือกป้ายมุมปก --</option>
                      {allBadgeOptions.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                      <option value="__custom__">+ เพิ่มป้ายใหม่...</option>
                    </select>
                  )}
                </div>
              </div>

              {/* YouTube URL or Pick from Library */}
              <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Youtube className="size-4 text-rose-500" />
                    ลิงก์ YouTube *
                  </label>
                  <button
                    type="button"
                    onClick={loadYouTubeLibrary}
                    className="text-[11px] font-bold text-primary hover:underline shrink-0"
                  >
                    {showYtPicker ? "ซ่อนคลัง YouTube" : "เลือกจากคลัง YouTube"}
                  </button>
                </div>
                <input
                  type="url"
                  required
                  value={vidYoutubeUrl}
                  onChange={(e) => setVidYoutubeUrl(e.target.value)}
                  placeholder="เช่น https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />

                {Boolean(extractYouTubeVideoId(vidYoutubeUrl)) && (
                  <div className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-2.5">
                    <img
                      src={`https://i.ytimg.com/vi/${extractYouTubeVideoId(vidYoutubeUrl)}/hqdefault.jpg`}
                      alt="YouTube Preview"
                      referrerPolicy="no-referrer"
                      className="h-14 aspect-video rounded-lg object-cover shadow-xs border border-border/50 shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-bold text-foreground flex items-center gap-1.5">
                        <CheckCircle2 className="size-3.5 text-emerald-500" />
                        ดึงภาพปกจาก YouTube สำเร็จ
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        ระบบจะใช้รูปนี้เป็นภาพปกวิดีโอโดยอัตโนมัติ
                      </p>
                    </div>
                  </div>
                )}

                {showYtPicker && (
                  <div className="rounded-xl border border-border bg-background p-2.5 max-h-40 overflow-y-auto space-y-1">
                    {ytLoading ? (
                      <div className="flex items-center justify-center py-4 text-xs text-muted-foreground gap-2">
                        <Loader2 className="size-4 animate-spin" /> กำลังโหลดรายการจาก YouTube...
                      </div>
                    ) : ytLibrary.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-3">
                        ไม่พบคลิปในคลัง YouTube หรือยังไม่ได้เชื่อมต่อ API
                      </p>
                    ) : (
                      ytLibrary.map((yt) => (
                        <button
                          key={yt.id}
                          type="button"
                          onClick={() => {
                            setVidYoutubeUrl(yt.url)
                            if (!vidTitle.trim()) setVidTitle(yt.name)
                            setShowYtPicker(false)
                          }}
                          className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs hover:bg-primary/10 hover:text-primary transition-colors flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-medium">{yt.name}</span>
                          <span className="text-[10px] text-muted-foreground shrink-0">{yt.id}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">คำอธิบายเนื้อหา *</label>
                <textarea
                  rows={3}
                  required
                  value={vidDesc}
                  onChange={(e) => setVidDesc(e.target.value)}
                  placeholder="เช่น อธิบายขั้นตอนการใช้มัลติมิเตอร์วัดค่าความต้านทานฮีตเตอร์และเช็คเทอร์โมสตัท"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">ผู้สอน / ช่างผู้บรรยาย *</label>
                  <input
                    type="text"
                    required
                    value={vidInstructor}
                    onChange={(e) => setVidInstructor(e.target.value)}
                    placeholder="เช่น ช่างต้น • Technical Lead"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">สไตล์ภาพปก</label>
                  <select
                    value={vidPresetIndex}
                    onChange={(e) => setVidPresetIndex(Number(e.target.value))}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    {VIDEO_ACCENT_PRESETS.map((p, idx) => (
                      <option key={p.variant} value={idx}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">อุปกรณ์ที่ต้องเตรียม (คั่นด้วยลูกน้ำ ,)</label>
                <input
                  type="text"
                  value={vidToolsText}
                  onChange={(e) => setVidToolsText(e.target.value)}
                  placeholder="เช่น มัลติมิเตอร์, ไขควงเช็คไฟ, ประแจเลื่อน"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              {/* Chapters Editor */}
              <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Clock className="size-4 text-primary" />
                    ช่วงเวลาในวิดีโอ (Chapters) (ไม่บังคับ)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setVidChapters([...vidChapters, { timeLabel: "", title: "" }])
                    }
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    + เพิ่มช่วงเวลา
                  </button>
                </div>
                <div className="space-y-2">
                  {vidChapters.map((ch, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"

                        value={ch.timeLabel}
                        onChange={(e) =>
                          setVidChapters(
                            vidChapters.map((item, i) =>
                              i === idx ? { ...item, timeLabel: e.target.value } : item
                            )
                          )
                        }
                        placeholder="เช่น 00:00"
                        className="w-20 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-bold text-center outline-none focus:border-primary"
                      />
                      <input
                        type="text"

                        value={ch.title}
                        onChange={(e) =>
                          setVidChapters(
                            vidChapters.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            )
                          )
                        }
                        placeholder="เช่น ตรวจเช็คเบื้องต้นและเตรียมเครื่องมือ"
                        className="flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-primary"
                      />
                      {vidChapters.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setVidChapters(vidChapters.filter((_, i) => i !== idx))
                          }
                          className="text-destructive hover:opacity-80 p-1"
                        >
                          <X className="size-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setIsVidModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={savingVid}
                  className="rounded-xl bg-primary text-primary-foreground px-5 py-2 text-xs font-bold shadow-md shadow-primary/20 hover:bg-primary/95 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {savingVid ? "กำลังบันทึก..." : editingVid ? "บันทึกการแก้ไข" : "เพิ่มวิดีโอ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
