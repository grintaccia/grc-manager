import { useState, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { ControlEvidenceSummary, DashboardStats } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, FileCheck, FileX, ExternalLink, AlertTriangle, Clock } from "lucide-react"
import { Link } from "react-router-dom"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

type EvidenceFilter = "all" | "has_evidence" | "no_evidence"

export default function EvidenceDashboard() {
    const { t } = useTranslation()
    const [domainFilter, setDomainFilter] = useState<string | null>(null)
    const [evidenceFilter, setEvidenceFilter] = useState<EvidenceFilter>("all")
    const [search, setSearch] = useState("")

    const { data: controls, isLoading } = useQuery({
        queryKey: ["evidence-summary", domainFilter],
        queryFn: async () => {
            const params = new URLSearchParams()
            if (domainFilter) params.append("domain", domainFilter)
            const res = await api.get<ControlEvidenceSummary[]>(
                `/controls/evidence-summary?${params.toString()}`
            )
            return res.data
        },
    })

    const { data: dashboardStats } = useQuery({
        queryKey: ["dashboard-stats"],
        queryFn: async () => {
            const res = await api.get<DashboardStats>("/dashboard/stats")
            return res.data
        },
    })

    const filtered = useMemo(() => {
        if (!controls) return []
        return controls.filter((c) => {
            if (evidenceFilter === "has_evidence" && c.evidence_count === 0) return false
            if (evidenceFilter === "no_evidence" && c.evidence_count > 0) return false
            if (search) {
                const q = search.toLowerCase()
                if (!c.control_id.toLowerCase().includes(q) && !c.title.toLowerCase().includes(q)) return false
            }
            return true
        })
    }, [controls, evidenceFilter, search])

    // Summary stats
    const stats = useMemo(() => {
        if (!controls) return { total: 0, withEvidence: 0, withoutEvidence: 0 }
        const withEvidence = controls.filter((c) => c.evidence_count > 0).length
        return {
            total: controls.length,
            withEvidence,
            withoutEvidence: controls.length - withEvidence,
        }
    }, [controls])

    // Group by domain for the summary cards
    const domainStats = useMemo(() => {
        if (!controls) return []
        const domains = ["Organizational", "People", "Physical", "Technological"]
        return domains.map((domain) => {
            const domainControls = controls.filter((c) => c.domain === domain)
            const withEvidence = domainControls.filter((c) => c.evidence_count > 0).length
            return {
                domain,
                total: domainControls.length,
                withEvidence,
                percentage: domainControls.length > 0
                    ? Math.round((withEvidence / domainControls.length) * 100)
                    : 0,
            }
        })
    }, [controls])

    function getIndicator(count: number) {
        if (count > 0)
            return <span className="inline-block h-3 w-3 rounded-full bg-green-500" title={t("evidenceDashboard.withEvidence")} />
        return <span className="inline-block h-3 w-3 rounded-full bg-red-500" title={t("evidenceDashboard.withoutEvidence")} />
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">{t("evidenceDashboard.title")}</h2>
                <p className="text-muted-foreground">
                    {t("evidenceDashboard.subtitle")}
                </p>
            </div>

            <PageHelp content={getPageHelp().evidence} pageKey="evidence" />

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {domainStats.map((ds) => (
                    <Card
                        key={ds.domain}
                        className={`cursor-pointer transition-colors ${domainFilter === ds.domain ? "border-primary" : "hover:border-primary/50"}`}
                        onClick={() => setDomainFilter(domainFilter === ds.domain ? null : ds.domain)}
                    >
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{ds.domain}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{ds.percentage}%</div>
                            <p className="text-xs text-muted-foreground">
                                {t("evidenceDashboard.domainControlsWithEvidence", { withEvidence: ds.withEvidence, total: ds.total })}
                            </p>
                            {/* Mini bar */}
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${ds.percentage >= 70 ? "bg-green-500" : ds.percentage >= 40 ? "bg-yellow-500" : "bg-red-500"}`}
                                    style={{ width: `${ds.percentage}%` }}
                                />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Overall summary bar */}
            <div className="flex items-center gap-6 rounded-lg border p-4 flex-wrap">
                <div className="flex items-center gap-2">
                    <FileCheck className="h-5 w-5 text-green-500" />
                    <span className="text-sm font-medium">{t("evidenceDashboard.withEvidence", { count: stats.withEvidence })}</span>
                </div>
                <div className="flex items-center gap-2">
                    <FileX className="h-5 w-5 text-red-500" />
                    <span className="text-sm font-medium">{t("evidenceDashboard.withoutEvidence", { count: stats.withoutEvidence })}</span>
                </div>
                {dashboardStats && dashboardStats.total_evidence > 0 && (
                    <>
                        <div className="h-6 w-px bg-border" />
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">{t("evidenceDashboard.totalEvidence", { count: dashboardStats.total_evidence })}</span>
                        </div>
                        {dashboardStats.expired_evidence > 0 && (
                            <div className="flex items-center gap-1.5">
                                <AlertTriangle className="h-4 w-4 text-red-500" />
                                <span className="text-sm font-medium text-red-600">{t("evidenceDashboard.expired", { count: dashboardStats.expired_evidence })}</span>
                            </div>
                        )}
                        {dashboardStats.expiring_evidence > 0 && (
                            <div className="flex items-center gap-1.5">
                                <Clock className="h-4 w-4 text-yellow-500" />
                                <span className="text-sm font-medium text-yellow-600">{t("evidenceDashboard.expiring", { count: dashboardStats.expiring_evidence })}</span>
                            </div>
                        )}
                    </>
                )}
                <div className="ml-auto text-sm text-muted-foreground">
                    {t("evidenceDashboard.totalControls", { count: stats.total })}
                </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t("evidenceDashboard.searchPlaceholder")}
                        className="pl-8"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Badge
                        variant={evidenceFilter === "all" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setEvidenceFilter("all")}
                    >
                        {t("evidenceDashboard.filterAll")}
                    </Badge>
                    <Badge
                        variant={evidenceFilter === "has_evidence" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setEvidenceFilter("has_evidence")}
                    >
                        <span className="inline-block h-2 w-2 rounded-full bg-green-500 mr-1" />
                        {t("evidenceDashboard.filterWithEvidence")}
                    </Badge>
                    <Badge
                        variant={evidenceFilter === "no_evidence" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setEvidenceFilter("no_evidence")}
                    >
                        <span className="inline-block h-2 w-2 rounded-full bg-red-500 mr-1" />
                        {t("evidenceDashboard.filterWithoutEvidence")}
                    </Badge>
                </div>
                {(domainFilter || evidenceFilter !== "all" || search) && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setDomainFilter(null)
                            setEvidenceFilter("all")
                            setSearch("")
                        }}
                    >
                        {t("evidenceDashboard.clearFilters")}
                    </Button>
                )}
            </div>

            {/* Controls Table */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <span>{t("evidenceDashboard.controlsCount", { count: filtered.length })}</span>
                        {domainFilter && (
                            <Badge variant="secondary">{domainFilter}</Badge>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading && <div className="text-center py-8">{t("evidenceDashboard.loading")}</div>}
                    {!isLoading && filtered.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">{t("evidenceDashboard.noResults")}</div>
                    )}
                    <div className="space-y-1">
                        {filtered.map((control) => (
                            <div
                                key={control.control_id}
                                className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted/50 transition-colors"
                            >
                                {getIndicator(control.evidence_count)}
                                <span className="font-mono text-sm font-bold text-muted-foreground w-16 shrink-0">
                                    {control.control_id}
                                </span>
                                <span className="text-sm flex-1 truncate">{control.title}</span>
                                <Badge variant="outline" className="text-xs shrink-0">
                                    {control.domain}
                                </Badge>
                                <span className="text-sm text-muted-foreground w-24 text-right shrink-0">
                                    {control.evidence_count === 0
                                        ? t("evidenceDashboard.noEvidence")
                                        : t("evidenceDashboard.evidenceCount", { count: control.evidence_count })
                                    }
                                </span>
                                <Link to={`/controls/${control.control_id}`}>
                                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </Button>
                                </Link>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
