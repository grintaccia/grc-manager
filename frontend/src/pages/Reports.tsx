import { useState } from "react"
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
    // Core ISO 27001 Reports
    {
        id: "executive",
        title: "Executive Summary",
        description: "ISMS posture overview with compliance KPIs, risk summary, milestones, and key metrics for management review.",
        endpoint: "/reports/executive/pdf",
        filename: "executive-summary.pdf",
        icon: BarChart3,
        category: "core",
    },
    {
        id: "soa",
        title: "Statement of Applicability",
        description: "Full Annex A control matrix with applicability status, justification, and implementation details.",
        endpoint: "/reports/soa/pdf",
        filename: "statement-of-applicability.pdf",
        icon: ClipboardList,
        category: "core",
    },
    {
        id: "risks",
        title: "Risk Register",
        description: "Complete risk register with likelihood, impact, risk levels, treatment options, and review dates.",
        endpoint: "/reports/risks/pdf",
        filename: "risk-register.pdf",
        icon: AlertTriangle,
        category: "core",
    },
    // Asset & Resource Registers
    {
        id: "assets",
        title: "Asset Register",
        description: "All assets with CIA (Confidentiality, Integrity, Availability) ratings and classification.",
        endpoint: "/reports/assets/pdf",
        filename: "asset-register.pdf",
        icon: Package,
        category: "registers",
    },
    {
        id: "vendors",
        title: "Vendor Register",
        description: "Third-party vendor inventory with criticality levels, contract dates, and contact details.",
        endpoint: "/reports/vendors/pdf",
        filename: "vendor-register.pdf",
        icon: Briefcase,
        category: "registers",
    },
    {
        id: "documents",
        title: "Document Register",
        description: "ISMS document inventory with status, version, reviewer, and next review dates.",
        endpoint: "/reports/documents/pdf",
        filename: "document-register.pdf",
        icon: FileText,
        category: "registers",
    },
    // Operational Reports
    {
        id: "non-conformities",
        title: "Non-Conformity Register",
        description: "All non-conformities with severity, root cause analysis, corrective/preventive actions, and status.",
        endpoint: "/reports/non-conformities/pdf",
        filename: "non-conformity-register.pdf",
        icon: AlertOctagon,
        category: "operational",
    },
    {
        id: "incidents",
        title: "Incident Register",
        description: "Security incident log with category, severity, response timeline, and corrective actions taken.",
        endpoint: "/reports/incidents/pdf",
        filename: "incident-register.pdf",
        icon: Flame,
        category: "operational",
    },
    {
        id: "bcp",
        title: "Business Continuity Plan",
        description: "BCP scenarios with RTO/RPO targets, recovery strategies, test results, and responsible parties.",
        endpoint: "/reports/bcp/pdf",
        filename: "business-continuity-plan.pdf",
        icon: ShieldAlert,
        category: "operational",
    },
    {
        id: "training",
        title: "Training Compliance",
        description: "Training completion by campaign and person, with overdue tracking and compliance percentages.",
        endpoint: "/reports/training/pdf",
        filename: "training-compliance.pdf",
        icon: BookOpenCheck,
        category: "operational",
    },
]

const CATEGORY_LABELS: Record<string, { title: string; description: string }> = {
    core: {
        title: "Core ISO 27001 Reports",
        description: "Key deliverables for certification audits and management reviews",
    },
    registers: {
        title: "Asset & Resource Registers",
        description: "Inventory reports for assets, vendors, and documentation",
    },
    operational: {
        title: "Operational Reports",
        description: "Incident management, non-conformities, BCP, and training compliance",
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
            toast.success(`${report.title} downloaded`)
        } catch (err: any) {
            console.error("Report download failed:", err)
            toast.error(`Failed to generate ${report.title}`)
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
            toast.success(`Audit report downloaded`)
        } catch (err: any) {
            console.error("Audit report download failed:", err)
            toast.error("Failed to generate audit report")
        } finally {
            setDownloading(null)
        }
    }

    const categories = ["core", "registers", "operational"] as const

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-3xl font-bold">Reports</h1>
                <p className="text-muted-foreground mt-1">
                    Generate PDF reports for ISO 27001 compliance, audits, and management review
                </p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10">
                                <FileText className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">{REPORTS.length + 1}</p>
                                <p className="text-sm text-muted-foreground">Report Types</p>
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
                                <p className="text-sm text-muted-foreground">Core Certification Reports</p>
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
                                <p className="text-sm text-muted-foreground">Export Format</p>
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
                            <h2 className="text-xl font-semibold">{catInfo.title}</h2>
                            <p className="text-sm text-muted-foreground">{catInfo.description}</p>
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
                                                        <CardTitle className="text-base">{report.title}</CardTitle>
                                                        <Badge variant="outline" className="mt-1 text-xs">PDF</Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="flex-1 flex flex-col justify-between">
                                            <p className="text-sm text-muted-foreground mb-4">
                                                {report.description}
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
                                                {isLoading ? "Generating..." : "Download PDF"}
                                            </Button>
                                        </CardContent>
                                    </Card>
                                )
                            })}
                        </div>
                    </div>
                )
            })}

            {/* Per-Audit Reports */}
            <div className="space-y-3">
                <div>
                    <h2 className="text-xl font-semibold">Audit Reports</h2>
                    <p className="text-sm text-muted-foreground">
                        Generate a detailed report for a specific audit including findings and conclusions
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
                                No audits found. Create an audit first to generate audit reports.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
