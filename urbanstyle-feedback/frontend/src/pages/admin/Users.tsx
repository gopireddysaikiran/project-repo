import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Paper,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Stack,
    MenuItem,
    Alert
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { api } from '../../services/api';

// Types
interface User {
    id: string;
    email: string;
    fullName: string;
    role: 'admin' | 'store_manager';
    isActive: boolean;
    store?: {
        storeName: string;
    };
}

interface Store {
    id: number;
    storeName: string;
}

const Users = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [stores, setStores] = useState<Store[]>([]);
    const [loading, setLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form State
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        fullName: '',
        role: 'store_manager',
        storeId: ''
    });

    useEffect(() => {
        fetchUsers();
        fetchStores();
    }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const res = await api.get('/admin/users');
            setUsers(res.data.data);
        } catch (err) {
            console.error('Failed to fetch users', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchStores = async () => {
        try {
            const res = await api.get('/admin/stores');
            setStores(res.data.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleOpenDialog = () => {
        setFormData({
            email: '',
            password: '',
            fullName: '',
            role: 'store_manager',
            storeId: ''
        });
        setOpenDialog(true);
    };

    const handleSubmit = async () => {
        try {
            await api.post('/auth/register', {
                ...formData,
                storeId: formData.storeId ? parseInt(formData.storeId) : undefined
            });
            fetchUsers();
            setOpenDialog(false);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Operation failed');
        }
    };

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h5" fontWeight="bold">User Management</Typography>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={handleOpenDialog}
                >
                    Add User
                </Button>
            </Box>

            <TableContainer component={Paper} elevation={2}>
                <Table>
                    <TableHead>
                        <TableRow sx={{ bgcolor: 'background.default' }}>
                            <TableCell>Name</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Role</TableCell>
                            <TableCell>Assigned Store</TableCell>
                            <TableCell>Status</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {users.map((user) => (
                            <TableRow key={user.id} hover>
                                <TableCell sx={{ fontWeight: 'bold' }}>{user.fullName}</TableCell>
                                <TableCell>{user.email}</TableCell>
                                <TableCell>
                                    <Chip
                                        label={user.role === 'admin' ? 'Admin' : 'Manager'}
                                        color={user.role === 'admin' ? 'secondary' : 'primary'}
                                        size="small"
                                    />
                                </TableCell>
                                <TableCell>{user.store?.storeName || '-'}</TableCell>
                                <TableCell>
                                    <Chip
                                        label={user.isActive ? 'Active' : 'Inactive'}
                                        color="success"
                                        size="small"
                                        variant="outlined"
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                        {users.length === 0 && !loading && (
                            <TableRow>
                                <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                                    No users found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Add User Dialog */}
            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Add New User</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        {error && <Alert severity="error">{error}</Alert>}
                        <TextField
                            label="Full Name"
                            fullWidth
                            required
                            value={formData.fullName}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, fullName: e.target.value })}
                        />
                        <TextField
                            label="Email Address"
                            type="email"
                            fullWidth
                            required
                            value={formData.email}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, email: e.target.value })}
                        />
                        <TextField
                            label="Password"
                            type="password"
                            fullWidth
                            required
                            value={formData.password}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, password: e.target.value })}
                        />
                        <TextField
                            select
                            label="Role"
                            fullWidth
                            value={formData.role}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, role: e.target.value })}
                        >
                            <MenuItem value="admin">Admin</MenuItem>
                            <MenuItem value="store_manager">Store Manager</MenuItem>
                        </TextField>

                        {formData.role === 'store_manager' && (
                            <TextField
                                select
                                label="Assign Store"
                                fullWidth
                                value={formData.storeId}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, storeId: e.target.value })}
                            >
                                {stores.map((store) => (
                                    <MenuItem key={store.id} value={store.id}>{store.storeName}</MenuItem>
                                ))}
                            </TextField>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSubmit}>Create User</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Users;
