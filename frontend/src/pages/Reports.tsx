import { useState } from "react"
import { useTranslation } from 'react-i18next'
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    FileText,
    Download,
    Loader2,
    ShieldCheck,
    AlertTriangle,
    Package,
    AlertOctagon,
    Flame,
    ShieldAlert,
    BookOpenCheck,
    Briefcase,
    ClipboardList,
    BarChart3,
} from "lucide-react"
import { toast } from "sonner"

// ── Report definitions ──────────────────────────────────────────────────

interface ReportDef {
    id: string
    title: string
    description: string
    endpoint: string
    filename: string
    icon: React.ElementType
    category: "core" | "registers" | "operational"
}

const REPORTS: ReportDef[] = [
    // Report Core ISO 27001
    {
        id: "executive",
        title: "reports.items.executive.title",
        description: "reports.items.executive.description",
        endpoint: "/reports/executive/pdf",
        filename: "riepilogo-esecutivo.pdf",
        icon: BarChart3,
        category: "core",
    },
    {
        id: "soa",
        title: "reports.items.soa.title",
        description: "reports.items.soa.description",
        endpoint: "/reports/soa/pdf",
        filename: "statement-of-applicability.pdf",
        icon: ClipboardList,
        category: "core",
    },
    {
        id: "risks",
        title: "reports.items.risks.title",
        description: "reports.items.risks.description",
        endpoint: "/reports/risks/pdf",
        filename: "registro-rischi.pdf",
        icon: AlertTriangle,
        category: "core",
    },
    // Registri Asset e Risorse
    {
        id: "assets",
        title: "reports.items.assets.title",
        description: "reports.items.assets.description",
        endpoint: "/reports/assets/pdf",
        filename: "registro-asset.pdf",
        icon: Package,
        category: "registers",
    },
    {
        id: "vendors",
        title: "reports.items.vendors.title",
        description: "reports.items.vendors.description",
        endpoint: "/reports/vendors/pdf",
        filename: "registro-fornitori.pdf",
        icon: Briefcase,
        category: "registers",
    },
    {
        id: "documents",
        title: "reports.items.documents.title",
        description: "reports.items.documents.description",
        endpoint: "/reports/documents/pdf",
        filename: "registro-documenti.pdf",
        icon: FileText,
        category: "registers",
    },
    // Report Operativi
    {
        id: "non-conformities",
        title: "reports.items.nonConformities.title",
        description: "reports.items.nonConformities.description",
        endpoint: "/reports/non-conformities/pdf",
        filename: "registro-non-conformita.pdf",
        icon: AlertOctagon,
        category: "operational",
    },
    {
        id: "incidents",
        title: "reports.items.incidents.title",
        description: "reports.items.incidents.description",
        endpoint: "/reports/incidents/pdf",
        filename: "registro-incidenti.pdf",
        icon: Flame,
        category: "operational",
    },
    {
        id: "bcp",
        title: "reports.items.bcp.title",
        description: "reports.items.bcp.description",
        endpoint: "/reports/bcp/pdf",
        filename: "piano-continuita-operativa.pdf",
        icon: ShieldAlert,
        category: "operational",
    },
    {
        id: "training",
        title: "reports.items.training.title",
        description: "reports.items.training.description",
        endpoint: "/reports/training/pdf",
        filename: "conformita-formazione.pdf",
        icon: BookOpenCheck,
        category: "operational",
    },
]

const CATEGORY_LABELS: Record<string, { title: string; description: string }> = {
    core: {
        title: "reports.categories.core.title",
        description: "reports.categories.core.description",
    },
    registers: {
        title: "reports.categories.registers.title",
        description: "reports.categories.registers.description",
    },
    operational: {
        title: "reports.categories.operational.title",
        description: "reports.categories.operational.description",
    },
}

// ── Helper ──────────────────────────────────────────────────────────────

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

// ── Audit list for per-audit report ─────────────────────────────────────

interface AuditSummary {
    id: number
    title: string
    audit_type: string
    status: string
}

// ── Component ───────────────────────────────────────────────────────────

