import { useState, useRef, useCallback } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Upload, FileText, X, Loader2, CheckCircle2, AlertTriangle } from "lucide-react"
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

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function isValidFile(file: File): { valid: boolean; error?: string } {
    const ext = "." + (file.name.split(".").pop()?.toLowerCase() || "")
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
        return { valid: false, error: `Type ${ext} not allowed` }
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        return { valid: false, error: `Exceeds ${MAX_FILE_SIZE_MB}MB limit` }
    }
    return { valid: true }
}

interface QueuedFile {
    file: File
    id: string // unique key for react
    valid: boolean
    error?: string
}

export function EvidenceUpload({ controlId }: EvidenceUploadProps) {
    const [queue, setQueue] = useState<QueuedFile[]>([])
    const [titlePrefix, setTitlePrefix] = useState("")
    const [validUntil, setValidUntil] = useState("")
    const [isDragOver, setIsDragOver] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const queryClient = useQueryClient()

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
                toast.error(`Maximum ${MAX_FILES} files allowed. Some files were not added.`)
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
                addFiles(e.dataTransfer.files)
            }
        },
        [addFiles]
    )

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            addFiles(e.target.files)
            // Reset input so the same file(s) can be selected again
            if (fileInputRef.current) fileInputRef.current.value = ""
        }
    }

    // Single file upload (when only 1 valid file)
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
            toast.success("Evidence uploaded successfully")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Upload failed")
        },
    })

    // Bulk upload mutation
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
                    `${data.total_uploaded} uploaded, ${data.total_failed} failed`
                )
            } else {
                toast.success(`${data.total_uploaded} evidence file(s) uploaded`)
            }
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Bulk upload failed")
        },
    })

    const handleUpload = () => {
        const validFiles = queue.filter((q) => q.valid).map((q) => q.file)
        if (validFiles.length === 0) {
            toast.error("No valid files to upload")
            return
        }

        if (validFiles.length === 1) {
            // Use single endpoint for better title handling
            const title = titlePrefix
                ? `${titlePrefix} - ${validFiles[0].name}`
                : validFiles[0].name
            singleUploadMutation.mutate({ file: validFiles[0], title })
        } else {
            bulkUploadMutation.mutate(validFiles)
        }
    }

    const isUploading = singleUploadMutation.isPending || bulkUploadMutation.isPending
    const validCount = queue.filter((q) => q.valid).length
    const invalidCount = queue.filter((q) => !q.valid).length
    const totalSize = queue.reduce((sum, q) => sum + (q.valid ? q.file.size : 0), 0)

    return (
        <div className="space-y-4">
            {/* Drop zone — always visible */}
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
                        Drop more files or click to add
                    </p>
                ) : (
                    <>
                        <p className="text-sm font-medium">
                            Drop files here or click to browse
                        </p>
                        <p className="text-xs">
                            Up to {MAX_FILES} files, {MAX_FILE_SIZE_MB}MB each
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
                    {/* Summary bar */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="secondary" className="text-xs">
                                {validCount} file{validCount !== 1 ? "s" : ""} ready
                            </Badge>
                            {invalidCount > 0 && (
                                <Badge variant="destructive" className="text-xs">
                                    {invalidCount} invalid
                                </Badge>
                            )}
                            <span className="text-xs text-muted-foreground">
                                {formatFileSize(totalSize)} total
                            </span>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                clearQueue()
                            }}
                            disabled={isUploading}
                            className="text-xs h-7"
                        >
                            Clear all
                        </Button>
                    </div>

                    {/* File list */}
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
                                            : qf.error}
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
                                    disabled={isUploading}
                                >
                                    <X className="h-3 w-3" />
                                </Button>
                            </div>
                        ))}
                    </div>

                    {/* Shared fields */}
                    <div className="space-y-3 border-t pt-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-muted-foreground">
                                Title Prefix (optional)
                            </label>
                            <Input
                                placeholder="e.g. Q1 2026 Audit"
                                value={titlePrefix}
                                onChange={(e) => setTitlePrefix(e.target.value)}
                                disabled={isUploading}
                                className="h-8 text-sm"
                            />
                            <p className="text-[10px] text-muted-foreground">
                                Files will be titled "{titlePrefix || "..."} - filename.ext"
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-muted-foreground">
                                Valid Until (optional, applies to all)
                            </label>
                            <Input
                                type="date"
                                value={validUntil}
                                onChange={(e) => setValidUntil(e.target.value)}
                                disabled={isUploading}
                                min={new Date().toISOString().split("T")[0]}
                                className="h-8 text-sm"
                            />
                        </div>
                    </div>

                    {/* Upload button */}
                    <Button
                        className="w-full"
                        onClick={handleUpload}
                        disabled={isUploading || validCount === 0}
                    >
                        {isUploading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Uploading {validCount} file{validCount !== 1 ? "s" : ""}...
                            </>
                        ) : (
                            <>
                                <Upload className="mr-2 h-4 w-4" />
                                Upload {validCount} file{validCount !== 1 ? "s" : ""}
                            </>
                        )}
                    </Button>
                </div>
            )}
        </div>
    )
}
