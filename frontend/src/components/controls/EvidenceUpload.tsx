import { useState, useRef, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Upload, FileText, X, Loader2, AlertTriangle, Link2, StickyNote } from "lucide-react"
import { toast } from "sonner"

interface EvidenceUploadProps {
    controlId: string
}

const ALLOWED_EXTENSIONS = [
    ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".bmp",
    ".docx", ".doc", ".xlsx", ".xls", ".pptx",
    ".csv", ".txt", ".zip",
]
const MAX_FILE_SIZE_MB = 10
const MAX_FILES = 20

type UploadMode = "file" | "manual"

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function isValidFile(file: File): { valid: boolean; error?: string } {
    const ext = "." + (file.name.split(".").pop()?.toLowerCase() || "")
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
        return { valid: false, error: "evidenceUpload.typeNotAllowed" }
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        return { valid: false, error: "evidenceUpload.exceedsSize" }
    }
    return { valid: true }
}

interface QueuedFile {
    file: File
    id: string
    valid: boolean
    error?: string
}

export function EvidenceUpload({ controlId }: EvidenceUploadProps) {
    const { t } = useTranslation()
    const [mode, setMode] = useState<UploadMode>("file")
    const [queue, setQueue] = useState<QueuedFile[]>([])
    const [titlePrefix, setTitlePrefix] = useState("")
    const [validUntil, setValidUntil] = useState("")
    const [isDragOver, setIsDragOver] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const queryClient = useQueryClient()

    // Manual mode state
    const [manualTitle, setManualTitle] = useState("")
    const [manualUrl, setManualUrl] = useState("")
    const [manualNotes, setManualNotes] = useState("")
    const [manualValidUntil, setManualValidUntil] = useState("")

    const addFiles = useCallback((fileList: FileList | File[]) => {
        const newFiles: QueuedFile[] = Array.from(fileList).map((file) => {
            const validation = isValidFile(file)
            return {
                file,
                id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
                valid: validation.valid,
                error: validation.error,
            }
        })

        setQueue((prev) => {
            const combined = [...prev, ...newFiles]
            if (combined.length > MAX_FILES) {
                toast.error(t("evidenceUpload.maxFilesError", { max: MAX_FILES }))
                return combined.slice(0, MAX_FILES)
            }
            return combined
        })
    }, [])

    const removeFile = useCallback((id: string) => {
        setQueue((prev) => prev.filter((f) => f.id !== id))
    }, [])

    const clearQueue = useCallback(() => {
        setQueue([])
        setTitlePrefix("")
        setValidUntil("")
        if (fileInputRef.current) fileInputRef.current.value = ""
    }, [])

    const clearManual = useCallback(() => {
        setManualTitle("")
        setManualUrl("")
        setManualNotes("")
        setManualValidUntil("")
    }, [])

    // Drag-and-drop handlers
    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragOver(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragOver(false)
    }, [])

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragOver(false)
            if (e.dataTransfer.files.length > 0) {
                setMode("file")
                addFiles(e.dataTransfer.files)
            }
        },
        [addFiles]
    )

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            addFiles(e.target.files)
            if (fileInputRef.current) fileInputRef.current.value = ""
        }
    }

    // ── File upload mutations ────────────────────────────────────
    const singleUploadMutation = useMutation({
        mutationFn: async ({ file, title }: { file: File; title: string }) => {
            const formData = new FormData()
            formData.append("file", file)
            const params: Record<string, string> = { title }
            if (validUntil) {
                params.valid_until = new Date(validUntil).toISOString()
            }
            const res = await api.post(`/controls/${controlId}/evidence`, formData, {
                params,
                headers: { "Content-Type": "multipart/form-data" },
            })
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["control", controlId] })
            clearQueue()
            toast.success(t("evidenceUpload.uploadSuccess"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("evidenceUpload.uploadError"))
        },
    })

    const bulkUploadMutation = useMutation({
        mutationFn: async (validFiles: File[]) => {
            const formData = new FormData()
            validFiles.forEach((file) => formData.append("files", file))
            const params: Record<string, string> = {}
            if (titlePrefix) params.title_prefix = titlePrefix
            if (validUntil) params.valid_until = new Date(validUntil).toISOString()
            const res = await api.post(
                `/controls/${controlId}/evidence/bulk`,
                formData,
                {
                    params,
                    headers: { "Content-Type": "multipart/form-data" },
                }
            )
            return res.data
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["control", controlId] })
            clearQueue()
            if (data.total_failed > 0) {
                toast.warning(
                    t("evidenceUpload.bulkPartial", { uploaded: data.total_uploaded, failed: data.total_failed })
                )
            } else {
                toast.success(t("evidenceUpload.bulkSuccess", { count: data.total_uploaded }))
            }
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("evidenceUpload.bulkError"))
        },
    })

    // ── Manual evidence mutation ─────────────────────────────────
    const manualMutation = useMutation({
        mutationFn: async () => {
            const body: Record<string, any> = {
                title: manualTitle,
                control_id: controlId,
            }
            if (manualUrl.trim()) body.url = manualUrl.trim()
            if (manualNotes.trim()) body.notes = manualNotes.trim()
            if (manualValidUntil) body.valid_until = new Date(manualValidUntil).toISOString()
            const res = await api.post(`/controls/${controlId}/evidence/manual`, body)
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["control", controlId] })
            clearManual()
            toast.success(t("evidenceUpload.manualSuccess"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("evidenceUpload.manualError"))
        },
    })

    const handleFileUpload = () => {
        const validFiles = queue.filter((q) => q.valid).map((q) => q.file)
        if (validFiles.length === 0) {
            toast.error(t("evidenceUpload.noValidFiles"))
            return
        }

        if (validFiles.length === 1) {
            const title = titlePrefix
                ? `${titlePrefix} - ${validFiles[0].name}`
                : validFiles[0].name
            singleUploadMutation.mutate({ file: validFiles[0], title })
        } else {
            bulkUploadMutation.mutate(validFiles)
        }
    }

    const handleManualSubmit = () => {
        if (!manualTitle.trim()) {
            toast.error(t("evidenceUpload.titleRequired"))
            return
        }
        if (!manualUrl.trim() && !manualNotes.trim()) {
            toast.error(t("evidenceUpload.urlOrNoteRequired"))
            return
        }
        manualMutation.mutate()
    }

    const isFileUploading = singleUploadMutation.isPending || bulkUploadMutation.isPending
    const isManualSaving = manualMutation.isPending
    const validCount = queue.filter((q) => q.valid).length
    const invalidCount = queue.filter((q) => !q.valid).length
    const totalSize = queue.reduce((sum, q) => sum + (q.valid ? q.file.size : 0), 0)

    return (
        <div className="space-y-4">
            {/* Mode toggle */}
            <div className="flex gap-1 p-1 bg-muted rounded-lg w-fit">
                <button
                    onClick={() => setMode("file")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                        mode === "file"
                            ? "bg-background shadow-sm text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                    <Upload className="h-3.5 w-3.5" />
                    {t("evidenceUpload.fileUpload")}
                </button>
                <button
                    onClick={() => setMode("manual")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                        mode === "manual"
                            ? "bg-background shadow-sm text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                    <Link2 className="h-3.5 w-3.5" />
                    {t("evidenceUpload.linkNote")}
                </button>
            </div>

            {/* ── File Upload Mode ──────────────────────────────── */}
            {mode === "file" && (
                <>
                    {/* Drop zone */}
                    <div
                        className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-md transition-colors cursor-pointer ${
                            isDragOver
                                ? "border-primary bg-primary/10"
                                : queue.length > 0
                                  ? "border-muted-foreground/30 bg-accent/10 h-20"
                                  : "h-32 hover:bg-accent/50 text-muted-foreground"
                        }`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <Upload className={`mb-1 ${queue.length > 0 ? "h-4 w-4" : "h-6 w-6 mb-2"}`} />
                        {queue.length > 0 ? (
                            <p className="text-xs text-muted-foreground">
                                {t("evidenceUpload.dragMore")}
                            </p>
                        ) : (
                            <>
                                <p className="text-sm font-medium">
                                    {t("evidenceUpload.dragHere")}
                                </p>
                                <p className="text-xs">
                                    {t("evidenceUpload.maxFiles", { max: MAX_FILES, size: MAX_FILE_SIZE_MB })}
                                </p>
                            </>
                        )}
                        <input
                            type="file"
                            className="hidden"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            multiple
                            accept={ALLOWED_EXTENSIONS.join(",")}
                        />
                    </div>

                    {/* File queue */}
                    {queue.length > 0 && (
                        <div className="space-y-4 p-4 border rounded-md bg-accent/20">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <Badge variant="secondary" className="text-xs">
                                        {t("evidenceUpload.filesReady", { count: validCount })}
                                    </Badge>
                                    {invalidCount > 0 && (
                                        <Badge variant="destructive" className="text-xs">
                                            {t("evidenceUpload.filesInvalid", { count: invalidCount })}
                                        </Badge>
                                    )}
                                    <span className="text-xs text-muted-foreground">
                                        {formatFileSize(totalSize)} {t("evidenceUpload.total")}
                                    </span>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        clearQueue()
                                    }}
                                    disabled={isFileUploading}
                                    className="text-xs h-7"
                                >
                                    {t("evidenceUpload.removeAll")}
                                </Button>
                            </div>

                            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                                {queue.map((qf) => (
                                    <div
                                        key={qf.id}
                                        className={`flex items-center gap-2 p-2 rounded-md text-sm ${
                                            qf.valid
                                                ? "bg-background"
                                                : "bg-red-50 border border-red-200"
                                        }`}
                                    >
                                        {qf.valid ? (
                                            <FileText className="h-4 w-4 text-primary shrink-0" />
                                        ) : (
                                            <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <p className="truncate text-xs font-medium">
                                                {qf.file.name}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground">
                                                {qf.valid
                                                    ? formatFileSize(qf.file.size)
                                                    : qf.error ? t(qf.error, { ext: "." + (qf.file.name.split(".").pop()?.toLowerCase() || ""), max: MAX_FILE_SIZE_MB }) : ""}
                                            </p>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 shrink-0"
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                removeFile(qf.id)
                                            }}
                                            disabled={isFileUploading}
                                        >
                                            <X className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-3 border-t pt-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-muted-foreground">
                                        {t("evidenceUpload.titlePrefix")}
                                    </label>
                                    <Input
                                        placeholder={t("evidenceUpload.titlePrefixPlaceholder")}
                                        value={titlePrefix}
                                        onChange={(e) => setTitlePrefix(e.target.value)}
                                        disabled={isFileUploading}
                                        className="h-8 text-sm"
                                    />
                                    <p className="text-[10px] text-muted-foreground">
                                        {t("evidenceUpload.titlePrefixHint", { prefix: titlePrefix || "..." })}
                                    </p>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-muted-foreground">
                                        {t("evidenceUpload.validUntil")}
                                    </label>
                                    <Input
                                        type="date"
                                        value={validUntil}
                                        onChange={(e) => setValidUntil(e.target.value)}
                                        disabled={isFileUploading}
                                        min={new Date().toISOString().split("T")[0]}
                                        className="h-8 text-sm"
                                    />
                                </div>
                            </div>

                            <Button
                                className="w-full"
                                onClick={handleFileUpload}
                                disabled={isFileUploading || validCount === 0}
                            >
                                {isFileUploading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        {t("evidenceUpload.uploading", { count: validCount })}
                                    </>
                                ) : (
                                    <>
                                        <Upload className="mr-2 h-4 w-4" />
                                        {t("evidenceUpload.uploadCount", { count: validCount })}
                                    </>
                                )}
                            </Button>
                        </div>
                    )}
                </>
            )}

            {/* ── Manual Mode (Link / Note) ──────────────────────── */}
            {mode === "manual" && (
                <div className="space-y-4 p-4 border rounded-md bg-accent/20">
                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">
                            {t("evidenceUpload.manualTitle")}
                        </label>
                        <Input
                            placeholder={t("evidenceUpload.manualTitlePlaceholder")}
                            value={manualTitle}
                            onChange={(e) => setManualTitle(e.target.value)}
                            disabled={isManualSaving}
                            className="h-8 text-sm"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                            <Link2 className="h-3 w-3" />
                            {t("evidenceUpload.manualUrl")}
                        </label>
                        <Input
                            placeholder="https://..."
                            value={manualUrl}
                            onChange={(e) => setManualUrl(e.target.value)}
                            disabled={isManualSaving}
                            className="h-8 text-sm"
                        />
                        <p className="text-[10px] text-muted-foreground">
                            {t("evidenceUpload.manualUrlHint")}
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                            <StickyNote className="h-3 w-3" />
                            {t("evidenceUpload.manualNotes")}
                        </label>
                        <Textarea
                            placeholder={t("evidenceUpload.manualNotesPlaceholder")}
                            value={manualNotes}
                            onChange={(e) => setManualNotes(e.target.value)}
                            disabled={isManualSaving}
                            rows={3}
                            className="text-sm resize-none"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">
                            {t("evidenceUpload.manualValidUntil")}
                        </label>
                        <Input
                            type="date"
                            value={manualValidUntil}
                            onChange={(e) => setManualValidUntil(e.target.value)}
                            disabled={isManualSaving}
                            min={new Date().toISOString().split("T")[0]}
                            className="h-8 text-sm"
                        />
                    </div>

                    <div className="flex gap-2">
                        <Button
                            className="flex-1"
                            onClick={handleManualSubmit}
                            disabled={isManualSaving || !manualTitle.trim() || (!manualUrl.trim() && !manualNotes.trim())}
                        >
                            {isManualSaving ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t("evidenceUpload.saving")}
                                </>
                            ) : (
                                <>
                                    <StickyNote className="mr-2 h-4 w-4" />
                                    {t("evidenceUpload.saveEvidence")}
                                </>
                            )}
                        </Button>
                        {(manualTitle || manualUrl || manualNotes) && (
                            <Button
                                variant="ghost"
                                onClick={clearManual}
                                disabled={isManualSaving}
                                className="text-xs"
                            >
                                {t("evidenceUpload.clear")}
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
