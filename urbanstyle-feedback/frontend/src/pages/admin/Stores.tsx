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
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Stack,
    Alert
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    QrCode as QrCodeIcon,
    Print as PrintIcon
} from '@mui/icons-material';
import { api } from '../../services/api';

// Types
interface Store {
    id: number;
    storeCode: string;
    storeName: string;
    location?: string;
    region?: string;
    managerEmail?: string;
    isActive: boolean;
    _count?: {
        feedback: number;
    };
}

const Stores = () => {
    const [stores, setStores] = useState<Store[]>([]);
    const [loading, setLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [openQRDialog, setOpenQRDialog] = useState(false);
    const [currentStore, setCurrentStore] = useState<Store | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Form State
    const [formData, setFormData] = useState({
        storeCode: '',
        storeName: '',
        location: '',
        region: '',
        managerEmail: ''
    });

    useEffect(() => {
        fetchStores();
    }, []);

    const fetchStores = async () => {
        try {
            setLoading(true);
            const res = await api.get('/admin/stores');
            setStores(res.data.data);
        } catch (err) {
            console.error('Failed to fetch stores', err);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDialog = (store?: Store) => {
        if (store) {
            setCurrentStore(store);
            setFormData({
                storeCode: store.storeCode,
                storeName: store.storeName,
                location: store.location || '',
                region: store.region || '',
                managerEmail: store.managerEmail || ''
            });
        } else {
            setCurrentStore(null);
            setFormData({
                storeCode: '',
                storeName: '',
                location: '',
                region: '',
                managerEmail: ''
            });
        }
        setOpenDialog(true);
    };

    const handleOpenQR = (store: Store) => {
        setCurrentStore(store);
        setOpenQRDialog(true);
    };

    const handleSubmit = async () => {
        try {
            if (currentStore) {
                await api.put(`/admin/stores/${currentStore.id}`, formData);
            } else {
                await api.post('/admin/stores', formData);
            }
            fetchStores();
            setOpenDialog(false);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Operation failed');
        }
    };

    const getQRUrl = () => {
        if (!currentStore) return '';
        const baseUrl = window.location.origin;
        const feedbackUrl = `${baseUrl}/?store=${currentStore.storeCode}`;
        return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(feedbackUrl)}`;
    };

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h5" fontWeight="bold">Store Management</Typography>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => handleOpenDialog()}
                >
                    Add Store
                </Button>
            </Box>

            <TableContainer component={Paper} elevation={2}>
                <Table>
                    <TableHead>
                        <TableRow sx={{ bgcolor: 'background.default' }}>
                            <TableCell>Code</TableCell>
                            <TableCell>Name</TableCell>
                            <TableCell>Location</TableCell>
                            <TableCell>Region</TableCell>
                            <TableCell>Total Feedback</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {stores.map((store) => (
                            <TableRow key={store.id} hover>
                                <TableCell><Chip label={store.storeCode} size="small" variant="outlined" /></TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>{store.storeName}</TableCell>
                                <TableCell>{store.location || '-'}</TableCell>
                                <TableCell>{store.region || '-'}</TableCell>
                                <TableCell>{store._count?.feedback || 0}</TableCell>
                                <TableCell>
                                    <Chip
                                        label={store.isActive ? 'Active' : 'Inactive'}
                                        color={store.isActive ? 'success' : 'default'}
                                        size="small"
                                    />
                                </TableCell>
                                <TableCell>
                                    <IconButton size="small" color="primary" onClick={() => handleOpenQR(store)} title="Generate QR">
                                        <QrCodeIcon />
                                    </IconButton>
                                    <IconButton size="small" onClick={() => handleOpenDialog(store)}>
                                        <EditIcon />
                                    </IconButton>
                                </TableCell>
                            </TableRow>
                        ))}
                        {stores.length === 0 && !loading && (
                            <TableRow>
                                {/* @ts-ignore */}
                                <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                                    No stores found. Add your first store to get started.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Add/Edit Dialog */}
            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{currentStore ? 'Edit Store' : 'Add New Store'}</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        {/* @ts-ignore */}
                        {error && <Alert severity="error">{error}</Alert>}
                        <TextField
                            label="Store Code"
                            fullWidth
                            required
                            value={formData.storeCode}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, storeCode: e.target.value })}
                            placeholder="e.g. URB_001"
                        />
                        <TextField
                            label="Store Name"
                            fullWidth
                            required
                            value={formData.storeName}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, storeName: e.target.value })}
                        />
                        <TextField
                            label="Location"
                            fullWidth
                            value={formData.location}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, location: e.target.value })}
                        />
                        <TextField
                            label="Region"
                            fullWidth
                            value={formData.region}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, region: e.target.value })}
                        />
                        <TextField
                            label="Manager Email"
                            fullWidth
                            value={formData.managerEmail}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, managerEmail: e.target.value })}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSubmit}>Save</Button>
                </DialogActions>
            </Dialog>

            {/* QR Code Dialog */}
            <Dialog open={openQRDialog} onClose={() => setOpenQRDialog(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Store QR Code</DialogTitle>
                <DialogContent sx={{ textAlign: 'center', py: 3 }}>
                    {currentStore && (
                        <>
                            <Typography variant="h6" gutterBottom>{currentStore.storeName}</Typography>
                            <Box
                                component="img"
                                src={getQRUrl()}
                                alt="Store QR Code"
                                sx={{ width: 250, height: 250, border: '1px solid #eee', p: 1, borderRadius: 2 }}
                            />
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                                Scan to provide feedback for {currentStore.storeCode}
                            </Typography>
                        </>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenQRDialog(false)}>Close</Button>
                    <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
                        Print
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Stores;
