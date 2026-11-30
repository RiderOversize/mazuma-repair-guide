"use client"

import { useState, useEffect } from "react"
import { useTheme } from "next-themes"
import {
  Settings,
  Moon,
  Sun,
  Monitor,
  Type,
  TextSelect,
  Database,
  Calculator,
  Shield,
  LogOut,
  ChevronRight,
  RefreshCw,
} from "lucide-react"
import { useAppSettings } from "@/components/settings-provider"
import { cn } from "@/lib/utils"
import type { AuthUser } from "@/lib/auth"

export function TechSettingsView({
  user,
  onOpenTechTools,
  onRefreshData,
  refreshing,
  canSwitchToAdmin,
  onSwitchToAdmin,
  onLogout,
  headerRight,
}: {
  user: AuthUser
  onOpenTechTools: () => void
  onRefreshData?: () => void
  refreshing?: boolean
  canSwitchToAdmin?: boolean
  onSwitchToAdmin?: () => void
  onLogout?: () => void
  headerRight?: React.ReactNode
}) {
  const { theme, setTheme } = useTheme()
  const { fontSize, setFontSize, fontFamily, setFontFamily } = useAppSettings()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="mx-auto w-full max-w-3xl pb-24">
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-30 border-b border-border/50 bg-gradient-to-b from-blue-600/12 via-background/95 to-background/95 backdrop-blur-2xl px-4 pt-3.5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 dark:from-slate-600 dark:to-slate-800 text-white shadow-md">
              <Settings className="size-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-extrabold text-foreground leading-none">
                ตั้งค่าแอปพลิเคชัน
              </h1>
              <p className="text-[11px] text-muted-foreground mt-1">
                ปรับแต่งการแสดงผลและเครื่องมือช่าง
              </p>
            </div>
          </div>
          {headerRight}
        </div>
      </div>

      <div className="px-4 pt-4 space-y-5">
        {/* Quick Utilities Card */}
        <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-xs space-y-2">
          <p className="text-xs font-bold text-muted-foreground px-1">เครื่องมือและข้อมูลระบบ</p>

          <button
            type="button"
            onClick={onOpenTechTools}
            className="w-full flex items-center justify-between rounded-xl p-3 bg-amber-500/8 border border-amber-500/20 hover:bg-amber-500/12 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Calculator className="size-4.5" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">เครื่องมือ & คำนวณช่าง</p>
                <p className="text-[11px] text-muted-foreground">คำนวณขนาดสายไฟ, เบรกเกอร์, แรงดันน้ำ, โค้ดเสีย</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground" />
          </button>

          {onRefreshData && (
            <button
              type="button"
              onClick={onRefreshData}
              disabled={refreshing}
              className="w-full flex items-center justify-between rounded-xl p-3 bg-muted/40 border border-border/50 hover:bg-muted/70 transition-colors text-left disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <RefreshCw className={cn("size-4.5", refreshing && "animate-spin")} />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">อัปเดตข้อมูลคู่มือล่าสุด</p>
                  <p className="text-[11px] text-muted-foreground">ดึงข้อมูลรุ่นและวิธีซ่อมล่าสุดจาก Google Sheets</p>
                </div>
              </div>
              <ChevronRight className="size-4 text-muted-foreground" />
            </button>
          )}

          <div className="flex items-center gap-3 rounded-xl p-3 bg-blue-500/6 border border-blue-500/15">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <Database className="size-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground">สถานะข้อมูลประกาศ & วิดีโอ</p>
              <p className="text-[11px] text-muted-foreground">
                เชื่อมต่อ Google Sheets แล้ว (Announcements & TechVideos)
              </p>
            </div>
          </div>
        </div>

        {/* Display Theme */}
        {mounted && (
          <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              {theme === "dark" ? <Moon className="size-4 text-primary" /> : <Sun className="size-4 text-primary" />}
              โหมดหน้าจอ
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "light", label: "สว่าง", icon: Sun },
                { id: "dark", label: "มืด", icon: Moon },
                { id: "system", label: "ตามระบบ", icon: Monitor },
              ].map((item) => {
                const Icon = item.icon
                const active = theme === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 transition-all",
                      active
                        ? "border-primary bg-primary/8 text-primary font-bold"
                        : "border-border/50 bg-background hover:bg-muted/50 text-muted-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                    <span className="text-xs">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Font Family */}
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Type className="size-4 text-primary" />
            รูปแบบตัวอักษร
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: "sarabun", label: "สารบรรณ", fontVar: "var(--font-sarabun)" },
              { id: "prompt", label: "พร้อม", fontVar: "var(--font-prompt)" },
              { id: "kanit", label: "คณิต", fontVar: "var(--font-kanit)" },
              { id: "noto-sans-thai", label: "โนโต", fontVar: "var(--font-noto-sans-thai)" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontFamily(f.id as any)}
                className={cn(
                  "flex items-center justify-center rounded-xl border p-3 transition-all text-[13px]",
                  fontFamily === f.id
                    ? "border-primary bg-primary/8 text-primary font-bold"
                    : "border-border/50 bg-background hover:bg-muted/50 text-muted-foreground font-medium"
                )}
                style={{ fontFamily: f.fontVar }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Font Size */}
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <TextSelect className="size-4 text-primary" />
            ขนาดตัวอักษร
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {[
              { id: "sm", label: "เล็ก", size: "text-[12px]" },
              { id: "base", label: "ปกติ", size: "text-[14px]" },
              { id: "lg", label: "ใหญ่", size: "text-[18px]" },
              { id: "xl", label: "ใหญ่มาก", size: "text-[22px]" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFontSize(s.id as any)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 transition-all",
                  fontSize === s.id
                    ? "border-primary bg-primary/8 text-primary font-bold"
                    : "border-border/50 bg-background hover:bg-muted/50 text-muted-foreground"
                )}
              >
                <span className={`font-medium ${s.size} leading-none`}>A</span>
                <span className="text-[11px]">{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Account & Admin Switch */}
        {(canSwitchToAdmin || onLogout) && (
          <div className="rounded-2xl border border-border/60 bg-card p-3.5 shadow-xs space-y-2">
            <p className="text-xs font-bold text-muted-foreground px-1">
              บัญชีผู้ใช้งาน ({user.name} • {user.employeeCode})
            </p>
            {canSwitchToAdmin && onSwitchToAdmin && (
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="w-full flex items-center justify-between rounded-xl p-3 border border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 transition-colors"
              >
                <div className="flex items-center gap-2.5 text-sm font-bold">
                  <Shield className="size-4" />
                  <span>สลับไปหน้าระบบจัดการ (Admin)</span>
                </div>
                <ChevronRight className="size-4" />
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-between rounded-xl p-3 border border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive/10 transition-colors"
              >
                <div className="flex items-center gap-2.5 text-sm font-bold">
                  <LogOut className="size-4" />
                  <span>ออกจากระบบ</span>
                </div>
                <ChevronRight className="size-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
