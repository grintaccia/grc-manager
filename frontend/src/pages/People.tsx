import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Person, TrainingStats } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ShieldAlert, GraduationCap, Mail, Plus, PenSquare, Trash2 } from "lucide-react"
import { PersonDialog } from "@/components/people/PersonDialog"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

export default function People() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [search, setSearch] = useState("")
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedPerson, setSelectedPerson] = useState<Person | undefined>(undefined)
    const [personToDelete, setPersonToDelete] = useState<number | null>(null)

    const { data: people, isLoading: isLoadingPeople } = useQuery({
        queryKey: ["people"],
        queryFn: async () => {
            const res = await api.get<Person[]>("/people")
            return res.data
        }
    })

    const { data: stats } = useQuery({
        queryKey: ["training-stats"],
        queryFn: async () => {
            const res = await api.get<TrainingStats>("/people/stats")
            return res.data
        }
    })

    const createMutation = useMutation({
        mutationFn: async (newPerson: any) => {
            const res = await api.post<Person>("/people", newPerson)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["people"] })
            await queryClient.invalidateQueries({ queryKey: ["training-stats"] })
            setDialogOpen(false)
            toast.success(t("people.toast.created"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("people.toast.createError"))
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: any }) => {
            const res = await api.put<Person>(`/people/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["people"] })
            await queryClient.invalidateQueries({ queryKey: ["training-stats"] })
            setDialogOpen(false)
            toast.success(t("people.toast.updated"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("people.toast.updateError"))
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (personId: number) => {
            await api.delete(`/people/${personId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["people"] })
            await queryClient.invalidateQueries({ queryKey: ["training-stats"] })
            setPersonToDelete(null)
            toast.success(t("people.toast.deleted"))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t("people.toast.deleteError"))
            setPersonToDelete(null)
        }
    })

    const handleSave = (values: any) => {
        if (selectedPerson) {
            updateMutation.mutate({ id: selectedPerson!.id, data: values })
        } else {
            createMutation.mutate(values)
        }
    }

    const openCreateDialog = () => {
        setSelectedPerson(undefined)
        setDialogOpen(true)
    }

    const openEditDialog = (person: Person) => {
        setSelectedPerson(person)
        setDialogOpen(true)
    }

    const handleDelete = (personId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setPersonToDelete(personId)
    }

    const confirmDelete = () => {
        if (personToDelete !== null) {
            deleteMutation.mutate(personToDelete)
        }
    }

    const cancelDelete = () => {
        setPersonToDelete(null)
    }

    const filteredPeople = people?.filter(p =>
        p.full_name.toLowerCase().includes(search.toLowerCase()) ||
        p.email.toLowerCase().includes(search.toLowerCase()) ||
        p.department?.toLowerCase().includes(search.toLowerCase())
    )

    if (isLoadingPeople) return <div className="p-8">{t("people.loading")}</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">{t("people.title")}</h2>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t("people.addPerson")}
                </Button>
            </div>

            <PageHelp content={getPageHelp().people} pageKey="people" />

            {/* Training Stats */}
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("people.stats.staff")}</CardTitle>
                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.total_people || 0}</div>
                        <p className="text-xs text-muted-foreground">{t("people.stats.activeStaff")}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t("people.stats.securityAwareness")}</CardTitle>
                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.security_awareness_completion?.toFixed(1) || "0.0"}%</div>
                        <p className="text-xs text-muted-foreground">{t("people.stats.trainingCompletion")}</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <CardTitle>{t("people.registry")}</CardTitle>
                        <div className="w-full md:w-72">
                            <Input
                                placeholder={t("people.searchPlaceholder")}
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
                                <TableHead>{t("people.table.nameEmail")}</TableHead>
                                <TableHead>{t("people.table.department")}</TableHead>
                                <TableHead>{t("people.table.role")}</TableHead>
                                <TableHead>{t("people.table.privileged")}</TableHead>
                                <TableHead>{t("people.table.status")}</TableHead>
                                <TableHead className="w-[70px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredPeople?.map((person) => (
                                <TableRow key={person.id} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => openEditDialog(person)}>
                                    <TableCell>
                                        <div className="font-medium">{person.full_name}</div>
                                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                                            <Mail className="h-3 w-3" /> {person.email}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm">{person.department || "-"}</TableCell>
                                    <TableCell className="text-sm">{person.job_title || "-"}</TableCell>
                                    <TableCell>
                                        {person.is_privileged ? (
                                            <Badge variant="outline" className="text-orange-600 bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-800 flex items-center gap-1 w-fit">
                                                <ShieldAlert className="h-3 w-3" /> {t("people.yes")}
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-muted-foreground">{t("people.no")}</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={person.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                                            {t('common.status.' + (person.status === 'active' ? 'active' : 'inactive'))}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <PenSquare className="h-3 w-3 text-muted-foreground opacity-50" />
                                            <button
                                                onClick={(e) => handleDelete(person.id, e)}
                                                className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(filteredPeople?.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                                        {t("people.noResults")}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {dialogOpen && (
                <PersonDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    person={selectedPerson}
                    onSubmit={handleSave}
                    isLoading={createMutation.isPending || updateMutation.isPending}
                />
            )}

            {personToDelete !== null && (
                <Dialog open={personToDelete !== null} onOpenChange={(open: boolean) => !open && cancelDelete()}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t("people.deleteDialog.title")}</DialogTitle>
                            <DialogDescription>
                                {t("people.deleteDialog.message")}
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
