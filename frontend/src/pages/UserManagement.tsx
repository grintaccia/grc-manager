import { useState, useEffect } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { format } from "date-fns"
import { api } from "@/lib/api"
import { User } from "@/types"
import { useAuth } from "@/hooks/useAuth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Dialog, DialogContent, DialogDescription, DialogFooter,
    DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
    Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Users, Plus, PenSquare, Trash2, ShieldCheck, ShieldAlert, Eye } from "lucide-react"

/* ── Schemas ──────────────────────────────────────────────────────── */

const createUserSchema = z.object({
    email: z.string().email("Email non valida"),
    full_name: z.string().optional(),
    role: z.enum(["ADMIN", "CONTRIBUTOR", "VIEWER"]),
    password: z.string().min(6, "Minimo 6 caratteri"),
})

const editUserSchema = z.object({
    full_name: z.string().optional(),
    role: z.enum(["ADMIN", "CONTRIBUTOR", "VIEWER"]),
    is_active: z.boolean(),
})

type CreateUserValues = z.infer<typeof createUserSchema>
type EditUserValues = z.infer<typeof editUserSchema>

/* ── Helpers ──────────────────────────────────────────────────────── */

const roleBadge = (role: string) => {
    switch (role) {
        case "ADMIN":
            return <Badge variant="destructive" className="gap-1"><ShieldAlert className="h-3 w-3" />Admin</Badge>
        case "CONTRIBUTOR":
            return <Badge className="gap-1 bg-blue-600 hover:bg-blue-700"><ShieldCheck className="h-3 w-3" />Contributor</Badge>
        default:
            return <Badge variant="secondary" className="gap-1"><Eye className="h-3 w-3" />Viewer</Badge>
    }
}

const sourceBadge = (source: string) =>
    source === "google"
        ? <Badge variant="outline" className="text-xs">Google</Badge>
        : <Badge variant="outline" className="text-xs">Local</Badge>

/* ── Component ────────────────────────────────────────────────────── */

