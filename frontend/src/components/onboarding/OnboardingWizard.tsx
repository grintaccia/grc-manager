import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { OnboardingData } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    ChevronRight,
    ChevronLeft,
    Loader2,
    ShieldCheck,
    Building2,
    Target,
    CalendarDays,
    CheckCircle2,
    Rocket,
} from "lucide-react"
import { toast } from "sonner"

const STEPS = [
    { id: "welcome", title: "onboarding.stepWelcome", icon: Rocket },
    { id: "organization", title: "onboarding.stepOrganization", icon: Building2 },
    { id: "scope", title: "onboarding.stepScope", icon: Target },
    { id: "timeline", title: "onboarding.stepTimeline", icon: CalendarDays },
    { id: "summary", title: "onboarding.stepSummary", icon: CheckCircle2 },
] as const

const INDUSTRIES = [
    "onboarding.industryTech",
    "onboarding.industryFinance",
    "onboarding.industryHealthcare",
    "onboarding.industryManufacturing",
    "onboarding.industryConsulting",
    "onboarding.industryTelecom",
    "onboarding.industryRetail",
    "onboarding.industryEnergy",
    "onboarding.industryGovernment",
    "onboarding.industryEducation",
    "onboarding.industryOther",
]

const EMPLOYEE_COUNTS = [
    "1-10",
    "11-50",
    "51-100",
    "101-250",
    "251-500",
    "500+",
]

interface OnboardingWizardProps {
    onComplete: () => void
    initialData?: OnboardingData
}

