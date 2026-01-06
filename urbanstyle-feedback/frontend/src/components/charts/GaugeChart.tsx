import React from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { Gauge } from '@mui/x-charts/Gauge';

interface GaugeChartProps {
    value: number; // 0-100
    title: string;
    height?: number;
}

export const GaugeChart: React.FC<GaugeChartProps> = ({ value, title, height = 200 }) => {
    const theme = useTheme();

    // Determine color based on value
    const getColor = (val: number) => {
        if (val >= 75) return theme.palette.success.main;
        if (val >= 50) return theme.palette.warning.main;
        return theme.palette.error.main;
    };

    return (
        <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
                {title}
            </Typography>
            <Gauge
                value={value}
                valueMin={0}
                valueMax={100}
                height={height}
                startAngle={-110}
                endAngle={110}
                sx={{
                    [`& .MuiGauge-valueArc`]: {
                        fill: getColor(value),
                    },
                    [`& .MuiGauge-referenceArc`]: {
                        fill: theme.palette.divider,
                    },
                }}
                text={({ value }) => `${value}%`}
            />
        </Box>
    );
};

export default GaugeChart;
