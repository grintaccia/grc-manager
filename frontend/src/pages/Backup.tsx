import { useState, useRef } from "react"
import { useQuery, useMutation } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Download,
    Upload,
    Database,
    FileJson,
    Loader2,
    CheckCircle2,
    AlertTriangle,
    HardDrive,
    FileDown,
    X,
    Shield,
} from "lucide-react"
import { toast } from "sonner"

// ── Module display labels ─────────────────────────────────────────────
const MODULE_LABELS: Record<string, string> = {
    assets: "Assets",
    controls: "Controls (Annex A)",
    risks: "Risks",
    risk_categories: "Risk Categories",
    risk_owners: "Risk Owners",
    evidence: "Evidence",
    people: "People",
    vendors: "Vendors",
    documents: "Documents",
    soa_entries: "Statement of Applicability",
    audits: "Audits",
    audit_findings: "Audit Findings",
    non_conformities: "Non-Conformities",
    incidents: "Incidents",
    bcp_scenarios: "BCP Scenarios",
    training_records: "Training Records",
    management_reviews: "Management Reviews",
    gap_assessments: "Gap Assessments",
    activity_log: "Activity Log",
    compliance_milestones: "Compliance Milestones",
    organization_settings: "Organization Settings",
    control_guidance: "Control Guidance",
}

function downloadBlob(data: Blob, filename: string) {
    const url = window.URL.createObjectURL(data)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", filename)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
}

