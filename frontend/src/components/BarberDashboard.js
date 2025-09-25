import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Phone, User, LogOut, Scissors, Plus, Trash2 } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BarberDashboard = ({ userData, onLogout }) => {
  const [activeTab, setActiveTab] = useState('appointments'); // 'appointments' or 'slots'
  const [appointments, setAppointments] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newSlot, setNewSlot] = useState({
    date: '',
    time: ''
  });

  useEffect(() => {
    loadAppointments();
    loadTimeSlots();
    
    // Set up periodic refresh to sync with customer bookings
    const refreshInterval = setInterval(() => {
      loadAppointments();
      loadTimeSlots();
    }, 10000); // Refresh every 10 seconds
    
    return () => clearInterval(refreshInterval);
  }, []);

  const loadAppointments = async () => {
    try {
      const response = await axios.get(`${API}/appointments/barber/${userData.id}`);
      setAppointments(response.data);
    } catch (error) {
      console.error('Error loading appointments:', error);
    }
  };

  const loadTimeSlots = async () => {
    try {
      const response = await axios.get(`${API}/barbers/${userData.id}/slots`);
      setTimeSlots(response.data);
    } catch (error) {
      console.error('Error loading time slots:', error);
    }
  };

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    
    if (!newSlot.date || !newSlot.time) {
      alert('Please select both date and time');
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API}/barbers/${userData.id}/slots`, newSlot);
      alert('Time slot created successfully!');
      setNewSlot({ date: '', time: '' });
      loadTimeSlots();
    } catch (error) {
      console.error('Error creating slot:', error);
      if (error.response?.status === 400) {
        alert('This time slot already exists');
      } else {
        alert('Error creating time slot. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleSlotAvailability = async (slotId, currentAvailability) => {
    try {
      await axios.put(`${API}/slots/${slotId}/availability`, null, {
        params: { is_available: !currentAvailability }
      });
      loadTimeSlots();
    } catch (error) {
      console.error('Error updating slot availability:', error);
      alert('Error updating slot availability');
    }
  };

  const handleUpdateAppointmentStatus = async (appointmentId, status) => {
    try {
      await axios.put(`${API}/appointments/${appointmentId}/status`, null, {
        params: { status }
      });
      alert(`Appointment ${status} successfully`);
      loadAppointments();
      loadTimeSlots(); // Refresh slots in case availability changed
    } catch (error) {
      console.error('Error updating appointment status:', error);
      alert('Error updating appointment status');
    }
  };

  const generateTimeSlots = () => {
    const today = new Date();
    const slots = [];
    
    // Generate slots for next 7 days
    for (let day = 0; day < 7; day++) {
      const date = new Date(today);
      date.setDate(today.getDate() + day);
      const dateStr = date.toISOString().split('T')[0];
      
      // Working hours: 9 AM to 6 PM, 30-minute intervals
      for (let hour = 9; hour < 18; hour++) {
        for (let minute of [0, 30]) {
          const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
          slots.push({
            date: dateStr,
            time: timeStr,
            label: `${formatDate(dateStr)} at ${formatTime(timeStr)}`
          });
        }
      }
    }
    
    return slots;
  };

  const handleBulkCreateSlots = async () => {
    const confirmation = window.confirm(
      'This will create available time slots for the next 7 days (9 AM - 6 PM, 30-minute intervals). Continue?'
    );
    
    if (!confirmation) return;

    setIsLoading(true);
    try {
      const slots = generateTimeSlots();
      
      // Create slots one by one (could be optimized with bulk endpoint)
      for (const slot of slots) {
        try {
          await axios.post(`${API}/barbers/${userData.id}/slots`, {
            date: slot.date,
            time: slot.time
          });
        } catch (error) {
          // Ignore duplicate slot errors
          if (error.response?.status !== 400) {
            console.error('Error creating slot:', error);
          }
        }
      }
      
      alert('Bulk time slots created successfully!');
      loadTimeSlots();
    } catch (error) {
      console.error('Error in bulk creation:', error);
      alert('Some slots may not have been created. Please check your time slots.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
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

  const getTodayDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  const upcomingAppointments = appointments.filter(apt => apt.status === 'confirmed');
  const todaysSlots = timeSlots.filter(slot => slot.date === getTodayDate());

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
                  {userData?.shop_name || 'WowCut'}
                </h1>
                <p className="text-sm text-gray-600">Barber: {userData?.name}</p>
              </div>
            </div>
            
            <button
              onClick={onLogout}
              className="flex items-center text-gray-600 hover:text-red-600 transition-colors"
              data-testid="barber-logout-btn"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="card text-center">
            <h3 className="text-2xl font-bold text-red-600 mb-2">
              {upcomingAppointments.length}
            </h3>
            <p className="text-gray-600">Upcoming Appointments</p>
          </div>
          
          <div className="card text-center">
            <h3 className="text-2xl font-bold text-red-600 mb-2">
              {todaysSlots.filter(slot => slot.is_available).length}
            </h3>
            <p className="text-gray-600">Available Slots Today</p>
          </div>
          
          <div className="card text-center">
            <h3 className="text-2xl font-bold text-red-600 mb-2">
              {timeSlots.length}
            </h3>
            <p className="text-gray-600">Total Time Slots</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 mb-8 bg-gray-100 p-1 rounded-lg w-fit">
          <button
            onClick={() => setActiveTab('appointments')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === 'appointments'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-red-600'
            }`}
            data-testid="appointments-tab"
          >
            Appointments ({appointments.length})
          </button>
          <button
            onClick={() => setActiveTab('slots')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === 'slots'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-red-600'
            }`}
            data-testid="time-slots-tab"
          >
            Manage Slots
          </button>
        </div>

        {/* Appointments Tab */}
        {activeTab === 'appointments' && (
          <div>
            <h2 className="text-xl font-bold mb-6" style={{color: 'var(--primary-navy)'}}>
              Your Appointments
            </h2>
            
            <div className="space-y-4">
              {appointments.map((appointment) => (
                <div key={appointment.id} className="card">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-3">
                        <h3 className="font-semibold text-lg mr-3" style={{color: 'var(--primary-navy)'}}>
                          {appointment.customer_name}
                        </h3>
                        <span className={`status-${appointment.status}`}>
                          {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                        </span>
                      </div>
                      
                      <div className="grid md:grid-cols-3 gap-4 text-sm text-gray-600 mb-4">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-2" />
                          {formatDate(appointment.appointment_date)}
                        </div>
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-2" />
                          {formatTime(appointment.appointment_time)}
                        </div>
                        <div className="flex items-center">
                          <Phone className="w-4 h-4 mr-2" />
                          <a 
                            href={`tel:${appointment.customer_mobile}`}
                            className="text-red-600 hover:text-red-700"
                          >
                            {appointment.customer_mobile}
                          </a>
                        </div>
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <Scissors className="w-4 h-4 inline mr-2" />
                        Service: {appointment.service_type}
                      </div>
                    </div>
                    
                    {appointment.status === 'confirmed' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateAppointmentStatus(appointment.id, 'completed')}
                          className="btn-primary text-sm px-4 py-2"
                          data-testid={`complete-appointment-${appointment.id}`}
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => handleUpdateAppointmentStatus(appointment.id, 'cancelled')}
                          className="btn-secondary text-sm px-4 py-2"
                          data-testid={`cancel-appointment-${appointment.id}`}
                        >
                          Cancel
                        </button>
                      </div>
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
                  <p className="text-gray-500">
                    Once customers book appointments, they will appear here.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Time Slots Tab */}
        {activeTab === 'slots' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{color: 'var(--primary-navy)'}}>
                Manage Time Slots
              </h2>
              <button
                onClick={handleBulkCreateSlots}
                disabled={isLoading}
                className="btn-primary flex items-center"
                data-testid="bulk-create-slots-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                Generate Week Slots
              </button>
            </div>

            {/* Add New Slot */}
            <div className="card mb-8">
              <h3 className="font-semibold mb-4" style={{color: 'var(--primary-navy)'}}>
                Add New Time Slot
              </h3>
              
              <form onSubmit={handleCreateSlot} className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={newSlot.date}
                    onChange={(e) => setNewSlot(prev => ({...prev, date: e.target.value}))}
                    min={getTodayDate()}
                    className="form-input"
                    required
                    data-testid="new-slot-date"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2" style={{color: 'var(--primary-navy)'}}>
                    Time
                  </label>
                  <input
                    type="time"
                    value={newSlot.time}
                    onChange={(e) => setNewSlot(prev => ({...prev, time: e.target.value}))}
                    className="form-input"
                    required
                    data-testid="new-slot-time"
                  />
                </div>
                
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="btn-primary w-full"
                    data-testid="add-slot-btn"
                  >
                    {isLoading ? 'Adding...' : 'Add Slot'}
                  </button>
                </div>
              </form>
            </div>

            {/* Time Slots List */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg" style={{color: 'var(--primary-navy)'}}>
                Your Time Slots
              </h3>
              
              {timeSlots.map((slot) => (
                <div key={slot.id} className="card">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div>
                        <div className="font-medium" style={{color: 'var(--primary-navy)'}}>
                          {formatDate(slot.date)}
                        </div>
                        <div className="text-sm text-gray-600 flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {formatTime(slot.time)}
                        </div>
                      </div>
                      
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        slot.is_available 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {slot.is_available ? 'Available' : 'Booked'}
                      </span>
                    </div>
                    
                    <button
                      onClick={() => handleToggleSlotAvailability(slot.id, slot.is_available)}
                      className={`text-sm px-4 py-2 rounded-lg font-medium transition-colors ${
                        slot.is_available
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                      data-testid={`toggle-slot-${slot.id}`}
                    >
                      {slot.is_available ? 'Mark Unavailable' : 'Mark Available'}
                    </button>
                  </div>
                </div>
              ))}
              
              {timeSlots.length === 0 && (
                <div className="card text-center py-12">
                  <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">
                    No Time Slots Created
                  </h3>
                  <p className="text-gray-500 mb-6">
                    Create time slots to allow customers to book appointments with you.
                  </p>
                  <button
                    onClick={handleBulkCreateSlots}
                    className="btn-primary"
                    data-testid="create-first-slots-btn"
                  >
                    Generate Week Slots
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

export default BarberDashboard;