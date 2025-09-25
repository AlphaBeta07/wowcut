import React, { useState } from 'react';
import { Scissors, Phone, User, MapPin } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BarberLogin = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    mobile_number: '',
    name: '',
    shop_name: '',
    address: ''
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'mobile_number') {
      setFormData(prev => ({
        ...prev,
        [name]: value.replace(/\D/g, '').slice(0, 10)
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.mobile_number.trim()) {
      alert('Please enter your mobile number');
      return;
    }

    if (formData.mobile_number.length < 10) {
      alert('Please enter a valid 10-digit mobile number');
      return;
    }

    if (!isLogin && (!formData.name.trim() || !formData.shop_name.trim() || !formData.address.trim())) {
      alert('Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    
    try {
      if (isLogin) {
        // Login existing barber
        const response = await axios.post(`${API}/auth/barber/login`, null, {
          params: { mobile_number: formData.mobile_number }
        });
        onLogin('barber', response.data.barber);
      } else {
        // Register new barber
        const response = await axios.post(`${API}/auth/barber/register`, formData);
        onLogin('barber', response.data);
      }
    } catch (error) {
      console.error('Authentication error:', error);
      if (error.response?.status === 404 && isLogin) {
        alert('Barber not found. Please register first or check your mobile number.');
      } else if (error.response?.status === 400 && !isLogin) {
        alert('Barber with this mobile number already exists. Please login instead.');
      } else {
        alert('Authentication failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const goBack = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full fade-in">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Scissors className="w-10 h-10 text-red-600 mr-2" />
            <h1 className="text-3xl font-bold" style={{color: 'var(--primary-navy)'}}>
              WowCut
            </h1>
          </div>
          <h2 className="text-xl font-semibold mb-2" style={{color: 'var(--primary-navy)'}}>
            {isLogin ? 'Barber Login' : 'Barber Registration'}
          </h2>
          <p className="text-gray-600">
            {isLogin ? 'Enter your mobile number to access your dashboard' : 'Create your barber profile to get started'}
          </p>
        </div>

        {/* Login/Register Form */}
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Mobile Number Input */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                Mobile Number *
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="tel"
                  name="mobile_number"
                  value={formData.mobile_number}
                  onChange={handleInputChange}
                  className="form-input pl-12"
                  placeholder="Enter 10-digit mobile number"
                  required
                  data-testid="barber-mobile-input"
                />
              </div>
            </div>

            {/* Registration Fields */}
            {!isLogin && (
              <>
                {/* Name Input */}
                <div>
                  <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                    Your Name *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="form-input pl-12"
                      placeholder="Enter your full name"
                      required={!isLogin}
                      data-testid="barber-name-input"
                    />
                  </div>
                </div>

                {/* Shop Name Input */}
                <div>
                  <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                    Shop Name *
                  </label>
                  <div className="relative">
                    <Scissors className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      name="shop_name"
                      value={formData.shop_name}
                      onChange={handleInputChange}
                      className="form-input pl-12"
                      placeholder="Enter your shop name"
                      required={!isLogin}
                      data-testid="barber-shop-input"
                    />
                  </div>
                </div>

                {/* Address Input */}
                <div>
                  <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                    Shop Address *
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      className="form-input pl-12"
                      placeholder="Enter your shop address"
                      required={!isLogin}
                      data-testid="barber-address-input"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !formData.mobile_number.trim()}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="barber-auth-submit"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="loading-spinner w-5 h-5 mr-2"></div>
                  {isLogin ? 'Logging in...' : 'Creating account...'}
                </div>
              ) : (
                isLogin ? 'Login to Dashboard' : 'Create Account'
              )}
            </button>

            {/* Toggle Login/Register */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-red-600 hover:text-red-700 text-sm font-medium"
                data-testid="barber-toggle-mode"
              >
                {isLogin ? "Don't have an account? Register here" : "Already have an account? Login here"}
              </button>
            </div>

            {/* Back Button */}
            <button
              type="button"
              onClick={goBack}
              className="btn-secondary w-full"
              data-testid="barber-auth-back"
            >
              Back to Role Selection
            </button>
          </form>
        </div>

        {/* Features Preview */}
        <div className="mt-8 text-center">
          <h3 className="text-lg font-semibold mb-4" style={{color: 'var(--primary-navy)'}}>
            Barber Dashboard Features:
          </h3>
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
              Manage your available time slots
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
              View incoming appointments
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
              Contact customers directly
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
              Update appointment status
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarberLogin;