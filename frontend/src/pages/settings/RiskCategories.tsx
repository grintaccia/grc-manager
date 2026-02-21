import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { RiskCategory } from "@/types"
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

const categorySchema = z.object({
    name: z.string().min(1, "Name is required"),
    description: z.string().optional(),
})

export default function RiskCategorySettings() {
    const queryClient = useQueryClient()
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState<RiskCategory | null>(null)
    const [categoryToDelete, setCategoryToDelete] = useState<number | null>(null)

    const form = useForm<z.infer<typeof categorySchema>>({
        resolver: zodResolver(categorySchema),
        defaultValues: {
            name: "",
            description: "",
        },
    })

    const { data: categories, isLoading } = useQuery({
        queryKey: ["risk-categories"],
        queryFn: async () => {
            const res = await api.get<RiskCategory[]>("/risk-categories/")
            return res.data
        }
    })

    const createMutation = useMutation({
        mutationFn: async (data: z.infer<typeof categorySchema>) => {
            await api.post("/risk-categories/", data)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["risk-categories"] })
            setDialogOpen(false)
            form.reset()
            toast.success("Risk category created")
        },
        onError: () => {
            toast.error("Failed to create risk category")
        }
    })

    const updateMutation = useMutation({
        mutationFn: async (data: { id: number } & z.infer<typeof categorySchema>) => {
            await api.put(`/risk-categories/${data.id}/`, data)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["risk-categories"] })
            setDialogOpen(false)
            setSelectedCategory(null)
            form.reset()
            toast.success("Risk category updated")
        },
        onError: () => {
            toast.error("Failed to update risk category")
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/risk-categories/${id}/`)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["risk-categories"] })
            setCategoryToDelete(null)
            toast.success("Risk category deleted")
        },
        onError: () => {
            toast.error("Failed to delete risk category")
        }
    })

    const onSubmit = (values: z.infer<typeof categorySchema>) => {
        if (selectedCategory) {
            updateMutation.mutate({ id: selectedCategory.id, ...values })
        } else {
            createMutation.mutate(values)
        }
    }

    const openEditDialog = (category: RiskCategory) => {
        setSelectedCategory(category)
        form.reset({
            name: category.name,
            description: category.description || "",
        })
        setDialogOpen(true)
    }

    const openCreateDialog = () => {
        setSelectedCategory(null)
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
                    <h2 className="text-3xl font-bold tracking-tight">Risk Categories</h2>
                    <p className="text-muted-foreground mt-1">
                        Manage the categories used to classify risks.
                    </p>
                </div>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Category
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Categories</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && <TableRow><TableCell colSpan={3}>Loading...</TableCell></TableRow>}
                            {categories?.map((category) => (
                                <TableRow key={category.id}>
                                    <TableCell className="font-medium">{category.name}</TableCell>
                                    <TableCell>{category.description}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => openEditDialog(category)}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => setCategoryToDelete(category.id)}>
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
                        <DialogTitle>{selectedCategory ? "Edit Category" : "Add Category"}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Name</FormLabel>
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
                                        <FormLabel>Description</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter>
                                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                                    {selectedCategory ? "Save Changes" : "Create Category"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            <Dialog open={categoryToDelete !== null} onOpenChange={(open) => !open && setCategoryToDelete(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Category</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this category? This operation will fail if the category is assigned to any risks.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCategoryToDelete(null)}>Cancel</Button>
                        <Button variant="destructive" onClick={() => categoryToDelete && deleteMutation.mutate(categoryToDelete)} disabled={deleteMutation.isPending}>
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