export default function Backup() {
    const [importResult, setImportResult] = useState<any>(null)
    const [importFile, setImportFile] = useState<File | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Fetch module counts
    const { data: modulesData, isLoading: modulesLoading } = useQuery({
        queryKey: ["backup-modules"],
        queryFn: async () => {
            const res = await api.get<{ modules: Record<string, number> }>("/backup/modules")
            return res.data.modules
        },
    })

    const totalRecords = modulesData
        ? Object.values(modulesData).reduce((sum, count) => sum + count, 0)
        : 0

    // ── Export mutations ───────────────────────────────────────────────

    const exportAllMutation = useMutation({
        mutationFn: async () => {
            const res = await api.get("/backup/export", { responseType: "blob" })
            const disposition = res.headers["content-disposition"] || ""
            const match = disposition.match(/filename="?([^"]+)"?/)
            const filename = match ? match[1] : `grc_backup_${Date.now()}.json`
            downloadBlob(new Blob([res.data]), filename)
        },
        onSuccess: () => toast.success("Full backup exported successfully"),
        onError: () => toast.error("Failed to export backup"),
    })

    const exportModuleMutation = useMutation({
        mutationFn: async (moduleName: string) => {
            const res = await api.get(`/backup/export/${moduleName}`, { responseType: "blob" })
            const disposition = res.headers["content-disposition"] || ""
            const match = disposition.match(/filename="?([^"]+)"?/)
            const filename = match ? match[1] : `grc_${moduleName}_${Date.now()}.json`
            downloadBlob(new Blob([res.data]), filename)
        },
        onSuccess: () => toast.success("Module exported successfully"),
        onError: () => toast.error("Failed to export module"),
    })

    const dbDumpMutation = useMutation({
        mutationFn: async () => {
            const res = await api.get("/backup/db-dump", { responseType: "blob" })
            const disposition = res.headers["content-disposition"] || ""
            const match = disposition.match(/filename="?([^"]+)"?/)
            const filename = match ? match[1] : `grc_db_dump_${Date.now()}.sql`
            downloadBlob(new Blob([res.data]), filename)
        },
        onSuccess: () => toast.success("Database dump downloaded successfully"),
        onError: () => toast.error("Failed to create database dump"),
    })

    // ── Import mutation ───────────────────────────────────────────────

    const importMutation = useMutation({
        mutationFn: async (file: File) => {
            const formData = new FormData()
            formData.append("file", file)
            const res = await api.post("/backup/import", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            })
            return res.data
        },
        onSuccess: (data) => {
            setImportResult(data)
            const totalImported = Object.values(data.results.imported as Record<string, number>).reduce(
                (sum: number, n: number) => sum + n, 0
            )
            const hasErrors = Object.keys(data.results.errors || {}).length > 0
            if (totalImported > 0 && !hasErrors) {
                toast.success(`Successfully imported ${totalImported} records`)
            } else if (totalImported > 0) {
                toast.warning(`Imported ${totalImported} records with some errors`)
            } else {
                toast.error("No records imported")
            }
        },
        onError: (err: any) => {
            const detail = err?.response?.data?.detail || "Import failed"
            toast.error(detail)
        },
    })

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0]
        if (f) {
            setImportFile(f)
            setImportResult(null)
        }
    }

    const handleImport = () => {
        if (!importFile) return
        importMutation.mutate(importFile)
    }

    const clearImport = () => {
        setImportFile(null)
        setImportResult(null)
        if (fileInputRef.current) fileInputRef.current.value = ""
    }

    // ── Render ────────────────────────────────────────────────────────

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold">Backup & Data Portability</h1>
                <p className="text-muted-foreground">
                    Export, import, and backup your GRC data. Supports application-level JSON and full database dumps.
                </p>
            </div>

            {/* Overview Stats */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/50">
                                <Database className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold">{modulesLoading ? "..." : totalRecords}</div>
                                <div className="text-sm text-muted-foreground">Total records</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-950/50">
                                <FileJson className="h-5 w-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold">{modulesLoading ? "..." : Object.keys(modulesData || {}).length}</div>
                                <div className="text-sm text-muted-foreground">Modules available</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-950/50">
                                <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold">JSON + SQL</div>
                                <div className="text-sm text-muted-foreground">Export formats</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* ── Full Export ─────────────────────────────────────── */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileDown className="h-5 w-5" />
                            Full Application Export
                        </CardTitle>
                        <CardDescription>
                            Export all modules as a single JSON file. Re-importable into any GRC Manager instance.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="bg-muted/50 rounded-lg p-4 text-sm space-y-1">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Format</span>
                                <span className="font-medium">JSON</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Modules</span>
                                <span className="font-medium">{Object.keys(modulesData || {}).length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Records</span>
                                <span className="font-medium">{totalRecords}</span>
                            </div>
                        </div>
                        <Button
                            onClick={() => exportAllMutation.mutate()}
                            disabled={exportAllMutation.isPending}
                            className="w-full"
                        >
                            {exportAllMutation.isPending ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Download className="w-4 h-4 mr-2" />
                            )}
                            Export All Data (JSON)
                        </Button>
                    </CardContent>
                </Card>

                {/* ── Database Dump ──────────────────────────────────── */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <HardDrive className="h-5 w-5" />
                            Database Dump (pg_dump)
                        </CardTitle>
                        <CardDescription>
                            Full PostgreSQL dump for disaster recovery. Includes schema + data. Restore with psql or pg_restore.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="bg-muted/50 rounded-lg p-4 text-sm space-y-1">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Format</span>
                                <span className="font-medium">SQL (plain text)</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Includes</span>
                                <span className="font-medium">Schema + Data</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Restore</span>
                                <span className="font-medium font-mono text-xs">psql -f dump.sql</span>
                            </div>
                        </div>
                        <Button
                            onClick={() => dbDumpMutation.mutate()}
                            disabled={dbDumpMutation.isPending}
                            variant="outline"
                            className="w-full"
                        >
                            {dbDumpMutation.isPending ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Database className="w-4 h-4 mr-2" />
                            )}
                            Download Database Dump (SQL)
                        </Button>
                    </CardContent>
                </Card>
            </div>

            {/* ── Module-Level Export ────────────────────────────────── */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileJson className="h-5 w-5" />
                        Export by Module
                    </CardTitle>
                    <CardDescription>
                        Export individual modules. Useful for sharing specific data or partial backups.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {modulesData && Object.entries(modulesData)
                            .sort(([a], [b]) => (MODULE_LABELS[a] || a).localeCompare(MODULE_LABELS[b] || b))
                            .map(([name, count]) => (
                                <div
                                    key={name}
                                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                                >
                                    <div className="min-w-0">
                                        <div className="text-sm font-medium truncate">
                                            {MODULE_LABELS[name] || name}
                                        </div>
                                        <div className="text-xs text-muted-foreground">{count} records</div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        disabled={exportModuleMutation.isPending || count === 0}
                                        onClick={() => exportModuleMutation.mutate(name)}
                                    >
                                        <Download className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                    </div>
                </CardContent>
            </Card>

            {/* ── Import ────────────────────────────────────────────── */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Upload className="h-5 w-5" />
                        Import Backup
                    </CardTitle>
                    <CardDescription>
                        Restore data from a JSON backup file. Existing records are updated, new records are inserted (UPSERT).
                        Admin access required.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800">
                        <AlertTriangle className="h-4 w-4 text-yellow-600 shrink-0" />
                        <p className="text-sm text-yellow-700 dark:text-yellow-400">
                            Importing data will overwrite existing records with matching IDs. Make a backup first.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".json"
                            onChange={handleFileSelect}
                            className="hidden"
                        />
                        <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <FileJson className="w-4 h-4 mr-2" />
                            Select JSON File
                        </Button>
                        {importFile && (
                            <div className="flex items-center gap-2 text-sm">
                                <FileJson className="w-4 h-4 text-primary" />
                                <span className="font-medium">{importFile.name}</span>
                                <span className="text-muted-foreground">
                                    ({(importFile.size / 1024).toFixed(1)} KB)
                                </span>
                                <Button variant="ghost" size="sm" onClick={clearImport}>
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {importFile && !importResult && (
                        <Button
                            onClick={handleImport}
                            disabled={importMutation.isPending}
                            className="w-full"
                        >
                            {importMutation.isPending ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Upload className="w-4 h-4 mr-2" />
                            )}
                            Import Data
                        </Button>
                    )}

                    {/* Import Results */}
                    {importResult && (
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-sm font-medium">
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                                Import completed
                            </div>

                            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {Object.entries(importResult.results.imported as Record<string, number>)
                                    .filter(([, count]) => (count as number) > 0)
                                    .sort(([a], [b]) => (MODULE_LABELS[a] || a).localeCompare(MODULE_LABELS[b] || b))
                                    .map(([name, count]) => (
                                        <div key={name} className="flex items-center justify-between p-2 rounded border">
                                            <span className="text-sm">{MODULE_LABELS[name] || name}</span>
                                            <Badge variant="secondary">{count as number}</Badge>
                                        </div>
                                    ))}
                            </div>

                            {Object.keys(importResult.results.errors || {}).length > 0 && (
                                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
                                    <div className="text-sm font-medium text-red-700 dark:text-red-400 mb-1">
                                        Errors during import
                                    </div>
                                    {Object.entries(importResult.results.errors as Record<string, string[]>).map(
                                        ([module, errors]) => (
                                            <div key={module} className="text-xs text-red-600 dark:text-red-400 mt-1">
                                                <span className="font-medium">{MODULE_LABELS[module] || module}:</span>{" "}
                                                {Array.isArray(errors) ? errors.join("; ") : String(errors)}
                                            </div>
                                        )
                                    )}
                                </div>
                            )}

                            <Button variant="outline" onClick={clearImport} className="w-full">
                                Import Another File
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