export default function Reports() {
    const { t } = useTranslation()
    const [downloading, setDownloading] = useState<string | null>(null)

    // Fetch audits for per-audit report selector
    const { data: audits } = useQuery<AuditSummary[]>({
        queryKey: ["audits-for-reports"],
        queryFn: async () => {
            const res = await api.get("/audits")
            return res.data
        },
    })

    const handleDownload = async (report: ReportDef) => {
        setDownloading(report.id)
        try {
            const res = await api.get(report.endpoint, { responseType: "blob" })
            downloadBlob(new Blob([res.data], { type: "application/pdf" }), report.filename)
            toast.success(t('reports.toast.downloaded', { title: t(report.title) }))
        } catch (err: any) {
            console.error("Report download failed:", err)
            toast.error(t('reports.toast.downloadError', { title: t(report.title) }))
        } finally {
            setDownloading(null)
        }
    }

    const handleAuditDownload = async (auditId: number, auditTitle: string) => {
        const key = `audit-${auditId}`
        setDownloading(key)
        try {
            const res = await api.get(`/reports/audits/${auditId}/pdf`, { responseType: "blob" })
            const safeName = auditTitle.replace(/[^a-zA-Z0-9-_ ]/g, "").replace(/\s+/g, "-").toLowerCase()
            downloadBlob(
                new Blob([res.data], { type: "application/pdf" }),
                `audit-report-${safeName}.pdf`
            )
            toast.success(t('reports.toast.auditDownloaded'))
        } catch (err: any) {
            console.error("Audit report download failed:", err)
            toast.error(t('reports.toast.auditDownloadError'))
        } finally {
            setDownloading(null)
        }
    }

    const categories = ["core", "registers", "operational"] as const

    return (
        <div className="space-y-6">
            {/* Intestazione Pagina */}
            <div>
                <h1 className="text-3xl font-bold">{t('reports.title')}</h1>
                <p className="text-muted-foreground mt-1">
                    {t('reports.subtitle')}
                </p>
            </div>

            {/* Statistiche Rapide */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10">
                                <FileText className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">{REPORTS.length + 1}</p>
                                <p className="text-sm text-muted-foreground">{t('reports.stats.reportTypes')}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-blue-500/10">
                                <ShieldCheck className="h-5 w-5 text-blue-500" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">{REPORTS.filter(r => r.category === "core").length}</p>
                                <p className="text-sm text-muted-foreground">{t('reports.stats.coreCertificationReports')}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-green-500/10">
                                <Download className="h-5 w-5 text-green-500" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">PDF</p>
                                <p className="text-sm text-muted-foreground">{t('reports.stats.exportFormat')}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Report Categories */}
            {categories.map((cat) => {
                const catInfo = CATEGORY_LABELS[cat]
                const catReports = REPORTS.filter((r) => r.category === cat)

                return (
                    <div key={cat} className="space-y-3">
                        <div>
                        <h2 className="text-xl font-semibold">{t(catInfo.title)}</h2>
                            <p className="text-sm text-muted-foreground">{t(catInfo.description)}</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {catReports.map((report) => {
                                const Icon = report.icon
                                const isLoading = downloading === report.id

                                return (
                                    <Card key={report.id} className="flex flex-col">
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 rounded-lg bg-muted">
                                                        <Icon className="h-5 w-5 text-muted-foreground" />
                                                    </div>
                                                    <div>
                                                        <CardTitle className="text-base">{t(report.title)}</CardTitle>
                                                        <Badge variant="outline" className="mt-1 text-xs">PDF</Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="flex-1 flex flex-col justify-between">
                                            <p className="text-sm text-muted-foreground mb-4">
                                                {t(report.description)}
                                            </p>
                                            <Button
                                                onClick={() => handleDownload(report)}
                                                disabled={isLoading}
                                                className="w-full"
                                                variant="outline"
                                            >
                                                {isLoading ? (
                                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                ) : (
                                                    <Download className="h-4 w-4 mr-2" />
                                                )}
                                                {isLoading ? t('reports.actions.generating') : t('reports.actions.downloadPDF')}
                                            </Button>
                                        </CardContent>
                                    </Card>
                                )
                            })}
                        </div>
                    </div>
                )
            })}

            {/* Report per Audit */}
            <div className="space-y-3">
                <div>
                    <h2 className="text-xl font-semibold">{t('reports.auditReports.title')}</h2>
                    <p className="text-sm text-muted-foreground">
                        {t('reports.auditReports.description')}
                    </p>
                </div>
                <Card>
                    <CardContent className="pt-6">
                        {audits && audits.length > 0 ? (
                            <div className="space-y-3">
                                {audits.map((audit) => {
                                    const key = `audit-${audit.id}`
                                    const isLoading = downloading === key

                                    return (
                                        <div
                                            key={audit.id}
                                            className="flex items-center justify-between p-3 rounded-lg border"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-lg bg-muted">
                                                    <FileText className="h-4 w-4 text-muted-foreground" />
                                                </div>
                                                <div>
                                                    <p className="font-medium text-sm">{audit.title}</p>
                                                    <div className="flex gap-2 mt-0.5">
                                                        <Badge variant="outline" className="text-xs">
                                                            {audit.audit_type}
                                                        </Badge>
                                                        <Badge
                                                            variant="outline"
                                                            className={`text-xs ${
                                                                audit.status === "COMPLETED" || audit.status === "CLOSED"
                                                                    ? "border-green-500 text-green-600"
                                                                    : audit.status === "IN_PROGRESS"
                                                                    ? "border-blue-500 text-blue-600"
                                                                    : ""
                                                            }`}
                                                        >
                                                            {audit.status}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleAuditDownload(audit.id, audit.title)}
                                                disabled={isLoading}
                                            >
                                                {isLoading ? (
                                                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                                ) : (
                                                    <Download className="h-4 w-4 mr-1" />
                                                )}
                                                PDF
                                            </Button>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">
                                {t('reports.auditReports.empty')}
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
