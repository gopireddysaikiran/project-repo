import React, { useState, useEffect } from 'react';
import {
    Container, Typography, TextField, Button, Box, Paper, Rating,
    Alert, CircularProgress, MenuItem, Grid
} from '@mui/material';
// @ts-ignore
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';

const PublicFeedbackForm = () => {
    // @ts-ignore
    const [searchParams] = useSearchParams();
    const storeCode = searchParams.get('store');

    const [stores, setStores] = useState<any[]>([]);
    const [storeName, setStoreName] = useState('');
    const [formData, setFormData] = useState({
        storeId: '',
        rating: null as number | null,
        feedbackText: '',
        customerName: '',
        customerEmail: '',
        category: 'General',
        feedbackType: 'General',
        source: storeCode ? 'qr_code' : 'web_form'
    });

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchStores();
    }, []);

    useEffect(() => {
        if (storeCode && stores.length > 0) {
            const store = stores.find((s: any) => s.storeCode === storeCode);
            if (store) {
                setFormData(prev => ({ ...prev, storeId: store.id }));
                setStoreName(store.storeName);
            }
        }
    }, [storeCode, stores]);

    const fetchStores = async () => {
        try {
            setLoading(true);
            const response = await api.get('/public/stores');
            const data = response.data.data ? response.data.data : response.data;
            if (Array.isArray(data)) {
                setStores(data);
            } else {
                setStores([]);
            }
        } catch (err) {
            console.error("Failed to load stores", err);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!formData.rating || !formData.feedbackText || !formData.customerName || !formData.customerEmail) {
            setError('Please fill in all required fields.');
            return;
        }

        try {
            setSubmitting(true);
            // Find store code
            const selectedStore = stores.find((s: any) => s.id === formData.storeId);
            const codeToSend = storeCode || selectedStore?.storeCode;

            if (!codeToSend) {
                setError('Please select a store.');
                setSubmitting(false);
                return;
            }

            const payload = {
                ...formData,
                storeCode: codeToSend,
                rating: Number(formData.rating)
            };

            await api.post('/public/feedback', payload);
            setSuccess(true);
        } catch (err) {
            console.error(err);
            setError('Failed to submit feedback. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (success) {
        return (
            <Container maxWidth="sm" sx={{ mt: 8, textAlign: 'center' }}>
                <Paper elevation={3} sx={{ p: 5 }}>
                    <Typography variant="h4" color="primary" gutterBottom>
                        Thank You!
                    </Typography>
                    <Typography variant="body1" paragraph>
                        We appreciate your feedback. It helps us improve our service.
                    </Typography>
                    <Button variant="contained" onClick={() => window.location.reload()}>
                        Submit Another Response
                    </Button>
                </Paper>
            </Container>
        );
    }

    return (
        <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
            <Box textAlign="center" mb={4}>
                <Typography variant="h3" component="h1" gutterBottom fontWeight="bold" color="primary">
                    UrbanStyle Feedback
                </Typography>
                <Typography variant="subtitle1" color="textSecondary">
                    We value your opinion! Tell us about your experience.
                </Typography>
            </Box>

            <Paper elevation={3} sx={{ p: 4 }}>
                <Box component="form" onSubmit={handleSubmit} noValidate>
                    {/* Store Selection */}
                    {storeCode ? (
                        <Alert severity="info" sx={{ mb: 3 }}>
                            Providing feedback for <strong>{storeName || storeCode}</strong>
                        </Alert>
                    ) : (
                        <TextField
                            select
                            fullWidth
                            label="Select Store"
                            value={formData.storeId}
                            onChange={(e) => setFormData({ ...formData, storeId: e.target.value })}
                            sx={{ mb: 2 }}
                            required
                        >
                            {stores.map((store: any) => (
                                <MenuItem key={store.id} value={store.id}>
                                    {store.storeName}
                                </MenuItem>
                            ))}
                        </TextField>
                    )}

                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Name"
                                name="customerName"
                                value={formData.customerName}
                                onChange={handleChange}
                                sx={{ mb: 2 }}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Email"
                                name="customerEmail"
                                type="email"
                                value={formData.customerEmail}
                                onChange={handleChange}
                                sx={{ mb: 2 }}
                                required
                            />
                        </Grid>
                    </Grid>

                    <Box sx={{ my: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Typography component="legend" gutterBottom>Rate your experience *</Typography>
                        <Rating
                            name="rating"
                            value={formData.rating}
                            onChange={(_event, newValue) => {
                                setFormData({ ...formData, rating: newValue });
                            }}
                            size="large"
                        />
                    </Box>

                    <TextField
                        fullWidth
                        label="Your Feedback"
                        name="feedbackText"
                        multiline
                        rows={4}
                        value={formData.feedbackText}
                        onChange={handleChange}
                        sx={{ mb: 2 }}
                        required
                        placeholder="Tell us what you liked or how we can improve..."
                    />

                    {error && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    )}

                    <Button
                        type="submit"
                        fullWidth
                        variant="contained"
                        size="large"
                        sx={{ mt: 3, mb: 2, height: 50, fontSize: '1.1rem' }}
                        disabled={submitting}
                    >
                        {submitting ? <CircularProgress size={24} color="inherit" /> : 'Submit Feedback'}
                    </Button>
                </Box>
            </Paper>
        </Container>
    );
};

export default PublicFeedbackForm;
