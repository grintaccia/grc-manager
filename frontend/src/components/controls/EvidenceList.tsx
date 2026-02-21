import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Evidence } from "@/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { FileIcon, Download, Trash2, Calendar, User, Clock } from "lucide-react"
import { format, isPast, addDays, isBefore } from "date-fns"
import { toast } from "sonner"

function getExpiryStatus(validUntil?: string): { label: string; variant: "destructive" | "default" | "secondary" | "outline"; icon?: boolean } | null {
    if (!validUntil) return null
    const expiry = new Date(validUntil)
    const now = new Date()
    if (isPast(expiry)) {
        return { label: "Expired", variant: "destructive" }
    }
    if (isBefore(expiry, addDays(now, 30))) {
        return { label: "Expiring Soon", variant: "default", icon: true }
    }
    return { label: "Valid", variant: "secondary" }
}

interface EvidenceListProps {
    controlId: string
    evidence: Evidence[]
}

export function EvidenceList({ controlId, evidence }: EvidenceListProps) {
    const queryClient = useQueryClient()
    const [evidenceToDelete, setEvidenceToDelete] = useState<Evidence | null>(null)

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/evidence/${id}`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["control", controlId] })
            setEvidenceToDelete(null)
            toast.success("Evidence deleted")
        },
        onError: () => {
            toast.error("Failed to delete evidence")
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
            toast.error("Failed to download evidence")
        }
    }

    if (evidence.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-8 text-muted-foreground">
                <p>No evidence uploaded yet</p>
            </div>
        )
    }

    return (
        <>
            <div className="space-y-3">
                {evidence.map((ev) => {
                    const expiryStatus = getExpiryStatus(ev.valid_until)
                    return (
                    <div key={ev.id} className={`flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors group ${expiryStatus?.label === "Expired" ? "border-red-200 bg-red-50/30" : ""}`}>
                        <div className="flex items-center gap-3 overflow-hidden">
                            <div className="p-2 bg-primary/10 rounded-md">
                                <FileIcon className="h-4 w-4 text-primary" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium truncate" title={ev.title}>{ev.title}</p>
                                    {expiryStatus && (
                                        <Badge variant={expiryStatus.variant} className={`text-[10px] shrink-0 ${expiryStatus.label === "Expiring Soon" ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border-yellow-300" : expiryStatus.label === "Valid" ? "bg-green-100 text-green-800 hover:bg-green-100 border-green-300" : ""}`}>
                                            {expiryStatus.icon && <Clock className="h-2.5 w-2.5 mr-0.5" />}
                                            {expiryStatus.label}
                                        </Badge>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <Calendar className="h-3 w-3" />
                                        {format(new Date(ev.collected_at), "MMM d, yyyy")}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <User className="h-3 w-3" />
                                        {ev.collected_by}
                                    </span>
                                    {ev.valid_until && (
                                        <span className={`flex items-center gap-1 ${expiryStatus?.label === "Expired" ? "text-red-500 font-medium" : expiryStatus?.label === "Expiring Soon" ? "text-yellow-600 font-medium" : ""}`}>
                                            <Clock className="h-3 w-3" />
                                            Expires {format(new Date(ev.valid_until), "MMM d, yyyy")}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => handleDownload(ev)}>
                                <Download className="h-4 w-4" />
                            </Button>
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
                    )
                })}
            </div>

            {/* Delete Confirmation Dialog */}
            <Dialog open={!!evidenceToDelete} onOpenChange={(open: boolean) => !open && setEvidenceToDelete(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Evidence</DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground">
                        Are you sure you want to delete <span className="font-medium text-foreground">{evidenceToDelete?.title}</span>? This action cannot be undone.
                    </p>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEvidenceToDelete(null)}>Cancel</Button>
                        <Button
                            variant="destructive"
                            onClick={() => evidenceToDelete && deleteMutation.mutate(evidenceToDelete.id)}
                            disabled={deleteMutation.isPending}
                        >
                            {deleteMutation.isPending ? "Deleting..." : "Delete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
