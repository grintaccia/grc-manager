import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { RiskOwner } from "@/types"
import { toast } from "sonner"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"

const ownerSchema = z.object({
    name: z.string().min(1, "Il nome è obbligatorio"),
    description: z.string().optional(),
})

export default function RiskOwnerSettings() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedOwner, setSelectedOwner] = useState<RiskOwner | null>(null)
    const [ownerToDelete, setOwnerToDelete] = useState<number | null>(null)

    const form = useForm<z.infer<typeof ownerSchema>>({
        resolver: zodResolver(ownerSchema),
        defaultValues: {
            name: "",
            description: "",
        },
    })

    const { data: owners, isLoading } = useQuery({
        queryKey: ["risk-owners"],
        queryFn: async () => {
            const res = await api.get<RiskOwner[]>("/risk-owners/")
            return res.data
        }
    })

    const createMutation = useMutation({
        mutationFn: async (data: z.infer<typeof ownerSchema>) => {
            await api.post("/risk-owners/", data)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["risk-owners"] })
            setDialogOpen(false)
            form.reset()
            toast.success(t("settingsRiskOwners.createSuccess"))
        },
        onError: () => {
            toast.error(t("settingsRiskOwners.createError"))
        }
    })

    const updateMutation = useMutation({
        mutationFn: async (data: { id: number } & z.infer<typeof ownerSchema>) => {
            await api.put(`/risk-owners/${data.id}/`, data)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["risk-owners"] })
            setDialogOpen(false)
            setSelectedOwner(null)
            form.reset()
            toast.success(t("settingsRiskOwners.updateSuccess"))
        },
        onError: () => {
            toast.error(t("settingsRiskOwners.updateError"))
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/risk-owners/${id}/`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["risk-owners"] })
            setOwnerToDelete(null)
            toast.success(t("settingsRiskOwners.deleteSuccess"))
        },
        onError: () => {
            toast.error(t("settingsRiskOwners.deleteError"))
        }
    })

    const onSubmit = (values: z.infer<typeof ownerSchema>) => {
        if (selectedOwner) {
            updateMutation.mutate({ id: selectedOwner.id, ...values })
        } else {
            createMutation.mutate(values)
        }
    }

    const openEditDialog = (owner: RiskOwner) => {
        setSelectedOwner(owner)
        form.reset({
            name: owner.name,
            description: owner.description || "",
        })
        setDialogOpen(true)
    }

    const openCreateDialog = () => {
        setSelectedOwner(null)
        form.reset({
            name: "",
            description: "",
        })
        setDialogOpen(true)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{t("settingsRiskOwners.title")}</h2>
                    <p className="text-muted-foreground mt-1">
                        {t("settingsRiskOwners.subtitle")}
                    </p>
                </div>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t("settingsRiskOwners.addOwner")}
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t("settingsRiskOwners.owners")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("settingsRiskOwners.name")}</TableHead>
                                <TableHead>{t("settingsRiskOwners.description")}</TableHead>
                                <TableHead className="w-[100px]">{t("settingsRiskOwners.actions")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && <TableRow><TableCell colSpan={3}>{t("settingsRiskOwners.loading")}</TableCell></TableRow>}
                            {owners?.map((owner) => (
                                <TableRow key={owner.id}>
                                    <TableCell className="font-medium">{owner.name}</TableCell>
                                    <TableCell>{owner.description}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => openEditDialog(owner)}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => setOwnerToDelete(owner.id)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{selectedOwner ? t("settingsRiskOwners.editOwner") : t("settingsRiskOwners.addOwner")}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("settingsRiskOwners.name")}</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("settingsRiskOwners.description")}</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter>
                                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                                    {selectedOwner ? t("settingsRiskOwners.saveChanges") : t("settingsRiskOwners.createOwner")}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            <Dialog open={ownerToDelete !== null} onOpenChange={(open) => !open && setOwnerToDelete(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("settingsRiskOwners.deleteOwner")}</DialogTitle>
                        <DialogDescription>
                            {t("settingsRiskOwners.deleteConfirmation")}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOwnerToDelete(null)}>{t("settingsRiskOwners.cancel")}</Button>
                        <Button variant="destructive" onClick={() => ownerToDelete && deleteMutation.mutate(ownerToDelete)} disabled={deleteMutation.isPending}>
                            {t("settingsRiskOwners.delete")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
