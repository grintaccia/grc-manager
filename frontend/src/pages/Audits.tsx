import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { api } from "@/lib/api"
import { AuditSummary, AuditStatus } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ClipboardCheck, Plus, Calendar, AlertTriangle, Search as SearchIcon, Trash2, Eye } from "lucide-react"
import { format } from "date-fns"
import { AuditDialog } from "@/components/audits/AuditDialog"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

const ALL_STATUSES: AuditStatus[] = ["PLANNED", "IN_PROGRESS", "COMPLETED", "CLOSED"]

const statusConfig: Record<AuditStatus, { label: string; color: string }> = {
    PLANNED: { label: "audits.statusLabels.planned", color: "bg-blue-500" },
    IN_PROGRESS: { label: "audits.statusLabels.inProgress", color: "bg-yellow-500" },
    COMPLETED: { label: "audits.statusLabels.completed", color: "bg-green-500" },
    CLOSED: { label: "audits.statusLabels.closed", color: "bg-gray-500" },
}

const typeConfig: Record<string, { label: string; color: string }> = {
    INTERNAL: { label: "audits.typeLabels.internal", color: "bg-indigo-500" },
    EXTERNAL: { label: "audits.typeLabels.external", color: "bg-purple-500" },
}

export default function Audits() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [statusFilter, setStatusFilter] = useState<AuditStatus | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedAudit, setSelectedAudit] = useState<AuditSummary | undefined>(undefined)
    const [auditToDelete, setAuditToDelete] = useState<number | null>(null)

    const { data: allAudits, isLoading } = useQuery({
        queryKey: ["audits"],
        queryFn: async () => {
            const res = await api.get<AuditSummary[]>("/audits")
            return res.data
        }
    })

    // Client-side filtering for table display
    const audits = statusFilter
        ? allAudits?.filter(a => a.status === statusFilter)
        : allAudits

    const createMutation = useMutation({
        mutationFn: async (newAudit: any) => {
            const res = await api.post("/audits", newAudit)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["audits"] })
            setDialogOpen(false)
            toast.success(t("audits.toast.created"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("audits.toast.createError"))
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: any }) => {
            const res = await api.put(`/audits/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["audits"] })
            setDialogOpen(false)
            toast.success(t("audits.toast.updated"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("audits.toast.updateError"))
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (auditId: number) => {
            await api.delete(`/audits/${auditId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["audits"] })
            setAuditToDelete(null)
            toast.success(t("audits.toast.deleted"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("audits.toast.deleteError"))
            setAuditToDelete(null)
        }
    })

    const handleSave = (values: any) => {
        if (selectedAudit) {
            updateMutation.mutate({ id: selectedAudit!.id, data: values })
        } else {
            createMutation.mutate(values)
        }
    }

    const handleDelete = (auditId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setAuditToDelete(auditId)
    }

    const confirmDelete = () => {
        if (auditToDelete !== null) {
            deleteMutation.mutate(auditToDelete)
        }
    }

    const cancelDelete = () => {
        setAuditToDelete(null)
    }

    const openCreateDialog = () => {
        setSelectedAudit(undefined)
        setDialogOpen(true)
    }

    const openEditDialog = (audit: AuditSummary, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setSelectedAudit(audit)
        setDialogOpen(true)
    }

    // KPI stats (computed from ALL data, not filtered)
    const totalAudits = allAudits?.length || 0
    const plannedCount = allAudits?.filter(a => a.status === "PLANNED").length || 0
    const inProgressCount = allAudits?.filter(a => a.status === "IN_PROGRESS").length || 0
    const totalFindings = allAudits?.reduce((sum, a) => sum + a.finding_count, 0) || 0

    if (isLoading) return <div className="p-8">{t("audits.loading")}</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">{t("audits.title")}</h2>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t("audits.planAudit")}
                </Button>
            </div>

            <PageHelp content={getPageHelp().audits} pageKey="audits" />

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("audits.kpi.total")}</CardTitle>
                        <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalAudits}</div>
                        <p className="text-xs text-muted-foreground">{t("audits.kpi.totalDesc")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("audits.kpi.planned")}</CardTitle>
                        <Calendar className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{plannedCount}</div>
                        <p className="text-xs text-muted-foreground">{t("audits.kpi.plannedDesc")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("audits.kpi.inProgress")}</CardTitle>
                        <SearchIcon className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{inProgressCount}</div>
                        <p className="text-xs text-muted-foreground">{t("audits.kpi.inProgressDesc")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("audits.kpi.findings")}</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalFindings}</div>
                        <p className="text-xs text-muted-foreground">{t("audits.kpi.findingsDesc")}</p>
                    </CardContent>
                </Card>
            </div>

            {/* Status filter badges */}
            <div className="flex gap-2 flex-wrap">
                <Badge
                    variant={statusFilter === null ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setStatusFilter(null)}
                >
                    {t("audits.filterAll")}
                </Badge>
                {ALL_STATUSES.map(status => (
                    <Badge
                        key={status}
                        variant={statusFilter === status ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setStatusFilter(statusFilter === status ? null : status)}
                    >
                        {t(statusConfig[status].label)}
                    </Badge>
                ))}
            </div>

            {/* Audit Table */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("audits.registry")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("audits.table.title")}</TableHead>
                                <TableHead>{t("audits.table.type")}</TableHead>
                                <TableHead>{t("audits.table.status")}</TableHead>
                                <TableHead>{t("audits.table.leadAuditor")}</TableHead>
                                <TableHead>{t("audits.table.plannedPeriod")}</TableHead>
                                <TableHead>{t("audits.table.findings")}</TableHead>
                                <TableHead className="text-right">{t("audits.table.actions")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {audits?.map(audit => (
                                <TableRow
                                    key={audit.id}
                                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                                    onClick={() => navigate(`/audits/${audit.id}`)}
                                >
                                    <TableCell>
                                        <div className="font-medium">{audit.title}</div>
                                        {audit.scope && (
                                            <div className="text-xs text-muted-foreground truncate max-w-[200px]">{audit.scope}</div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${typeConfig[audit.audit_type]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {t(typeConfig[audit.audit_type]?.label || audit.audit_type)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${statusConfig[audit.status]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {t(statusConfig[audit.status]?.label || audit.status)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">
                                        {audit.lead_auditor || "—"}
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-xs text-muted-foreground">
                                            {audit.planned_start
                                                ? format(new Date(audit.planned_start), "dd/MM/yyyy")
                                                : "—"}
                                            {" — "}
                                            {audit.planned_end
                                                ? format(new Date(audit.planned_end), "dd/MM/yyyy")
                                                : "—"}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="secondary">{audit.finding_count}</Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={(e) => { e.stopPropagation(); navigate(`/audits/${audit.id}`) }}
                                            >
                                                <Eye className="h-3 w-3" />
                                            </Button>
                                            <button
                                                onClick={(e) => openEditDialog(audit, e)}
                                                className="p-1 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <ClipboardCheck className="h-3 w-3 text-muted-foreground opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                            <button
                                                onClick={(e) => handleDelete(audit.id, e)}
                                                className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(!audits || audits.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                                        {t("audits.noResults")}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {dialogOpen && (
                <AuditDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    audit={selectedAudit}
                    onSubmit={handleSave}
                    isLoading={createMutation.isPending || updateMutation.isPending}
                />
            )}

            {auditToDelete !== null && (
                <Dialog open={auditToDelete !== null} onOpenChange={(open: boolean) => !open && cancelDelete()}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t("audits.deleteDialog.title")}</DialogTitle>
                            <DialogDescription>
                                {t("audits.deleteDialog.message")}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={cancelDelete}>
                                {t("common.actions.cancel")}
                            </Button>
                            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? t("common.states.deleting") : t("common.actions.delete")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
