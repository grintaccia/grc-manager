import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from 'react-i18next'
import { api } from "@/lib/api"
import { NonConformity, NCStatus, NCSeverity } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Plus, AlertOctagon, Calendar, Trash2, PenSquare, CheckCircle2, Clock } from "lucide-react"
import { format } from "date-fns"
import { NCDialog } from "@/components/non-conformities/NCDialog"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"
import { HelpTooltip } from "@/components/help/HelpTooltip"
import { getTooltips } from "@/data/helpContent"

const ALL_STATUSES: NCStatus[] = ["OPEN", "INVESTIGATION", "ACTION_PLANNED", "ACTION_IMPLEMENTED", "VERIFIED", "CLOSED"]

const statusConfig: Record<NCStatus, { label: string; color: string }> = {
    OPEN: { label: "nc.statusLabels.open", color: "bg-red-500" },
    INVESTIGATION: { label: "nc.statusLabels.investigation", color: "bg-orange-500" },
    ACTION_PLANNED: { label: "nc.statusLabels.actionPlanned", color: "bg-yellow-500" },
    ACTION_IMPLEMENTED: { label: "nc.statusLabels.actionImplemented", color: "bg-blue-500" },
    VERIFIED: { label: "nc.statusLabels.verified", color: "bg-green-500" },
    CLOSED: { label: "nc.statusLabels.closed", color: "bg-gray-500" },
}

const severityConfig: Record<NCSeverity, { label: string; color: string }> = {
    MINOR: { label: "nc.severityLabels.minor", color: "bg-yellow-500" },
    MAJOR: { label: "nc.severityLabels.major", color: "bg-red-500" },
}

