import React from 'react';
import { auth, db } from '../firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { Car, Bike, Users, MapPin, Calendar, Clock, ChevronRight, CheckCircle2, XCircle, AlertCircle, Leaf, Zap, ExternalLink, User, Filter, Search, ArrowUpDown } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { RideRequest, CarpoolOffer } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';

export default function RideHistory() {
  const [rides, setRides] = React.useState<RideRequest[]>([]);
  const [filterType, setFilterType] = React.useState<'all' | 'car' | 'bike'>('all');
  const [filterStatus, setFilterStatus] = React.useState<'all' | 'completed' | 'cancelled' | 'scheduled'>('all');
  const [dateRange, setDateRange] = React.useState<'all' | 'today' | 'week' | 'month'>('all');
  const user = auth.currentUser;

  React.useEffect(() => {
    if (!user) return;

    // Listen for rides
    const ridesQ = query(
      collection(db, 'rides'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeRides = onSnapshot(ridesQ, (snapshot) => {
      setRides(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RideRequest)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'rides');
    });

    return () => {
      unsubscribeRides();
    };
  }, [user]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'cancelled': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'pending': return <Clock className="w-4 h-4 text-amber-500" />;
      case 'scheduled': return <Calendar className="w-4 h-4 text-emerald-500" />;
      case 'ongoing': return <AlertCircle className="w-4 h-4 text-blue-500" />;
      default: return null;
    }
  };

  const filteredRides = rides.filter(ride => {
    const matchesType = filterType === 'all' || ride.type === filterType;
    const matchesStatus = filterStatus === 'all' || ride.status === filterStatus;
    
    let matchesDate = true;
    if (dateRange !== 'all') {
      const rideDate = new Date(ride.createdAt);
      const now = new Date();
      if (dateRange === 'today') {
        matchesDate = rideDate.toDateString() === now.toDateString();
      } else if (dateRange === 'week') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        matchesDate = rideDate >= weekAgo;
      } else if (dateRange === 'month') {
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        matchesDate = rideDate >= monthAgo;
      }
    }
    
    return matchesType && matchesStatus && matchesDate;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-slate-900">Your Green Activity</h1>
        
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2 pr-10 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            >
              <option value="all">All Types</option>
              <option value="car">EV Cab</option>
              <option value="bike">Bike Taxi</option>
            </select>
            <Filter size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2 pr-10 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="scheduled">Scheduled</option>
            </select>
            <ArrowUpDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as any)}
              className="appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2 pr-10 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
            <Calendar size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {filteredRides.length === 0 ? (
          <div className="glass p-12 rounded-[3rem] text-center space-y-4">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
              <Car className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">No matching rides</h3>
            <p className="text-slate-500">Try adjusting your filters to see more of your eco-friendly journey.</p>
          </div>
        ) : (
          filteredRides.map((ride) => (
            <motion.div
              key={ride.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass p-6 rounded-3xl hover:border-emerald-200 transition-all group"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    ride.type === 'car' ? 'bg-emerald-50 text-emerald-600' : 'bg-green-50 text-green-600'
                  }`}>
                    {ride.type === 'car' ? <Zap className="w-6 h-6" /> : <Bike className="w-6 h-6" />}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900">
                        {ride.type === 'car' ? 'Swift EV Cab' : 'EV Bike Taxi'}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-sm text-slate-500">
                        {format(new Date(ride.createdAt), 'MMM dd, hh:mm a')}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 mt-1">
                      <div className="flex items-center space-x-1">
                        {getStatusIcon(ride.status)}
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          {ride.status}
                        </span>
                      </div>
                      {ride.status === 'scheduled' && ride.scheduledTime && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="text-xs font-bold text-emerald-600">
                            Scheduled for {format(new Date(ride.scheduledTime), 'MMM dd, hh:mm a')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-slate-900">₹{ride.fare}</p>
                  <p className="text-xs text-slate-400 uppercase font-bold">Total Fare</p>
                  {ride.pickupLocation && ride.destinationLocation && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&origin=${ride.pickupLocation.lat},${ride.pickupLocation.lng}&destination=${ride.destinationLocation.lat},${ride.destinationLocation.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 uppercase mt-2 hover:underline"
                    >
                      View Route <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100 grid md:grid-cols-3 gap-4">
                <div className="flex items-start space-x-3">
                  <MapPin className="w-4 h-4 text-green-500 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-bold">Pickup</p>
                    <p className="text-sm text-slate-600 line-clamp-1">{ride.pickup}</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <MapPin className="w-4 h-4 text-red-500 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-bold">Destination</p>
                    <p className="text-sm text-slate-600 line-clamp-1">{ride.destination}</p>
                  </div>
                </div>
                {ride.driverName && (
                  <div className="flex items-start space-x-3">
                    <User className="w-4 h-4 text-indigo-500 mt-1 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-400 uppercase font-bold">Driver & Vehicle</p>
                      <p className="text-sm text-slate-600 line-clamp-1">
                        {ride.driverName} • {ride.vehicleModel || 'EV'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
