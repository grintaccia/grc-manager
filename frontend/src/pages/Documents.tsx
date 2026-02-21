import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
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
import { pageHelp } from "@/data/helpContent"

export default function Documents() {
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
            toast.success("Document created successfully")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Failed to create document")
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
            toast.success("Document updated successfully")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Failed to update document")
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (docId: number) => {
            await api.delete(`/documents/${docId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["documents"] })
            setDocumentToDelete(null)
            toast.success("Document deleted successfully")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Failed to delete document")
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
                return <Badge className="bg-green-500 hover:bg-green-600">Approved</Badge>
            case 'REVIEW':
                return <Badge className="bg-yellow-500 hover:bg-yellow-500 text-black">In Review</Badge>
            case 'DRAFT':
                return <Badge variant="secondary">Draft</Badge>
            case 'ARCHIVED':
                return <Badge variant="outline">Archived</Badge>
            default:
                return <Badge variant="outline">{status}</Badge>
        }
    }

    if (isLoading) return <div className="p-8">Loading policies...</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">Policy & Procedure Library</h2>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Document
                </Button>
            </div>

            <PageHelp content={pageHelp.documents} pageKey="documents" />

            {/* Document Stats */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Approved Policies</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{approvedCount}</div>
                        <p className="text-xs text-muted-foreground">Compliance baseline ready</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Upcoming Reviews</CardTitle>
                        <Clock className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{upcomingReviews}</div>
                        <p className="text-xs text-muted-foreground">Reviews due in 15 days</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Documents</CardTitle>
                        <FileText className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{documents?.length || 0}</div>
                        <p className="text-xs text-muted-foreground">Policies, Procedures, Standards</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <CardTitle>Document Inventory</CardTitle>
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search policies..."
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
                                <TableHead className="w-[100px]">Code</TableHead>
                                <TableHead>Title</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Reviewer</TableHead>
                                <TableHead>Version</TableHead>
                                <TableHead>Next Review</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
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
                                            {doc.next_review_date ? format(new Date(doc.next_review_date), "MMM d, yyyy") : "N/A"}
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
                                        No documents found.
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
                            <DialogTitle>Delete Document</DialogTitle>
                            <DialogDescription>
                                Are you sure you want to delete this document? This action cannot be undone.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={cancelDelete}>
                                Cancel
                            </Button>
                            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? "Deleting..." : "Delete"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
