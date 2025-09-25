import React, { useState, useEffect } from 'react';
import { MapPin, Phone, Clock, Calendar, User, LogOut, Scissors } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CustomerDashboard = ({ userData, onLogout }) => {
  const [activeTab, setActiveTab] = useState('find'); // 'find' or 'appointments'
  const [barbers, setBarbers] = useState([]);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [bookingData, setBookingData] = useState({
    customer_name: userData?.name || 'Customer',
    customer_mobile: userData?.mobile_number || ''
  });

  // Get user location on component mount
  useEffect(() => {
    getCurrentLocation();
    loadAppointments();
  }, []);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(location);
          loadNearbyBarbers(location.lat, location.lng);
        },
        (error) => {
          console.log('Location access denied, loading all barbers');
          loadNearbyBarbers(); // Load without location
        }
      );
    } else {
      loadNearbyBarbers(); // Load without location
    }
  };

  const loadNearbyBarbers = async (lat = null, lng = null) => {
    setIsLoading(true);
    try {
      const params = {};
      if (lat && lng) {
        params.lat = lat;
        params.lng = lng;
        params.radius_km = 20; // 20km radius
      }

      const response = await axios.get(`${API}/barbers/nearby`, { params });
      setBarbers(response.data);
    } catch (error) {
      console.error('Error loading barbers:', error);
      alert('Error loading barbers. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadBarberSlots = async (barberId) => {
    setIsLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await axios.get(`${API}/barbers/${barberId}/slots`);
      
      // Filter available slots from today onwards
      const availableSlots = response.data.filter(slot => 
        slot.is_available && slot.date >= today
      );
      
      setAvailableSlots(availableSlots);
    } catch (error) {
      console.error('Error loading slots:', error);
      alert('Error loading available slots. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadAppointments = async () => {
    try {
      const response = await axios.get(`${API}/appointments/customer/${userData.mobile_number}`);
      setAppointments(response.data);
    } catch (error) {
      console.error('Error loading appointments:', error);
    }
  };

  const handleBarberSelect = (barber) => {
    setSelectedBarber(barber);
    loadBarberSlots(barber.id);
  };

  const handleBookAppointment = async (slot) => {
    if (!bookingData.customer_name.trim()) {
      alert('Please enter your name');
      return;
    }

    setIsLoading(true);
    try {
      const appointmentData = {
        barber_id: selectedBarber.id,
        customer_name: bookingData.customer_name,
        customer_mobile: bookingData.customer_mobile,
        slot_id: slot.id,
        service_type: 'Haircut'
      };

      await axios.post(`${API}/appointments`, appointmentData);
      alert('Appointment booked successfully!');
      
      // Refresh data
      loadBarberSlots(selectedBarber.id);
      loadAppointments();
      setActiveTab('appointments');
    } catch (error) {
      console.error('Error booking appointment:', error);
      alert('Error booking appointment. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    try {
      await axios.put(`${API}/appointments/${appointmentId}/status`, null, {
        params: { status: 'cancelled' }
      });
      alert('Appointment cancelled successfully');
      loadAppointments();
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      alert('Error cancelling appointment. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes));
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Scissors className="w-8 h-8 text-red-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold" style={{color: 'var(--primary-navy)'}}>
                  WowCut
                </h1>
                <p className="text-sm text-gray-600">Welcome, {userData?.name || 'Customer'}</p>
              </div>
            </div>
            
            <button
              onClick={onLogout}
              className="flex items-center text-gray-600 hover:text-red-600 transition-colors"
              data-testid="customer-logout-btn"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex space-x-1 mb-8 bg-gray-100 p-1 rounded-lg w-fit">
          <button
            onClick={() => setActiveTab('find')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === 'find'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-red-600'
            }`}
            data-testid="find-barbers-tab"
          >
            Find Barbers
          </button>
          <button
            onClick={() => setActiveTab('appointments')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === 'appointments'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-red-600'
            }`}
            data-testid="my-appointments-tab"
          >
            My Appointments ({appointments.length})
          </button>
        </div>

        {/* Find Barbers Tab */}
        {activeTab === 'find' && (
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Barbers List */}
            <div>
              <h2 className="text-xl font-bold mb-6" style={{color: 'var(--primary-navy)'}}>
                {userLocation ? 'Nearby Barbers' : 'Available Barbers'}
              </h2>
              
              {isLoading && !selectedBarber ? (
                <div className="text-center py-8">
                  <div className="loading-spinner mx-auto"></div>
                  <p className="text-gray-600 mt-4">Loading barbers...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {barbers.map((barber) => (
                    <div
                      key={barber.id}
                      className={`card cursor-pointer transition-all ${
                        selectedBarber?.id === barber.id ? 'ring-2 ring-red-600' : ''
                      }`}
                      onClick={() => handleBarberSelect(barber)}
                      data-testid={`barber-card-${barber.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-1" style={{color: 'var(--primary-navy)'}}>
                            {barber.shop_name}
                          </h3>
                          <p className="text-gray-600 mb-2">by {barber.name}</p>
                          
                          <div className="flex items-center text-gray-600 mb-2">
                            <MapPin className="w-4 h-4 mr-2" />
                            <span className="text-sm">{barber.address}</span>
                          </div>
                          
                          <div className="flex items-center text-gray-600">
                            <Phone className="w-4 h-4 mr-2" />
                            <span className="text-sm">{barber.mobile_number}</span>
                          </div>
                        </div>
                        
                        {barber.distance_km && (
                          <div className="text-right">
                            <div className="text-sm font-medium text-red-600">
                              {barber.distance_km} km away
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {barbers.length === 0 && !isLoading && (
                    <div className="text-center py-8 text-gray-600">
                      No barbers found in your area.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Booking Panel */}
            <div>
              {selectedBarber ? (
                <div className="space-y-6">
                  <div className="card">
                    <h3 className="font-bold text-lg mb-4" style={{color: 'var(--primary-navy)'}}>
                      Book Appointment at {selectedBarber.shop_name}
                    </h3>
                    
                    {/* Customer Details */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                        Your Name
                      </label>
                      <input
                        type="text"
                        value={bookingData.customer_name}
                        onChange={(e) => setBookingData(prev => ({...prev, customer_name: e.target.value}))}
                        className="form-input"
                        placeholder="Enter your name"
                        data-testid="booking-name-input"
                      />
                    </div>

                    {/* Available Slots */}
                    <div>
                      <h4 className="font-medium mb-3" style={{color: 'var(--primary-navy)'}}>
                        Available Time Slots
                      </h4>
                      
                      {isLoading ? (
                        <div className="text-center py-4">
                          <div className="loading-spinner mx-auto"></div>
                          <p className="text-gray-600 mt-2">Loading slots...</p>
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                          {availableSlots.map((slot) => (
                            <div
                              key={slot.id}
                              className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-red-600 transition-colors"
                            >
                              <div className="flex items-center">
                                <Calendar className="w-4 h-4 text-gray-500 mr-3" />
                                <div>
                                  <div className="font-medium">{formatDate(slot.date)}</div>
                                  <div className="text-sm text-gray-600 flex items-center">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {formatTime(slot.time)}
                                  </div>
                                </div>
                              </div>
                              
                              <button
                                onClick={() => handleBookAppointment(slot)}
                                className="btn-primary text-sm px-4 py-2"
                                disabled={isLoading}
                                data-testid={`book-slot-${slot.id}`}
                              >
                                Book
                              </button>
                            </div>
                          ))}
                          
                          {availableSlots.length === 0 && !isLoading && (
                            <div className="text-center py-4 text-gray-600">
                              No available slots found.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="card text-center py-12">
                  <Scissors className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">
                    Select a Barber
                  </h3>
                  <p className="text-gray-500">
                    Choose a barber from the list to view available time slots and book your appointment.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* My Appointments Tab */}
        {activeTab === 'appointments' && (
          <div className="max-w-4xl">
            <h2 className="text-xl font-bold mb-6" style={{color: 'var(--primary-navy)'}}>
              My Appointments
            </h2>
            
            <div className="space-y-4">
              {appointments.map((appointment) => (
                <div key={appointment.id} className="card">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-2">
                        <h3 className="font-semibold text-lg mr-3" style={{color: 'var(--primary-navy)'}}>
                          {appointment.shop_name || 'Barber Shop'}
                        </h3>
                        <span className={`status-${appointment.status}`}>
                          {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 mb-3">
                        Barber: {appointment.barber_name || 'N/A'}
                      </p>
                      
                      <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-2" />
                          {formatDate(appointment.appointment_date)}
                        </div>
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-2" />
                          {formatTime(appointment.appointment_time)}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="w-4 h-4 mr-2" />
                          {appointment.barber_address || 'Address not available'}
                        </div>
                        <div className="flex items-center">
                          <Scissors className="w-4 h-4 mr-2" />
                          Service: {appointment.service_type}
                        </div>
                      </div>
                    </div>
                    
                    {appointment.status === 'confirmed' && (
                      <button
                        onClick={() => handleCancelAppointment(appointment.id)}
                        className="btn-secondary text-sm px-4 py-2"
                        data-testid={`cancel-appointment-${appointment.id}`}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
              
              {appointments.length === 0 && (
                <div className="card text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">
                    No Appointments Yet
                  </h3>
                  <p className="text-gray-500 mb-6">
                    You haven't booked any appointments yet. Find a barber and book your first appointment!
                  </p>
                  <button
                    onClick={() => setActiveTab('find')}
                    className="btn-primary"
                    data-testid="find-barbers-from-empty"
                  >
                    Find Barbers
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerDashboard;