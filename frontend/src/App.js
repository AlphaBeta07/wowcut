import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';

// Components
import RoleSelection from './components/RoleSelection';
import CustomerDashboard from './components/CustomerDashboard';
import BarberDashboard from './components/BarberDashboard';
import BarberLogin from './components/BarberLogin';
import CustomerLogin from './components/CustomerLogin';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [userType, setUserType] = useState(null); // 'customer' or 'barber'
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userData, setUserData] = useState(null);

  // Initialize sample data on app load
  useEffect(() => {
    const initializeApp = async () => {
      try {
        await axios.post(`${API}/sample-data`);
        console.log('Sample data initialized');
      } catch (error) {
        console.error('Error initializing sample data:', error);
      }
    };

    initializeApp();
  }, []);

  const handleRoleSelection = (type) => {
    setUserType(type);
  };

  const handleLogin = (type, userData) => {
    setIsAuthenticated(true);
    setUserData(userData);
    setUserType(type);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserData(null);
    setUserType(null);
  };

  return (
    <div className="App">
      <Router>
        <Routes>
          <Route 
            path="/" 
            element={
              !userType ? (
                <RoleSelection onRoleSelect={handleRoleSelection} />
              ) : !isAuthenticated ? (
                userType === 'customer' ? (
                  <CustomerLogin onLogin={handleLogin} />
                ) : (
                  <BarberLogin onLogin={handleLogin} />
                )
              ) : (
                <Navigate 
                  to={userType === 'customer' ? '/customer' : '/barber'} 
                  replace 
                />
              )
            } 
          />
          
          <Route 
            path="/customer" 
            element={
              isAuthenticated && userType === 'customer' ? (
                <CustomerDashboard 
                  userData={userData} 
                  onLogout={handleLogout}
                />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
          
          <Route 
            path="/barber" 
            element={
              isAuthenticated && userType === 'barber' ? (
                <BarberDashboard 
                  userData={userData} 
                  onLogout={handleLogout}
                />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App;