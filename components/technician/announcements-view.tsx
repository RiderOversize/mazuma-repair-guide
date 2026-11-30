"use client"

import { useState, useMemo } from "react"
import {
  AlertTriangle,
  Megaphone,
  Sparkles,
  PlayCircle,
  Bell,
  Search,
  X,
  CheckCheck,
  Calendar,
  User,
  CheckCircle2,
  Tag,
  ChevronRight,
  FileText,
  ExternalLink,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { type MockAnnouncement, type AnnouncementType } from "@/lib/mock-portal-data"

export function getAnnouncementStyle(type: AnnouncementType) {
  switch (type) {
    case "urgent":
      return {
        icon: AlertTriangle,
        pillBg: "bg-rose-500/12 border-rose-500/20 text-rose-600 dark:text-rose-400",
        dotColor: "bg-rose-500",
        accentBorder: "border-rose-500/20 hover:border-rose-500/40",
      }
    case "news":
      return {
        icon: Megaphone,
        pillBg: "bg-blue-500/12 border-blue-500/20 text-blue-600 dark:text-blue-400",
        dotColor: "bg-blue-500",
        accentBorder: "border-blue-500/20 hover:border-blue-500/40",
      }
    case "update":
      return {
        icon: Sparkles,
        pillBg: "bg-emerald-500/12 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
        dotColor: "bg-emerald-500",
        accentBorder: "border-emerald-500/20 hover:border-emerald-500/40",
      }
    case "training":
      return {
        icon: PlayCircle,
        pillBg: "bg-violet-500/12 border-violet-500/20 text-violet-600 dark:text-violet-400",
        dotColor: "bg-violet-500",
        accentBorder: "border-violet-500/20 hover:border-violet-500/40",
      }
  }
}

export function AnnouncementDetailModal({
  announcement,
  isRead,
  onMarkRead,
  onClose,
  onSelectModelCode,
}: {
  announcement: MockAnnouncement
  isRead: boolean
  onMarkRead: (id: string) => void
  onClose: () => void
  onSelectModelCode?: (code: string) => void
}) {
  const style = getAnnouncementStyle(announcement.type)
  const Icon = style.icon

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88vh] flex flex-col bg-card border border-border/80 rounded-t-[28px] sm:rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6 duration-250"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-border sm:hidden" />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3.5 border-b border-border/50">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold",
                  style.pillBg
                )}
              >
                <Icon className="size-3.5" />
                {announcement.badgeLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                <Calendar className="size-3" />
                {announcement.dateLabel}
              </span>
            </div>
            <h2 className="font-display text-lg font-extrabold text-foreground leading-snug">
              {announcement.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted/70 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="ปิดหน้าต่างประกาศ"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <User className="size-3.5 text-primary" />
            <span>ประกาศโดย: <strong className="text-foreground">{announcement.author}</strong></span>
          </div>

          <div className="space-y-2.5 text-sm text-foreground/90 leading-relaxed">
            {announcement.content.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {announcement.checklist && announcement.checklist.length > 0 && (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 space-y-2">
              <p className="text-xs font-bold text-primary flex items-center gap-1.5">
                <CheckCircle2 className="size-4" />
                ข้อปฏิบัติสำหรับช่างเทคนิค
              </p>
              <ul className="space-y-1.5">
                {announcement.checklist.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-foreground/85 leading-relaxed">
                    <span className="mt-1.5 size-1.5 rounded-full bg-primary shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {announcement.pdfUrl && (
            <a
              href={announcement.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/8 hover:bg-rose-500/12 p-3.5 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white shadow-xs">
                  <FileText className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">
                    {announcement.pdfLabel || "เปิดเอกสาร PDF แนบ"}
                  </p>
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                    แตะเพื่อเปิดดูไฟล์ PDF ในแท็บใหม่
                  </p>
                </div>
              </div>
              <ExternalLink className="size-4 shrink-0 text-rose-600 dark:text-rose-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
          )}

          {announcement.relatedModelCodes && announcement.relatedModelCodes.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Tag className="size-3.5" />
                รหัสสินค้า / รุ่นที่เกี่ยวข้อง
              </p>
              <div className="flex flex-wrap gap-1.5">
                {announcement.relatedModelCodes.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onMarkRead(announcement.id)
                      onSelectModelCode?.(code)
                      onClose()
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 hover:bg-primary/10 hover:border-primary/30 hover:text-primary px-3 py-1 text-xs font-semibold transition-colors"
                  >
                    <span>{code}</span>
                    {onSelectModelCode && <ChevronRight className="size-3 opacity-60" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border/50 bg-muted/20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onMarkRead(announcement.id)
              onClose()
            }}
            className="w-full rounded-2xl bg-primary text-primary-foreground py-2.5 text-sm font-bold shadow-md shadow-primary/20 hover:bg-primary/95 active:scale-[0.99] transition-all"
          >
            {isRead ? "ปิดหน้าต่าง" : "รับทราบแล้ว"}
          </button>
        </div>
      </div>
    </div>
  )
}

export function AnnouncementsView({
  announcements,
  readIds,
  onMarkRead,
  onMarkAllRead,
  onSelectModelCode,
  headerRight,
}: {
  announcements: MockAnnouncement[]
  readIds: string[]
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
  onSelectModelCode?: (code: string) => void
  headerRight?: React.ReactNode
}) {
  const [filterType, setFilterType] = useState<"all" | AnnouncementType>("all")
  const [searchText, setSearchText] = useState("")
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<MockAnnouncement | null>(null)

  const unreadCount = announcements.filter((a) => !readIds.includes(a.id)).length

  const filtered = useMemo(() => {
    return announcements.filter((a) => {
      if (filterType !== "all" && a.type !== filterType) return false
      if (searchText.trim()) {
        const q = searchText.toLowerCase()
        return (
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.author.toLowerCase().includes(q) ||
          a.relatedModelCodes?.some((c) => c.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [announcements, filterType, searchText])

  return (
    <div className="mx-auto w-full max-w-3xl pb-24">
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-30 border-b border-border/50 bg-gradient-to-b from-blue-600/12 via-background/95 to-background/95 backdrop-blur-2xl px-4 pt-3.5 pb-3">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25">
              <Bell className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-extrabold text-foreground leading-none">
                  ประกาศและข่าวสาร
                </h1>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    ใหม่ {unreadCount}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                อัปเดตล่าสุด • เชื่อมต่อ Google Sheets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-1.5 text-[11px] font-bold text-primary hover:bg-primary/15 transition-colors"
              >
                <CheckCheck className="size-3.5" />
                <span className="hidden sm:inline">อ่านทั้งหมด</span>
              </button>
            )}
            {headerRight}
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-2.5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="ค้นหาประกาศ อะไหล่ หรือรหัสสินค้า..."
            className="w-full rounded-2xl border border-border/70 bg-card py-2.5 pl-10 pr-9 text-sm outline-none shadow-2xs focus:border-primary/40 focus:ring-2 focus:ring-primary/15"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: "all", label: "ทั้งหมด" },
            { id: "urgent", label: "ด่วน" },
            { id: "news", label: "ข่าวสาร" },
            { id: "update", label: "อัปเดต" },
            { id: "training", label: "อบรม" },
          ].map((tab) => {
            const active = filterType === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id as any)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-all",
                  active
                    ? "bg-foreground text-background shadow-xs"
                    : "bg-card border border-border/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Announcements List */}
      <div className="px-4 pt-4 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card/50 p-10 text-center">
            <Bell className="size-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="font-display text-sm font-bold text-foreground">ไม่พบประกาศที่ค้นหา</p>
            <p className="text-xs text-muted-foreground mt-1">ลองเปลี่ยนคำค้นหาหรือตัวกรองด้านบน</p>
          </div>
        ) : (
          filtered.map((item) => {
            const style = getAnnouncementStyle(item.type)
            const Icon = style.icon
            const isRead = readIds.includes(item.id)

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onMarkRead(item.id)
                  setSelectedAnnouncement(item)
                }}
                className={cn(
                  "w-full text-left rounded-2xl border bg-card p-3.5 shadow-xs transition-all hover:shadow-md active:scale-[0.99] flex items-start gap-3 relative",
                  style.accentBorder,
                  !isRead && "ring-1 ring-primary/15"
                )}
              >
                {!isRead && (
                  <span className="absolute top-3 right-3 size-2 rounded-full bg-rose-500 animate-pulse" />
                )}

                <div
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl border px-2.5 py-2 shrink-0 text-xs font-bold",
                    style.pillBg
                  )}
                >
                  <Icon className="size-4" />
                  <span>{item.badgeLabel}</span>
                </div>

                <div className="min-w-0 flex-1 pr-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-[14.5px] font-bold text-foreground leading-snug line-clamp-1">
                      {item.title}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    {item.summary}
                  </p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                      {item.dateLabel}
                    </span>
                    {item.pdfUrl && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        <FileText className="size-2.5" />
                        PDF
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground truncate">
                      {item.author}
                    </span>
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>

      {selectedAnnouncement && (
        <AnnouncementDetailModal
          announcement={selectedAnnouncement}
          isRead={readIds.includes(selectedAnnouncement.id)}
          onMarkRead={onMarkRead}
          onClose={() => setSelectedAnnouncement(null)}
          onSelectModelCode={onSelectModelCode}
        />
      )}
    </div>
  )
}