export default function UserManagement() {
    const queryClient = useQueryClient()
    const { user: currentUser } = useAuth()

    const [createOpen, setCreateOpen] = useState(false)
    const [editUser, setEditUser] = useState<User | null>(null)
    const [userToDelete, setUserToDelete] = useState<User | null>(null)

    /* ── Queries ─────────────────────────────────────────────────── */

    const { data: users, isLoading } = useQuery({
        queryKey: ["users"],
        queryFn: async () => {
            const res = await api.get<User[]>("/users")
            return res.data
        },
    })

    /* ── Mutations ───────────────────────────────────────────────── */

    const createMutation = useMutation({
        mutationFn: async (data: CreateUserValues) => {
            const res = await api.post<User>("/users", data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["users"] })
            setCreateOpen(false)
            toast.success("Utente creato")
        },
        onError: (err: any) => {
            toast.error(err.response?.data?.detail || "Errore nella creazione dell'utente")
        },
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: Partial<EditUserValues> }) => {
            const res = await api.put<User>(`/users/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["users"] })
            setEditUser(null)
            toast.success("Utente aggiornato")
        },
        onError: (err: any) => {
            toast.error(err.response?.data?.detail || "Errore nell'aggiornamento dell'utente")
        },
    })

    const deleteMutation = useMutation({
        mutationFn: async (userId: number) => {
            await api.delete(`/users/${userId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["users"] })
            setUserToDelete(null)
            toast.success("Utente eliminato")
        },
        onError: (err: any) => {
            toast.error(err.response?.data?.detail || "Errore nell'eliminazione dell'utente")
        },
    })

    /* ── Create form ─────────────────────────────────────────────── */

    const createForm = useForm<CreateUserValues>({
        resolver: zodResolver(createUserSchema),
        defaultValues: { email: "", full_name: "", role: "VIEWER", password: "" },
    })

    useEffect(() => {
        if (createOpen) createForm.reset({ email: "", full_name: "", role: "VIEWER", password: "" })
    }, [createOpen, createForm])

    /* ── Edit form ───────────────────────────────────────────────── */

    const editForm = useForm<EditUserValues>({
        resolver: zodResolver(editUserSchema),
        defaultValues: { full_name: "", role: "VIEWER", is_active: true },
    })

    useEffect(() => {
        if (editUser) {
            editForm.reset({
                full_name: editUser.full_name || "",
                role: editUser.role as "ADMIN" | "CONTRIBUTOR" | "VIEWER",
                is_active: editUser.is_active,
            })
        }
    }, [editUser, editForm])

    /* ── Stats ───────────────────────────────────────────────────── */

    const total = users?.length || 0
    const admins = users?.filter((u) => u.role === "ADMIN").length || 0
    const active = users?.filter((u) => u.is_active).length || 0
    const googleUsers = users?.filter((u) => u.source === "google").length || 0

    /* ── Render ──────────────────────────────────────────────────── */

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <Users className="h-8 w-8" /> Gestione Utenti
                    </h1>
                    <p className="text-muted-foreground mt-1">Gestisci account utente, ruoli e accessi</p>
                </div>
                <Button onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" /> Aggiungi Utente
                </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{total}</div><div className="text-sm text-muted-foreground">Utenti Totali</div></CardContent></Card>
                <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{active}</div><div className="text-sm text-muted-foreground">Attivi</div></CardContent></Card>
                <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{admins}</div><div className="text-sm text-muted-foreground">Amministratori</div></CardContent></Card>
                <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{googleUsers}</div><div className="text-sm text-muted-foreground">Google SSO</div></CardContent></Card>
            </div>

            {/* Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Utenti</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <p className="text-muted-foreground text-sm">Caricamento...</p>
                    ) : !users?.length ? (
                        <p className="text-muted-foreground text-sm">Nessun utente trovato.</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Nome</TableHead>
                                    <TableHead>Ruolo</TableHead>
                                    <TableHead>Origine</TableHead>
                                    <TableHead>Stato</TableHead>
                                    <TableHead>Creato</TableHead>
                                    <TableHead className="text-right">Azioni</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.map((u) => (
                                    <TableRow key={u.id} className={!u.is_active ? "opacity-50" : ""}>
                                        <TableCell className="font-medium">{u.email}</TableCell>
                                        <TableCell>{u.full_name || "-"}</TableCell>
                                        <TableCell>{roleBadge(u.role)}</TableCell>
                                        <TableCell>{sourceBadge(u.source)}</TableCell>
                                        <TableCell>
                                            {u.is_active
                                                ? <Badge variant="outline" className="text-green-600 border-green-600">Attivo</Badge>
                                                : <Badge variant="outline" className="text-red-500 border-red-500">Disabilitato</Badge>
                                            }
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {format(new Date(u.created_at), "dd/MM/yyyy")}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    variant="ghost" size="icon"
                                                    onClick={() => setEditUser(u)}
                                                    title="Modifica utente"
                                                >
                                                    <PenSquare className="h-4 w-4" />
                                                </Button>
                                                {u.id !== currentUser?.id && (
                                                    <Button
                                                        variant="ghost" size="icon"
                                                        onClick={() => setUserToDelete(u)}
                                                        title="Elimina utente"
                                                    >
                                                        <Trash2 className="h-4 w-4 text-red-500" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* ── Create Dialog ────────────────────────────────────── */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Crea Utente</DialogTitle>
                        <DialogDescription>Aggiungi un nuovo account utente locale.</DialogDescription>
                    </DialogHeader>
                    <Form {...createForm}>
                        <form onSubmit={createForm.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
                            <FormField control={createForm.control} name="email" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Email</FormLabel>
                                    <FormControl><Input type="email" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={createForm.control} name="full_name" render={({ field }) => (
                                <FormItem>
                                     <FormLabel>Nome Completo</FormLabel>
                                    <FormControl><Input {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={createForm.control} name="role" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Ruolo</FormLabel>
                                    <Select value={field.value} onValueChange={field.onChange}>
                                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            <SelectItem value="VIEWER">Viewer</SelectItem>
                                            <SelectItem value="CONTRIBUTOR">Contributor</SelectItem>
                                            <SelectItem value="ADMIN">Admin</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={createForm.control} name="password" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Password Temporanea</FormLabel>
                                    <FormControl><Input type="password" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Annulla</Button>
                                <Button type="submit" disabled={createMutation.isPending}>
                                    {createMutation.isPending ? "Creazione..." : "Crea Utente"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* ── Edit Dialog ─────────────────────────────────────── */}
            <Dialog open={!!editUser} onOpenChange={(open) => { if (!open) setEditUser(null) }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Modifica Utente</DialogTitle>
                        <DialogDescription>{editUser?.email}</DialogDescription>
                    </DialogHeader>
                    <Form {...editForm}>
                        <form onSubmit={editForm.handleSubmit((v) => editUser && updateMutation.mutate({ id: editUser.id, data: v }))} className="space-y-4">
                            <FormField control={editForm.control} name="full_name" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nome Completo</FormLabel>
                                    <FormControl><Input {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={editForm.control} name="role" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Ruolo</FormLabel>
                                    <Select value={field.value} onValueChange={field.onChange}>
                                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            <SelectItem value="VIEWER">Viewer</SelectItem>
                                            <SelectItem value="CONTRIBUTOR">Contributor</SelectItem>
                                            <SelectItem value="ADMIN">Admin</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={editForm.control} name="is_active" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Stato</FormLabel>
                                    <Select
                                        value={field.value ? "true" : "false"}
                                        onValueChange={(v) => field.onChange(v === "true")}
                                    >
                                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            <SelectItem value="true">Attivo</SelectItem>
                                            <SelectItem value="false">Disabilitato</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setEditUser(null)}>Annulla</Button>
                                <Button type="submit" disabled={updateMutation.isPending}>
                                    {updateMutation.isPending ? "Salvataggio..." : "Salva Modifiche"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* ── Delete Confirmation ─────────────────────────────── */}
            <Dialog open={!!userToDelete} onOpenChange={(open) => { if (!open) setUserToDelete(null) }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Elimina Utente</DialogTitle>
                        <DialogDescription>
                            Sei sicuro di voler eliminare definitivamente <strong>{userToDelete?.email}</strong>?
                            Questa azione non può essere annullata.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setUserToDelete(null)}>Annulla</Button>
                        <Button
                            variant="destructive"
                            onClick={() => userToDelete && deleteMutation.mutate(userToDelete.id)}
                            disabled={deleteMutation.isPending}
                        >
                            {deleteMutation.isPending ? "Eliminazione..." : "Elimina"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