export default function NonConformities() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [statusFilter, setStatusFilter] = useState<NCStatus | null>(null)
    const [severityFilter, setSeverityFilter] = useState<NCSeverity | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedNC, setSelectedNC] = useState<NonConformity | undefined>(undefined)
    const [ncToDelete, setNcToDelete] = useState<number | null>(null)

    const { data: allNCs, isLoading } = useQuery({
        queryKey: ["non-conformities"],
        queryFn: async () => {
            const res = await api.get<NonConformity[]>("/non-conformities")
            return res.data
        }
    })

    // Client-side filtering for table display
    const ncs = allNCs?.filter(nc => {
        if (statusFilter && nc.status !== statusFilter) return false
        if (severityFilter && nc.severity !== severityFilter) return false
        return true
    })

    const createMutation = useMutation({
        mutationFn: async (newNC: any) => {
            const res = await api.post("/non-conformities", newNC)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["non-conformities"] })
            setDialogOpen(false)
            toast.success(t("nc.toast.created"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("nc.toast.createError"))
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: any }) => {
            const res = await api.put(`/non-conformities/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["non-conformities"] })
            setDialogOpen(false)
            toast.success(t("nc.toast.updated"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("nc.toast.updateError"))
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (ncId: number) => {
            await api.delete(`/non-conformities/${ncId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["non-conformities"] })
            setNcToDelete(null)
            toast.success(t("nc.toast.deleted"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("nc.toast.deleteError"))
            setNcToDelete(null)
        }
    })

    const handleSave = (values: any) => {
        if (selectedNC) {
            updateMutation.mutate({ id: selectedNC!.id, data: values })
        } else {
            createMutation.mutate(values)
        }
    }

    const handleDelete = (ncId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setNcToDelete(ncId)
    }

    const confirmDelete = () => {
        if (ncToDelete !== null) {
            deleteMutation.mutate(ncToDelete)
        }
    }

    const openCreateDialog = () => {
        setSelectedNC(undefined)
        setDialogOpen(true)
    }

    const openEditDialog = (nc: NonConformity) => {
        setSelectedNC(nc)
        setDialogOpen(true)
    }

    // KPI stats (computed from ALL data, not filtered)
    const totalNCs = allNCs?.length || 0
    const openCount = allNCs?.filter(nc => nc.status !== "CLOSED" && nc.status !== "VERIFIED").length || 0
    const majorCount = allNCs?.filter(nc => nc.severity === "MAJOR").length || 0
    const closedCount = allNCs?.filter(nc => nc.status === "CLOSED").length || 0

    if (isLoading) return <div className="p-8">{t("nc.loading")}</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">{t("nc.title")}</h2>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t("nc.newButton")}
                </Button>
            </div>

            <PageHelp content={getPageHelp()['non-conformities']} pageKey="non-conformities" />

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("nc.kpi.totalTitle")}</CardTitle>
                        <AlertOctagon className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalNCs}</div>
                        <p className="text-xs text-muted-foreground">{t("nc.kpi.totalDesc")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("nc.kpi.openTitle")}</CardTitle>
                        <Clock className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{openCount}</div>
                        <p className="text-xs text-muted-foreground">{t("nc.kpi.openDesc")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("nc.kpi.majorTitle")}</CardTitle>
                        <AlertOctagon className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{majorCount}</div>
                        <p className="text-xs text-muted-foreground">{t("nc.kpi.majorDesc")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("nc.kpi.closedTitle")}</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{closedCount}</div>
                        <p className="text-xs text-muted-foreground">{t("nc.kpi.closedDesc")}</p>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4">
                <div className="flex gap-2 items-center">
                    <span className="text-sm text-muted-foreground">{t("nc.filters.status")}:</span>
                    <Badge
                        variant={statusFilter === null ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setStatusFilter(null)}
                    >
                        {t("nc.filters.all")}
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
                <div className="flex gap-2 items-center">
                    <span className="text-sm text-muted-foreground">{t("nc.filters.severity")}:</span>
                    <Badge
                        variant={severityFilter === null ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSeverityFilter(null)}
                    >
                        {t("nc.filters.all")}
                    </Badge>
                    {(["MINOR", "MAJOR"] as NCSeverity[]).map(sev => (
                        <Badge
                            key={sev}
                            variant={severityFilter === sev ? "default" : "outline"}
                            className="cursor-pointer"
                            onClick={() => setSeverityFilter(severityFilter === sev ? null : sev)}
                        >
                            {t(severityConfig[sev].label)}
                        </Badge>
                    ))}
                </div>
            </div>

            {/* NC Table */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("nc.tableTitle")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[80px]">{t("nc.table.ncNumber")}</TableHead>
                                <TableHead>{t("nc.table.title")}</TableHead>
                                <TableHead>
                                    <span className="inline-flex items-center gap-1">{t("nc.table.severity")} <HelpTooltip text={getTooltips()['nc.severity'].text} /></span>
                                </TableHead>
                                <TableHead>
                                    <span className="inline-flex items-center gap-1">{t("nc.table.status")} <HelpTooltip text={getTooltips()['nc.workflow'].text} /></span>
                                </TableHead>
                                <TableHead>{t("nc.table.responsible")}</TableHead>
                                <TableHead>{t("nc.table.dueDate")}</TableHead>
                                <TableHead className="text-right">{t("nc.table.actions")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {ncs?.map(nc => (
                                <TableRow
                                    key={nc.id}
                                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                                    onClick={() => openEditDialog(nc)}
                                >
                                    <TableCell className="font-mono text-xs font-bold">{nc.nc_number}</TableCell>
                                    <TableCell>
                                        <div className="font-medium">{nc.title}</div>
                                        {nc.description && (
                                            <div className="text-xs text-muted-foreground truncate max-w-[250px]">{nc.description}</div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${severityConfig[nc.severity]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {t(severityConfig[nc.severity]?.label || nc.severity)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${statusConfig[nc.status]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {t(statusConfig[nc.status]?.label || nc.status)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">
                                        {nc.responsible || "—"}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                            {nc.due_date ? (
                                                <>
                                                    <Calendar className="h-3 w-3" />
                                                    {format(new Date(nc.due_date), "dd/MM/yyyy")}
                                                </>
                                            ) : "—"}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); openEditDialog(nc) }}
                                                className="p-1 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <PenSquare className="h-3 w-3 text-muted-foreground opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                            <button
                                                onClick={(e) => handleDelete(nc.id, e)}
                                                className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(!ncs || ncs.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                                        {t("nc.emptyState")}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {dialogOpen && (
                <NCDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    nc={selectedNC}
                    onSubmit={handleSave}
                    isLoading={createMutation.isPending || updateMutation.isPending}
                />
            )}

            {ncToDelete !== null && (
                <Dialog open={ncToDelete !== null} onOpenChange={(open: boolean) => !open && setNcToDelete(null)}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t("nc.deleteDialog.title")}</DialogTitle>
                            <DialogDescription>
                                {t("nc.deleteDialog.description")}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setNcToDelete(null)}>
                                {t("nc.deleteDialog.cancel")}
                            </Button>
                            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? t("nc.deleteDialog.deleting") : t("nc.deleteDialog.confirm")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
