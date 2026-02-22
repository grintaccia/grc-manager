import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import {
    TrainingCampaignSummary,
    TrainingRecordWithPerson,
} from "@/types"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
    Plus,
    GraduationCap,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Trash2,
    BookOpen,
    UserCheck,
    UserPlus,
} from "lucide-react"
import { format } from "date-fns"
import CampaignDialog, { CampaignSubmitData } from "@/components/training/CampaignDialog"
import AssignPeopleDialog from "@/components/training/AssignPeopleDialog"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"
import { HelpTooltip } from "@/components/help/HelpTooltip"
import { getTooltips } from "@/data/helpContent"

type TrainingStatus = "Assigned" | "Completed" | "Overdue"

const statusConfig: Record<TrainingStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    Assigned: { label: "training.statusLabels.assigned", variant: "secondary" },
    Completed: { label: "training.statusLabels.completed", variant: "default" },
    Overdue: { label: "training.statusLabels.overdue", variant: "destructive" },
}

export default function Training() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [campaignFilter, setCampaignFilter] = useState<string | null>(null)
    const [statusFilter, setStatusFilter] = useState<TrainingStatus | null>(null)
    const [campaignDialogOpen, setCampaignDialogOpen] = useState(false)
    const [campaignToDelete, setCampaignToDelete] = useState<string | null>(null)
    const [recordToDelete, setRecordToDelete] = useState<number | null>(null)
    const [assignCampaign, setAssignCampaign] = useState<string | null>(null)

    // ── Queries ─────────────────────────────────────────────────────

    const { data: campaigns, isLoading: loadingCampaigns } = useQuery({
        queryKey: ["training-campaigns"],
        queryFn: async () => {
            const res = await api.get<TrainingCampaignSummary[]>("/training/campaigns")
            return res.data
        },
    })

    const { data: records, isLoading: loadingRecords } = useQuery({
        queryKey: ["training-records", campaignFilter, statusFilter],
        queryFn: async () => {
            const params: Record<string, string> = {}
            if (campaignFilter) params.campaign = campaignFilter
            if (statusFilter) params.status = statusFilter
            const res = await api.get<TrainingRecordWithPerson[]>("/training/records", { params })
            return res.data
        },
    })

    // Records for the campaign being assigned (unfiltered by status)
    const { data: assignCampaignRecords } = useQuery({
        queryKey: ["training-records-for-assign", assignCampaign],
        queryFn: async () => {
            const res = await api.get<TrainingRecordWithPerson[]>("/training/records", {
                params: { campaign: assignCampaign! },
            })
            return res.data
        },
        enabled: assignCampaign !== null,
    })

    // ── Mutations ───────────────────────────────────────────────────

    const createCampaignMutation = useMutation({
        mutationFn: async (data: CampaignSubmitData) => {
            const payload: Record<string, unknown> = { campaign_name: data.campaign_name }
            if (data.due_date) payload.due_date = new Date(data.due_date).toISOString()
            if (data.person_ids) payload.person_ids = data.person_ids
            const res = await api.post("/training/campaigns", payload)
            return res.data
        },
        onSuccess: async (data) => {
            await queryClient.invalidateQueries({ queryKey: ["training-campaigns"] })
            await queryClient.invalidateQueries({ queryKey: ["training-records"] })
            setCampaignDialogOpen(false)
            toast.success(data.message || t("training.toast.campaignCreated"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("training.toast.campaignCreateError"))
        },
    })

    const deleteCampaignMutation = useMutation({
        mutationFn: async (name: string) => {
            await api.delete(`/training/campaigns/${encodeURIComponent(name)}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["training-campaigns"] })
            await queryClient.invalidateQueries({ queryKey: ["training-records"] })
            setCampaignToDelete(null)
            toast.success(t("training.toast.campaignDeleted"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("training.toast.campaignDeleteError"))
            setCampaignToDelete(null)
        },
    })

    const markCompleteMutation = useMutation({
        mutationFn: async (recordId: number) => {
            const res = await api.put(`/training/records/${recordId}`, { status: "Completed" })
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["training-campaigns"] })
            await queryClient.invalidateQueries({ queryKey: ["training-records"] })
            toast.success(t("training.toast.completed"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("training.toast.completeError"))
        },
    })

    const deleteRecordMutation = useMutation({
        mutationFn: async (recordId: number) => {
            await api.delete(`/training/records/${recordId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["training-campaigns"] })
            await queryClient.invalidateQueries({ queryKey: ["training-records"] })
            setRecordToDelete(null)
            toast.success(t("training.toast.recordDeleted"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("training.toast.recordDeleteError"))
            setRecordToDelete(null)
        },
    })

    const assignPeopleMutation = useMutation({
        mutationFn: async ({ name, personIds }: { name: string; personIds: number[] }) => {
            const res = await api.post(
                `/training/campaigns/${encodeURIComponent(name)}/assign`,
                { person_ids: personIds }
            )
            return res.data
        },
        onSuccess: async (data) => {
            await queryClient.invalidateQueries({ queryKey: ["training-campaigns"] })
            await queryClient.invalidateQueries({ queryKey: ["training-records"] })
            setAssignCampaign(null)
            toast.success(data.message || t("training.toast.peopleAssigned"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("training.toast.assignError"))
        },
    })

    // ── Computed KPIs ───────────────────────────────────────────────

    const totalRecords = records?.length || 0
    const completedCount = records?.filter((r) => r.status === "Completed").length || 0
    const overdueCount = records?.filter((r) => r.status === "Overdue").length || 0
    const completionPct = totalRecords > 0 ? Math.round((completedCount / totalRecords) * 100) : 0
    const campaignCount = campaigns?.length || 0

    if (loadingCampaigns && loadingRecords) {
        return <div className="p-8">{t("training.loading")}</div>
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">{t("training.title")}</h2>
                <Button onClick={() => setCampaignDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t("training.newCampaign")}
                </Button>
            </div>

            <PageHelp content={getPageHelp()["training"]} pageKey="training" />

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            {t("training.kpi.activeCampaigns")}
                            <HelpTooltip text={getTooltips()["training_campaigns"]?.text || t("training.tooltips.campaigns")} />
                        </CardTitle>
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{campaignCount}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            {t("training.kpi.completion")}
                            <HelpTooltip text={getTooltips()["training_completion"]?.text || t("training.tooltips.completion")} />
                        </CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{completionPct}%</div>
                        <Progress value={completionPct} className="mt-2" />
                        <p className="text-xs text-muted-foreground mt-1">
                            {t("training.completedOf", { completed: completedCount, total: totalRecords })}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("training.kpi.inProgress")}</CardTitle>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {records?.filter((r) => r.status === "Assigned").length || 0}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("training.kpi.overdue")}</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-destructive">{overdueCount}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Campaign Overview */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <GraduationCap className="h-5 w-5" />
                        {t("training.campaignsTitle")}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {campaigns && campaigns.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {campaigns.map((c) => {
                                const pct = c.total > 0 ? Math.round((c.completed / c.total) * 100) : 0
                                return (
                                    <Card
                                        key={c.campaign_name}
                                        className={`cursor-pointer transition-colors ${
                                            campaignFilter === c.campaign_name
                                                ? "border-primary"
                                                : "hover:border-muted-foreground/30"
                                        }`}
                                        onClick={() =>
                                            setCampaignFilter(
                                                campaignFilter === c.campaign_name ? null : c.campaign_name
                                            )
                                        }
                                    >
                                        <CardContent className="pt-4">
                                            <div className="flex justify-between items-start mb-2">
                                                <h4 className="font-semibold text-sm">{c.campaign_name}</h4>
                                                <div className="flex gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-6 w-6 p-0 text-muted-foreground hover:text-primary"
                                                         title={t("training.addPeople")}
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            setAssignCampaign(c.campaign_name)
                                                        }}
                                                    >
                                                        <UserPlus className="h-3 w-3" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            setCampaignToDelete(c.campaign_name)
                                                        }}
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                            <Progress value={pct} className="mb-2" />
                                            <div className="flex justify-between text-xs text-muted-foreground">
                                                <span>{t("training.percentComplete", { percent: pct })}</span>
                                                <span>{c.completed}/{c.total}</span>
                                            </div>
                                            {c.due_date && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {t("training.dueDate", { date: format(new Date(c.due_date), "dd/MM/yyyy") })}
                                                </p>
                                            )}
                                            <div className="flex gap-2 mt-2">
                                                {c.assigned > 0 && (
                                                    <Badge variant="secondary" className="text-xs">
                                                        {t("training.assignedBadge", { count: c.assigned })}
                                                    </Badge>
                                                )}
                                                {c.overdue > 0 && (
                                                    <Badge variant="destructive" className="text-xs">
                                                        {t("training.overdueBadge", { count: c.overdue })}
                                                    </Badge>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                )
                            })}
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            {t("training.noCampaigns")}
                        </p>
                    )}
                </CardContent>
            </Card>

            {/* Records Table */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="flex items-center gap-2">
                            <UserCheck className="h-5 w-5" />
                            {t("training.recordsTitle")}
                            {(campaignFilter || statusFilter) && (
                                <Badge variant="outline" className="ml-2">
                                    {t("training.filtered")}
                                </Badge>
                            )}
                        </CardTitle>
                        <div className="flex gap-2">
                            {/* Status filter buttons */}
                            <Button
                                variant={statusFilter === null ? "default" : "outline"}
                                size="sm"
                                onClick={() => setStatusFilter(null)}
                            >
                                {t("training.filterAll")}
                            </Button>
                            {(["Assigned", "Completed", "Overdue"] as TrainingStatus[]).map((s) => (
                                <Button
                                    key={s}
                                    variant={statusFilter === s ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setStatusFilter(statusFilter === s ? null : s)}
                                >
                                    {t(statusConfig[s].label)}
                                </Button>
                            ))}
                            {campaignFilter && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setCampaignFilter(null)}
                                >
                                    {t("training.removeCampaignFilter")}
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("training.table.person")}</TableHead>
                                <TableHead>{t("training.table.department")}</TableHead>
                                <TableHead>{t("training.table.campaign")}</TableHead>
                                <TableHead>{t("training.table.status")}</TableHead>
                                <TableHead>{t("training.table.dueDate")}</TableHead>
                                <TableHead>{t("training.table.completedAt")}</TableHead>
                                <TableHead className="text-right">{t("training.table.actions")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {records && records.length > 0 ? (
                                records.map((r) => (
                                    <TableRow key={r.id}>
                                        <TableCell>
                                            <div>
                                                <div className="font-medium">{r.person_name}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {r.person_email}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>{r.department || "—"}</TableCell>
                                        <TableCell>{r.campaign_name}</TableCell>
                                        <TableCell>
                                            <Badge variant={statusConfig[r.status as TrainingStatus]?.variant || "secondary"}>
                                                {t(statusConfig[r.status as TrainingStatus]?.label || r.status)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {r.due_date
                                                ? format(new Date(r.due_date), "dd/MM/yyyy")
                                                : "—"}
                                        </TableCell>
                                        <TableCell>
                                            {r.completed_at
                                                ? format(new Date(r.completed_at), "dd/MM/yyyy")
                                                : "—"}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                {r.status !== "Completed" && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 px-2"
                                                        onClick={() => markCompleteMutation.mutate(r.id)}
                                                        disabled={markCompleteMutation.isPending}
                                                    >
                                                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-2 text-muted-foreground hover:text-destructive"
                                                    onClick={() => setRecordToDelete(r.id)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                                        {t("training.noRecords")}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Campaign Dialog */}
            <CampaignDialog
                open={campaignDialogOpen}
                onOpenChange={setCampaignDialogOpen}
                onSubmit={(data) => createCampaignMutation.mutate(data)}
                isLoading={createCampaignMutation.isPending}
            />

            {/* Assign People Dialog */}
            <AssignPeopleDialog
                open={assignCampaign !== null}
                onOpenChange={(open) => { if (!open) setAssignCampaign(null) }}
                campaignName={assignCampaign || ""}
                existingRecords={assignCampaignRecords || []}
                onSubmit={(personIds) =>
                    assignCampaign && assignPeopleMutation.mutate({ name: assignCampaign, personIds })
                }
                isLoading={assignPeopleMutation.isPending}
            />

            {/* Delete Campaign Confirmation */}
            <Dialog
                open={campaignToDelete !== null}
                onOpenChange={(open) => { if (!open) setCampaignToDelete(null) }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("training.deleteCampaign.title")}</DialogTitle>
                        <DialogDescription>
                            {t("training.deleteCampaign.message", { name: campaignToDelete })}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCampaignToDelete(null)}>
                            {t("common.actions.cancel")}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => campaignToDelete && deleteCampaignMutation.mutate(campaignToDelete)}
                            disabled={deleteCampaignMutation.isPending}
                        >
                            {t("common.actions.delete")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Record Confirmation */}
            <Dialog
                open={recordToDelete !== null}
                onOpenChange={(open) => { if (!open) setRecordToDelete(null) }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("training.deleteRecord.title")}</DialogTitle>
                        <DialogDescription>
                            {t("training.deleteRecord.message")}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRecordToDelete(null)}>
                            {t("common.actions.cancel")}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => recordToDelete && deleteRecordMutation.mutate(recordToDelete)}
                            disabled={deleteRecordMutation.isPending}
                        >
                            {t("common.actions.delete")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
