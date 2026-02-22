import { useState, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { GapAssessment, CurrentMaturity, DomainScore } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import {
    RadarChart,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    Radar,
    ResponsiveContainer,
    Tooltip,
} from "recharts"
import {
    Plus,
    Loader2,
    Trash2,
    ChevronRight,
    ChevronLeft,
    CheckCircle2,
    Target,
    BarChart3,
    Eye,
    Brain,
    Lightbulb,
    AlertTriangle,
    Zap,
    TrendingUp,
    ChevronDown,
    ChevronUp,
    FileText,
    Shield,
    Search,
    ClipboardCheck,
} from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

// ── AI Insights Types ───────────────────────────────────────────────

interface InsightItem {
    category: string
    priority: "critical" | "high" | "medium" | "low"
    title: string
    description: string
    action: string
}

interface DataSummary {
    controls_implemented_pct: number
    evidence_coverage_pct: number
    total_risks: number
    risks_untreated: number
    documents_approved: number
    open_ncs: number
    audits_completed: number
    management_reviews: number
}

interface GapInsightsResponse {
    overall_score: number
    readiness_level: string
    narrative: string
    insights: InsightItem[]
    quick_wins: InsightItem[]
    risk_areas: InsightItem[]
    data_summary: DataSummary
    ai_enhanced: boolean
    ai_available: boolean
}

const DOMAINS = ["Organizational", "People", "Physical", "Technological"] as const
const MATURITY_LEVELS = [
    { value: 0, label: "gapAnalysis.maturityLevels.notAssessed.label", description: "gapAnalysis.maturityLevels.notAssessed.description" },
    { value: 1, label: "gapAnalysis.maturityLevels.initial.label", description: "gapAnalysis.maturityLevels.initial.description" },
    { value: 2, label: "gapAnalysis.maturityLevels.repeatable.label", description: "gapAnalysis.maturityLevels.repeatable.description" },
    { value: 3, label: "gapAnalysis.maturityLevels.defined.label", description: "gapAnalysis.maturityLevels.defined.description" },
    { value: 4, label: "gapAnalysis.maturityLevels.managed.label", description: "gapAnalysis.maturityLevels.managed.description" },
    { value: 5, label: "gapAnalysis.maturityLevels.optimized.label", description: "gapAnalysis.maturityLevels.optimized.description" },
]

const DOMAIN_CONTROLS_COUNT: Record<string, number> = {
    Organizational: 37,
    People: 8,
    Physical: 14,
    Technological: 34,
}

function getMaturityColor(score: number): string {
    if (score >= 4) return "text-green-600"
    if (score >= 3) return "text-blue-600"
    if (score >= 2) return "text-yellow-600"
    if (score >= 1) return "text-orange-600"
    return "text-red-600"
}

function getMaturityLabel(score: number): string {
    const rounded = Math.round(score)
    return MATURITY_LEVELS[Math.min(rounded, 5)]?.label || "N/A"
}

// ── AI Insights Helpers ─────────────────────────────────────────────

function getPriorityConfig(priority: string): { color: string; bg: string; border: string; label: string } {
    switch (priority) {
        case "critical":
            return { color: "text-red-700 dark:text-red-400", bg: "bg-red-50 dark:bg-red-950/50", border: "border-red-200 dark:border-red-800", label: "gapAnalysis.priorityLabels.critical" }
        case "high":
            return { color: "text-orange-700 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-950/50", border: "border-orange-200 dark:border-orange-800", label: "gapAnalysis.priorityLabels.high" }
        case "medium":
            return { color: "text-yellow-700 dark:text-yellow-400", bg: "bg-yellow-50 dark:bg-yellow-950/50", border: "border-yellow-200 dark:border-yellow-800", label: "gapAnalysis.priorityLabels.medium" }
        case "low":
            return { color: "text-blue-700 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/50", border: "border-blue-200 dark:border-blue-800", label: "gapAnalysis.priorityLabels.low" }
        default:
            return { color: "text-gray-700 dark:text-gray-400", bg: "bg-gray-50 dark:bg-gray-950/50", border: "border-gray-200 dark:border-gray-800", label: priority }
    }
}

function getCategoryIcon(category: string) {
    switch (category) {
        case "controls":
            return <Shield className="h-4 w-4" />
        case "risks":
            return <AlertTriangle className="h-4 w-4" />
        case "documents":
            return <FileText className="h-4 w-4" />
        case "evidence":
            return <Search className="h-4 w-4" />
        case "audit":
            return <ClipboardCheck className="h-4 w-4" />
        case "soa":
            return <Target className="h-4 w-4" />
        case "management_review":
            return <BarChart3 className="h-4 w-4" />
        default:
            return <Lightbulb className="h-4 w-4" />
    }
}

function getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
        controls: "gapAnalysis.categoryLabels.controls",
        risks: "gapAnalysis.categoryLabels.risks",
        documents: "gapAnalysis.categoryLabels.documents",
        evidence: "gapAnalysis.categoryLabels.evidence",
        audit: "gapAnalysis.categoryLabels.audit",
        soa: "gapAnalysis.categoryLabels.soa",
        non_conformities: "gapAnalysis.categoryLabels.nonConformities",
        management_review: "gapAnalysis.categoryLabels.managementReview",
    }
    return labels[category] || category
}

