import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { api } from "@/lib/api"
import { DashboardStats } from "@/types"
import { KPICard } from "@/components/dashboard/KPICard"
import { AuditReadinessCard } from "@/components/dashboard/AuditReadinessCard"
import { ActivityFeed } from "@/components/dashboard/ActivityFeed"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
    ShieldCheck,
    AlertTriangle,
    Users,
    Briefcase,
    TrendingUp,
    ExternalLink,
    CircleAlert,
    Clock,
    CheckCircle2,
    FileWarning,
    Flame,
    ShieldAlert,
} from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts'
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"
import { NextStepCard } from "@/components/dashboard/NextStepCard"

export default function Dashboard() {
    const { t } = useTranslation()
    const { data: stats, isLoading } = useQuery({
        queryKey: ["dashboard-stats"],
        queryFn: async () => {
            const res = await api.get<DashboardStats>("/dashboard/stats");
            return res.data;
        }
    });

    if (isLoading) return <div className="p-8 text-center">{t('dashboard.loading')}</div>;
    if (!stats) return <div className="p-8 text-center text-red-500">{t('dashboard.error')}</div>;

    const controlData = [
        { name: t('dashboard.charts.implemented'), value: stats.implemented, fill: '#10b981' },
        { name: t('dashboard.charts.inProgress'), value: stats.in_progress, fill: '#f59e0b' },
        { name: t('dashboard.charts.notStarted'), value: stats.not_started, fill: '#ef4444' },
    ];

    const riskSeverityData = [
        { name: t('dashboard.charts.critical'), value: stats.critical_risks, color: '#dc2626' },
        { name: t('dashboard.charts.high'), value: stats.high_risks, color: '#f97316' },
        { name: t('dashboard.charts.mediumLow'), value: Math.max(0, stats.total_risks - stats.high_risks), color: '#fbbf24' },
    ];

    return (
        <div className="space-y-6 pb-10">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{t('dashboard.title')}</h2>
                    <p className="text-muted-foreground">{t('dashboard.subtitle', { date: stats.last_sync ? new Date(stats.last_sync).toLocaleDateString('it-IT') : t('dashboard.subtitleFallback') })}</p>
                </div>
                <div className={`${
                    stats.iso27001_coverage >= 75 ? 'bg-green-500/10 text-green-700 dark:text-green-400' :
                    stats.iso27001_coverage >= 50 ? 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400' :
                    'bg-red-500/10 text-red-700 dark:text-red-400'
                } px-4 py-2 rounded-full flex items-center gap-2 text-sm font-medium`}>
                    <TrendingUp className="h-4 w-4" />
                    {stats.iso27001_coverage >= 75 ? t('dashboard.posture.good') :
                     stats.iso27001_coverage >= 50 ? t('dashboard.posture.needsAttention') :
                     t('dashboard.posture.atRisk')}
                </div>
            </div>

            <PageHelp content={getPageHelp().dashboard} pageKey="dashboard" />

            {/* Certification Guide: Next Step */}
            <NextStepCard />

            {/* Hero: Audit Readiness Score */}
            <AuditReadinessCard
                score={stats.audit_readiness_score}
                breakdown={stats.readiness_breakdown}
            />

            {/* Top Row: Core Compliance KPIs */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Link to="/soa">
                    <KPICard
                        title={t('dashboard.kpi.isoCoverage')}
                        value={`${stats.iso27001_coverage}%`}
                        icon={ShieldCheck}
                        description={t('dashboard.kpi.isoCoverageDesc', { implemented: stats.soa_implemented_count, applicable: stats.soa_applicable_count })}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/risks">
                    <KPICard
                        title={t('dashboard.kpi.riskPosture')}
                        value={stats.total_risks}
                        icon={AlertTriangle}
                        description={t('dashboard.kpi.riskPostureDesc', { critical: stats.critical_risks, high: stats.high_risks })}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/documents">
                    <KPICard
                        title={t('dashboard.kpi.documents')}
                        value={stats.total_documents}
                        icon={FileWarning}
                        description={t('dashboard.kpi.documentsDesc', { approved: stats.approved_documents, pending: stats.total_documents - stats.approved_documents })}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/evidence">
                    <KPICard
                        title={t('dashboard.kpi.evidence')}
                        value={stats.total_evidence}
                        icon={CheckCircle2}
                        description={stats.expired_evidence > 0
                            ? t('dashboard.kpi.evidenceDescExpired', { expired: stats.expired_evidence, expiring: stats.expiring_evidence })
                            : t('dashboard.kpi.evidenceDescExpiring', { expiring: stats.expiring_evidence })}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
            </div>

            {/* Second Row: Incidents + BCP + Assets + People KPIs */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Link to="/incidents">
                    <KPICard
                        title={t('dashboard.kpi.incidents')}
                        value={stats.total_incidents}
                        icon={Flame}
                        description={stats.open_incidents > 0
                            ? t('dashboard.kpi.incidentsDescOpen', { open: stats.open_incidents, critical: stats.critical_incidents })
                            : t('dashboard.kpi.incidentsDescNone')}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/business-continuity">
                    <KPICard
                        title={t('dashboard.kpi.businessContinuity')}
                        value={stats.total_bcp_scenarios}
                        icon={ShieldAlert}
                        description={stats.total_bcp_scenarios > 0
                            ? t('dashboard.kpi.businessContinuityDescActive', { tested: stats.tested_bcp_scenarios, pending: stats.total_bcp_scenarios - stats.tested_bcp_scenarios })
                            : t('dashboard.kpi.businessContinuityDescNone')}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/training">
                    <KPICard
                        title={t('dashboard.kpi.trainingCompletion')}
                        value={`${stats.training_completion}%`}
                        icon={Users}
                        description={t('dashboard.kpi.trainingCompletionDesc', { count: stats.total_people })}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/vendors">
                    <KPICard
                        title={t('dashboard.kpi.vendorRisk')}
                        value={stats.total_vendors}
                        icon={Briefcase}
                        description={t('dashboard.kpi.vendorRiskDesc', { count: stats.critical_vendors })}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
            </div>

            {/* Third Row: Detailed Charts */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>{t('dashboard.charts.certificationReadiness')}</CardTitle>
                        <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="pl-2">
                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={controlData}>
                                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                                    <Tooltip cursor={{ fill: 'transparent' }} />
                                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                        {controlData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.fill} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card className="col-span-3">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>{t('dashboard.charts.riskDistribution')}</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="flex flex-col justify-center">
                        <div className="h-[220px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={riskSeverityData}
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {riskSeverityData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="space-y-2 mt-4">
                            {riskSeverityData.map((item) => (
                                <div key={item.name} className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2">
                                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                                        <span>{item.name}</span>
                                    </div>
                                    <span className="font-medium">{item.value}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Bottom Row: Actions Required + Readiness Radar + Evidence Health + Activity Feed */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Actions Required Widget */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-semibold">{t('dashboard.actions.title')}</CardTitle>
                        <CircleAlert className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {(() => {
                                const actions: { label: string; detail: string; severity: "red" | "yellow" | "green"; link: string }[] = []

                                // Controls not started
                                if (stats.not_started > 0)
                                    actions.push({
                                        label: t('dashboard.actions.controlsNotStarted', { count: stats.not_started }),
                                        detail: t('dashboard.actions.controlsNotStartedDetail'),
                                        severity: stats.not_started > 50 ? "red" : "yellow",
                                        link: "/controls"
                                    })

                                // Expired evidence
                                if (stats.expired_evidence > 0)
                                    actions.push({
                                        label: t('dashboard.actions.expiredEvidence', { count: stats.expired_evidence }),
                                        detail: t('dashboard.actions.expiredEvidenceDetail'),
                                        severity: "red",
                                        link: "/evidence"
                                    })

                                // Expiring evidence
                                if (stats.expiring_evidence > 0)
                                    actions.push({
                                        label: t('dashboard.actions.expiringEvidence', { count: stats.expiring_evidence }),
                                        detail: t('dashboard.actions.expiringEvidenceDetail'),
                                        severity: "yellow",
                                        link: "/evidence"
                                    })

                                // Unapproved documents
                                const unapproved = stats.total_documents - stats.approved_documents
                                if (unapproved > 0)
                                    actions.push({
                                        label: t('dashboard.actions.unapprovedDocuments', { count: unapproved }),
                                        detail: t('dashboard.actions.unapprovedDocumentsDetail'),
                                        severity: unapproved > 2 ? "yellow" : "green",
                                        link: "/documents"
                                    })

                                // High risks
                                if (stats.high_risks > 0)
                                    actions.push({
                                        label: t('dashboard.actions.highRisks', { count: stats.high_risks }),
                                        detail: t('dashboard.actions.highRisksDetail'),
                                        severity: stats.critical_risks > 0 ? "red" : "yellow",
                                        link: "/risks"
                                    })

                                // SoA incomplete
                                const soaRemaining = stats.soa_applicable_count - stats.soa_implemented_count
                                if (soaRemaining > 0)
                                    actions.push({
                                        label: t('dashboard.actions.soaIncomplete', { count: soaRemaining }),
                                        detail: t('dashboard.actions.soaIncompleteDetail'),
                                        severity: soaRemaining > 50 ? "red" : "yellow",
                                        link: "/soa"
                                    })

                                // Open incidents
                                if (stats.open_incidents > 0)
                                    actions.push({
                                        label: t('dashboard.actions.openIncidents', { count: stats.open_incidents }),
                                        detail: stats.critical_incidents > 0
                                            ? t('dashboard.actions.openIncidentsDetailCritical', { count: stats.critical_incidents })
                                            : t('dashboard.actions.openIncidentsDetail'),
                                        severity: stats.critical_incidents > 0 ? "red" : "yellow",
                                        link: "/incidents"
                                    })

                                // Untested BCP scenarios
                                const untestedBcp = stats.total_bcp_scenarios - stats.tested_bcp_scenarios
                                if (untestedBcp > 0)
                                    actions.push({
                                        label: t('dashboard.actions.untestedBcp', { count: untestedBcp }),
                                        detail: t('dashboard.actions.untestedBcpDetail'),
                                        severity: untestedBcp > 3 ? "red" : "yellow",
                                        link: "/business-continuity"
                                    })

                                // Low training completion
                                if (stats.training_completion < 80 && stats.total_people > 0)
                                    actions.push({
                                        label: t('dashboard.actions.lowTraining', { percent: stats.training_completion }),
                                        detail: t('dashboard.actions.lowTrainingDetail'),
                                        severity: stats.training_completion < 50 ? "red" : "yellow",
                                        link: "/training"
                                    })

                                if (actions.length === 0)
                                    return (
                                        <div className="flex flex-col items-center justify-center py-4 text-green-600">
                                            <CheckCircle2 className="h-8 w-8 mb-2" />
                                            <p className="text-sm font-medium">{t('dashboard.actions.allGood')}</p>
                                        </div>
                                    )

                                // Show top 5 most critical actions
                                const severityOrder = { red: 0, yellow: 1, green: 2 }
                                const sorted = actions.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]).slice(0, 5)

                                return sorted.map((action, i) => (
                                    <Link key={i} to={action.link} className="block">
                                        <div className="flex items-start gap-3 p-2 rounded-md hover:bg-muted/50 transition-colors -mx-2">
                                            <div className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${
                                                action.severity === "red" ? "bg-red-500" :
                                                action.severity === "yellow" ? "bg-yellow-500" : "bg-green-500"
                                            }`} />
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium leading-tight">{action.label}</p>
                                                <p className="text-[11px] text-muted-foreground">{action.detail}</p>
                                            </div>
                                            <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground mt-0.5 ml-auto" />
                                        </div>
                                    </Link>
                                ))
                            })()}
                        </div>
                    </CardContent>
                </Card>

                {/* Readiness Radar */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-semibold">{t('dashboard.readiness.title')}</CardTitle>
                        <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="h-[260px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart data={stats.readiness_breakdown.map(d => ({
                                    dimension: d.label.replace("Controls ", "").replace("Documents ", "Docs ").replace("Training ", "Train. ").replace("Completed", ""),
                                    score: d.score,
                                    fullMark: 100,
                                }))}>
                                    <PolarGrid stroke="#e5e7eb" />
                                    <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: "#6b7280" }} />
                                    <Radar
                                        name="Score"
                                        dataKey="score"
                                        stroke="#3b82f6"
                                        fill="#3b82f6"
                                        fillOpacity={0.2}
                                        strokeWidth={2}
                                    />
                                    <Tooltip formatter={(value) => [`${value}%`, t('dashboard.readiness.score')]} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Evidence Health */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-semibold">{t('dashboard.evidence.title')}</CardTitle>
                        <FileWarning className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {/* Total evidence */}
                            <div className="text-center">
                                <div className="text-3xl font-bold">{stats.total_evidence}</div>
                                <p className="text-xs text-muted-foreground">{t('dashboard.evidence.total')}</p>
                            </div>

                            {/* Status breakdown */}
                            <div className="space-y-3">
                                {(() => {
                                    const validCount = stats.total_evidence - stats.expired_evidence - stats.expiring_evidence
                                    const items = [
                                        { label: t('dashboard.evidence.valid'), count: Math.max(0, validCount), icon: CheckCircle2, color: "text-green-600 dark:text-green-400", bg: "bg-green-100 dark:bg-green-500/20" },
                                        { label: t('dashboard.evidence.expiring'), count: stats.expiring_evidence, icon: Clock, color: "text-yellow-600 dark:text-yellow-400", bg: "bg-yellow-100 dark:bg-yellow-500/20" },
                                        { label: t('dashboard.evidence.expired'), count: stats.expired_evidence, icon: AlertTriangle, color: "text-red-600 dark:text-red-400", bg: "bg-red-100 dark:bg-red-500/20" },
                                    ]
                                    return items.map((item) => (
                                        <div key={item.label} className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className={`p-1 rounded ${item.bg}`}>
                                                    <item.icon className={`h-3.5 w-3.5 ${item.color}`} />
                                                </div>
                                                <span className="text-sm">{item.label}</span>
                                            </div>
                                            <Badge variant="outline" className="font-mono">{item.count}</Badge>
                                        </div>
                                    ))
                                })()}
                            </div>

                            {/* Coverage metric */}
                            <div className="pt-2 border-t">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">{t('dashboard.evidence.coverage')}</span>
                                    <span className="font-medium">
                                        {stats.readiness_breakdown.find(d => d.label === "Evidence Coverage")?.score ?? 0}%
                                    </span>
                                </div>
                                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
                                    <div
                                        className={`h-full rounded-full transition-all duration-700 ${
                                            (stats.readiness_breakdown.find(d => d.label === "Evidence Coverage")?.score ?? 0) >= 70
                                                ? "bg-green-500"
                                                : (stats.readiness_breakdown.find(d => d.label === "Evidence Coverage")?.score ?? 0) >= 40
                                                ? "bg-yellow-500"
                                                : "bg-red-500"
                                        }`}
                                        style={{ width: `${Math.min(stats.readiness_breakdown.find(d => d.label === "Evidence Coverage")?.score ?? 0, 100)}%` }}
                                    />
                                </div>
                            </div>

                            <Button variant="link" className="px-0 h-auto text-xs" asChild>
                                <Link to="/evidence" className="flex items-center gap-1">{t('dashboard.evidence.viewDashboard')} <ExternalLink className="h-3 w-3" /></Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Activity Feed */}
                <ActivityFeed />
            </div>
        </div>
    )
}

