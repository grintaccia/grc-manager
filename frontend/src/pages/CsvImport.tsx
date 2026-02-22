import { useState, useRef, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { CsvImportResult, CsvColumnSpec } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Upload,
    Download,
    FileSpreadsheet,
    Loader2,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Package,
    Users,
    Briefcase,
    AlertOctagon,
    Info,
    X,
} from "lucide-react"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

const ENTITY_TYPES = [
    { key: "assets", label: "csvImport.entityAssets", icon: Package, color: "text-blue-600" },
    { key: "people", label: "csvImport.entityPeople", icon: Users, color: "text-green-600" },
    { key: "vendors", label: "csvImport.entityVendors", icon: Briefcase, color: "text-purple-600" },
    { key: "risks", label: "csvImport.entityRisks", icon: AlertOctagon, color: "text-red-600" },
] as const

type EntityType = (typeof ENTITY_TYPES)[number]["key"]

export default function CsvImport() {
    const { t } = useTranslation()
    const [selectedType, setSelectedType] = useState<EntityType>("assets")
    const [file, setFile] = useState<File | null>(null)
    const [preview, setPreview] = useState<string[][] | null>(null)
    const [previewHeaders, setPreviewHeaders] = useState<string[] | null>(null)
    const [result, setResult] = useState<CsvImportResult | null>(null)
    const [isDragOver, setIsDragOver] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Fetch column specs
    const { data: specs } = useQuery({
        queryKey: ["import-specs"],
        queryFn: async () => {
            const res = await api.get<Record<string, CsvColumnSpec>>("/import/")
            return res.data
        },
    })

    const currentSpec = specs?.[selectedType]

    // Import mutation
    const importMutation = useMutation({
        mutationFn: async ({ entityType, file }: { entityType: string; file: File }) => {
            const formData = new FormData()
            formData.append("file", file)
            const res = await api.post<CsvImportResult>(
                `/import/${entityType}?skip_duplicates=true`,
                formData,
                { headers: { "Content-Type": "multipart/form-data" } }
            )
            return res.data
        },
        onSuccess: (data) => {
            setResult(data)
            if (data.created > 0 && data.error_count === 0) {
                toast.success(t("csvImport.importSuccess", { count: data.created, type: selectedType }))
            } else if (data.created > 0) {
                toast.warning(
                    t("csvImport.importPartial", { count: data.created, type: selectedType, errors: data.error_count })
                )
            } else {
                toast.error(t("csvImport.importFailed", { errors: data.error_count }))
            }
        },
        onError: (err: any) => {
            const detail = err?.response?.data?.detail || t("csvImport.importError")
            toast.error(detail)
        },
    })

    // Parse CSV for preview
    const parsePreview = useCallback((text: string) => {
        const lines = text.split(/\r?\n/).filter((l) => l.trim())
        if (lines.length === 0) return

        // Simple CSV parse (handles basic cases)
        const parseLine = (line: string) => {
            const result: string[] = []
            let current = ""
            let inQuotes = false
            for (const char of line) {
                if (char === '"') {
                    inQuotes = !inQuotes
                } else if (char === "," && !inQuotes) {
                    result.push(current.trim())
                    current = ""
                } else {
                    current += char
                }
            }
            result.push(current.trim())
            return result
        }

        const headers = parseLine(lines[0])
        setPreviewHeaders(headers)

        const dataRows = lines.slice(1, 6).map(parseLine) // First 5 data rows
        setPreview(dataRows)
    }, [])

    // Handle file selection
    const handleFile = useCallback(
        (f: File) => {
            setFile(f)
            setResult(null)

            const reader = new FileReader()
            reader.onload = (e) => {
                const text = e.target?.result as string
                parsePreview(text)
            }
            reader.readAsText(f)
        },
        [parsePreview]
    )

    // Drag & drop handlers
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(true)
    }
    const handleDragLeave = () => setIsDragOver(false)
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(false)
        const f = e.dataTransfer.files[0]
        if (f && (f.name.endsWith(".csv") || f.type === "text/csv")) {
            handleFile(f)
        } else {
            toast.error(t("csvImport.dragCsvFile"))
        }
    }

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0]
        if (f) handleFile(f)
    }

    const clearFile = () => {
        setFile(null)
        setPreview(null)
        setPreviewHeaders(null)
        setResult(null)
        if (fileInputRef.current) fileInputRef.current.value = ""
    }

    const handleImport = () => {
        if (!file) return
        importMutation.mutate({ entityType: selectedType, file })
    }

    const handleDownloadTemplate = () => {
        // Trigger file download via API
        api.get(`/import/template/${selectedType}`, { responseType: "blob" }).then((res) => {
            const url = window.URL.createObjectURL(new Blob([res.data]))
            const link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `${selectedType}_template.csv`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
        })
    }

    // ── Render ──────────────────────────────────────────────────────────

    return (
        <div className="space-y-6">
            {/* Intestazione */}
            <div>
                <h1 className="text-2xl font-bold">{t("csvImport.title")}</h1>
                <p className="text-muted-foreground">
                    {t("csvImport.subtitle")}
                </p>
            </div>

            <PageHelp content={getPageHelp().import} pageKey="import" />

            {/* Entity Type Selector */}
            <div className="flex gap-3">
                {ENTITY_TYPES.map((et) => {
                    const Icon = et.icon
                    const isActive = selectedType === et.key
                    return (
                        <button
                            key={et.key}
                            onClick={() => {
                                setSelectedType(et.key)
                                clearFile()
                            }}
                            className={`
                                flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-colors text-sm font-medium
                                ${isActive
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-border hover:bg-accent text-muted-foreground"
                                }
                            `}
                        >
                            <Icon className="w-4 h-4" />
                            {t(et.label)}
                        </button>
                    )
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Column Reference + Template */}
                <div className="space-y-4">
                    {/* Column Reference */}
                    {currentSpec && (
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Info className="w-4 h-4" />
                                    {t("csvImport.columnReference")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div>
                                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                                        {t("csvImport.required")}
                                    </div>
                                    {currentSpec.required_columns.map((col) => (
                                        <div key={col} className="flex items-start gap-2 py-1">
                                            <Badge variant="destructive" className="text-[10px] mt-0.5 shrink-0">
                                                REQ
                                            </Badge>
                                            <div>
                                                <code className="text-xs font-mono font-semibold">{col}</code>
                                                <div className="text-xs text-muted-foreground">
                                                    {currentSpec.column_help[col]}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div>
                                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                                        {t("csvImport.optional")}
                                    </div>
                                    {currentSpec.optional_columns.map((col) => (
                                        <div key={col} className="flex items-start gap-2 py-1">
                                            <Badge variant="secondary" className="text-[10px] mt-0.5 shrink-0">
                                                OPT
                                            </Badge>
                                            <div>
                                                <code className="text-xs font-mono">{col}</code>
                                                <div className="text-xs text-muted-foreground">
                                                    {currentSpec.column_help[col]}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full mt-2"
                                    onClick={handleDownloadTemplate}
                                >
                                    <Download className="w-4 h-4 mr-2" />
                                    {t("csvImport.downloadTemplate")}
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Right Column: Upload + Preview + Results */}
                <div className="lg:col-span-2 space-y-4">
                    {/* Drop Zone */}
                    <Card>
                        <CardContent className="p-6">
                            <div
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                                className={`
                                    border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
                                    ${isDragOver
                                        ? "border-primary bg-primary/5"
                                        : "border-border hover:border-primary/50"
                                    }
                                `}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".csv"
                                    onChange={handleFileInput}
                                    className="hidden"
                                />
                                {file ? (
                                    <div className="flex items-center justify-center gap-3">
                                        <FileSpreadsheet className="w-8 h-8 text-primary" />
                                        <div className="text-left">
                                            <div className="font-medium">{file.name}</div>
                                            <div className="text-sm text-muted-foreground">
                                                {(file.size / 1024).toFixed(1)} KB
                                            </div>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                clearFile()
                                            }}
                                        >
                                            <X className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ) : (
                                    <div>
                                        <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                                        <p className="font-medium">
                                            {t("csvImport.dropzoneText")}
                                        </p>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            {t("csvImport.dropzoneHint")}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* CSV Preview */}
                    {preview && previewHeaders && (
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base">
                                    {t("csvImport.preview", { count: preview.length })}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                {previewHeaders.map((h, i) => (
                                                    <TableHead key={i} className="text-xs">
                                                        {h}
                                                    </TableHead>
                                                ))}
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {preview.map((row, ri) => (
                                                <TableRow key={ri}>
                                                    {row.map((cell, ci) => (
                                                        <TableCell key={ci} className="text-xs py-1.5">
                                                            {cell || (
                                                         <span className="text-muted-foreground italic">
                                                                    {t("csvImport.empty")}
                                                                 </span>
                                                            )}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Import Button */}
                    {file && !result && (
                        <Button
                            onClick={handleImport}
                            disabled={importMutation.isPending}
                            className="w-full"
                            size="lg"
                        >
                            {importMutation.isPending ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Upload className="w-4 h-4 mr-2" />
                            )}
                            {t("csvImport.importButton", { type: t(ENTITY_TYPES.find((e) => e.key === selectedType)?.label || "") })}
                        </Button>
                    )}

                    {/* Risultati */}
                    {result && (
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                    {result.error_count === 0 && result.created > 0 ? (
                                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                                    ) : result.created > 0 ? (
                                        <AlertTriangle className="w-5 h-5 text-yellow-600" />
                                    ) : (
                                        <XCircle className="w-5 h-5 text-red-600" />
                                    )}
                                    {t("csvImport.importResults")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Statistiche */}
                                <div className="grid grid-cols-4 gap-3">
                                    <div className="bg-muted rounded-lg p-3 text-center">
                                        <div className="text-2xl font-bold">{result.total_rows}</div>
                                        <div className="text-xs text-muted-foreground">{t("csvImport.totalRows")}</div>
                                    </div>
                                    <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-3 text-center">
                                        <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                                            {result.created}
                                        </div>
                                        <div className="text-xs text-green-600 dark:text-green-500">{t("csvImport.created")}</div>
                                    </div>
                                    <div className="bg-yellow-50 dark:bg-yellow-950/30 rounded-lg p-3 text-center">
                                        <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
                                            {result.skipped}
                                        </div>
                                        <div className="text-xs text-yellow-600 dark:text-yellow-500">{t("csvImport.skipped")}</div>
                                    </div>
                                    <div className="bg-red-50 dark:bg-red-950/30 rounded-lg p-3 text-center">
                                        <div className="text-2xl font-bold text-red-700 dark:text-red-400">
                                            {result.error_count}
                                        </div>
                                        <div className="text-xs text-red-600 dark:text-red-500">{t("csvImport.errors")}</div>
                                    </div>
                                </div>

                                {/* Tabella Errori */}
                                {result.errors.length > 0 && (
                                    <div>
                                        <div className="text-sm font-semibold mb-2 text-red-600">
                                            {t("csvImport.errorsByRow")}
                                        </div>
                                        <div className="overflow-x-auto max-h-60 overflow-y-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                         <TableHead className="w-16 text-xs">{t("csvImport.row")}</TableHead>
                                                         <TableHead className="text-xs">{t("csvImport.error")}</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {result.errors.map((err, i) => (
                                                        <TableRow key={i}>
                                                            <TableCell className="text-xs font-mono">
                                                                {err.row}
                                                            </TableCell>
                                                            <TableCell className="text-xs text-red-600">
                                                                {err.error}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </div>
                                )}

                                {/* Importa un altro */}
                                <Button variant="outline" onClick={clearFile} className="w-full">
                                    {t("csvImport.importAnother")}
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    )
}