function getReadinessColor(score: number): string {
    if (score >= 75) return "text-green-600"
    if (score >= 50) return "text-blue-600"
    if (score >= 25) return "text-yellow-600"
    return "text-red-600"
}

function getReadinessProgressColor(score: number): string {
    if (score >= 75) return "[&>div]:bg-green-500"
    if (score >= 50) return "[&>div]:bg-blue-500"
    if (score >= 25) return "[&>div]:bg-yellow-500"
    return "[&>div]:bg-red-500"
}

// ── Insight Card Component ──────────────────────────────────────────

function InsightCard({ insight }: { insight: InsightItem }) {
    const { t } = useTranslation()
    const [expanded, setExpanded] = useState(false)
    const config = getPriorityConfig(insight.priority)

    return (
        <div className={`p-3 rounded-lg border ${config.border} ${config.bg}`}>
            <div
                className="flex items-start gap-2 cursor-pointer"
                onClick={() => setExpanded(!expanded)}
            >
                <div className={`mt-0.5 shrink-0 ${config.color}`}>
                    {getCategoryIcon(insight.category)}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${config.color}`}>
                            {insight.title}
                        </span>
                        <Badge variant="outline" className={`text-[10px] shrink-0 ${config.color} ${config.border}`}>
                            {t(config.label)}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] shrink-0">
                            {t(getCategoryLabel(insight.category))}
                        </Badge>
                    </div>
                    {!expanded && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                            {insight.description}
                        </p>
                    )}
                </div>
                <div className="shrink-0 mt-0.5">
                    {expanded ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                </div>
            </div>
            {expanded && (
                <div className="mt-2 ml-6 space-y-2">
                    <p className="text-sm text-muted-foreground">{insight.description}</p>
                    <div className="flex items-start gap-2 p-2 rounded bg-white/60 dark:bg-white/10 border border-white dark:border-white/20">
                        <TrendingUp className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
                        <p className="text-xs font-medium">{insight.action}</p>
                    </div>
                </div>
            )}
        </div>
    )
}

// ── Spider Chart Component ──────────────────────────────────────────

function MaturitySpiderChart({
    domainScores,
    showSelf = true,
    showAuto = true,
    showTarget = true,
}: {
    domainScores: Record<string, DomainScore>
    showSelf?: boolean
    showAuto?: boolean
    showTarget?: boolean
}) {
    const { t } = useTranslation()
    const data = DOMAINS.map((domain) => {
        const ds = domainScores[domain] || { self_score: 0, auto_score: 0, target_score: 3 }
        return {
            domain,
            short: domain.substring(0, 4) + ".",
            self: ds.self_score,
            auto: ds.auto_score,
            target: ds.target_score,
        }
    })

    return (
        <ResponsiveContainer width="100%" height={320}>
            <RadarChart data={data} cx="50%" cy="50%" outerRadius="75%">
                <PolarGrid gridType="polygon" />
                <PolarAngleAxis
                    dataKey="domain"
                    tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }}
                />
                <PolarRadiusAxis
                    angle={90}
                    domain={[0, 5]}
                    tick={{ fontSize: 10 }}
                    tickCount={6}
                />
                {showTarget && (
                    <Radar
                        name={t("gapAnalysis.chart.target")}
                        dataKey="target"
                        stroke="hsl(25, 95%, 53%)"
                        fill="hsl(25, 95%, 53%)"
                        fillOpacity={0.05}
                        strokeDasharray="5 5"
                        strokeWidth={2}
                    />
                )}
                {showAuto && (
                    <Radar
                        name={t("gapAnalysis.chart.systemAuto")}
                        dataKey="auto"
                        stroke="hsl(142, 76%, 36%)"
                        fill="hsl(142, 76%, 36%)"
                        fillOpacity={0.15}
                        strokeWidth={2}
                    />
                )}
                {showSelf && (
                    <Radar
                        name={t("gapAnalysis.chart.selfAssessment")}
                        dataKey="self"
                        stroke="hsl(221, 83%, 53%)"
                        fill="hsl(221, 83%, 53%)"
                        fillOpacity={0.2}
                        strokeWidth={2}
                    />
                )}
                <Tooltip
                    formatter={(value: number) => value.toFixed(1)}
                    contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px",
                    }}
                />
            </RadarChart>
        </ResponsiveContainer>
    )
}

// ── Wizard Step Components ──────────────────────────────────────────

function DomainAssessmentStep({
    domain,
    score,
    onChange,
}: {
    domain: string
    score: DomainScore
    onChange: (updated: DomainScore) => void
}) {
    const { t } = useTranslation()
    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold">{t("gapAnalysis.wizard.domainControls", { domain })}</h3>
                <p className="text-sm text-muted-foreground">
                    {t("gapAnalysis.wizard.domainControlsDescription", { count: DOMAIN_CONTROLS_COUNT[domain] })}
                </p>
            </div>

            {/* System auto-score */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800">
                <BarChart3 className="h-5 w-5 text-green-600 shrink-0" />
                <div className="flex-1">
                    <p className="text-sm font-medium text-green-800 dark:text-green-300">
                        {t("gapAnalysis.wizard.systemMaturity")}{" "}
                        <span className="font-bold">{score.auto_score.toFixed(1)}</span> / 5.0
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-400">
                        {t("gapAnalysis.wizard.systemMaturityBasis")}
                    </p>
                </div>
                <Badge
                    variant="outline"
                    className="text-green-700 border-green-300"
                >
                    {t(getMaturityLabel(score.auto_score))}
                </Badge>
            </div>

            {/* Self-assessment slider */}
            <div className="space-y-3">
                <Label className="text-sm font-medium">{t("gapAnalysis.wizard.yourAssessment")}</Label>
                <div className="grid grid-cols-6 gap-1">
                    {MATURITY_LEVELS.map((level) => (
                        <button
                            key={level.value}
                            type="button"
                            className={`p-3 rounded-lg border-2 text-center transition-all ${
                                score.self_score === level.value
                                    ? "border-primary bg-primary/10"
                                    : "border-transparent bg-muted/50 hover:bg-muted"
                            }`}
                            onClick={() =>
                                onChange({ ...score, self_score: level.value })
                            }
                        >
                            <div className="text-lg font-bold">{level.value}</div>
                            <div className="text-[10px] font-medium leading-tight">
                                {t(level.label)}
                            </div>
                        </button>
                    ))}
                </div>
                {score.self_score > 0 && (
                    <p className="text-xs text-muted-foreground">
                        {t(MATURITY_LEVELS[score.self_score]?.description)}
                    </p>
                )}
            </div>

            {/* Target score */}
            <div className="space-y-3">
                <Label className="text-sm font-medium">{t("gapAnalysis.wizard.targetMaturity")}</Label>
                <div className="grid grid-cols-5 gap-1">
                    {MATURITY_LEVELS.filter((l) => l.value >= 1).map((level) => (
                        <button
                            key={level.value}
                            type="button"
                            className={`p-2.5 rounded-lg border-2 text-center transition-all ${
                                score.target_score === level.value
                                    ? "border-orange-400 bg-orange-50 dark:bg-orange-950/50"
                                    : "border-transparent bg-muted/50 hover:bg-muted"
                            }`}
                            onClick={() =>
                                onChange({ ...score, target_score: level.value })
                            }
                        >
                            <div className="text-sm font-bold">{level.value}</div>
                            <div className="text-[10px]">{t(level.label)}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
                <Label className="text-sm font-medium">{t("gapAnalysis.wizard.notesOptional")}</Label>
                <Textarea
                    placeholder={t("gapAnalysis.wizard.notesPlaceholder", { domain: domain.toLowerCase() })}
                    value={score.notes || ""}
                    onChange={(e) => onChange({ ...score, notes: e.target.value })}
                    rows={3}
                    className="text-sm"
                />
            </div>
        </div>
    )
}

// ── Main Page ───────────────────────────────────────────────────────

export default function GapAnalysis() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    // Wizard state
    const [wizardOpen, setWizardOpen] = useState(false)
    const [wizardStep, setWizardStep] = useState(0) // 0-3 = domains, 4 = review
    const [wizardTitle, setWizardTitle] = useState("")
    const [wizardScores, setWizardScores] = useState<Record<string, DomainScore>>({})

    // View detail state
    const [viewAssessment, setViewAssessment] = useState<GapAssessment | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<GapAssessment | null>(null)

    // AI Insights state
    const [insightsData, setInsightsData] = useState<GapInsightsResponse | null>(null)
    const [insightsExpanded, setInsightsExpanded] = useState(true)
    const [showAllInsights, setShowAllInsights] = useState(false)

    // Queries
    const { data: assessments, isLoading: loadingAssessments } = useQuery({
        queryKey: ["gap-assessments"],
        queryFn: async () => {
            const res = await api.get<GapAssessment[]>("/gap-assessments")
            return res.data
        },
    })

    const { data: currentMaturity } = useQuery({
        queryKey: ["current-maturity"],
        queryFn: async () => {
            const res = await api.get<CurrentMaturity>(
                "/gap-assessments/current-maturity"
            )
            return res.data
        },
    })

    // Mutations
    const createMutation = useMutation({
        mutationFn: async (payload: {
            title: string
            domain_scores: Record<string, DomainScore>
        }) => {
            const res = await api.post("/gap-assessments", payload)
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["gap-assessments"] })
            setWizardOpen(false)
            resetWizard()
            toast.success(t("gapAnalysis.toast.assessmentCreated"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("gapAnalysis.toast.createError"))
        },
    })

    const completeMutation = useMutation({
        mutationFn: async (id: number) => {
            const res = await api.put(`/gap-assessments/${id}`, {
                status: "COMPLETED",
            })
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["gap-assessments"] })
            toast.success(t("gapAnalysis.toast.assessmentCompleted"))
        },
    })

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/gap-assessments/${id}`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["gap-assessments"] })
            setDeleteTarget(null)
            toast.success(t("gapAnalysis.toast.assessmentDeleted"))
        },
    })

    // AI Insights mutation
    const insightsMutation = useMutation({
        mutationFn: async (useAi: boolean) => {
            const res = await api.post<GapInsightsResponse>("/ai/gap-insights", {
                use_ai: useAi,
            })
            return res.data
        },
        onSuccess: (data) => {
            setInsightsData(data)
            setInsightsExpanded(true)
            toast.success(t("gapAnalysis.toast.insightsGenerated"))
        },
        onError: (error: any) => {
            toast.error(
                error.response?.data?.detail || t("gapAnalysis.toast.insightsError")
            )
        },
    })

    // Wizard helpers
    const resetWizard = () => {
        setWizardStep(0)
        setWizardTitle("")
        setWizardScores({})
    }

    const openWizard = () => {
        resetWizard()
        // Initialize scores with auto-calculated values
        const scores: Record<string, DomainScore> = {}
        for (const domain of DOMAINS) {
            scores[domain] = {
                self_score: 0,
                auto_score: currentMaturity?.domain_scores[domain]?.auto_score ?? 0,
                target_score: 3,
                notes: undefined,
            }
        }
        setWizardScores(scores)
        setWizardTitle(`Gap Analysis - ${format(new Date(), "MMMM yyyy")}`)
        setWizardOpen(true)
    }

    const updateDomainScore = (domain: string, score: DomainScore) => {
        setWizardScores((prev) => ({ ...prev, [domain]: score }))
    }

    const handleWizardSubmit = () => {
        if (!wizardTitle.trim()) {
            toast.error(t("gapAnalysis.toast.enterTitle"))
            return
        }
        createMutation.mutate({
            title: wizardTitle,
            domain_scores: wizardScores,
        })
    }

    const totalSteps = DOMAINS.length + 1 // domains + review step

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{t("gapAnalysis.title")}</h2>
                    <p className="text-muted-foreground">
                        {t("gapAnalysis.subtitle")}
                    </p>
                </div>
                <Button onClick={openWizard}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t("gapAnalysis.newAssessment")}
                </Button>
            </div>

            <PageHelp content={getPageHelp()['gap-analysis']} pageKey="gap-analysis" />

            {/* ── AI Gap Insights Section ─────────────────────────── */}
            <Card className="border-purple-200 dark:border-purple-800 bg-gradient-to-r from-purple-50/50 to-indigo-50/50 dark:from-purple-950/30 dark:to-indigo-950/30">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-purple-800 dark:text-purple-300">
                            <Brain className="h-5 w-5" />
                            AI Gap Insights
                            {insightsData?.ai_enhanced && (
                                <Badge variant="outline" className="text-[10px] border-purple-300 dark:border-purple-700 text-purple-600 dark:text-purple-400">
                                    AI Enhanced
                                </Badge>
                            )}
                        </CardTitle>
                        <div className="flex items-center gap-2">
                            {insightsData && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setInsightsExpanded(!insightsExpanded)}
                                >
                                    {insightsExpanded ? (
                                        <ChevronUp className="h-4 w-4" />
                                    ) : (
                                        <ChevronDown className="h-4 w-4" />
                                    )}
                                </Button>
                            )}
                            <Button
                                size="sm"
                                variant={insightsData ? "outline" : "default"}
                                className={!insightsData ? "bg-purple-600 hover:bg-purple-700" : ""}
                                onClick={() => insightsMutation.mutate(false)}
                                disabled={insightsMutation.isPending}
                            >
                                {insightsMutation.isPending ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        {t("gapAnalysis.insights.analyzing")}
                                    </>
                                ) : insightsData ? (
                                    <>
                                        <Brain className="mr-2 h-4 w-4" />
                                        {t("gapAnalysis.insights.refresh")}
                                    </>
                                ) : (
                                    <>
                                        <Brain className="mr-2 h-4 w-4" />
                                        {t("gapAnalysis.insights.generate")}
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                    {!insightsData && !insightsMutation.isPending && (
                        <p className="text-sm text-purple-600/80 dark:text-purple-400/80 mt-1">
                            {t("gapAnalysis.insights.description")}
                        </p>
                    )}
                </CardHeader>

                {insightsData && insightsExpanded && (
                    <CardContent className="space-y-5">
                        {/* Readiness Score + Narrative */}
                        <div className="grid gap-4 md:grid-cols-[200px_1fr]">
                            {/* Score circle */}
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-white dark:bg-card border">
                                <p className="text-xs text-muted-foreground mb-1">{t("gapAnalysis.insights.readinessScore")}</p>
                                <p className={`text-5xl font-bold ${getReadinessColor(insightsData.overall_score)}`}>
                                    {insightsData.overall_score.toFixed(0)}%
                                </p>
                                <Progress
                                    value={insightsData.overall_score}
                                    className={`h-2 w-full mt-2 ${getReadinessProgressColor(insightsData.overall_score)}`}
                                />
                                <Badge
                                    variant="outline"
                                    className={`mt-2 ${getReadinessColor(insightsData.overall_score)}`}
                                >
                                    {insightsData.readiness_level}
                                </Badge>
                            </div>

                            {/* Narrative + Data Summary */}
                            <div className="space-y-3">
                                <div className="p-3 rounded-lg bg-white dark:bg-card border">
                                    <p className="text-sm leading-relaxed">{insightsData.narrative}</p>
                                </div>

                                {/* Key metrics grid */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    <div className="text-center p-2 rounded-lg bg-white dark:bg-card border">
                                        <p className="text-lg font-bold text-primary">
                                            {insightsData.data_summary.controls_implemented_pct.toFixed(0)}%
                                        </p>
                                        <p className="text-[10px] text-muted-foreground">{t("gapAnalysis.insights.controlsImplemented")}</p>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-white dark:bg-card border">
                                        <p className="text-lg font-bold text-primary">
                                            {insightsData.data_summary.evidence_coverage_pct.toFixed(0)}%
                                        </p>
                                        <p className="text-[10px] text-muted-foreground">{t("gapAnalysis.insights.evidenceCoverage")}</p>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-white dark:bg-card border">
                                        <p className="text-lg font-bold text-primary">
                                            {insightsData.data_summary.documents_approved}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground">{t("gapAnalysis.insights.documentsApproved")}</p>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-white dark:bg-card border">
                                        <p className={`text-lg font-bold ${insightsData.data_summary.open_ncs > 0 ? "text-red-600" : "text-green-600"}`}>
                                            {insightsData.data_summary.open_ncs}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground">{t("gapAnalysis.insights.openNCs")}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Quick Wins */}
                        {insightsData.quick_wins.length > 0 && (
                            <div>
                                <h4 className="text-sm font-semibold flex items-center gap-1.5 mb-2 text-green-700">
                                    <Zap className="h-4 w-4" />
                                    {t("gapAnalysis.insights.quickWins")}
                                </h4>
                                <div className="space-y-2">
                                    {insightsData.quick_wins.map((item, i) => (
                                        <InsightCard key={`qw-${i}`} insight={item} />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Risk Areas */}
                        {insightsData.risk_areas.length > 0 && (
                            <div>
                                <h4 className="text-sm font-semibold flex items-center gap-1.5 mb-2 text-red-700">
                                    <AlertTriangle className="h-4 w-4" />
                                    {t("gapAnalysis.insights.riskAreas")}
                                </h4>
                                <div className="space-y-2">
                                    {insightsData.risk_areas.map((item, i) => (
                                        <InsightCard key={`ra-${i}`} insight={item} />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* All Insights */}
                        {insightsData.insights.length > 0 && (
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <h4 className="text-sm font-semibold flex items-center gap-1.5 text-purple-700">
                                        <Lightbulb className="h-4 w-4" />
                                        {t("gapAnalysis.insights.allRecommendations", { count: insightsData.insights.length })}
                                    </h4>
                                    {insightsData.insights.length > 3 && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-xs"
                                            onClick={() => setShowAllInsights(!showAllInsights)}
                                        >
                                            {showAllInsights ? t("gapAnalysis.insights.showLess") : t("gapAnalysis.insights.showAll", { count: insightsData.insights.length })}
                                        </Button>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    {(showAllInsights ? insightsData.insights : insightsData.insights.slice(0, 3)).map(
                                        (item, i) => (
                                            <InsightCard key={`in-${i}`} insight={item} />
                                        )
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Additional metrics row */}
                        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                            <div className="flex items-center gap-4">
                                <span>{t("gapAnalysis.insights.totalRisks")}: <strong>{insightsData.data_summary.total_risks}</strong></span>
                                <span>{t("gapAnalysis.insights.untreated")}: <strong>{insightsData.data_summary.risks_untreated}</strong></span>
                                <span>{t("gapAnalysis.insights.auditsCompleted")}: <strong>{insightsData.data_summary.audits_completed}</strong></span>
                                <span>{t("gapAnalysis.insights.managementReviews")}: <strong>{insightsData.data_summary.management_reviews}</strong></span>
                            </div>
                            {insightsData.ai_available && !insightsData.ai_enhanced && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-xs text-purple-600"
                                    onClick={() => insightsMutation.mutate(true)}
                                    disabled={insightsMutation.isPending}
                                >
                                    <Brain className="h-3 w-3 mr-1" />
                                    {t("gapAnalysis.insights.enhanceWithAI")}
                                </Button>
                            )}
                        </div>
                    </CardContent>
                )}
            </Card>

            {/* Current Maturity Overview */}
            {currentMaturity && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Target className="h-5 w-5" />
                            {t("gapAnalysis.currentMaturity.title")}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-6 md:grid-cols-2">
                            <div>
                                <MaturitySpiderChart
                                    domainScores={currentMaturity.domain_scores}
                                    showSelf={false}
                                    showTarget={false}
                                />
                            </div>
                            <div className="space-y-4">
                                <div className="text-center p-4 rounded-lg bg-muted/50">
                                    <p className="text-sm text-muted-foreground">
                                        {t("gapAnalysis.currentMaturity.overallScore")}
                                    </p>
                                    <p className="text-4xl font-bold">
                                        {currentMaturity.overall_auto}%
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {t("gapAnalysis.currentMaturity.calculatedFrom")}
                                    </p>
                                </div>
                                <div className="space-y-2">
                                    {DOMAINS.map((domain) => {
                                        const ds = currentMaturity.domain_scores[domain]
                                        const score = ds?.auto_score ?? 0
                                        const pct = (score / 5) * 100
                                        return (
                                            <div key={domain} className="space-y-1">
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="font-medium">{domain}</span>
                                                    <span className={`font-bold ${getMaturityColor(score)}`}>
                                                        {score.toFixed(1)} / 5.0
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${
                                                            pct >= 60
                                                                ? "bg-green-500"
                                                                : pct >= 40
                                                                  ? "bg-yellow-500"
                                                                  : "bg-red-500"
                                                        }`}
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Assessment History */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("gapAnalysis.history.title")}</CardTitle>
                </CardHeader>
                <CardContent>
                    {loadingAssessments && (
                        <div className="text-center py-8 text-muted-foreground">
                            {t("gapAnalysis.history.loading")}
                        </div>
                    )}
                    {!loadingAssessments && (!assessments || assessments.length === 0) && (
                        <div className="text-center py-12 text-muted-foreground">
                            <Target className="h-12 w-12 mx-auto mb-3 opacity-30" />
                            <p className="font-medium">{t("gapAnalysis.history.noAssessments")}</p>
                            <p className="text-sm mt-1">
                                {t("gapAnalysis.history.startGapAnalysis")}
                            </p>
                            <Button className="mt-4" onClick={openWizard}>
                                <Plus className="mr-2 h-4 w-4" />
                                {t("gapAnalysis.newAssessment")}
                            </Button>
                        </div>
                    )}
                    {assessments && assessments.length > 0 && (
                        <div className="space-y-3">
                            {assessments.map((a) => (
                                <div
                                    key={a.id}
                                    className="flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-sm truncate">
                                                {a.title}
                                            </span>
                                            <Badge
                                                variant={
                                                    a.status === "COMPLETED"
                                                        ? "default"
                                                        : "secondary"
                                                }
                                                className="text-[10px]"
                                            >
                                                {a.status}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                                            <span>
                                                {format(
                                                    new Date(a.created_at),
                                                    "dd/MM/yyyy"
                                                )}
                                            </span>
                                            <span>{t("gapAnalysis.history.by", { name: a.assessed_by })}</span>
                                            {a.overall_self != null && (
                                                <span>
                                                    {t("gapAnalysis.history.selfLabel")}: {a.overall_self}% | {t("gapAnalysis.history.systemLabel")}:{" "}
                                                    {a.overall_auto}% | {t("gapAnalysis.history.targetLabel")}:{" "}
                                                    {a.overall_target}%
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setViewAssessment(a)}
                                        >
                                            <Eye className="h-4 w-4 mr-1" />
                                            {t("gapAnalysis.history.view")}
                                        </Button>
                                        {a.status === "DRAFT" && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    completeMutation.mutate(a.id)
                                                }
                                            >
                                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                                {t("gapAnalysis.history.complete")}
                                            </Button>
                                        )}
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-red-500"
                                            onClick={() => setDeleteTarget(a)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* ── Wizard Dialog ──────────────────────────────────── */}
            <Dialog
                open={wizardOpen}
                onOpenChange={(open: boolean) => {
                    if (!open) {
                        setWizardOpen(false)
                        resetWizard()
                    }
                }}
            >
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {wizardStep < DOMAINS.length
                                ? t("gapAnalysis.wizard.stepDomain", { step: wizardStep + 1, total: totalSteps, domain: DOMAINS[wizardStep] })
                                : t("gapAnalysis.wizard.stepReview", { step: totalSteps, total: totalSteps })}
                        </DialogTitle>
                    </DialogHeader>

                    {/* Progress bar */}
                    <div className="flex gap-1">
                        {Array.from({ length: totalSteps }).map((_, i) => (
                            <div
                                key={i}
                                className={`h-1.5 flex-1 rounded-full transition-colors ${
                                    i <= wizardStep ? "bg-primary" : "bg-muted"
                                }`}
                            />
                        ))}
                    </div>

                    {/* Domain assessment steps */}
                    {wizardStep < DOMAINS.length && (
                        <DomainAssessmentStep
                            domain={DOMAINS[wizardStep]}
                            score={
                                wizardScores[DOMAINS[wizardStep]] || {
                                    self_score: 0,
                                    auto_score: 0,
                                    target_score: 3,
                                }
                            }
                            onChange={(s) =>
                                updateDomainScore(DOMAINS[wizardStep], s)
                            }
                        />
                    )}

                    {/* Review step */}
                    {wizardStep === DOMAINS.length && (
                        <div className="space-y-6">
                            <div className="space-y-2">
                                <Label>{t("gapAnalysis.wizard.assessmentTitle")}</Label>
                                <Input
                                    value={wizardTitle}
                                    onChange={(e) => setWizardTitle(e.target.value)}
                                    placeholder={t("gapAnalysis.wizard.assessmentTitlePlaceholder")}
                                />
                            </div>

                            <MaturitySpiderChart domainScores={wizardScores} />

                            {/* Legend */}
                            <div className="flex items-center justify-center gap-6 text-xs">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded-full bg-blue-500" />
                                    {t("gapAnalysis.chart.selfAssessment")}
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded-full bg-green-500" />
                                    {t("gapAnalysis.chart.systemAuto")}
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-0.5 border-t-2 border-dashed border-orange-500" />
                                    {t("gapAnalysis.chart.target")}
                                </div>
                            </div>

                            {/* Summary table */}
                            <div className="border rounded-lg overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted/50">
                                        <tr>
                                            <th className="text-left p-2 font-medium">{t("gapAnalysis.wizard.table.domain")}</th>
                                            <th className="text-center p-2 font-medium">{t("gapAnalysis.wizard.table.self")}</th>
                                            <th className="text-center p-2 font-medium">{t("gapAnalysis.wizard.table.system")}</th>
                                            <th className="text-center p-2 font-medium">{t("gapAnalysis.wizard.table.target")}</th>
                                            <th className="text-center p-2 font-medium">{t("gapAnalysis.wizard.table.gap")}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {DOMAINS.map((domain) => {
                                            const ds = wizardScores[domain] || {
                                                self_score: 0,
                                                auto_score: 0,
                                                target_score: 3,
                                            }
                                            const gap = ds.target_score - ds.self_score
                                            return (
                                                <tr
                                                    key={domain}
                                                    className="border-t"
                                                >
                                                    <td className="p-2 font-medium">
                                                        {domain}
                                                    </td>
                                                    <td className="p-2 text-center font-bold text-blue-600">
                                                        {ds.self_score.toFixed(1)}
                                                    </td>
                                                    <td className="p-2 text-center font-bold text-green-600">
                                                        {ds.auto_score.toFixed(1)}
                                                    </td>
                                                    <td className="p-2 text-center font-bold text-orange-600">
                                                        {ds.target_score.toFixed(1)}
                                                    </td>
                                                    <td className="p-2 text-center">
                                                        {gap > 0 ? (
                                                            <Badge variant="destructive" className="text-[10px]">
                                                                -{gap.toFixed(1)}
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary" className="text-[10px]">
                                                                {t("gapAnalysis.achieved")}
                                                            </Badge>
                                                        )}
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="flex justify-between sm:justify-between">
                        <Button
                            variant="outline"
                            onClick={() =>
                                wizardStep > 0
                                    ? setWizardStep(wizardStep - 1)
                                    : setWizardOpen(false)
                            }
                        >
                            <ChevronLeft className="mr-1 h-4 w-4" />
                            {wizardStep > 0 ? t("gapAnalysis.wizard.back") : t("gapAnalysis.cancel")}
                        </Button>

                        {wizardStep < DOMAINS.length ? (
                            <Button
                                onClick={() => setWizardStep(wizardStep + 1)}
                            >
                                {t("gapAnalysis.wizard.next")}
                                <ChevronRight className="ml-1 h-4 w-4" />
                            </Button>
                        ) : (
                            <Button
                                onClick={handleWizardSubmit}
                                disabled={createMutation.isPending}
                            >
                                {createMutation.isPending ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        {t("gapAnalysis.wizard.saving")}
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="mr-1 h-4 w-4" />
                                        {t("gapAnalysis.wizard.saveAssessment")}
                                    </>
                                )}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── View Assessment Dialog ─────────────────────────── */}
            <Dialog
                open={!!viewAssessment}
                onOpenChange={(open: boolean) => !open && setViewAssessment(null)}
            >
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{viewAssessment?.title}</DialogTitle>
                    </DialogHeader>

                    {viewAssessment?.domain_scores && (
                        <>
                            <MaturitySpiderChart
                                domainScores={viewAssessment.domain_scores}
                            />

                            {/* Legend */}
                            <div className="flex items-center justify-center gap-6 text-xs">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded-full bg-blue-500" />
                                    {t("gapAnalysis.chart.selfAssessment")}
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded-full bg-green-500" />
                                    {t("gapAnalysis.chart.systemAuto")}
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-0.5 border-t-2 border-dashed border-orange-500" />
                                    {t("gapAnalysis.chart.target")}
                                </div>
                            </div>

                            {/* Score summary */}
                            <div className="grid grid-cols-3 gap-3">
                                <div className="text-center p-3 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800">
                                    <p className="text-xs text-blue-600 dark:text-blue-400">{t("gapAnalysis.chart.selfAssessment")}</p>
                                    <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                                        {viewAssessment.overall_self}%
                                    </p>
                                </div>
                                <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800">
                                    <p className="text-xs text-green-600 dark:text-green-400">{t("gapAnalysis.chart.systemAuto")}</p>
                                    <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                                        {viewAssessment.overall_auto}%
                                    </p>
                                </div>
                                <div className="text-center p-3 rounded-lg bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800">
                                    <p className="text-xs text-orange-600 dark:text-orange-400">{t("gapAnalysis.chart.target")}</p>
                                    <p className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                                        {viewAssessment.overall_target}%
                                    </p>
                                </div>
                            </div>

                            {/* Domain details */}
                            <div className="space-y-3">
                                {DOMAINS.map((domain) => {
                                    const ds =
                                        viewAssessment.domain_scores?.[domain]
                                    if (!ds) return null
                                    const gap = ds.target_score - ds.self_score
                                    return (
                                        <div
                                            key={domain}
                                            className="p-3 border rounded-lg"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-medium text-sm">
                                                    {domain}
                                                </span>
                                                <div className="flex items-center gap-3 text-xs">
                                                    <span className="text-blue-600">
                                                        {t("gapAnalysis.history.selfLabel")}: {ds.self_score.toFixed(1)}
                                                    </span>
                                                    <span className="text-green-600">
                                                        {t("gapAnalysis.history.systemLabel")}: {ds.auto_score.toFixed(1)}
                                                    </span>
                                                    <span className="text-orange-600">
                                                        {t("gapAnalysis.history.targetLabel")}: {ds.target_score.toFixed(1)}
                                                    </span>
                                                    {gap > 0 ? (
                                                        <Badge
                                                            variant="destructive"
                                                            className="text-[10px]"
                                                        >
                                                            {t("gapAnalysis.gap")}: -{gap.toFixed(1)}
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-[10px]"
                                                        >
                                                            {t("gapAnalysis.achieved")}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                            {ds.notes && (
                                                <p className="text-xs text-muted-foreground mt-2">
                                                    {ds.notes}
                                                </p>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                        </>
                    )}

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setViewAssessment(null)}
                        >
                            {t("gapAnalysis.close")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Delete Confirmation Dialog ─────────────────────── */}
            <Dialog
                open={!!deleteTarget}
                onOpenChange={(open: boolean) => !open && setDeleteTarget(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("gapAnalysis.delete.title")}</DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground">
                        {t("gapAnalysis.delete.confirmPrefix")}{" "}
                        <span className="font-medium text-foreground">
                            {deleteTarget?.title}
                        </span>
                        {t("gapAnalysis.delete.confirmSuffix")}
                    </p>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeleteTarget(null)}
                        >
                            {t("gapAnalysis.cancel")}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() =>
                                deleteTarget && deleteMutation.mutate(deleteTarget.id)
                            }
                            disabled={deleteMutation.isPending}
                        >
                            {deleteMutation.isPending ? t("gapAnalysis.delete.deleting") : t("gapAnalysis.delete.delete")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
