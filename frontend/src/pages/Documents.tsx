import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { api } from "@/lib/api"
import { Document } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FileText, CheckCircle2, Clock, Plus, ExternalLink, Search, Calendar, AlertCircle, PenSquare, Trash2, UserCheck } from "lucide-react"
import { format, isBefore, addDays } from "date-fns"
import { DocumentDialog } from "@/components/documents/DocumentDialog"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

export default function Documents() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [search, setSearch] = useState("")
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedDocument, setSelectedDocument] = useState<Document | undefined>(undefined)
    const [documentToDelete, setDocumentToDelete] = useState<number | null>(null)

    const { data: documents, isLoading } = useQuery({
        queryKey: ["documents"],
        queryFn: async () => {
            const res = await api.get<Document[]>("/documents")
            return res.data
        }
    })

    const createMutation = useMutation({
        mutationFn: async (newDoc: any) => {
            const res = await api.post<Document>("/documents", newDoc)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["documents"] })
            setDialogOpen(false)
            toast.success(t('documents.toasts.createSuccess'))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t('documents.toasts.createError'))
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: any }) => {
            const res = await api.put<Document>(`/documents/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["documents"] })
            setDialogOpen(false)
            toast.success(t('documents.toasts.updateSuccess'))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t('documents.toasts.updateError'))
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (docId: number) => {
            await api.delete(`/documents/${docId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["documents"] })
            setDocumentToDelete(null)
            toast.success(t('documents.toasts.deleteSuccess'))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t('documents.toasts.deleteError'))
            setDocumentToDelete(null)
        }
    })

    const handleSave = (values: any) => {
        if (selectedDocument) {
            updateMutation.mutate({ id: selectedDocument!.id, data: values })
        } else {
            createMutation.mutate(values)
        }
    }

    const handleDelete = (docId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setDocumentToDelete(docId)
    }

    const confirmDelete = () => {
        if (documentToDelete !== null) {
            deleteMutation.mutate(documentToDelete)
        }
    }

    const cancelDelete = () => {
        setDocumentToDelete(null)
    }

    const openCreateDialog = () => {
        setSelectedDocument(undefined)
        setDialogOpen(true)
    }

    const openEditDialog = (doc: Document) => {
        setSelectedDocument(doc)
        setDialogOpen(true)
    }

    const filteredDocuments = documents?.filter(doc =>
        doc.title.toLowerCase().includes(search.toLowerCase()) ||
        doc.code.toLowerCase().includes(search.toLowerCase()) ||
        doc.type.toLowerCase().includes(search.toLowerCase())
    )

    const approvedCount = documents?.filter(d => d.status === 'APPROVED' || d.status === 'PUBLISHED').length || 0

    const fifteenDaysFromNow = addDays(new Date(), 15)
    const upcomingReviews = documents?.filter(d =>
        d.next_review_date && isBefore(new Date(d.next_review_date), fifteenDaysFromNow)
    ).length || 0

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'APPROVED':
            case 'PUBLISHED':
                return <Badge className="bg-green-500 hover:bg-green-600">{t('documents.statusLabels.approved')}</Badge>
            case 'REVIEW':
                return <Badge className="bg-yellow-500 hover:bg-yellow-500 text-black">{t('documents.statusLabels.review')}</Badge>
            case 'DRAFT':
                return <Badge variant="secondary">{t('documents.statusLabels.draft')}</Badge>
            case 'ARCHIVED':
                return <Badge variant="outline">{t('documents.statusLabels.archived')}</Badge>
            default:
                return <Badge variant="outline">{status}</Badge>
        }
    }

    if (isLoading) return <div className="p-8">{t('documents.loading')}</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">{t('documents.title')}</h2>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t('documents.addDocument')}
                </Button>
            </div>

            <PageHelp content={getPageHelp().documents} pageKey="documents" />

            {/* Document Stats */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('documents.stats.approved')}</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{approvedCount}</div>
                        <p className="text-xs text-muted-foreground">{t('documents.stats.approvedDesc')}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('documents.stats.upcomingReviews')}</CardTitle>
                        <Clock className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{upcomingReviews}</div>
                        <p className="text-xs text-muted-foreground">{t('documents.stats.upcomingReviewsDesc')}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('documents.stats.total')}</CardTitle>
                        <FileText className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{documents?.length || 0}</div>
                        <p className="text-xs text-muted-foreground">{t('documents.stats.totalDesc')}</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <CardTitle>{t('documents.inventoryTitle')}</CardTitle>
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t('documents.searchPlaceholder')}
                                className="pl-8"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[100px]">{t('documents.table.code')}</TableHead>
                                <TableHead>{t('documents.table.title')}</TableHead>
                                <TableHead>{t('documents.table.status')}</TableHead>
                                <TableHead>{t('documents.table.reviewer')}</TableHead>
                                <TableHead>{t('documents.table.version')}</TableHead>
                                <TableHead>{t('documents.table.nextReview')}</TableHead>
                                <TableHead className="text-right">{t('documents.table.actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredDocuments?.map((doc) => (
                                <TableRow key={doc.id} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => openEditDialog(doc)}>
                                    <TableCell className="font-mono text-xs font-bold">{doc.code}</TableCell>
                                    <TableCell>
                                        <div className="font-medium">{doc.title}</div>
                                        <div className="text-xs text-muted-foreground">{doc.type}</div>
                                    </TableCell>
                                    <TableCell>{getStatusBadge(doc.status)}</TableCell>
                                    <TableCell>
                                        {doc.reviewed_by ? (
                                            <div className="flex items-center gap-1 text-xs text-green-600">
                                                <UserCheck className="h-3 w-3" />
                                                <span>{doc.reviewed_by}</span>
                                            </div>
                                        ) : doc.reviewer_email ? (
                                            <span className="text-xs text-muted-foreground">{doc.reviewer_email}</span>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">v{doc.version}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Calendar className="h-3 w-3" />
                                            {doc.next_review_date ? format(new Date(doc.next_review_date), "dd/MM/yyyy") : "N/A"}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            {doc.google_drive_url && (
                                                <Button variant="ghost" size="sm" asChild onClick={(e: React.MouseEvent) => e.stopPropagation()}>
                                                    <a href={doc.google_drive_url} target="_blank" rel="noopener noreferrer">
                                                        <ExternalLink className="h-4 w-4" />
                                                    </a>
                                                </Button>
                                            )}
                                            <PenSquare className="h-3 w-3 text-muted-foreground opacity-50" />
                                            <button
                                                onClick={(e) => handleDelete(doc.id, e)}
                                                className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(filteredDocuments?.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                                        {t('documents.noResults')}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {dialogOpen && (
                <DocumentDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    document={selectedDocument}
                    onSubmit={handleSave}
                    isLoading={createMutation.isPending || updateMutation.isPending}
                />
            )}

            {documentToDelete !== null && (
                <Dialog open={documentToDelete !== null} onOpenChange={(open: boolean) => !open && cancelDelete()}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t('documents.deleteDialog.title')}</DialogTitle>
                            <DialogDescription>
                                {t('documents.deleteDialog.message')}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={cancelDelete}>
                                {t('common.actions.cancel')}
                            </Button>
                            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? t('common.states.deleting') : t('common.actions.delete')}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
