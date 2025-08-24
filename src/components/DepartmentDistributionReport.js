import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  Button,
  Box,
  Divider,
  Grid
} from '@mui/material';
import { styled } from '@mui/system';
import * as api from '../services/api';

const StyledCard = styled(Card)(({ theme }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
}));

const StyledCardContent = styled(CardContent)(({ theme }) => ({
  flexGrow: 1,
}));

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  backgroundColor: "#22c55e",
  color: "#0c0a09",
  fontWeight: "bold",
}));


const DepartmentDistributionReport = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reportData, setReportData] = useState([]);

  useEffect(() => {
    fetchDepartmentReport();
  }, []);

  const fetchDepartmentReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getDepartmentDistribution();
      setReportData(response.data || []);
    } catch (error) {
      console.error('Failed to fetch department report:', error);
      setError(error.response?.data?.error || 'Failed to fetch department distribution report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    if (!amount) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };


  const getTotalEmployees = () => {
    return reportData.reduce((total, dept) => total + dept.employee_count, 0);
  };

  const getOverallAverageSalary = () => {
    if (reportData.length === 0) return 0;
    const totalSalary = reportData.reduce((total, dept) => 
      total + (dept.avg_salary * dept.employee_count), 0);
    const totalEmployees = getTotalEmployees();
    return totalEmployees > 0 ? totalSalary / totalEmployees : 0;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress size={50} />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert 
        severity="error" 
        action={
          <Button color="inherit" size="small" onClick={fetchDepartmentReport}>
            Retry
          </Button>
        }
      >
        {error}
      </Alert>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Employee Distribution by Department
      </Typography>
      
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h3" color="primary" fontWeight="bold">
              {getTotalEmployees()}
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Total Employees
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h3" color="secondary" fontWeight="bold">
              {reportData.length}
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Active Departments
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h3" color="success.main" fontWeight="bold">
              {formatCurrency(getOverallAverageSalary())}
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Overall Avg Salary
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {reportData.length === 0 ? (
        <Alert severity="info">
          No department data available. Please add employees first.
        </Alert>
      ) : (
        <Grid container spacing={3}>

          
          <Grid item xs={12}>
            <StyledCard elevation={3}>
              <StyledCardContent>
                <Typography variant="h6" gutterBottom>
                  Department Details
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <TableContainer component={Paper}>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <StyledTableCell>Department</StyledTableCell>
                        <StyledTableCell align="right">Employee Count</StyledTableCell>
                        <StyledTableCell align="right">Average Salary</StyledTableCell>
                        <StyledTableCell align="right">Percentage of Total</StyledTableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {reportData
                        .sort((a, b) => b.employee_count - a.employee_count)
                        .map((dept, index) => {
                          const percentage = ((dept.employee_count / getTotalEmployees()) * 100).toFixed(1);
                          return (
                            <TableRow key={index} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight="medium">
                                  {dept.department}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" fontWeight="bold" color="primary">
                                  {dept.employee_count}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" color="success.main">
                                  {formatCurrency(dept.avg_salary)}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" color="text.secondary">
                                  {percentage}%
                                </Typography>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </StyledCardContent>
            </StyledCard>
          </Grid>
        </Grid>
      )}

     
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
        <Button 
          variant="contained" 
          onClick={fetchDepartmentReport}
          disabled={loading}
          sx={{ backgroundColor: '#22c55e', '&:hover': { backgroundColor: '#1a9f4a' } }}
        >
          Refresh Report
        </Button>
      </Box>
    </Box>
  );
};

export default DepartmentDistributionReport;