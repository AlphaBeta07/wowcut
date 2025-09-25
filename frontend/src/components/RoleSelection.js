import React from 'react';
import { Scissors, MapPin, Clock } from 'lucide-react';

const RoleSelection = ({ onRoleSelect }) => {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-4xl w-full fade-in">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-6">
            <Scissors className="w-12 h-12 text-red-600 mr-3" />
            <h1 className="text-5xl font-bold text-navy-800" style={{color: 'var(--primary-navy)'}}>
              WowCut
            </h1>
          </div>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Your one-stop solution for seamless barber-customer appointment booking. 
            Find nearby barbers or manage your shop with ease.
          </p>
        </div>

        {/* Role Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          
          {/* Customer Card */}
          <div 
            className="card cursor-pointer group text-center hover:scale-105 transition-all duration-300"
            onClick={() => onRoleSelect('customer')}
            data-testid="customer-role-button"
          >
            <div className="mb-6">
              <MapPin className="w-16 h-16 mx-auto mb-4 text-red-600" />
              <h2 className="text-2xl font-bold mb-3" style={{color: 'var(--primary-navy)'}}>
                I'm a Customer
              </h2>
              <p className="text-gray-600 mb-6">
                Find nearby barber shops, book appointments, and manage your bookings effortlessly.
              </p>
            </div>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
                Find nearby barbers on map
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
                Check real-time availability
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
                Book & manage appointments
              </div>
            </div>
            
            <button className="btn-primary w-full group-hover:bg-red-700">
              Continue as Customer
            </button>
          </div>

          {/* Barber Card */}
          <div 
            className="card cursor-pointer group text-center hover:scale-105 transition-all duration-300"
            onClick={() => onRoleSelect('barber')}
            data-testid="barber-role-button"
          >
            <div className="mb-6">
              <Clock className="w-16 h-16 mx-auto mb-4 text-red-600" />
              <h2 className="text-2xl font-bold mb-3" style={{color: 'var(--primary-navy)'}}>
                I'm a Barber
              </h2>
              <p className="text-gray-600 mb-6">
                Manage your shop, set available time slots, and handle customer appointments with ease.
              </p>
            </div>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
                Manage your shop profile
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
                Set available time slots
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-red-600 rounded-full mr-3"></div>
                View & manage bookings
              </div>
            </div>
            
            <button className="btn-primary w-full group-hover:bg-red-700">
              Continue as Barber
            </button>
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold mb-8" style={{color: 'var(--primary-navy)'}}>
            Why Choose WowCut?
          </h3>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="p-6">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-6 h-6 text-red-600" />
              </div>
              <h4 className="font-semibold mb-2" style={{color: 'var(--primary-navy)'}}>Location-Based</h4>
              <p className="text-gray-600 text-sm">Find barbers near you with smart location detection</p>
            </div>
            
            <div className="p-6">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-6 h-6 text-red-600" />
              </div>
              <h4 className="font-semibold mb-2" style={{color: 'var(--primary-navy)'}}>Real-Time Booking</h4>
              <p className="text-gray-600 text-sm">Book appointments instantly with live availability</p>
            </div>
            
            <div className="p-6">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Scissors className="w-6 h-6 text-red-600" />
              </div>
              <h4 className="font-semibold mb-2" style={{color: 'var(--primary-navy)'}}>Easy Management</h4>
              <p className="text-gray-600 text-sm">Simple tools for both customers and barbers</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;