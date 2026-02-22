import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ReadinessBreakdown } from "@/types"
import { Target, ArrowRight } from "lucide-react"
import { useTranslation } from "react-i18next"

interface AuditReadinessCardProps {
    score: number
    breakdown: ReadinessBreakdown[]
}

function getScoreColor(score: number) {
    if (score >= 70) return { text: "text-green-600 dark:text-green-400", bg: "bg-green-500", ring: "stroke-green-500", badge: "success" as const }
    if (score >= 40) return { text: "text-yellow-600 dark:text-yellow-400", bg: "bg-yellow-500", ring: "stroke-yellow-500", badge: "warning" as const }
    return { text: "text-red-600 dark:text-red-400", bg: "bg-red-500", ring: "stroke-red-500", badge: "destructive" as const }
}

function getScoreLabel(score: number): string {
    if (score >= 80) return "auditReadiness.labels.auditReady"
    if (score >= 60) return "auditReadiness.labels.goodProgress"
    if (score >= 40) return "auditReadiness.labels.needsImprovement"
    if (score >= 20) return "auditReadiness.labels.earlyStage"
    return "auditReadiness.labels.justStarted"
}

function getBarColor(score: number) {
    if (score >= 70) return "bg-green-500"
    if (score >= 40) return "bg-yellow-500"
    return "bg-red-500"
}

/** Circular progress ring rendered as SVG */
function ScoreRing({ score, color }: { score: number; color: string }) {
    const radius = 58
    const circumference = 2 * Math.PI * radius
    const offset = circumference - (score / 100) * circumference

    return (
        <div className="relative flex items-center justify-center">
            <svg width="160" height="160" className="-rotate-90">
                {/* Background ring */}
                <circle
                    cx="80" cy="80" r={radius}
                    fill="none"
                    stroke="currentColor"
                    className="text-muted/30"
                    strokeWidth="10"
                />
                {/* Score ring */}
                <circle
                    cx="80" cy="80" r={radius}
                    fill="none"
                    className={color}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    style={{ transition: "stroke-dashoffset 0.8s ease-in-out" }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-4xl font-bold ${getScoreColor(score).text}`}>
                    {score}%
                </span>
            </div>
        </div>
    )
}

export function AuditReadinessCard({ score, breakdown }: AuditReadinessCardProps) {
    const { t } = useTranslation()
    const colors = getScoreColor(score)
    const label = getScoreLabel(score)

    // Find the lowest-scoring dimension for the improvement hint
    const sorted = [...breakdown].sort((a, b) => a.score - b.score)
    const weakest = sorted[0]

    return (
        <Card className="border-2">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-muted-foreground" />
                    <CardTitle className="text-lg">{t("auditReadiness.title")}</CardTitle>
                </div>
                <Badge variant={colors.badge}>{t(label)}</Badge>
            </CardHeader>
            <CardContent>
                <div className="grid gap-6 md:grid-cols-[160px_1fr]">
                    {/* Left: Circular score */}
                    <div className="flex flex-col items-center justify-center gap-2">
                        <ScoreRing score={score} color={colors.ring} />
                        <p className="text-xs text-muted-foreground text-center">
                            {t("auditReadiness.compositeScore")}
                        </p>
                    </div>

                    {/* Right: Breakdown bars */}
                    <div className="flex flex-col justify-center gap-3">
                        {breakdown.map((dim) => (
                            <div key={dim.label} className="space-y-1">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="font-medium">{dim.label}</span>
                                    <span className="text-muted-foreground">
                                        {dim.score}%
                                        <span className="text-xs ml-1">({t("auditReadiness.weight", { value: Math.round(dim.weight * 100) })})</span>
                                    </span>
                                </div>
                                {/* Custom progress bar with dynamic color */}
                                <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
                                    <div
                                        className={`h-full rounded-full transition-all duration-700 ${getBarColor(dim.score)}`}
                                        style={{ width: `${Math.min(dim.score, 100)}%` }}
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground">{dim.detail}</p>
                            </div>
                        ))}

                        {/* Improvement hint */}
                        {weakest && weakest.score < 100 && (
                            <div className="mt-2 flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm">
                                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                                <span className="text-muted-foreground">
                                    <span className="font-medium text-foreground">{t("auditReadiness.priority")}:</span>{" "}
                                    {t("auditReadiness.improve", { label: weakest.label, score: weakest.score })}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
