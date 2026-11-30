"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import { LogOut, ChevronDown, User, Shield, X, Unlink, Loader2, ChevronRight, Smartphone } from "lucide-react"
import { cn } from "@/lib/utils"
import type { AuthUser } from "@/lib/auth"
import { updateUser } from "@/lib/data-service"
import { MySwal, showToast, showAlert } from "@/lib/swal"

export function UserMenu({
  user,
  onLogout,
  tone = "light",
  canSwitchToAdmin,
  onSwitchToAdmin,
  onSwitchToTechnician,
}: {
  user: AuthUser
  onLogout: () => void
  tone?: "light" | "dark"
  canSwitchToAdmin?: boolean
  onSwitchToAdmin?: () => void
  onSwitchToTechnician?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  const handleDisconnectLine = async () => {
    const result = await MySwal.fire({
      title: "ยกเลิกการเชื่อมต่อ?",
      text: "คุณแน่ใจหรือไม่ว่าต้องการยกเลิกการเชื่อมต่อบัญชี LINE นี้?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "ยกเลิกการเชื่อมต่อ",
      cancelButtonText: "ปิด",
      customClass: {
        popup: "rounded-2xl border border-border bg-card text-foreground shadow-xl",
        title: "font-display text-xl font-bold text-foreground",
        htmlContainer: "text-sm text-muted-foreground",
        confirmButton: "rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground shadow-sm hover:bg-destructive/90 transition-colors",
        cancelButton: "rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm hover:bg-muted transition-colors",
        actions: "gap-2",
      },
      buttonsStyling: false,
    })
    
    if (!result.isConfirmed) return;
    
    setDisconnecting(true)
    try {
      await updateUser(user.employeeCode, {
        lineUserId: "",
        avatar: "",
        lineName: "-"
      })
      await showAlert("สำเร็จ!", "ยกเลิกการเชื่อมต่อ LINE สำเร็จ! ระบบกำลังนำคุณออกจากระบบเพื่อให้เข้าสู่ระบบใหม่", "success")
      setOpen(false)
      onLogout()
    } catch (err) {
      console.error(err)
      showToast("เกิดข้อผิดพลาดในการยกเลิกการเชื่อมต่อ", "error")
    } finally {
      setDisconnecting(false)
    }
  }

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "flex items-center gap-2 rounded-full border p-1 pr-3 text-sm transition-transform active:scale-95 shadow-sm",
          tone === "dark"
            ? "border-sidebar-border bg-sidebar-accent text-sidebar-foreground"
            : "border-border bg-card text-foreground",
        )}
      >
        <span className="relative size-8 shrink-0 overflow-hidden rounded-full ring-2 ring-background">
          <Image src={user.avatar || "/placeholder.svg"} alt="" fill className="object-cover" sizes="32px" />
        </span>
        <div className="flex flex-col items-start min-w-0">
          <span className="max-w-[5rem] sm:max-w-[8rem] truncate font-bold text-[0.8125rem] leading-tight">{user.name}</span>
          <span className="mt-0.5 rounded-md bg-primary/10 px-1.5 py-0.2 text-[0.5625rem] text-primary font-bold tracking-wide leading-tight">
            {user.role.toUpperCase()}
          </span>
        </div>
        <ChevronDown className="size-4 opacity-50 shrink-0" />
      </button>

      {/* Mobile Bottom Sheet Modal */}
      {open && mounted && createPortal(
        <div className="fixed inset-0 z-[100] flex flex-col justify-end">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-background/80 backdrop-blur-sm transition-opacity animate-in fade-in"
            onClick={() => setOpen(false)}
          />
          
          {/* Sheet */}
          <div className="relative z-10 w-full max-w-[480px] mx-auto bg-card rounded-t-[32px] border-t border-border/50 shadow-[0_-8px_40px_rgba(0,0,0,0.2)] animate-in slide-in-from-bottom-full duration-300 pt-3 pb-8 px-5 supports-[backdrop-filter]:bg-background/80 supports-[backdrop-filter]:backdrop-blur-xl pt-safe pb-safe-offset-4">
            {/* Pull indicator */}
            <div className="mx-auto w-12 h-1.5 rounded-full bg-border mb-6" />
            
            <div className="flex justify-between items-start mb-6">
              <h2 className="font-display text-xl font-bold">บัญชีผู้ใช้</h2>
              <button 
                onClick={() => setOpen(false)}
                className="p-2 rounded-full bg-muted/50 text-muted-foreground hover:text-foreground active:scale-95 transition-all"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border/50 mb-6">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-full ring-4 ring-background shadow-sm">
                <Image src={user.avatar || "/placeholder.svg"} alt="" fill className="object-cover" sizes="64px" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold text-foreground">{user.name}</p>
                <p className="truncate text-[0.8125rem] text-muted-foreground mt-0.5">{user.title}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 text-[0.625rem] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                    <Shield className="size-3" />
                    {user.role.toUpperCase()}
                  </span>
                  <span className="text-[0.6875rem] text-muted-foreground">ID: {user.employeeCode}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3 p-4 rounded-2xl border border-border/40 bg-card">
                 <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#00B900]/10 text-[#00B900]">
                    <User className="size-5" />
                 </div>
                 <div className="min-w-0 flex-1">
                    <p className="text-[0.6875rem] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">บัญชี LINE ที่เชื่อมต่อ</p>
                    <p className="text-sm font-bold text-foreground truncate">{user.lineName && user.lineName !== "-" ? user.lineName : "ไม่ได้ระบุ"}</p>
                    {user.lineUserId && <p className="text-[0.6875rem] text-muted-foreground truncate mt-0.5">UID: {user.lineUserId}</p>}
                 </div>
                 {user.lineUserId && (
                   <button
                     onClick={handleDisconnectLine}
                     disabled={disconnecting}
                     className="p-2 text-destructive hover:bg-destructive/10 rounded-full transition-colors shrink-0 disabled:opacity-50"
                     title="ยกเลิกการเชื่อมต่อ"
                   >
                     {disconnecting ? <Loader2 className="size-4 animate-spin" /> : <Unlink className="size-4" />}
                   </button>
                 )}
              </div>
              
              {canSwitchToAdmin && onSwitchToAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onSwitchToAdmin()
                  }}
                  className="w-full flex items-center justify-between p-4 rounded-2xl border border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 active:scale-[0.98] transition-all mt-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Shield className="size-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-foreground">สลับไปหน้าระบบจัดการ</p>
                      <p className="text-xs text-muted-foreground">เข้าสู่ระบบแอดมินตามสิทธิ์ที่ได้รับ</p>
                    </div>
                  </div>
                  <ChevronRight className="size-5 text-muted-foreground/60" />
                </button>
              )}

              {onSwitchToTechnician && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onSwitchToTechnician()
                  }}
                  className="w-full flex items-center justify-between p-4 rounded-2xl border border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 active:scale-[0.98] transition-all mt-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Smartphone className="size-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-foreground">สลับไปหน้าแอปช่าง</p>
                      <p className="text-xs text-muted-foreground">กลับสู่แอปพลิเคชันช่างเทคนิค</p>
                    </div>
                  </div>
                  <ChevronRight className="size-5 text-muted-foreground/60" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onLogout()
                }}
                className="w-full flex items-center justify-between p-4 rounded-2xl border border-destructive/20 bg-destructive/5 text-destructive active:scale-[0.98] transition-transform mt-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10">
                     <LogOut className="size-5" />
                  </div>
                  <span className="font-bold text-[0.9375rem]">ออกจากระบบ</span>
                </div>
              </button>

              <div className="pt-3 text-center">
                <p className="text-[0.6875rem] font-medium text-muted-foreground/60 tracking-wide">
                  Mazuma Repair Guide • v3.0 (Clean Cache)
                </p>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
