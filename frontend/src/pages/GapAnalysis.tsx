import { useState, useMemo } from "react"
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
import { pageHelp } from "@/data/helpContent"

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
    { value: 0, label: "Not Assessed", description: "Not yet evaluated" },
    { value: 1, label: "Initial", description: "Ad hoc, reactive processes" },
    { value: 2, label: "Repeatable", description: "Basic processes established" },
    { value: 3, label: "Defined", description: "Standardized, documented" },
    { value: 4, label: "Managed", description: "Measured and controlled" },
    { value: 5, label: "Optimized", description: "Continuous improvement" },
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
            return { color: "text-red-700", bg: "bg-red-50", border: "border-red-200", label: "Critico" }
        case "high":
            return { color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200", label: "Alto" }
        case "medium":
            return { color: "text-yellow-700", bg: "bg-yellow-50", border: "border-yellow-200", label: "Medio" }
        case "low":
            return { color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200", label: "Basso" }
        default:
            return { color: "text-gray-700", bg: "bg-gray-50", border: "border-gray-200", label: priority }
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
        controls: "Controlli",
        risks: "Rischi",
        documents: "Documenti",
        evidence: "Evidenze",
        audit: "Audit",
        soa: "SoA",
        non_conformities: "Non Conformita'",
        management_review: "Riesame Direzione",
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
                            {config.label}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] shrink-0">
                            {getCategoryLabel(insight.category)}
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
                    <div className="flex items-start gap-2 p-2 rounded bg-white/60 border border-white">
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
                        name="Target"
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
                        name="System (Auto)"
                        dataKey="auto"
                        stroke="hsl(142, 76%, 36%)"
                        fill="hsl(142, 76%, 36%)"
                        fillOpacity={0.15}
                        strokeWidth={2}
                    />
                )}
                {showSelf && (
                    <Radar
                        name="Self-Assessed"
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
    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold">{domain} Controls</h3>
                <p className="text-sm text-muted-foreground">
                    {DOMAIN_CONTROLS_COUNT[domain]} controls - Rate your organization's current
                    maturity level
                </p>
            </div>

            {/* System auto-score */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                <BarChart3 className="h-5 w-5 text-green-600 shrink-0" />
                <div className="flex-1">
                    <p className="text-sm font-medium text-green-800">
                        System-calculated maturity:{" "}
                        <span className="font-bold">{score.auto_score.toFixed(1)}</span> / 5.0
                    </p>
                    <p className="text-xs text-green-600">
                        Based on control statuses, evidence, and SoA completion
                    </p>
                </div>
                <Badge
                    variant="outline"
                    className="text-green-700 border-green-300"
                >
                    {getMaturityLabel(score.auto_score)}
                </Badge>
            </div>

            {/* Self-assessment slider */}
            <div className="space-y-3">
                <Label className="text-sm font-medium">Your Assessment</Label>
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
                                {level.label}
                            </div>
                        </button>
                    ))}
                </div>
                {score.self_score > 0 && (
                    <p className="text-xs text-muted-foreground">
                        {MATURITY_LEVELS[score.self_score]?.description}
                    </p>
                )}
            </div>

            {/* Target score */}
            <div className="space-y-3">
                <Label className="text-sm font-medium">Target Maturity</Label>
                <div className="grid grid-cols-5 gap-1">
                    {MATURITY_LEVELS.filter((l) => l.value >= 1).map((level) => (
                        <button
                            key={level.value}
                            type="button"
                            className={`p-2.5 rounded-lg border-2 text-center transition-all ${
                                score.target_score === level.value
                                    ? "border-orange-400 bg-orange-50"
                                    : "border-transparent bg-muted/50 hover:bg-muted"
                            }`}
                            onClick={() =>
                                onChange({ ...score, target_score: level.value })
                            }
                        >
                            <div className="text-sm font-bold">{level.value}</div>
                            <div className="text-[10px]">{level.label}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
                <Label className="text-sm font-medium">Notes (optional)</Label>
                <Textarea
                    placeholder={`Notes about ${domain.toLowerCase()} control maturity...`}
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
            toast.success("Gap assessment created")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Failed to create assessment")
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
            toast.success("Assessment marked as completed")
        },
    })

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/gap-assessments/${id}`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["gap-assessments"] })
            setDeleteTarget(null)
            toast.success("Assessment deleted")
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
            toast.success("Insights generati con successo")
        },
        onError: (error: any) => {
            toast.error(
                error.response?.data?.detail || "Errore nella generazione degli insights"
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
        setWizardTitle(`Gap Analysis - ${format(new Date(), "MMM yyyy")}`)
        setWizardOpen(true)
    }

    const updateDomainScore = (domain: string, score: DomainScore) => {
        setWizardScores((prev) => ({ ...prev, [domain]: score }))
    }

    const handleWizardSubmit = () => {
        if (!wizardTitle.trim()) {
            toast.error("Please provide a title")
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
                    <h2 className="text-3xl font-bold tracking-tight">Gap Analysis</h2>
                    <p className="text-muted-foreground">
                        Assess your ISO 27001 maturity per domain and identify gaps
                    </p>
                </div>
                <Button onClick={openWizard}>
                    <Plus className="mr-2 h-4 w-4" />
                    New Assessment
                </Button>
            </div>

            <PageHelp content={pageHelp['gap-analysis']} pageKey="gap-analysis" />

            {/* ── AI Gap Insights Section ─────────────────────────── */}
            <Card className="border-purple-200 bg-gradient-to-r from-purple-50/50 to-indigo-50/50">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-purple-800">
                            <Brain className="h-5 w-5" />
                            AI Gap Insights
                            {insightsData?.ai_enhanced && (
                                <Badge variant="outline" className="text-[10px] border-purple-300 text-purple-600">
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
                                        Analisi in corso...
                                    </>
                                ) : insightsData ? (
                                    <>
                                        <Brain className="mr-2 h-4 w-4" />
                                        Aggiorna
                                    </>
                                ) : (
                                    <>
                                        <Brain className="mr-2 h-4 w-4" />
                                        Genera Insights
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                    {!insightsData && !insightsMutation.isPending && (
                        <p className="text-sm text-purple-600/80 mt-1">
                            Analizza automaticamente il tuo ISMS e ottieni raccomandazioni prioritizzate,
                            quick win e aree di rischio.
                        </p>
                    )}
                </CardHeader>

                {insightsData && insightsExpanded && (
                    <CardContent className="space-y-5">
                        {/* Readiness Score + Narrative */}
                        <div className="grid gap-4 md:grid-cols-[200px_1fr]">
                            {/* Score circle */}
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-white border">
                                <p className="text-xs text-muted-foreground mb-1">Readiness Score</p>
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
                                <div className="p-3 rounded-lg bg-white border">
                                    <p className="text-sm leading-relaxed">{insightsData.narrative}</p>
                                </div>

                                {/* Key metrics grid */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    <div className="text-center p-2 rounded-lg bg-white border">
                                        <p className="text-lg font-bold text-primary">
                                            {insightsData.data_summary.controls_implemented_pct.toFixed(0)}%
                                        </p>
                                        <p className="text-[10px] text-muted-foreground">Controlli Implementati</p>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-white border">
                                        <p className="text-lg font-bold text-primary">
                                            {insightsData.data_summary.evidence_coverage_pct.toFixed(0)}%
                                        </p>
                                        <p className="text-[10px] text-muted-foreground">Copertura Evidenze</p>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-white border">
                                        <p className="text-lg font-bold text-primary">
                                            {insightsData.data_summary.documents_approved}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground">Documenti Approvati</p>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-white border">
                                        <p className={`text-lg font-bold ${insightsData.data_summary.open_ncs > 0 ? "text-red-600" : "text-green-600"}`}>
                                            {insightsData.data_summary.open_ncs}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground">NC Aperte</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Quick Wins */}
                        {insightsData.quick_wins.length > 0 && (
                            <div>
                                <h4 className="text-sm font-semibold flex items-center gap-1.5 mb-2 text-green-700">
                                    <Zap className="h-4 w-4" />
                                    Quick Win — Azioni Rapide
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
                                    Aree di Rischio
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
                                        Tutte le Raccomandazioni ({insightsData.insights.length})
                                    </h4>
                                    {insightsData.insights.length > 3 && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-xs"
                                            onClick={() => setShowAllInsights(!showAllInsights)}
                                        >
                                            {showAllInsights ? "Mostra meno" : `Mostra tutte (${insightsData.insights.length})`}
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
                                <span>Rischi totali: <strong>{insightsData.data_summary.total_risks}</strong></span>
                                <span>Non trattati: <strong>{insightsData.data_summary.risks_untreated}</strong></span>
                                <span>Audit completati: <strong>{insightsData.data_summary.audits_completed}</strong></span>
                                <span>Riesami direzione: <strong>{insightsData.data_summary.management_reviews}</strong></span>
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
                                    Migliora con AI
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
                            Current System Maturity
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
                                        Overall System Maturity
                                    </p>
                                    <p className="text-4xl font-bold">
                                        {currentMaturity.overall_auto}%
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Auto-calculated from controls, evidence, and SoA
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
                    <CardTitle>Assessment History</CardTitle>
                </CardHeader>
                <CardContent>
                    {loadingAssessments && (
                        <div className="text-center py-8 text-muted-foreground">
                            Loading assessments...
                        </div>
                    )}
                    {!loadingAssessments && (!assessments || assessments.length === 0) && (
                        <div className="text-center py-12 text-muted-foreground">
                            <Target className="h-12 w-12 mx-auto mb-3 opacity-30" />
                            <p className="font-medium">No assessments yet</p>
                            <p className="text-sm mt-1">
                                Start a gap analysis to evaluate your ISO 27001 maturity
                            </p>
                            <Button className="mt-4" onClick={openWizard}>
                                <Plus className="mr-2 h-4 w-4" />
                                New Assessment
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
                                                    "MMM d, yyyy"
                                                )}
                                            </span>
                                            <span>by {a.assessed_by}</span>
                                            {a.overall_self != null && (
                                                <span>
                                                    Self: {a.overall_self}% | Auto:{" "}
                                                    {a.overall_auto}% | Target:{" "}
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
                                            View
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
                                                Complete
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
                                ? `Step ${wizardStep + 1} of ${totalSteps}: ${DOMAINS[wizardStep]}`
                                : `Step ${totalSteps} of ${totalSteps}: Review & Submit`}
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
                                <Label>Assessment Title</Label>
                                <Input
                                    value={wizardTitle}
                                    onChange={(e) => setWizardTitle(e.target.value)}
                                    placeholder="e.g. Gap Analysis - Feb 2026"
                                />
                            </div>

                            <MaturitySpiderChart domainScores={wizardScores} />

                            {/* Legend */}
                            <div className="flex items-center justify-center gap-6 text-xs">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded-full bg-blue-500" />
                                    Self-Assessed
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded-full bg-green-500" />
                                    System (Auto)
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-0.5 border-t-2 border-dashed border-orange-500" />
                                    Target
                                </div>
                            </div>

                            {/* Summary table */}
                            <div className="border rounded-lg overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted/50">
                                        <tr>
                                            <th className="text-left p-2 font-medium">Domain</th>
                                            <th className="text-center p-2 font-medium">Self</th>
                                            <th className="text-center p-2 font-medium">System</th>
                                            <th className="text-center p-2 font-medium">Target</th>
                                            <th className="text-center p-2 font-medium">Gap</th>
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
                                                                Met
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
                            {wizardStep > 0 ? "Back" : "Cancel"}
                        </Button>

                        {wizardStep < DOMAINS.length ? (
                            <Button
                                onClick={() => setWizardStep(wizardStep + 1)}
                            >
                                Next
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
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="mr-1 h-4 w-4" />
                                        Save Assessment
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
                                    Self-Assessed
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded-full bg-green-500" />
                                    System (Auto)
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-0.5 border-t-2 border-dashed border-orange-500" />
                                    Target
                                </div>
                            </div>

                            {/* Score summary */}
                            <div className="grid grid-cols-3 gap-3">
                                <div className="text-center p-3 rounded-lg bg-blue-50 border border-blue-200">
                                    <p className="text-xs text-blue-600">Self-Assessed</p>
                                    <p className="text-2xl font-bold text-blue-700">
                                        {viewAssessment.overall_self}%
                                    </p>
                                </div>
                                <div className="text-center p-3 rounded-lg bg-green-50 border border-green-200">
                                    <p className="text-xs text-green-600">System (Auto)</p>
                                    <p className="text-2xl font-bold text-green-700">
                                        {viewAssessment.overall_auto}%
                                    </p>
                                </div>
                                <div className="text-center p-3 rounded-lg bg-orange-50 border border-orange-200">
                                    <p className="text-xs text-orange-600">Target</p>
                                    <p className="text-2xl font-bold text-orange-700">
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
                                                        Self: {ds.self_score.toFixed(1)}
                                                    </span>
                                                    <span className="text-green-600">
                                                        Auto: {ds.auto_score.toFixed(1)}
                                                    </span>
                                                    <span className="text-orange-600">
                                                        Target: {ds.target_score.toFixed(1)}
                                                    </span>
                                                    {gap > 0 ? (
                                                        <Badge
                                                            variant="destructive"
                                                            className="text-[10px]"
                                                        >
                                                            Gap: -{gap.toFixed(1)}
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-[10px]"
                                                        >
                                                            Met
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
                            Close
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
                        <DialogTitle>Delete Assessment</DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground">
                        Are you sure you want to delete{" "}
                        <span className="font-medium text-foreground">
                            {deleteTarget?.title}
                        </span>
                        ? This cannot be undone.
                    </p>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeleteTarget(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() =>
                                deleteTarget && deleteMutation.mutate(deleteTarget.id)
                            }
                            disabled={deleteMutation.isPending}
                        >
                            {deleteMutation.isPending ? "Deleting..." : "Delete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
