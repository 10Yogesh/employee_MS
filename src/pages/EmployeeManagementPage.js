import React, { useContext, useEffect } from "react";
import {
  Container,
  Typography,
  Button,
  Divider,
} from "@mui/material";
import { styled } from "@mui/system";
import { EmployeeContext } from "../contexts/EmployeeContext";
import Navbar from "../components/common/Navbar";
import EmployeeList from "../components/EmployeeManagement/EmployeeList";
import EmployeeForm from "../components/EmployeeManagement/EmployeeForm";
import AddEmployeeButton from "../components/EmployeeManagement/AddEmployeeButton";

const StyledContainer = styled(Container)(({ theme }) => ({
  marginTop: theme.spacing(4),
}));

const StyledTypography = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const StyledButton = styled(Button)(({ theme }) => ({
  marginTop: theme.spacing(2),
  backgroundColor: "#22c55e",
  color: "#0c0a09",
  "&:hover": {
    backgroundColor: "#1a9f4a",
  },
}));

const EmployeeManagementPage = () => {
  const { isAddingEmployee, currentEmployee, employees, searchEmployees } =
    useContext(EmployeeContext);
  const [openDialog, setOpenDialog] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");

  useEffect(() => {
    searchEmployees(searchQuery);
  }, [searchQuery, searchEmployees]);

  const handleOpenDialog = () => {
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setMessage("");
  };


  const handleSearch = (query) => {
    setSearchQuery(query);
  };

  return (
    <div>
      <Navbar onSearch={handleSearch} showSearch={true} />
      <StyledContainer>
        <StyledTypography variant="h4">Employee Management</StyledTypography>
        <Divider sx={{ bgcolor: "black", height: "2px", mt: 3, mb: 4 }} />
        <AddEmployeeButton />
        {(isAddingEmployee || currentEmployee) && <EmployeeForm />}
        <Divider sx={{ bgcolor: "black", height: "2px", mt: 5, mb: 3 }} />
        <EmployeeList employees={employees} />

        <Divider sx={{ bgcolor: "black", height: "2px", mt: 5, mb: 2 }} />
        

        
      </StyledContainer>
    </div>
  );
};

export default EmployeeManagementPage;