export function OnboardingWizard({ onComplete, initialData }: OnboardingWizardProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [step, setStep] = useState(0)
    const [data, setData] = useState<OnboardingData>({
        org_name: initialData?.org_name || "",
        industry: initialData?.industry || "",
        scope_description: initialData?.scope_description || "",
        employee_count: initialData?.employee_count || "",
        certification_target_date: initialData?.certification_target_date || "",
    })

    const completeMutation = useMutation({
        mutationFn: async (payload: OnboardingData) => {
            const res = await api.post("/onboarding/complete", payload)
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["onboarding-status"] })
            toast.success(t("onboarding.configComplete"))
            onComplete()
        },
        onError: () => {
            toast.error(t("onboarding.saveError"))
        },
    })

    const updateField = (field: keyof OnboardingData, value: string) => {
        setData((prev) => ({ ...prev, [field]: value }))
    }

    const canProceed = () => {
        switch (step) {
            case 0: return true // Welcome — always proceed
            case 1: return !!data.org_name?.trim() // Org name required
            case 2: return true // Scope is optional
            case 3: return true // Timeline is optional
            case 4: return true // Summary — always proceed
            default: return true
        }
    }

    const handleNext = () => {
        if (step < STEPS.length - 1) {
            setStep(step + 1)
        }
    }

    const handleBack = () => {
        if (step > 0) {
            setStep(step - 1)
        }
    }

    const handleFinish = () => {
        completeMutation.mutate(data)
    }

    // ── Step Renderers ─────────────────────────────────────────────────

    const renderWelcome = () => (
        <div className="text-center space-y-6">
            <div className="mx-auto w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <ShieldCheck className="w-10 h-10 text-primary" />
            </div>
            <div>
                <h2 className="text-2xl font-bold">{t("onboarding.welcomeTitle")}</h2>
                <p className="text-muted-foreground mt-2 max-w-md mx-auto">
                    {t("onboarding.welcomeSubtitle")}
                </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto text-left">
                <div className="bg-secondary/50 rounded-lg p-4">
                    <div className="font-semibold text-sm">{t("onboarding.step1Label")}</div>
                    <div className="text-xs text-muted-foreground mt-1">{t("onboarding.step1Description")}</div>
                </div>
                <div className="bg-secondary/50 rounded-lg p-4">
                    <div className="font-semibold text-sm">{t("onboarding.step2Label")}</div>
                    <div className="text-xs text-muted-foreground mt-1">{t("onboarding.step2Description")}</div>
                </div>
                <div className="bg-secondary/50 rounded-lg p-4">
                    <div className="font-semibold text-sm">{t("onboarding.step3Label")}</div>
                    <div className="text-xs text-muted-foreground mt-1">{t("onboarding.step3Description")}</div>
                </div>
            </div>
            <p className="text-sm text-muted-foreground">
                {t("onboarding.estimatedTime")}
            </p>
        </div>
    )

    const renderOrganization = () => (
        <div className="space-y-6 max-w-md mx-auto">
            <div className="text-center mb-4">
                <h2 className="text-xl font-bold">{t("onboarding.orgTitle")}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                    {t("onboarding.orgSubtitle")}
                </p>
            </div>
            <div className="space-y-2">
                <Label htmlFor="org_name">{t("onboarding.orgNameLabel")}</Label>
                <Input
                    id="org_name"
                    value={data.org_name || ""}
                    onChange={(e) => updateField("org_name", e.target.value)}
                    placeholder={t("onboarding.orgNamePlaceholder")}
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="industry">{t("onboarding.industryLabel")}</Label>
                <Select
                    value={data.industry || ""}
                    onValueChange={(v) => updateField("industry", v)}
                >
                    <SelectTrigger>
                        <SelectValue placeholder={t("onboarding.industryPlaceholder")} />
                    </SelectTrigger>
                    <SelectContent>
                        {INDUSTRIES.map((ind) => (
                            <SelectItem key={ind} value={ind}>
                                {t(ind)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label htmlFor="employee_count">{t("onboarding.employeeCountLabel")}</Label>
                <Select
                    value={data.employee_count || ""}
                    onValueChange={(v) => updateField("employee_count", v)}
                >
                    <SelectTrigger>
                        <SelectValue placeholder={t("onboarding.employeeCountPlaceholder")} />
                    </SelectTrigger>
                    <SelectContent>
                        {EMPLOYEE_COUNTS.map((count) => (
                            <SelectItem key={count} value={count}>
                                {count}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    )

    const renderScope = () => (
        <div className="space-y-6 max-w-md mx-auto">
            <div className="text-center mb-4">
                <h2 className="text-xl font-bold">{t("onboarding.scopeTitle")}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                    {t("onboarding.scopeSubtitle")}
                </p>
            </div>
            <div className="space-y-2">
                <Label htmlFor="scope_description">{t("onboarding.scopeLabel")}</Label>
                <Textarea
                    id="scope_description"
                    rows={5}
                    value={data.scope_description || ""}
                    onChange={(e) => updateField("scope_description", e.target.value)}
                    placeholder={t("onboarding.scopePlaceholder", { orgName: data.org_name || t("onboarding.orgDefault") })}
                />
                <p className="text-xs text-muted-foreground">
                    {t("onboarding.scopeHint")}
                </p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4 text-sm">
                <p className="font-semibold text-blue-800 dark:text-blue-300">{t("onboarding.isoClauseTitle")}</p>
                <p className="text-blue-700 dark:text-blue-400 mt-1">
                    {t("onboarding.isoClauseDescription")}
                </p>
            </div>
        </div>
    )

    const renderTimeline = () => (
        <div className="space-y-6 max-w-md mx-auto">
            <div className="text-center mb-4">
                <h2 className="text-xl font-bold">{t("onboarding.timelineTitle")}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                    {t("onboarding.timelineSubtitle")}
                </p>
            </div>
            <div className="space-y-2">
                <Label htmlFor="certification_target_date">{t("onboarding.targetDateLabel")}</Label>
                <Input
                    id="certification_target_date"
                    type="date"
                    value={data.certification_target_date || ""}
                    onChange={(e) => updateField("certification_target_date", e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                    {t("onboarding.targetDateHint")}
                </p>
            </div>
            <div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4 text-sm">
                <p className="font-semibold text-amber-800 dark:text-amber-300">{t("onboarding.typicalTimeline")}</p>
                <ul className="mt-2 space-y-1 text-amber-700 dark:text-amber-400">
                    <li>{t("onboarding.timelineMonth12")}</li>
                    <li>{t("onboarding.timelineMonth35")}</li>
                    <li>{t("onboarding.timelineMonth68")}</li>
                    <li>{t("onboarding.timelineMonth910")}</li>
                    <li>{t("onboarding.timelineMonth1112")}</li>
                </ul>
            </div>
        </div>
    )

    const renderSummary = () => (
        <div className="space-y-6 max-w-md mx-auto">
            <div className="text-center mb-4">
                <h2 className="text-xl font-bold">{t("onboarding.summaryTitle")}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                    {t("onboarding.summarySubtitle")}
                </p>
            </div>
            <Card>
                <CardContent className="p-6 space-y-4">
                    <div className="flex items-center gap-3">
                        <Building2 className="w-5 h-5 text-muted-foreground shrink-0" />
                        <div>
                            <div className="text-xs text-muted-foreground">{t("onboarding.summaryOrg")}</div>
                            <div className="font-medium">{data.org_name || t("onboarding.notSet")}</div>
                        </div>
                    </div>
                    {data.industry && (
                        <div className="flex items-center gap-3">
                            <Target className="w-5 h-5 text-muted-foreground shrink-0" />
                            <div>
                                <div className="text-xs text-muted-foreground">{t("onboarding.summaryIndustry")}</div>
                                <div className="font-medium">{t(data.industry)}</div>
                            </div>
                        </div>
                    )}
                    {data.employee_count && (
                        <div className="flex items-center gap-3">
                            <Building2 className="w-5 h-5 text-muted-foreground shrink-0" />
                            <div>
                                <div className="text-xs text-muted-foreground">{t("onboarding.summaryEmployees")}</div>
                                <div className="font-medium">{data.employee_count}</div>
                            </div>
                        </div>
                    )}
                    {data.scope_description && (
                        <div className="flex items-start gap-3">
                            <ShieldCheck className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                            <div>
                                <div className="text-xs text-muted-foreground">{t("onboarding.summaryScope")}</div>
                                <div className="text-sm">{data.scope_description}</div>
                            </div>
                        </div>
                    )}
                    {data.certification_target_date && (
                        <div className="flex items-center gap-3">
                            <CalendarDays className="w-5 h-5 text-muted-foreground shrink-0" />
                            <div>
                                <div className="text-xs text-muted-foreground">{t("onboarding.summaryTargetDate")}</div>
                                <div className="font-medium">
                                    {new Date(data.certification_target_date + "T00:00:00").toLocaleDateString("it-IT", {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric",
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
            <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-4 text-sm text-center">
                <p className="text-green-800 dark:text-green-300">
                    {t("onboarding.summaryNextSteps")}
                </p>
            </div>
        </div>
    )

    const renderStep = () => {
        switch (step) {
            case 0: return renderWelcome()
            case 1: return renderOrganization()
            case 2: return renderScope()
            case 3: return renderTimeline()
            case 4: return renderSummary()
            default: return null
        }
    }

    // ── Main Render ────────────────────────────────────────────────────

    return (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center">
            <div className="w-full max-w-2xl mx-auto p-6">
                {/* Step Indicator */}
                <div className="flex items-center justify-center gap-2 mb-8">
                    {STEPS.map((s, i) => {
                        const Icon = s.icon
                        const isActive = i === step
                        const isComplete = i < step
                        return (
                            <div key={s.id} className="flex items-center">
                                <div
                                    className={`
                                        flex items-center justify-center w-10 h-10 rounded-full transition-colors
                                        ${isActive ? "bg-primary text-primary-foreground" : ""}
                                        ${isComplete ? "bg-primary/20 text-primary" : ""}
                                        ${!isActive && !isComplete ? "bg-muted text-muted-foreground" : ""}
                                    `}
                                >
                                    {isComplete ? (
                                        <CheckCircle2 className="w-5 h-5" />
                                    ) : (
                                        <Icon className="w-5 h-5" />
                                    )}
                                </div>
                                {i < STEPS.length - 1 && (
                                    <div
                                        className={`w-8 h-0.5 mx-1 ${
                                            isComplete ? "bg-primary/40" : "bg-muted"
                                        }`}
                                    />
                                )}
                            </div>
                        )
                    })}
                </div>

                {/* Step Content */}
                <div className="min-h-[400px] flex flex-col justify-center">
                    {renderStep()}
                </div>

                {/* Navigation */}
                <div className="flex justify-between items-center mt-8">
                    <div>
                        {step > 0 && (
                            <Button variant="outline" onClick={handleBack}>
                                <ChevronLeft className="w-4 h-4 mr-1" />
                                {t("onboarding.back")}
                            </Button>
                        )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                        {t("onboarding.stepProgress", { current: step + 1, total: STEPS.length })}
                    </div>
                    <div>
                        {step < STEPS.length - 1 ? (
                            <Button onClick={handleNext} disabled={!canProceed()}>
                                {t("onboarding.next")}
                                <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        ) : (
                            <Button
                                onClick={handleFinish}
                                disabled={completeMutation.isPending}
                            >
                                {completeMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                )}
                                {t("onboarding.completeSetup")}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
