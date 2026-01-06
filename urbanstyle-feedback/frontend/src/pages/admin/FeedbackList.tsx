import React, { useEffect, useState, useCallback } from 'react';
import {
    Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Typography, Chip, Box, TablePagination, Stack, IconButton, Collapse, Card, CardContent, Divider, Alert, Snackbar, Grid
} from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { api } from '../../services/api';
import { useSSE } from '../../hooks/useSSE';
import { format } from 'date-fns';

const FeedbackRow = ({ row }: { row: any }) => {
    const [open, setOpen] = useState(false);

    return (
        <React.Fragment>
            <TableRow sx={{ '& > *': { borderBottom: 'unset' } }}>
                <TableCell>
                    <IconButton
                        aria-label="expand row"
                        size="small"
                        onClick={() => setOpen(!open)}
                    >
                        {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                    </IconButton>
                </TableCell>
                <TableCell component="th" scope="row">
                    {format(new Date(row.submittedAt), 'MMM dd, yyyy')}
                </TableCell>
                <TableCell>{row.store?.storeName}</TableCell>
                <TableCell>
                    <Chip label={row.source || 'Direct'} size="small" variant="outlined" />
                </TableCell>
                <TableCell>
                    {row.feedbackType || 'General'}
                </TableCell>
                <TableCell>
                    <Chip
                        label={row.category}
                        size="small"
                        variant="outlined"
                    />
                </TableCell>
                <TableCell>
                    <Chip
                        label={row.sentiment || 'Analyzing...'}
                        color={
                            row.sentiment === 'positive' ? 'success' :
                                row.sentiment === 'negative' ? 'error' :
                                    row.sentiment === 'neutral' ? 'warning' : 'default'
                        }
                        size="small"
                    />
                </TableCell>
                <TableCell>{row.rating} ★</TableCell>
                <TableCell>
                    <Chip
                        label={row.status}
                        size="small"
                        color={row.status === 'new' ? 'primary' : 'default'}
                    />
                </TableCell>
            </TableRow>
            <TableRow>
                {/* @ts-ignore */}
                <TableCell sx={{ paddingBottom: 0, paddingTop: 0 }} colSpan={9}>
                    <Collapse in={open} timeout="auto" unmountOnExit>
                        <Box sx={{ margin: 1 }}>
                            <Typography variant="h6" gutterBottom component="div">
                                Feedback Details
                            </Typography>
                            <Grid container spacing={2}>
                                <Grid item xs={12} md={6}>
                                    <Typography variant="subtitle2">Customer Feedback:</Typography>
                                    <Paper variant="outlined" sx={{ p: 2, mb: 2, bgcolor: '#f5f5f5' }}>
                                        {row.feedbackText}
                                    </Paper>
                                    {row.customerName && (
                                        <Box mt={2}>
                                            <Typography variant="subtitle2">Customer Info:</Typography>
                                            <Typography variant="body2">{row.customerName} ({row.customerEmail})</Typography>
                                        </Box>
                                    )}
                                </Grid>
                                <Grid item xs={12} md={6}>
                                    <Typography variant="subtitle2">AI Insights:</Typography>
                                    <Stack direction="row" spacing={1} mb={1}>
                                        {row.keyThemes && (row.keyThemes as any[]).map((theme: string) => (
                                            <Chip key={theme} label={theme} size="small" />
                                        ))}
                                    </Stack>
                                    {(row.aiSummary || row.aiSuggestedResponse) ? (
                                        <Card variant="outlined" sx={{ bgcolor: '#e8f5e9' }}>
                                            <CardContent>
                                                {row.aiSummary && (
                                                    <>
                                                        <Typography variant="caption" fontWeight="bold">Summary:</Typography>
                                                        <Typography variant="body2" paragraph>{row.aiSummary}</Typography>
                                                    </>
                                                )}
                                                {row.aiSuggestedResponse && (
                                                    <>
                                                        <Divider sx={{ my: 1 }} />
                                                        <Typography variant="caption" fontWeight="bold">Suggested Response:</Typography>
                                                        <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                                                            "{row.aiSuggestedResponse}"
                                                        </Typography>
                                                    </>
                                                )}
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        <Typography variant="body2" color="textSecondary">
                                            AI analysis in progress...
                                        </Typography>
                                    )}
                                </Grid>
                            </Grid>
                        </Box>
                    </Collapse>
                </TableCell>
            </TableRow>
        </React.Fragment>
    );
};

const FeedbackList = () => {
    const [feedbacks, setFeedbacks] = useState([]);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [total, setTotal] = useState(0);
    const [showNotification, setShowNotification] = useState(false);
    const [notificationMessage, setNotificationMessage] = useState('');

    // Real-time updates via SSE
    const { connected } = useSSE(useCallback((event: string, data: any) => {
        if (event === 'new_feedback') {
            console.log('📩 New feedback received:', data);
            setNotificationMessage(`New feedback from ${data.storeName || 'a store'}`);
            setShowNotification(true);
            // Refresh feedback list
            fetchFeedback();
        } else if (event === 'feedback_analyzed') {
            console.log('🤖 Feedback analyzed:', data);
            // Update existing feedback item with analysis
            setFeedbacks((prev: any) =>
                prev.map((f: any) =>
                    f.id === data.id
                        ? { ...f, sentiment: data.sentiment, sentimentScore: data.sentimentScore, keyThemes: data.keyThemes, aiSummary: data.aiSummary, aiSuggestedResponse: data.aiSuggestedResponse }
                        : f
                )
            );
        }
    }, []));

    const fetchFeedback = async () => {
        try {
            const res = await api.get('/admin/feedback', {
                params: {
                    page: page + 1,
                    limit: rowsPerPage
                }
            });
            setFeedbacks(res.data.data);
            setTotal(res.data.pagination.total);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        fetchFeedback();
    }, [page, rowsPerPage]);

    const handleChangePage = (event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h4" fontWeight="bold">
                    Feedback Management
                </Typography>
                <Chip
                    label={connected ? "Live Updates" : "Offline"}
                    color={connected ? "success" : "default"}
                    size="small"
                />
            </Box>

            <Snackbar
                open={showNotification}
                autoHideDuration={4000}
                onClose={() => setShowNotification(false)}
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
                <Alert onClose={() => setShowNotification(false)} severity="info" variant="filled">
                    {notificationMessage}
                </Alert>
            </Snackbar>
            <TableContainer component={Paper}>
                <Table aria-label="collapsible table">
                    <TableHead>
                        <TableRow>
                            <TableCell />
                            <TableCell>Date</TableCell>
                            <TableCell>Store</TableCell>
                            <TableCell>Source</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Category</TableCell>
                            <TableCell>Sentiment</TableCell>
                            <TableCell>Rating</TableCell>
                            <TableCell>Status</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {feedbacks.map((row: any) => (
                            <FeedbackRow key={row.id} row={row} />
                        ))}
                    </TableBody>
                </Table>
                <TablePagination
                    rowsPerPageOptions={[5, 10, 25]}
                    component="div"
                    count={total}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={handleChangePage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                />
            </TableContainer>
        </Box>
    );
};

export default FeedbackList;
