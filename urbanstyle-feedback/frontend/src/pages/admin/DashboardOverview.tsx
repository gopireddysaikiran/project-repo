import { useEffect, useState, useCallback } from 'react';
import {
    Grid, Paper, Typography, Box, Card, CardContent, CircularProgress,
    Chip, Stack
} from '@mui/material';
import { api } from '../../services/api';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { LineChart } from '@mui/x-charts/LineChart';
import GaugeChart from '../../components/charts/GaugeChart';
import { useSSE } from '../../hooks/useSSE';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import FeedbackIcon from '@mui/icons-material/Feedback';
import StarIcon from '@mui/icons-material/Star';
import TodayIcon from '@mui/icons-material/Today';

const DashboardOverview = () => {
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const fetchStats = useCallback(async () => {
        try {
            const response = await api.get('/admin/dashboard/stats');
            setStats(response.data);
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch dashboard stats', error);
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStats();
    }, [fetchStats, refreshTrigger]);

    // Real-time updates via SSE
    useSSE((event: { type: string; data: any }) => {
        if (event.type === 'dashboard_stats') {
            console.log('Received real-time stats update:', event.data);
            setStats(event.data);
        }
        if (event.type === 'new_feedback' || event.type === 'feedback_analyzed') {
            // Trigger refetch since stats are not sent directly
            setRefreshTrigger(prev => prev + 1);
        }
    });

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
                <CircularProgress />
            </Box>
        );
    }

    // Default empty structures to prevent crashes
    const categoryData = stats?.categoryBreakdown || [];
    const categoryLabels = categoryData.map((c: any) => c.category);

    // Safety check for category data for chart
    const safeCategoryLabels = categoryLabels.length > 0 ? categoryLabels : ['No Data'];
    const safeCategoryValues = categoryData.length > 0 ? categoryData.map((c: any) => c.count) : [0];

    const feedbackTypes = stats?.feedbackTypeBreakdown || [];
    const safeTypeLabels = feedbackTypes.length > 0 ? feedbackTypes.map((t: any) => t.feedbackType) : ['No Data'];
    const safeTypeValues = feedbackTypes.length > 0 ? feedbackTypes.map((t: any) => t._count) : [0];

    // Trend Data
    const trendData = stats?.trend || [];
    const trendLabels = trendData.map((t: any) => t.date);
    const trendValues = trendData.map((t: any) => t.count);

    return (
        <Grid container spacing={3}>
            {/* KPI Cards */}
            <Grid item xs={12} sm={6} md={3}>
                <Card sx={{ bgcolor: '#e3f2fd' }}>
                    <CardContent>
                        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
                            <FeedbackIcon color="primary" />
                            <Typography variant="body2" color="textSecondary">Total Feedback</Typography>
                        </Stack>
                        <Typography variant="h3" fontWeight="bold">
                            {stats?.totalFeedback || 0}
                        </Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
                <Card sx={{ bgcolor: '#f3e5f5' }}>
                    <CardContent>
                        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
                            <StarIcon color="secondary" />
                            <Typography variant="body2" color="textSecondary">Avg Rating</Typography>
                        </Stack>
                        <Typography variant="h3" fontWeight="bold">
                            {Number(stats?.averageRating || 0).toFixed(1)}★
                        </Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
                <Card sx={{ bgcolor: '#e8f5e9' }}>
                    <CardContent>
                        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
                            <TrendingUpIcon color="success" />


                            <Typography variant="body2" color="textSecondary">Satisfaction</Typography>
                        </Stack>
                        <Typography variant="h3" fontWeight="bold">
                            {Math.round(stats?.satisfactionScore || 0)}%
                        </Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
                <Card sx={{ bgcolor: '#fff3e0' }}>
                    <CardContent>
                        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
                            <TodayIcon color="warning" />
                            <Typography variant="body2" color="textSecondary">Today</Typography>
                        </Stack>
                        <Typography variant="h3" fontWeight="bold">
                            {stats?.todayCount || 0}
                        </Typography>
                    </CardContent>
                </Card>
            </Grid>

            {/* Satisfaction Gauge */}
            <Grid item xs={12} md={4}>
                <Paper sx={{ p: 3, height: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography variant="h6" gutterBottom>Customer Satisfaction Score</Typography>
                    <GaugeChart value={stats?.satisfactionScore || 0} />
                </Paper>
            </Grid>

            {/* Sentiment Pie Chart */}
            <Grid item xs={12} md={4}>
                <Paper sx={{ p: 3, height: 400 }}>
                    <Typography variant="h6" gutterBottom>Sentiment Distribution</Typography>
                    <PieChart
                        series={[
                            {
                                data: [
                                    { id: 0, value: (stats?.sentimentBreakdown?.positive || 0), label: 'Positive', color: '#4caf50' },
                                    { id: 1, value: (stats?.sentimentBreakdown?.neutral || 0), label: 'Neutral', color: '#ff9800' },
                                    { id: 2, value: (stats?.sentimentBreakdown?.negative || 0), label: 'Negative', color: '#f44336' },
                                ],
                                highlightScope: { faded: 'global', highlighted: 'item' },
                                faded: { innerRadius: 30, additionalRadius: -30, color: 'gray' },
                            }
                        ]}
                        height={300}
                        slotProps={{
                            legend: { direction: 'row', position: { vertical: 'bottom', horizontal: 'middle' } },
                        }}
                    />
                </Paper>
            </Grid>

            {/* Positive vs Negative Comparison Bar Chart */}
            <Grid item xs={12} md={4}>
                <Paper sx={{ p: 3, height: 400 }}>
                    <Typography variant="h6" gutterBottom>Positive vs Negative</Typography>
                    <BarChart
                        xAxis={[{ scaleType: 'band', data: ['Positive', 'Negative'] }]}
                        series={[
                            {
                                data: [(stats?.sentimentBreakdown?.positive || 0), (stats?.sentimentBreakdown?.negative || 0)],
                                color: '#2196f3'
                            }
                        ]}
                        height={300}
                    />
                </Paper>
            </Grid>

            {/* Feedback Channels (Pie) */}
            <Grid item xs={12} md={4}>
                <Paper sx={{ p: 3, height: 400 }}>
                    <Typography variant="h6" gutterBottom>Feedback Channels</Typography>
                    {stats?.channelBreakdown && stats.channelBreakdown.length > 0 ? (
                        <PieChart
                            series={[
                                {
                                    data: stats.channelBreakdown.map((item: any, index: number) => ({
                                        id: index,
                                        value: item._count,
                                        label: item.source.replace('_', ' ').toUpperCase()
                                    })),
                                    innerRadius: 30,
                                    paddingAngle: 5,
                                    cornerRadius: 5
                                }
                            ]}
                            height={300}
                            slotProps={{
                                legend: { hidden: true }
                            }}
                        />
                    ) : (
                        <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                            <Typography color="textSecondary">No channel data available</Typography>
                        </Box>
                    )}
                </Paper>
            </Grid>

            {/* Feedback Types (Bar) */}
            <Grid item xs={12} md={4}>
                <Paper sx={{ p: 3, height: 400 }}>
                    <Typography variant="h6" gutterBottom>Feedback Types</Typography>
                    <BarChart
                        xAxis={[{ scaleType: 'band', data: safeTypeLabels }]}
                        series={[{ data: safeTypeValues, color: '#ed6c02' }]}
                        height={300}
                    />
                </Paper>
            </Grid>

            {/* Feedback by Category (Bar) */}
            <Grid item xs={12} md={4}>
                <Paper sx={{ p: 3, height: 400 }}>
                    <Typography variant="h6" gutterBottom>Feedback by Category</Typography>
                    <BarChart
                        xAxis={[{ scaleType: 'band', data: safeCategoryLabels }]}
                        series={[{ data: safeCategoryValues, color: '#9c27b0' }]}
                        height={300}
                    />
                </Paper>
            </Grid>

            {/* Trend Line Chart */}
            <Grid item xs={12}>
                <Paper sx={{ p: 3, height: 400 }}>
                    <Typography variant="h6" gutterBottom>Feedback Trend (Last 14 Days)</Typography>
                    {trendData.length > 0 ? (
                        <LineChart
                            xAxis={[{ scaleType: 'point', data: trendLabels }]}
                            series={[
                                {
                                    data: trendValues,
                                    area: true,
                                    color: '#4caf50',
                                    showMark: true
                                }
                            ]}
                            height={300}
                        />
                    ) : (
                        <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                            <Typography color="textSecondary">No trend data available</Typography>
                        </Box>
                    )}
                </Paper>
            </Grid>
        </Grid>
    );
};

export default DashboardOverview;
