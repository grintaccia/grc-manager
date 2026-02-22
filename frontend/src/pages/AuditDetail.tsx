import { useState, useCallback } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { api } from "@/lib/api"
import { Audit, AuditFinding, FindingType, FindingStatus } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Plus, CheckCircle2, ClipboardCheck, AlertTriangle, Calendar, Trash2, PenSquare, FileText, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { FindingDialog } from "@/components/audits/FindingDialog"
import { toast } from "sonner"

const AUDIT_STEPS = ["PLANNED", "IN_PROGRESS", "COMPLETED", "CLOSED"]

const stepLabels: Record<string, string> = {
    PLANNED: "auditDetail.steps.planned",
    IN_PROGRESS: "auditDetail.steps.inProgress",
    COMPLETED: "auditDetail.steps.completed",
    CLOSED: "auditDetail.steps.closed",
}

const findingTypeConfig: Record<FindingType, { label: string; color: string }> = {
    OBSERVATION: { label: "auditDetail.findingTypes.observation", color: "bg-blue-500" },
    MINOR_NC: { label: "auditDetail.findingTypes.minorNc", color: "bg-yellow-500" },
    MAJOR_NC: { label: "auditDetail.findingTypes.majorNc", color: "bg-red-500" },
    OPPORTUNITY: { label: "auditDetail.findingTypes.opportunity", color: "bg-green-500" },
}

const findingStatusConfig: Record<FindingStatus, { label: string; color: string }> = {
    OPEN: { label: "auditDetail.findingStatuses.open", color: "bg-red-500" },
    IN_PROGRESS: { label: "auditDetail.findingStatuses.inProgress", color: "bg-yellow-500" },
    CLOSED: { label: "auditDetail.findingStatuses.closed", color: "bg-green-500" },
}

