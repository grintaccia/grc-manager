import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { ManagementReview, ReviewStatus } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, BookOpen, Calendar, Trash2, CheckCircle2, FileEdit } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

const statusConfig: Record<ReviewStatus, { label: string; color: string }> = {
    DRAFT: { label: "managementReviews.statusLabels.draft", color: "bg-yellow-500" },
    COMPLETED: { label: "managementReviews.statusLabels.completed", color: "bg-green-500" },
}

export default function ManagementReviews() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [createDialogOpen, setCreateDialogOpen] = useState(false)
    const [newTitle, setNewTitle] = useState("")
    const [newDate, setNewDate] = useState("")
    const [reviewToDelete, setReviewToDelete] = useState<number | null>(null)

    const { data: reviews, isLoading } = useQuery({
        queryKey: ["management-reviews"],
        queryFn: async () => {
            const res = await api.get<ManagementReview[]>("/management-reviews")
            return res.data
        }
    })

    const createMutation = useMutation({
        mutationFn: async (payload: { title: string; review_date?: string }) => {
            const res = await api.post("/management-reviews", payload)
            return res.data
        },
        onSuccess: async (data) => {
            await queryClient.invalidateQueries({ queryKey: ["management-reviews"] })
            setCreateDialogOpen(false)
            setNewTitle("")
            setNewDate("")
            toast.success(t("managementReviews.toast.created"))
            navigate(`/management-reviews/${data.id}`)
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("managementReviews.toast.createError"))
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (reviewId: number) => {
            await api.delete(`/management-reviews/${reviewId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["management-reviews"] })
            setReviewToDelete(null)
            toast.success(t("managementReviews.toast.deleted"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("managementReviews.toast.deleteError"))
            setReviewToDelete(null)
        }
    })

    const handleCreate = () => {
        if (!newTitle.trim()) return
        const payload: { title: string; review_date?: string } = { title: newTitle.trim() }
        if (newDate) payload.review_date = new Date(newDate).toISOString()
        createMutation.mutate(payload)
    }

    const handleDelete = (reviewId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setReviewToDelete(reviewId)
    }

    const confirmDelete = () => {
        if (reviewToDelete !== null) {
            deleteMutation.mutate(reviewToDelete)
        }
    }

    // KPI stats
    const totalReviews = reviews?.length || 0
    const draftCount = reviews?.filter(r => r.status === "DRAFT").length || 0
    const completedCount = reviews?.filter(r => r.status === "COMPLETED").length || 0

    if (isLoading) return <div className="p-8">{t("managementReviews.loading")}</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">{t("managementReviews.title")}</h2>
                <Button onClick={() => setCreateDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t("managementReviews.newReview")}
                </Button>
            </div>

            <PageHelp content={getPageHelp()['management-reviews']} pageKey="management-reviews" />

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("managementReviews.kpi.totalReviews")}</CardTitle>
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalReviews}</div>
                        <p className="text-xs text-muted-foreground">{t("managementReviews.kpi.totalReviewsDescription")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("managementReviews.kpi.inDraft")}</CardTitle>
                        <FileEdit className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-yellow-600">{draftCount}</div>
                        <p className="text-xs text-muted-foreground">{t("managementReviews.kpi.inDraftDescription")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("managementReviews.kpi.completed")}</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{completedCount}</div>
                        <p className="text-xs text-muted-foreground">{t("managementReviews.kpi.completedDescription")}</p>
                    </CardContent>
                </Card>
            </div>

            {/* Reviews Table */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("managementReviews.table.title")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("managementReviews.table.titleCol")}</TableHead>
                                <TableHead>{t("managementReviews.table.reviewDate")}</TableHead>
                                <TableHead>{t("managementReviews.table.status")}</TableHead>
                                <TableHead>{t("managementReviews.table.readinessScore")}</TableHead>
                                <TableHead>{t("managementReviews.table.nextReview")}</TableHead>
                                <TableHead className="text-right">{t("managementReviews.table.actions")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reviews?.map(review => (
                                <TableRow
                                    key={review.id}
                                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                                    onClick={() => navigate(`/management-reviews/${review.id}`)}
                                >
                                    <TableCell>
                                        <div className="font-medium">{review.title}</div>
                                        {review.attendees && (
                                            <div className="text-xs text-muted-foreground truncate max-w-[250px]">
                                                {review.attendees}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                            {review.review_date ? (
                                                <>
                                                    <Calendar className="h-3 w-3" />
                                                    {format(new Date(review.review_date), "dd/MM/yyyy")}
                                                </>
                                            ) : "—"}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${statusConfig[review.status]?.color || "bg-gray-500"} text-white border-0 text-[10px]`}>
                                            {t(statusConfig[review.status]?.label) || review.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {review.input_snapshot ? (
                                            <span className="font-mono text-sm font-medium">
                                                {review.input_snapshot.audit_readiness_score}%
                                            </span>
                                        ) : "—"}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                            {review.next_review_date ? (
                                                <>
                                                    <Calendar className="h-3 w-3" />
                                                    {format(new Date(review.next_review_date), "dd/MM/yyyy")}
                                                </>
                                            ) : "—"}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <button
                                            onClick={(e) => handleDelete(review.id, e)}
                                            className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                            type="button"
                                        >
                                            <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                        </button>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(!reviews || reviews.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                                        <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-40" />
                                        <p className="text-sm">{t("managementReviews.table.empty")}</p>
                                        <p className="text-xs mt-1">{t("managementReviews.table.emptyDescription")}</p>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Create Dialog */}
            {createDialogOpen && (
                <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t("managementReviews.createDialog.title")}</DialogTitle>
                            <DialogDescription>
                                {t("managementReviews.createDialog.description")}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="title">{t("managementReviews.createDialog.titleLabel")}</Label>
                                <Input
                                    id="title"
                                    placeholder={t("managementReviews.createDialog.titlePlaceholder")}
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="review_date">{t("managementReviews.createDialog.dateLabel")}</Label>
                                <Input
                                    id="review_date"
                                    type="date"
                                    value={newDate}
                                    onChange={(e) => setNewDate(e.target.value)}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                                {t("managementReviews.createDialog.cancel")}
                            </Button>
                            <Button onClick={handleCreate} disabled={!newTitle.trim() || createMutation.isPending}>
                                {createMutation.isPending ? t("managementReviews.createDialog.creating") : t("managementReviews.createDialog.create")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}

            {/* Delete Confirmation */}
            {reviewToDelete !== null && (
                <Dialog open={reviewToDelete !== null} onOpenChange={(open: boolean) => !open && setReviewToDelete(null)}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t("managementReviews.deleteDialog.title")}</DialogTitle>
                            <DialogDescription>
                                {t("managementReviews.deleteDialog.description")}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setReviewToDelete(null)}>
                                {t("managementReviews.deleteDialog.cancel")}
                            </Button>
                            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? t("managementReviews.deleteDialog.deleting") : t("managementReviews.deleteDialog.confirm")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
