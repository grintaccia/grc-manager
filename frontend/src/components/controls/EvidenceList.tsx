import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Evidence } from "@/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { FileIcon, Download, Trash2, Calendar, User, Clock, Link2, StickyNote, ExternalLink } from "lucide-react"
import { format, isPast, addDays, isBefore } from "date-fns"
import { toast } from "sonner"

function getExpiryStatus(validUntil?: string): { label: string; variant: "destructive" | "default" | "secondary" | "outline"; icon?: boolean } | null {
    if (!validUntil) return null
    const expiry = new Date(validUntil)
    const now = new Date()
    if (isPast(expiry)) {
        return { label: "evidenceList.expiry.expired", variant: "destructive" }
    }
    if (isBefore(expiry, addDays(now, 30))) {
        return { label: "evidenceList.expiry.expiring", variant: "default", icon: true }
    }
    return { label: "evidenceList.expiry.valid", variant: "secondary" }
}

/** Determine evidence type from its fields */
function getEvidenceType(ev: Evidence): "file" | "url" | "note" {
    if (ev.file_path) return "file"
    if (ev.url) return "url"
    return "note"
}

function EvidenceIcon({ type }: { type: "file" | "url" | "note" }) {
    if (type === "url") return <Link2 className="h-4 w-4 text-blue-600" />
    if (type === "note") return <StickyNote className="h-4 w-4 text-amber-600" />
    return <FileIcon className="h-4 w-4 text-primary" />
}

function TypeBadge({ type }: { type: "file" | "url" | "note" }) {
    if (type === "file") return null // files are the default, no badge needed
    if (type === "url") {
        return <Badge variant="outline" className="text-[10px] shrink-0 bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800">Link</Badge>
    }
    return <Badge variant="outline" className="text-[10px] shrink-0 bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800">Nota</Badge>
}

interface EvidenceListProps {
    controlId: string
    evidence: Evidence[]
}

export function EvidenceList({ controlId, evidence }: EvidenceListProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [evidenceToDelete, setEvidenceToDelete] = useState<Evidence | null>(null)
    const [expandedNotes, setExpandedNotes] = useState<Set<number>>(new Set())

    const toggleNote = (id: number) => {
        setExpandedNotes(prev => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/evidence/${id}`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["control", controlId] })
            setEvidenceToDelete(null)
            toast.success(t("evidenceList.deleteSuccess"))
        },
        onError: () => {
            toast.error(t("evidenceList.deleteError"))
        }
    })

    const handleDownload = async (ev: Evidence) => {
        try {
            const response = await api.get(`/evidence/download/${ev.id}`, {
                responseType: "blob",
            })
            const blob = new Blob([response.data])
            const url = URL.createObjectURL(blob)
            const link = document.createElement("a")
            link.href = url
            link.download = ev.title || "evidence"
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)
        } catch {
            toast.error(t("evidenceList.downloadError"))
        }
    }

    if (evidence.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-8 text-muted-foreground">
                <p>{t("evidenceList.noEvidence")}</p>
            </div>
        )
    }

    return (
        <>
            <div className="space-y-3">
                {evidence.map((ev) => {
                    const expiryStatus = getExpiryStatus(ev.valid_until)
                    const evType = getEvidenceType(ev)
                    const isNoteExpanded = expandedNotes.has(ev.id)

                    return (
                    <div key={ev.id} className={`p-3 border rounded-lg hover:bg-accent/50 transition-colors group ${expiryStatus?.label === "evidenceList.expiry.expired" ? "border-red-200 dark:border-red-800 bg-red-50/30 dark:bg-red-950/30" : ""}`}>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 overflow-hidden">
                                <div className={`p-2 rounded-md ${
                                    evType === "url" ? "bg-blue-500/10" :
                                    evType === "note" ? "bg-amber-500/10" :
                                    "bg-primary/10"
                                }`}>
                                    <EvidenceIcon type={evType} />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-medium truncate" title={ev.title}>{ev.title}</p>
                                        <TypeBadge type={evType} />
                                        {expiryStatus && (
                                             <Badge variant={expiryStatus.variant} className={`text-[10px] shrink-0 ${expiryStatus.label === "evidenceList.expiry.expiring" ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-yellow-300" : expiryStatus.label === "evidenceList.expiry.valid" ? "bg-green-100 text-green-800 hover:bg-green-100 border-green-300" : ""}`}>
                                                {expiryStatus.icon && <Clock className="h-2.5 w-2.5 mr-0.5" />}
                                                {t(expiryStatus.label)}
                                            </Badge>
                                        )}
                                    </div>

                                    {/* URL display */}
                                    {ev.url && (
                                        <a
                                            href={ev.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 mt-0.5 max-w-md truncate"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <ExternalLink className="h-3 w-3 shrink-0" />
                                            <span className="truncate">{ev.url}</span>
                                        </a>
                                    )}

                                    <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <Calendar className="h-3 w-3" />
                                            {format(new Date(ev.collected_at), "dd/MM/yyyy")}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <User className="h-3 w-3" />
                                            {ev.collected_by}
                                        </span>
                                        {ev.valid_until && (
                                            <span className={`flex items-center gap-1 ${expiryStatus?.label === "evidenceList.expiry.expired" ? "text-red-500 font-medium" : expiryStatus?.label === "evidenceList.expiry.expiring" ? "text-yellow-600 font-medium" : ""}`}>
                                                <Clock className="h-3 w-3" />
                                                {t("evidenceList.expiresOn", { date: format(new Date(ev.valid_until), "dd/MM/yyyy") })}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                {evType === "file" && (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => handleDownload(ev)}>
                                        <Download className="h-4 w-4" />
                                    </Button>
                                )}
                                {evType === "url" && ev.url && (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" asChild>
                                        <a href={ev.url} target="_blank" rel="noopener noreferrer">
                                            <ExternalLink className="h-4 w-4" />
                                        </a>
                                    </Button>
                                )}
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                    onClick={() => setEvidenceToDelete(ev)}
                                    disabled={deleteMutation.isPending}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>

                        {/* Notes display */}
                        {ev.notes && (
                            <div className="mt-2 ml-11">
                                <button
                                    onClick={() => toggleNote(ev.id)}
                                    className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    {isNoteExpanded ? t("evidenceList.hideNote") : t("evidenceList.showNote")}
                                </button>
                                {isNoteExpanded && (
                                    <div className="mt-1 p-2 rounded bg-muted/50 text-sm text-muted-foreground whitespace-pre-wrap">
                                        {ev.notes}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    )
                })}
            </div>

            {/* Delete Confirmation Dialog */}
            <Dialog open={!!evidenceToDelete} onOpenChange={(open: boolean) => !open && setEvidenceToDelete(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("evidenceList.deleteTitle")}</DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground">
                        {t("evidenceList.deleteMessage", { title: evidenceToDelete?.title })}
                    </p>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEvidenceToDelete(null)}>{t("evidenceList.cancel")}</Button>
                        <Button
                            variant="destructive"
                            onClick={() => evidenceToDelete && deleteMutation.mutate(evidenceToDelete.id)}
                            disabled={deleteMutation.isPending}
                        >
                            {deleteMutation.isPending ? t("evidenceList.deleting") : t("evidenceList.delete")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
