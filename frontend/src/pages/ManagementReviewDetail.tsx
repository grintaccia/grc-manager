import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useParams, useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { ManagementReview, ReviewStatus } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
    ArrowLeft,
    RefreshCw,
    Save,
    CheckCircle2,
    AlertTriangle,
    Shield,
    FileText,
    ClipboardCheck,
    AlertOctagon,
    GraduationCap,
    BarChart3,
    BookOpen,
} from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

const statusConfig: Record<ReviewStatus, { label: string; color: string }> = {
    DRAFT: { label: "managementReviewDetail.statusLabels.draft", color: "bg-yellow-500" },
    COMPLETED: { label: "managementReviewDetail.statusLabels.completed", color: "bg-green-500" },
}

export default function ManagementReviewDetail() {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const queryClient = useQueryClient()

    // Editable form state
    const [form, setForm] = useState<{
        title: string
        review_date: string
        attendees: string
        isms_changes: string
        interested_parties_feedback: string
        decisions: string
        action_items: string
        resource_needs: string
        improvements: string
        next_review_date: string
        status: ReviewStatus
    } | null>(null)

    const { data: review, isLoading } = useQuery({
        queryKey: ["management-review", id],
        queryFn: async () => {
            const res = await api.get<ManagementReview>(`/management-reviews/${id}`)
            return res.data
        },
        enabled: !!id,
    })

    // Initialize form when data loads
    if (review && !form) {
        setForm({
            title: review.title,
            review_date: review.review_date ? review.review_date.split("T")[0] : "",
            attendees: review.attendees || "",
            isms_changes: review.isms_changes || "",
            interested_parties_feedback: review.interested_parties_feedback || "",
            decisions: review.decisions || "",
            action_items: review.action_items || "",
            resource_needs: review.resource_needs || "",
            improvements: review.improvements || "",
            next_review_date: review.next_review_date ? review.next_review_date.split("T")[0] : "",
            status: review.status,
        })
    }

    const updateMutation = useMutation({
        mutationFn: async (payload: Record<string, any>) => {
            const res = await api.put(`/management-reviews/${id}`, payload)
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["management-review", id] })
            queryClient.invalidateQueries({ queryKey: ["management-reviews"] })
            toast.success(t("managementReviewDetail.toast.saved"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("managementReviewDetail.toast.saveError"))
        },
    })

    const refreshSnapshotMutation = useMutation({
        mutationFn: async () => {
            const res = await api.post(`/management-reviews/${id}/refresh-snapshot`)
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["management-review", id] })
            toast.success(t("managementReviewDetail.toast.snapshotRefreshed"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("managementReviewDetail.toast.snapshotError"))
        },
    })

    const handleSave = () => {
        if (!form) return
        const payload: Record<string, any> = {
            title: form.title,
            attendees: form.attendees || null,
            isms_changes: form.isms_changes || null,
            interested_parties_feedback: form.interested_parties_feedback || null,
            decisions: form.decisions || null,
            action_items: form.action_items || null,
            resource_needs: form.resource_needs || null,
            improvements: form.improvements || null,
            status: form.status,
        }
        if (form.review_date) payload.review_date = new Date(form.review_date).toISOString()
        if (form.next_review_date) payload.next_review_date = new Date(form.next_review_date).toISOString()
        updateMutation.mutate(payload)
    }

    const handleComplete = () => {
        if (!form) return
        setForm({ ...form, status: "COMPLETED" })
        const payload: Record<string, any> = {
            ...form,
            status: "COMPLETED",
            review_date: form.review_date ? new Date(form.review_date).toISOString() : null,
            next_review_date: form.next_review_date ? new Date(form.next_review_date).toISOString() : null,
        }
        // Clean empty strings to null
        for (const key of Object.keys(payload)) {
            if (payload[key] === "") payload[key] = null
        }
        updateMutation.mutate(payload)
    }

    if (isLoading) return <div className="p-8">{t("managementReviewDetail.loading")}</div>
    if (!review || !form) return <div className="p-8">{t("managementReviewDetail.notFound")}</div>

    const snapshot = review.input_snapshot
    const isDraft = review.status === "DRAFT"

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate("/management-reviews")}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                    <h2 className="text-2xl font-bold tracking-tight">{review.title}</h2>
                    <div className="flex items-center gap-2 mt-1">
                        <Badge className={`${statusConfig[review.status]?.color} text-white border-0 text-[10px]`}>
                            {t(statusConfig[review.status]?.label)}
                        </Badge>
                        {review.review_date && (
                            <span className="text-sm text-muted-foreground">
                                {format(new Date(review.review_date), "dd/MM/yyyy")}
                            </span>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {isDraft && (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => refreshSnapshotMutation.mutate()}
                                disabled={refreshSnapshotMutation.isPending}
                            >
                                <RefreshCw className={`mr-2 h-4 w-4 ${refreshSnapshotMutation.isPending ? "animate-spin" : ""}`} />
                                {t("managementReviewDetail.buttons.refreshData")}
                            </Button>
                            <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending}>
                                <Save className="mr-2 h-4 w-4" />
                                {t("managementReviewDetail.buttons.saveDraft")}
                            </Button>
                            <Button size="sm" variant="default" onClick={handleComplete} disabled={updateMutation.isPending}>
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                {t("managementReviewDetail.buttons.completeReview")}
                            </Button>
                        </>
                    )}
                    {!isDraft && (
                        <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending}>
                            <Save className="mr-2 h-4 w-4" />
                            {t("managementReviewDetail.buttons.save")}
                        </Button>
                    )}
                </div>
            </div>

            {/* Overview Section */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("managementReviewDetail.overview.title")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">{t("managementReviewDetail.overview.titleLabel")}</Label>
                            <Input
                                id="title"
                                value={form.title}
                                onChange={(e) => setForm({ ...form, title: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="review_date">{t("managementReviewDetail.overview.reviewDateLabel")}</Label>
                            <Input
                                id="review_date"
                                type="date"
                                value={form.review_date}
                                onChange={(e) => setForm({ ...form, review_date: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="attendees">{t("managementReviewDetail.overview.attendeesLabel")}</Label>
                        <Textarea
                            id="attendees"
                            placeholder={t("managementReviewDetail.overview.attendeesPlaceholder")}
                            value={form.attendees}
                            onChange={(e) => setForm({ ...form, attendees: e.target.value })}
                            rows={2}
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="next_review_date">{t("managementReviewDetail.overview.nextReviewDateLabel")}</Label>
                            <Input
                                id="next_review_date"
                                type="date"
                                value={form.next_review_date}
                                onChange={(e) => setForm({ ...form, next_review_date: e.target.value })}
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Auto-Populated Input Data (ISO 27001 clause 9.3.2) */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>{t("managementReviewDetail.inputData.title")}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                            {t("managementReviewDetail.inputData.subtitle", { date: snapshot?.captured_at ? format(new Date(snapshot.captured_at), "dd/MM/yyyy HH:mm") : t("managementReviewDetail.inputData.atCreation") })}
                        </p>
                    </div>
                    {isDraft && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => refreshSnapshotMutation.mutate()}
                            disabled={refreshSnapshotMutation.isPending}
                        >
                            <RefreshCw className={`h-4 w-4 ${refreshSnapshotMutation.isPending ? "animate-spin" : ""}`} />
                        </Button>
                    )}
                </CardHeader>
                <CardContent>
                    {snapshot ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {/* Audit Readiness */}
                            <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <BarChart3 className="h-4 w-4" />
                                    {t("managementReviewDetail.inputData.auditReadiness")}
                                </div>
                                <div className="text-3xl font-bold">{snapshot.audit_readiness_score}%</div>
                            </div>

                            {/* Controls */}
                            <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <Shield className="h-4 w-4" />
                                    {t("managementReviewDetail.inputData.controls")}
                                </div>
                                <div className="text-xl font-bold">{snapshot.controls_summary.implemented}/{snapshot.controls_summary.total}</div>
                                <p className="text-xs text-muted-foreground">
                                    {t("managementReviewDetail.inputData.controlsDetail", { inProgress: snapshot.controls_summary.in_progress, notStarted: snapshot.controls_summary.not_started })}
                                </p>
                            </div>

                            {/* Risks */}
                            <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <AlertTriangle className="h-4 w-4" />
                                    {t("managementReviewDetail.inputData.risks")}
                                </div>
                                <div className="text-xl font-bold">{snapshot.risk_summary.total}</div>
                                <p className="text-xs text-muted-foreground">
                                    {t("managementReviewDetail.inputData.risksDetail", { high: snapshot.risk_summary.high, critical: snapshot.risk_summary.critical })}
                                </p>
                            </div>

                            {/* Evidence */}
                            <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <BookOpen className="h-4 w-4" />
                                    {t("managementReviewDetail.inputData.evidence")}
                                </div>
                                <div className="text-xl font-bold">{snapshot.evidence_summary.total}</div>
                                <p className="text-xs text-muted-foreground">
                                    {t("managementReviewDetail.inputData.evidenceDetail", { controlsCovered: snapshot.evidence_summary.controls_covered, expired: snapshot.evidence_summary.expired })}
                                </p>
                            </div>

                            {/* Audits */}
                            <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <ClipboardCheck className="h-4 w-4" />
                                    {t("managementReviewDetail.inputData.audits")}
                                </div>
                                <div className="text-xl font-bold">{snapshot.audit_summary.completed_audits}/{snapshot.audit_summary.total_audits}</div>
                                <p className="text-xs text-muted-foreground">
                                    {t("managementReviewDetail.inputData.auditsDetail", { openFindings: snapshot.audit_summary.open_findings })}
                                </p>
                            </div>

                            {/* Non-Conformities */}
                            <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <AlertOctagon className="h-4 w-4" />
                                    {t("managementReviewDetail.inputData.nonConformities")}
                                </div>
                                <div className="text-xl font-bold">{snapshot.nc_summary.total}</div>
                                <p className="text-xs text-muted-foreground">
                                    {t("managementReviewDetail.inputData.nonConformitiesDetail", { open: snapshot.nc_summary.open, major: snapshot.nc_summary.major })}
                                </p>
                            </div>

                            {/* Documents */}
                            <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <FileText className="h-4 w-4" />
                                    {t("managementReviewDetail.inputData.documents")}
                                </div>
                                <div className="text-xl font-bold">{snapshot.documents_summary.approved}/{snapshot.documents_summary.total}</div>
                                <p className="text-xs text-muted-foreground">{t("managementReviewDetail.inputData.documentsApproved")}</p>
                            </div>

                            {/* Training */}
                            <div className="rounded-lg border p-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                    <GraduationCap className="h-4 w-4" />
                                    {t("managementReviewDetail.inputData.training")}
                                </div>
                                <div className="text-xl font-bold">{snapshot.training_completion}%</div>
                                <p className="text-xs text-muted-foreground">{t("managementReviewDetail.inputData.trainingCompletion")}</p>
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">{t("managementReviewDetail.inputData.noData")}</p>
                    )}
                </CardContent>
            </Card>

            {/* Manual Input Fields (ISO 27001 clause 9.3.2 additions) */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("managementReviewDetail.additionalInputs.title")}</CardTitle>
                    <p className="text-sm text-muted-foreground">{t("managementReviewDetail.additionalInputs.subtitle")}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="isms_changes">{t("managementReviewDetail.additionalInputs.ismsChangesLabel")}</Label>
                        <Textarea
                            id="isms_changes"
                            placeholder={t("managementReviewDetail.additionalInputs.ismsChangesPlaceholder")}
                            value={form.isms_changes}
                            onChange={(e) => setForm({ ...form, isms_changes: e.target.value })}
                            rows={3}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="interested_parties_feedback">{t("managementReviewDetail.additionalInputs.feedbackLabel")}</Label>
                        <Textarea
                            id="interested_parties_feedback"
                            placeholder={t("managementReviewDetail.additionalInputs.feedbackPlaceholder")}
                            value={form.interested_parties_feedback}
                            onChange={(e) => setForm({ ...form, interested_parties_feedback: e.target.value })}
                            rows={3}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Output / Decisions (ISO 27001 clause 9.3.3) */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("managementReviewDetail.output.title")}</CardTitle>
                    <p className="text-sm text-muted-foreground">{t("managementReviewDetail.output.subtitle")}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="decisions">{t("managementReviewDetail.output.decisionsLabel")}</Label>
                        <Textarea
                            id="decisions"
                            placeholder={t("managementReviewDetail.output.decisionsPlaceholder")}
                            value={form.decisions}
                            onChange={(e) => setForm({ ...form, decisions: e.target.value })}
                            rows={3}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="action_items">{t("managementReviewDetail.output.actionItemsLabel")}</Label>
                        <Textarea
                            id="action_items"
                            placeholder={t("managementReviewDetail.output.actionItemsPlaceholder")}
                            value={form.action_items}
                            onChange={(e) => setForm({ ...form, action_items: e.target.value })}
                            rows={3}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="resource_needs">{t("managementReviewDetail.output.resourceNeedsLabel")}</Label>
                        <Textarea
                            id="resource_needs"
                            placeholder={t("managementReviewDetail.output.resourceNeedsPlaceholder")}
                            value={form.resource_needs}
                            onChange={(e) => setForm({ ...form, resource_needs: e.target.value })}
                            rows={3}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="improvements">{t("managementReviewDetail.output.improvementsLabel")}</Label>
                        <Textarea
                            id="improvements"
                            placeholder={t("managementReviewDetail.output.improvementsPlaceholder")}
                            value={form.improvements}
                            onChange={(e) => setForm({ ...form, improvements: e.target.value })}
                            rows={3}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Save bar at bottom */}
            <div className="flex justify-end gap-2 pb-8">
                {isDraft && (
                    <>
                        <Button variant="outline" onClick={handleSave} disabled={updateMutation.isPending}>
                            <Save className="mr-2 h-4 w-4" />
                            {t("managementReviewDetail.buttons.saveDraft")}
                        </Button>
                        <Button onClick={handleComplete} disabled={updateMutation.isPending}>
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                            {t("managementReviewDetail.buttons.completeReview")}
                        </Button>
                    </>
                )}
                {!isDraft && (
                    <Button onClick={handleSave} disabled={updateMutation.isPending}>
                        <Save className="mr-2 h-4 w-4" />
                        {t("managementReviewDetail.buttons.saveChanges")}
                    </Button>
                )}
            </div>
        </div>
    )
}