export default function AuditDetail() {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const queryClient = useQueryClient()

    const [findingDialogOpen, setFindingDialogOpen] = useState(false)
    const [selectedFinding, setSelectedFinding] = useState<AuditFinding | undefined>(undefined)
    const [findingToDelete, setFindingToDelete] = useState<number | null>(null)
    const [exportingPdf, setExportingPdf] = useState(false)

    const { data: audit, isLoading } = useQuery({
        queryKey: ["audit", id],
        queryFn: async () => {
            const res = await api.get<Audit>(`/audits/${id}`)
            return res.data
        },
        enabled: !!id
    })

    // Status update mutation
    const updateStatusMutation = useMutation({
        mutationFn: async (newStatus: string) => {
            const res = await api.put(`/audits/${id}`, { status: newStatus })
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["audit", id] })
            queryClient.invalidateQueries({ queryKey: ["audits"] })
            toast.success(t("auditDetail.toast.statusUpdated"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("auditDetail.toast.statusError"))
        }
    })

    // Finding mutations
    const createFindingMutation = useMutation({
        mutationFn: async (finding: any) => {
            const res = await api.post(`/audits/${id}/findings`, finding)
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["audit", id] })
            queryClient.invalidateQueries({ queryKey: ["audits"] })
            setFindingDialogOpen(false)
            toast.success(t("auditDetail.toast.findingCreated"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("auditDetail.toast.findingCreateError"))
        }
    })

    const updateFindingMutation = useMutation({
        mutationFn: async (finding: any) => {
            const res = await api.put(`/audits/findings/${selectedFinding?.id}`, finding)
            return res.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["audit", id] })
            queryClient.invalidateQueries({ queryKey: ["audits"] })
            setFindingDialogOpen(false)
            toast.success(t("auditDetail.toast.findingUpdated"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("auditDetail.toast.findingUpdateError"))
        }
    })

    const deleteFindingMutation = useMutation({
        mutationFn: async (findingId: number) => {
            await api.delete(`/audits/findings/${findingId}`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["audit", id] })
            queryClient.invalidateQueries({ queryKey: ["audits"] })
            setFindingToDelete(null)
            toast.success(t("auditDetail.toast.findingDeleted"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("auditDetail.toast.findingDeleteError"))
            setFindingToDelete(null)
        }
    })

    const handleSaveFinding = (values: any) => {
        if (selectedFinding) {
            updateFindingMutation.mutate(values)
        } else {
            createFindingMutation.mutate(values)
        }
    }

    const openCreateFinding = () => {
        setSelectedFinding(undefined)
        setFindingDialogOpen(true)
    }

    const openEditFinding = (finding: AuditFinding) => {
        setSelectedFinding(finding)
        setFindingDialogOpen(true)
    }

    const handleDeleteFinding = (findingId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        setFindingToDelete(findingId)
    }

    const confirmDeleteFinding = () => {
        if (findingToDelete !== null) {
            deleteFindingMutation.mutate(findingToDelete)
        }
    }

    const exportPdf = useCallback(async () => {
        setExportingPdf(true)
        try {
            const res = await api.get(`/reports/audits/${id}/pdf`, { responseType: "blob" })
            const blob = new Blob([res.data], { type: "application/pdf" })
            const url = URL.createObjectURL(blob)
            const link = document.createElement("a")
            link.href = url
            link.download = `audit-findings-${id}-${new Date().toISOString().slice(0, 10)}.pdf`
            link.click()
            URL.revokeObjectURL(url)
            toast.success(t("auditDetail.toast.pdfExported"))
        } catch {
            toast.error(t("auditDetail.toast.pdfExportError"))
        } finally {
            setExportingPdf(false)
        }
    }, [id, t])

    if (isLoading) return <div className="p-8">{t("auditDetail.loading")}</div>
    if (!audit) return <div className="p-8">{t("auditDetail.notFound")}</div>

    const currentStepIndex = AUDIT_STEPS.indexOf(audit.status)

    // Finding statistics
    const openFindings = audit.findings.filter(f => f.status === "OPEN").length
    const ncFindings = audit.findings.filter(f => f.finding_type === "MINOR_NC" || f.finding_type === "MAJOR_NC").length
    const majorNCs = audit.findings.filter(f => f.finding_type === "MAJOR_NC").length

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate("/audits")}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                    <h2 className="text-2xl font-bold tracking-tight">{audit.title}</h2>
                    <div className="flex items-center gap-2 mt-1">
                        <Badge className={`${audit.audit_type === "INTERNAL" ? "bg-indigo-500" : "bg-purple-500"} text-white border-0 text-[10px]`}>
                            {audit.audit_type}
                        </Badge>
                        {audit.lead_auditor && (
                            <span className="text-sm text-muted-foreground">{t("auditDetail.leadAuditor", { name: audit.lead_auditor })}</span>
                        )}
                    </div>
                </div>
                <Button variant="outline" className="flex items-center gap-2" onClick={exportPdf} disabled={exportingPdf}>
                    {exportingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                    {t("auditDetail.exportPdf")}
                </Button>
            </div>

            {/* Audit Workflow Tracker */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("auditDetail.progressTitle")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="relative flex items-center justify-between w-full">
                        <div className="absolute left-0 top-1/2 w-full h-1 bg-secondary -z-10" />
                        {AUDIT_STEPS.map((step, index) => {
                            const isCompleted = index <= currentStepIndex
                            const isCurrent = index === currentStepIndex
                            return (
                                <div key={step} className="flex flex-col items-center gap-2 bg-background px-2">
                                    <div
                                        className={`w-8 h-8 rounded-full flex items-center justify-center border-2 cursor-pointer
                                            ${isCompleted ? "bg-primary border-primary text-primary-foreground" : "bg-background border-muted-foreground text-muted-foreground"}
                                        `}
                                        onClick={() => updateStatusMutation.mutate(step)}
                                        role="button"
                                    >
                                        {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : <span>{index + 1}</span>}
                                    </div>
                                    <span className={`text-xs font-medium ${isCurrent ? "text-primary" : "text-muted-foreground"}`}>
                                        {t(stepLabels[step] || step)}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Audit Details + Stats */}
            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>{t("auditDetail.details")}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {audit.scope && (
                            <div>
                                <Label className="text-muted-foreground">{t("auditDetail.scope")}</Label>
                                <p className="mt-1 text-sm">{audit.scope}</p>
                            </div>
                        )}
                        {audit.objectives && (
                            <div>
                                <Label className="text-muted-foreground">{t("auditDetail.objectives")}</Label>
                                <p className="mt-1 text-sm">{audit.objectives}</p>
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label className="text-muted-foreground">{t("auditDetail.plannedStart")}</Label>
                                <p className="mt-1 text-sm">
                                    {audit.planned_start ? format(new Date(audit.planned_start), "dd/MM/yyyy") : "—"}
                                </p>
                            </div>
                            <div>
                                <Label className="text-muted-foreground">{t("auditDetail.plannedEnd")}</Label>
                                <p className="mt-1 text-sm">
                                    {audit.planned_end ? format(new Date(audit.planned_end), "dd/MM/yyyy") : "—"}
                                </p>
                            </div>
                            <div>
                                <Label className="text-muted-foreground">{t("auditDetail.actualStart")}</Label>
                                <p className="mt-1 text-sm">
                                    {audit.actual_start ? format(new Date(audit.actual_start), "dd/MM/yyyy") : "—"}
                                </p>
                            </div>
                            <div>
                                <Label className="text-muted-foreground">{t("auditDetail.actualEnd")}</Label>
                                <p className="mt-1 text-sm">
                                    {audit.actual_end ? format(new Date(audit.actual_end), "dd/MM/yyyy") : "—"}
                                </p>
                            </div>
                        </div>
                        {audit.conclusion && (
                            <div>
                                <Label className="text-muted-foreground">{t("auditDetail.conclusion")}</Label>
                                <div className="mt-1 text-sm bg-muted p-4 rounded-md">{audit.conclusion}</div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>{t("auditDetail.findingSummary")}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="text-center p-4 rounded-lg bg-muted/50">
                                <div className="text-3xl font-bold">{audit.findings.length}</div>
                                <div className="text-xs text-muted-foreground">{t("auditDetail.totalFindings")}</div>
                            </div>
                            <div className="text-center p-4 rounded-lg bg-red-50 dark:bg-red-950/20">
                                <div className="text-3xl font-bold text-red-600">{openFindings}</div>
                                <div className="text-xs text-muted-foreground">{t("auditDetail.openFindings")}</div>
                            </div>
                            <div className="text-center p-4 rounded-lg bg-orange-50 dark:bg-orange-950/20">
                                <div className="text-3xl font-bold text-orange-600">{ncFindings}</div>
                                <div className="text-xs text-muted-foreground">{t("auditDetail.ncFindings")}</div>
                            </div>
                            <div className="text-center p-4 rounded-lg bg-red-100 dark:bg-red-950/40">
                                <div className="text-3xl font-bold text-red-700">{majorNCs}</div>
                                <div className="text-xs text-muted-foreground">{t("auditDetail.majorNcFindings")}</div>
                            </div>
                        </div>
                        {/* Finding type breakdown */}
                        <div className="space-y-2">
                            <Label className="text-muted-foreground text-xs">{t("auditDetail.byType")}</Label>
                            {(["OBSERVATION", "MINOR_NC", "MAJOR_NC", "OPPORTUNITY"] as FindingType[]).map(type => {
                                const count = audit.findings.filter(f => f.finding_type === type).length
                                if (count === 0) return null
                                return (
                                    <div key={type} className="flex items-center justify-between">
                                        <Badge className={`${findingTypeConfig[type].color} text-white border-0 text-[10px]`}>
                                            {t(findingTypeConfig[type].label)}
                                        </Badge>
                                        <span className="text-sm font-medium">{count}</span>
                                    </div>
                                )
                            })}
                            {audit.findings.length === 0 && (
                                <p className="text-sm text-muted-foreground text-center py-2">{t("auditDetail.noFindingsYet")}</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Findings Table */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-muted-foreground" />
                        <CardTitle>{t("auditDetail.findings")}</CardTitle>
                        <Badge variant="secondary">{audit.findings.length}</Badge>
                    </div>
                    <Button size="sm" onClick={openCreateFinding}>
                        <Plus className="mr-2 h-4 w-4" />
                        {t("auditDetail.addFinding")}
                    </Button>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("auditDetail.table.title")}</TableHead>
                                <TableHead>{t("auditDetail.table.type")}</TableHead>
                                <TableHead>{t("auditDetail.table.control")}</TableHead>
                                <TableHead>{t("auditDetail.table.status")}</TableHead>
                                <TableHead>{t("auditDetail.table.dueDate")}</TableHead>
                                <TableHead className="text-right">{t("auditDetail.table.actions")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {audit.findings.map(finding => (
                                <TableRow
                                    key={finding.id}
                                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                                    onClick={() => openEditFinding(finding)}
                                >
                                    <TableCell>
                                        <div className="font-medium">{finding.title}</div>
                                        {finding.description && (
                                            <div className="text-xs text-muted-foreground truncate max-w-[250px]">{finding.description}</div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${findingTypeConfig[finding.finding_type]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {t(findingTypeConfig[finding.finding_type]?.label || finding.finding_type)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {finding.control_id ? (
                                            <Badge variant="outline" className="font-mono text-xs">{finding.control_id}</Badge>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${findingStatusConfig[finding.status]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {t(findingStatusConfig[finding.status]?.label || finding.status)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                            {finding.due_date ? (
                                                <>
                                                    <Calendar className="h-3 w-3" />
                                                    {format(new Date(finding.due_date), "dd/MM/yyyy")}
                                                </>
                                            ) : "—"}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); openEditFinding(finding) }}
                                                className="p-1 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <PenSquare className="h-3 w-3 text-muted-foreground opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                            <button
                                                onClick={(e) => handleDeleteFinding(finding.id, e)}
                                                className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {audit.findings.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                                        <ClipboardCheck className="h-8 w-8 mx-auto mb-2 opacity-40" />
                                        <p className="text-sm">{t("auditDetail.emptyFindings")}</p>
                                        <p className="text-xs mt-1">{t("auditDetail.emptyFindingsHint")}</p>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Finding Dialog */}
            {findingDialogOpen && (
                <FindingDialog
                    open={findingDialogOpen}
                    onOpenChange={setFindingDialogOpen}
                    auditId={audit.id}
                    finding={selectedFinding}
                    onSubmit={handleSaveFinding}
                    isLoading={createFindingMutation.isPending || updateFindingMutation.isPending}
                />
            )}

            {/* Delete Finding Confirmation */}
            {findingToDelete !== null && (
                <Dialog open={findingToDelete !== null} onOpenChange={(open: boolean) => !open && setFindingToDelete(null)}>
                    <DialogContent>
                        <DialogHeader>
                             <DialogTitle>{t("auditDetail.deleteFinding.title")}</DialogTitle>
                            <DialogDescription>
                                {t("auditDetail.deleteFinding.message")}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setFindingToDelete(null)}>
                                {t("common.actions.cancel")}
                            </Button>
                            <Button variant="destructive" onClick={confirmDeleteFinding} disabled={deleteFindingMutation.isPending}>
                                {deleteFindingMutation.isPending ? t("common.states.deleting") : t("common.actions.delete")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
