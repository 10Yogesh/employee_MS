import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import EmployeeManagementPage from "./pages/EmployeeManagementPage";
import SettingsPage from "./pages/SettingsPage";
import "./App.css";
import EmployeeProvider from "./contexts/EmployeeContext";
import { isAuthenticated, getUserRole } from "./utils/auth";
import DepartmentDistributionReport from './components/DepartmentDistributionReport';


const PrivateRoute = ({ element: Element, roles, ...rest }) => {
  const isAuth = isAuthenticated();
  const userRole = getUserRole();

  return isAuth && roles.includes(userRole) ? (
    <Element {...rest} />
  ) : (
    <Navigate to="/" replace />
  );
};

const App = () => {
  return (
    <EmployeeProvider>
      <Router>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/employeemanagement"
            element={
              <PrivateRoute
                element={EmployeeManagementPage}
                roles={["manager"]}
              />
            }
          />
          
          <Route
            path="/settings"
            element={
              <PrivateRoute
                element={SettingsPage}
                roles={["manager", "employee"]}
              />
            }
          />
          
          
          <Route
            path="/department-reports"
            element={
              <PrivateRoute
                element={DepartmentDistributionReport}
                roles={["manager"]}
              />
            }
          />

          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </EmployeeProvider>
  );
};

export default App;
