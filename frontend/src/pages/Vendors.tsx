import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Vendor } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Briefcase, AlertTriangle, Calendar, Clock, Search, Mail, Plus, PenSquare, Trash2 } from "lucide-react"
import { format, isBefore, addDays } from "date-fns"
import { VendorDialog } from "@/components/vendors/VendorDialog"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { pageHelp } from "@/data/helpContent"

export default function Vendors() {
    const queryClient = useQueryClient()
    const [search, setSearch] = useState("")
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedVendor, setSelectedVendor] = useState<Vendor | undefined>(undefined)
    const [vendorToDelete, setVendorToDelete] = useState<number | null>(null)

    const { data: vendors, isLoading } = useQuery({
        queryKey: ["vendors"],
        queryFn: async () => {
            const res = await api.get<Vendor[]>("/vendors")
            return res.data
        }
    })

    const createMutation = useMutation({
        mutationFn: async (newVendor: any) => {
            const res = await api.post<Vendor>("/vendors", newVendor)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["vendors"] })
            setDialogOpen(false)
            toast.success("Vendor created successfully")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Failed to create vendor")
        }
    })

    const updateMutation = useMutation({
        mutationFn: async (vendor: any) => {
            const res = await api.put<Vendor>(`/vendors/${selectedVendor?.id}`, vendor)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["vendors"] })
            setDialogOpen(false)
            toast.success("Vendor updated successfully")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Failed to update vendor")
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (vendorId: number) => {
            await api.delete(`/vendors/${vendorId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["vendors"] })
            setVendorToDelete(null)
            toast.success("Vendor deleted successfully")
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || "Failed to delete vendor")
            setVendorToDelete(null)
        }
    })

    const handleSave = (values: any) => {
        if (selectedVendor) {
            updateMutation.mutate(values)
        } else {
            createMutation.mutate(values)
        }
    }

    const handleDelete = (vendorId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setVendorToDelete(vendorId)
    }

    const confirmDelete = () => {
        if (vendorToDelete !== null) {
            deleteMutation.mutate(vendorToDelete)
        }
    }

    const cancelDelete = () => {
        setVendorToDelete(null)
    }

    const openCreateDialog = () => {
        setSelectedVendor(undefined)
        setDialogOpen(true)
    }

    const openEditDialog = (vendor: Vendor) => {
        setSelectedVendor(vendor)
        setDialogOpen(true)
    }

    const filteredVendors = vendors?.filter(v =>
        v.name.toLowerCase().includes(search.toLowerCase()) ||
        v.contact_name?.toLowerCase().includes(search.toLowerCase()) ||
        v.contact_email?.toLowerCase().includes(search.toLowerCase())
    )

    const criticalVendors = vendors?.filter(v => v.criticality === 'Critical').length || 0

    const thirtyDaysFromNow = addDays(new Date(), 30)
    const expiringContracts = vendors?.filter(v =>
        v.contract_end && isBefore(new Date(v.contract_end), thirtyDaysFromNow) && v.status === 'Active'
    ).length || 0

    const getCriticalityBadge = (criticality: string) => {
        switch (criticality) {
            case 'Critical': return <Badge className="bg-red-500 hover:bg-red-600">Critical</Badge>
            case 'High': return <Badge className="bg-orange-500 hover:bg-orange-600">High</Badge>
            case 'Medium': return <Badge className="bg-yellow-500 hover:bg-yellow-600 text-black">Medium</Badge>
            default: return <Badge variant="secondary">Low</Badge>
        }
    }

    if (isLoading) return <div className="p-8">Loading vendors...</div>

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold tracking-tight">Vendors & Third Parties</h2>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Vendor
                </Button>
            </div>

            <PageHelp content={pageHelp.vendors} pageKey="vendors" />

            {/* Vendor Overview Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Critical Vendors</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{criticalVendors}</div>
                        <p className="text-xs text-muted-foreground">High-risk dependencies</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Expiring Contracts</CardTitle>
                        <Clock className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{expiringContracts}</div>
                        <p className="text-xs text-muted-foreground">Needs review within 30 days</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Vendors</CardTitle>
                        <Briefcase className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{vendors?.length || 0}</div>
                        <p className="text-xs text-muted-foreground">Managed in repository</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <CardTitle>Vendor Directory</CardTitle>
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search vendors..."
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
                                <TableHead>Vendor Name</TableHead>
                                <TableHead>Criticality</TableHead>
                                <TableHead>Contact</TableHead>
                                <TableHead>Contract Status</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[70px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredVendors?.map((vendor) => (
                                <TableRow key={vendor.id} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => openEditDialog(vendor)}>
                                    <TableCell>
                                        <div className="font-medium">{vendor.name}</div>
                                        <div className="text-xs text-muted-foreground line-clamp-1">{vendor.description || "No description"}</div>
                                    </TableCell>
                                    <TableCell>{getCriticalityBadge(vendor.criticality)}</TableCell>
                                    <TableCell>
                                        <div className="text-sm">{vendor.contact_name || "-"}</div>
                                        {vendor.contact_email && (
                                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                <Mail className="h-3 w-3" /> {vendor.contact_email}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Calendar className="h-3 w-3" />
                                            {vendor.contract_end ? format(new Date(vendor.contract_end), "MMM d, yyyy") : "N/A"}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={vendor.status === 'Active' ? 'default' : 'secondary'}>
                                            {vendor.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <PenSquare className="h-3 w-3 text-muted-foreground opacity-50" />
                                            <button
                                                onClick={(e) => handleDelete(vendor.id, e)}
                                                className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                                type="button"
                                            >
                                                <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(filteredVendors?.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                                        No vendors found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {dialogOpen && (
                <VendorDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    vendor={selectedVendor}
                    onSubmit={handleSave}
                    isLoading={createMutation.isPending || updateMutation.isPending}
                />
            )}

            {vendorToDelete !== null && (
                <Dialog open={vendorToDelete !== null} onOpenChange={(open: boolean) => !open && cancelDelete()}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Delete Vendor</DialogTitle>
                            <DialogDescription>
                                Are you sure you want to delete this vendor? This action cannot be undone.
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
