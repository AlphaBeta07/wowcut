import React, { useState } from 'react';
import { Scissors, Phone, User } from 'lucide-react';

const CustomerLogin = ({ onLogin }) => {
  const [mobileNumber, setMobileNumber] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!mobileNumber.trim()) {
      alert('Please enter your mobile number');
      return;
    }

    if (mobileNumber.length < 10) {
      alert('Please enter a valid 10-digit mobile number');
      return;
    }

    setIsLoading(true);
    
    try {
      // Simple customer login - just store the data
      const userData = {
        mobile_number: mobileNumber,
        name: name || 'Customer'
      };
      
      onLogin('customer', userData);
    } catch (error) {
      console.error('Login error:', error);
      alert('Login failed. Please try again.');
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
            Customer Login
          </h2>
          <p className="text-gray-600">
            Enter your details to find and book appointments
          </p>
        </div>

        {/* Login Form */}
        <div className="card">
          <form onSubmit={handleLogin} className="space-y-6">
            
            {/* Name Input */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                Name (Optional)
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="form-input pl-12"
                  placeholder="Enter your name"
                  data-testid="customer-name-input"
                />
              </div>
            </div>

            {/* Mobile Number Input */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                Mobile Number *
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="form-input pl-12"
                  placeholder="Enter 10-digit mobile number"
                  required
                  data-testid="customer-mobile-input"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                We'll use this to identify your bookings
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !mobileNumber.trim()}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="customer-login-submit"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="loading-spinner w-5 h-5 mr-2"></div>
                  Logging in...
                </div>
              ) : (
                'Continue as Customer'
              )}
            </button>

            {/* Back Button */}
            <button
              type="button"
              onClick={goBack}
              className="btn-secondary w-full"
              data-testid="customer-login-back"
            >
              Back to Role Selection
            </button>
          </form>
        </div>

        {/* Features Preview */}
        <div className="mt-8 text-center">
          <h3 className="text-lg font-semibold mb-4" style={{color: 'var(--primary-navy)'}}>
            What you can do:
          </h3>
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
              Find nearby barber shops
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
              View available time slots
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
              Book appointments instantly
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
              Manage your bookings
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerLogin;