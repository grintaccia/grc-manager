import { useQuery } from "@tanstack/react-query"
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
import { pageHelp } from "@/data/helpContent"

export default function Dashboard() {
    const { data: stats, isLoading } = useQuery({
        queryKey: ["dashboard-stats"],
        queryFn: async () => {
            const res = await api.get<DashboardStats>("/dashboard/stats");
            return res.data;
        }
    });

    if (isLoading) return <div className="p-8 text-center">Loading compliance dashboard...</div>;
    if (!stats) return <div className="p-8 text-center text-red-500">Error loading dashboard data.</div>;

    const controlData = [
        { name: 'Implemented', value: stats.implemented, fill: '#10b981' },
        { name: 'In Progress', value: stats.in_progress, fill: '#f59e0b' },
        { name: 'Not Started', value: stats.not_started, fill: '#ef4444' },
    ];

    const riskSeverityData = [
        { name: 'Critical', value: stats.critical_risks, color: '#dc2626' },
        { name: 'High', value: stats.high_risks, color: '#f97316' },
        { name: 'Medium/Low', value: Math.max(0, stats.total_risks - stats.high_risks), color: '#fbbf24' },
    ];

    return (
        <div className="space-y-6 pb-10">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Executive Overview</h2>
                    <p className="text-muted-foreground">ISO 27001 Compliance Posture as of {stats.last_sync ? new Date(stats.last_sync).toLocaleDateString() : 'today'}</p>
                </div>
                <div className={`${
                    stats.iso27001_coverage >= 75 ? 'bg-green-500/10 text-green-700 dark:text-green-400' :
                    stats.iso27001_coverage >= 50 ? 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400' :
                    'bg-red-500/10 text-red-700 dark:text-red-400'
                } px-4 py-2 rounded-full flex items-center gap-2 text-sm font-medium`}>
                    <TrendingUp className="h-4 w-4" />
                    {stats.iso27001_coverage >= 75 ? 'Good Posture' :
                     stats.iso27001_coverage >= 50 ? 'Needs Attention' :
                     'At Risk'}
                </div>
            </div>

            <PageHelp content={pageHelp.dashboard} pageKey="dashboard" />

            {/* Hero: Audit Readiness Score */}
            <AuditReadinessCard
                score={stats.audit_readiness_score}
                breakdown={stats.readiness_breakdown}
            />

            {/* Top Row: Core Compliance KPIs */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Link to="/soa">
                    <KPICard
                        title="ISO 27001 Coverage"
                        value={`${stats.iso27001_coverage}%`}
                        icon={ShieldCheck}
                        description={`${stats.soa_implemented_count} of ${stats.soa_applicable_count} applicable controls`}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/risks">
                    <KPICard
                        title="Risk Posture"
                        value={stats.total_risks}
                        icon={AlertTriangle}
                        description={`${stats.critical_risks} critical & ${stats.high_risks} high risks`}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/documents">
                    <KPICard
                        title="Documents"
                        value={stats.total_documents}
                        icon={FileWarning}
                        description={`${stats.approved_documents} approved, ${stats.total_documents - stats.approved_documents} pending`}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/evidence">
                    <KPICard
                        title="Evidence"
                        value={stats.total_evidence}
                        icon={CheckCircle2}
                        description={stats.expired_evidence > 0
                            ? `${stats.expired_evidence} expired, ${stats.expiring_evidence} expiring`
                            : `${stats.expiring_evidence} expiring within 30 days`}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
            </div>

            {/* Second Row: Incidents + BCP + Assets + People KPIs */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Link to="/incidents">
                    <KPICard
                        title="Incidents"
                        value={stats.total_incidents}
                        icon={Flame}
                        description={stats.open_incidents > 0
                            ? `${stats.open_incidents} open, ${stats.critical_incidents} critical/high`
                            : "No open incidents"}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/business-continuity">
                    <KPICard
                        title="Business Continuity"
                        value={stats.total_bcp_scenarios}
                        icon={ShieldAlert}
                        description={stats.total_bcp_scenarios > 0
                            ? `${stats.tested_bcp_scenarios} tested, ${stats.total_bcp_scenarios - stats.tested_bcp_scenarios} pending`
                            : "No BCP scenarios defined"}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/training">
                    <KPICard
                        title="Training Completion"
                        value={`${stats.training_completion}%`}
                        icon={Users}
                        description={`${stats.total_people} people tracked`}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
                <Link to="/vendors">
                    <KPICard
                        title="Vendor Risk"
                        value={stats.total_vendors}
                        icon={Briefcase}
                        description={`${stats.critical_vendors} high-criticality vendors`}
                        className="hover:border-primary transition-colors cursor-pointer"
                    />
                </Link>
            </div>

            {/* Third Row: Detailed Charts */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Certification Readiness</CardTitle>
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
                        <CardTitle>Risk Distribution</CardTitle>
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
                        <CardTitle className="text-sm font-semibold">Actions Required</CardTitle>
                        <CircleAlert className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {(() => {
                                const actions: { label: string; detail: string; severity: "red" | "yellow" | "green"; link: string }[] = []

                                // Controls not started
                                if (stats.not_started > 0)
                                    actions.push({
                                        label: `${stats.not_started} controls not started`,
                                        detail: "Begin implementation to improve coverage",
                                        severity: stats.not_started > 50 ? "red" : "yellow",
                                        link: "/controls"
                                    })

                                // Expired evidence
                                if (stats.expired_evidence > 0)
                                    actions.push({
                                        label: `${stats.expired_evidence} expired evidence`,
                                        detail: "Upload renewed evidence to restore compliance",
                                        severity: "red",
                                        link: "/evidence"
                                    })

                                // Expiring evidence
                                if (stats.expiring_evidence > 0)
                                    actions.push({
                                        label: `${stats.expiring_evidence} evidence expiring soon`,
                                        detail: "Renew within 30 days to avoid gaps",
                                        severity: "yellow",
                                        link: "/evidence"
                                    })

                                // Unapproved documents
                                const unapproved = stats.total_documents - stats.approved_documents
                                if (unapproved > 0)
                                    actions.push({
                                        label: `${unapproved} documents need approval`,
                                        detail: "Review and approve pending policies",
                                        severity: unapproved > 2 ? "yellow" : "green",
                                        link: "/documents"
                                    })

                                // High risks
                                if (stats.high_risks > 0)
                                    actions.push({
                                        label: `${stats.high_risks} high/critical risks`,
                                        detail: "Define treatment plans for high-severity risks",
                                        severity: stats.critical_risks > 0 ? "red" : "yellow",
                                        link: "/risks"
                                    })

                                // SoA incomplete
                                const soaRemaining = stats.soa_applicable_count - stats.soa_implemented_count
                                if (soaRemaining > 0)
                                    actions.push({
                                        label: `${soaRemaining} SoA entries incomplete`,
                                        detail: "Document implementation details for applicable controls",
                                        severity: soaRemaining > 50 ? "red" : "yellow",
                                        link: "/soa"
                                    })

                                // Open incidents
                                if (stats.open_incidents > 0)
                                    actions.push({
                                        label: `${stats.open_incidents} open incidents`,
                                        detail: stats.critical_incidents > 0
                                            ? `${stats.critical_incidents} critical/high — investigate immediately`
                                            : "Investigate and resolve open incidents",
                                        severity: stats.critical_incidents > 0 ? "red" : "yellow",
                                        link: "/incidents"
                                    })

                                // Untested BCP scenarios
                                const untestedBcp = stats.total_bcp_scenarios - stats.tested_bcp_scenarios
                                if (untestedBcp > 0)
                                    actions.push({
                                        label: `${untestedBcp} BCP scenarios untested`,
                                        detail: "Schedule tests to validate recovery procedures",
                                        severity: untestedBcp > 3 ? "red" : "yellow",
                                        link: "/business-continuity"
                                    })

                                // Low training completion
                                if (stats.training_completion < 80 && stats.total_people > 0)
                                    actions.push({
                                        label: `Training at ${stats.training_completion}%`,
                                        detail: "Improve completion rate to meet audit expectations",
                                        severity: stats.training_completion < 50 ? "red" : "yellow",
                                        link: "/training"
                                    })

                                if (actions.length === 0)
                                    return (
                                        <div className="flex flex-col items-center justify-center py-4 text-green-600">
                                            <CheckCircle2 className="h-8 w-8 mb-2" />
                                            <p className="text-sm font-medium">All clear!</p>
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
                        <CardTitle className="text-sm font-semibold">Readiness Dimensions</CardTitle>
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
                                    <Tooltip formatter={(value) => [`${value}%`, "Score"]} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Evidence Health */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-semibold">Evidence Health</CardTitle>
                        <FileWarning className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {/* Total evidence */}
                            <div className="text-center">
                                <div className="text-3xl font-bold">{stats.total_evidence}</div>
                                <p className="text-xs text-muted-foreground">Total evidence items</p>
                            </div>

                            {/* Status breakdown */}
                            <div className="space-y-3">
                                {(() => {
                                    const validCount = stats.total_evidence - stats.expired_evidence - stats.expiring_evidence
                                    const items = [
                                        { label: "Valid", count: Math.max(0, validCount), icon: CheckCircle2, color: "text-green-600", bg: "bg-green-100" },
                                        { label: "Expiring Soon", count: stats.expiring_evidence, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-100" },
                                        { label: "Expired", count: stats.expired_evidence, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100" },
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
                                    <span className="text-muted-foreground">Evidence coverage</span>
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
                                <Link to="/evidence" className="flex items-center gap-1">View Evidence Dashboard <ExternalLink className="h-3 w-3" /></Link>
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

