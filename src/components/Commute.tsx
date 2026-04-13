import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, deleteDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { toast } from 'react-hot-toast';
import { Calendar, Clock, MapPin, Plus, Trash2, Pause, Play, CheckCircle, Leaf, Zap, Car, Bike, Users, Music, VolumeX, Search, Loader2, CigaretteOff, Tag, Star, Navigation } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';

interface CommuteSubscription {
  id: string;
  userId: string;
  pickup: string;
  destination: string;
  pickupTime: string;
  dropTime: string;
  daysPerMonth: number;
  vehicleType: 'car' | 'bike';
  distance: number;
  status: 'active' | 'paused' | 'cancelled';
  price: number;
  createdAt: any;
  preferences?: {
    sameGender: boolean;
    nonSmoking: boolean;
    quietRide: boolean;
    musicGenre: string;
  };
  userGender?: string;
  promoCode?: string;
  discountAmount?: number;
}

interface Match {
  id: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  rating?: number;
  proximity?: number;
  pickup: string;
  destination: string;
  pickupTime: string;
  preferences: {
    sameGender: boolean;
    nonSmoking: boolean;
    quietRide: boolean;
    musicGenre: string;
  };
  userGender?: string;
}

export default function Commute() {
  const [subscriptions, setSubscriptions] = useState<CommuteSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Form state
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [pickupTime, setPickupTime] = useState('08:00');
  const [dropTime, setDropTime] = useState('17:00');
  const [daysPerMonth, setDaysPerMonth] = useState(20);
  const [vehicleType, setVehicleType] = useState<'car' | 'bike'>('car');
  const [distance, setDistance] = useState(5);

  // Preference state
  const [nonSmoking, setNonSmoking] = useState(true);
  const [quietRide, setQuietRide] = useState(false);
  const [musicGenre, setMusicGenre] = useState('None');
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [isPromoApplied, setIsPromoApplied] = useState(false);

  const musicGenres = ['None', 'Pop', 'Rock', 'Jazz', 'Classical', 'Lo-fi', 'Electronic', 'Indie'];

  const calculatePrice = (dist: number, type: 'car' | 'bike', days: number) => {
    let dailyRate = 0;
    if (type === 'car') {
      dailyRate = dist <= 2 ? 35 : 35 + (dist - 2) * 15;
    } else {
      dailyRate = dist <= 2 ? 19 : 19 + (dist - 2) * 8.5;
    }
    return dailyRate * days;
  };

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'commuteSubscriptions'),
      where('userId', '==', auth.currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const subs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CommuteSubscription[];
      setSubscriptions(subs);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'commuteSubscriptions');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    try {
      const basePrice = calculatePrice(distance, vehicleType, daysPerMonth);
      const finalPrice = basePrice - discount;
      
      await addDoc(collection(db, 'commuteSubscriptions'), {
        userId: auth.currentUser.uid,
        pickup,
        destination,
        pickupTime,
        dropTime,
        daysPerMonth,
        vehicleType,
        distance,
        status: 'active',
        price: finalPrice,
        promoCode: isPromoApplied ? promoCode : null,
        discountAmount: discount,
        preferences: {
          nonSmoking,
          quietRide,
          musicGenre
        },
        createdAt: serverTimestamp()
      });

      toast.success("Commute subscription created successfully!");
      setShowAddForm(false);
      resetForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'commuteSubscriptions');
    }
  };

  const resetForm = () => {
    setPickup('');
    setDestination('');
    setPickupTime('08:00');
    setDropTime('17:00');
    setDaysPerMonth(20);
    setVehicleType('car');
    setDistance(5);
    setNonSmoking(true);
    setQuietRide(false);
    setMusicGenre('None');
    setPromoCode('');
    setDiscount(0);
    setIsPromoApplied(false);
  };

  const applyPromoCode = () => {
    const code = promoCode.toUpperCase();
    if (code === 'GREEN50') {
      const basePrice = calculatePrice(distance, vehicleType, daysPerMonth);
      setDiscount(Math.floor(basePrice * 0.5));
      setIsPromoApplied(true);
      toast.success('Promo code applied! 50% discount.');
    } else if (code === 'ECO100') {
      setDiscount(100);
      setIsPromoApplied(true);
      toast.success('Promo code applied! ₹100 discount.');
    } else {
      toast.error('Invalid promo code');
      setDiscount(0);
      setIsPromoApplied(false);
    }
  };

  const toggleStatus = async (sub: CommuteSubscription) => {
    try {
      const newStatus = sub.status === 'active' ? 'paused' : 'active';
      await updateDoc(doc(db, 'commuteSubscriptions', sub.id), {
        status: newStatus
      });
      toast.success(`Subscription ${newStatus === 'active' ? 'resumed' : 'paused'}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `commuteSubscriptions/${sub.id}`);
    }
  };

  const deleteSubscription = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this subscription?")) return;
    try {
      await deleteDoc(doc(db, 'commuteSubscriptions', id));
      toast.success("Subscription deleted");
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `commuteSubscriptions/${id}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Green Commute</h1>
          <p className="text-slate-500">Manage your recurring zero-emission office or school trips</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors shadow-sm"
        >
          {showAddForm ? 'Cancel' : <><Plus size={20} /> New Commute</>}
        </button>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100 mb-8"
          >
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <Leaf className="text-emerald-600" />
              Setup Recurring Eco-Commute
            </h2>
            <form onSubmit={handleAddSubscription} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Pickup Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 text-slate-400" size={18} />
                    <input
                      required
                      type="text"
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      placeholder="Home address"
                      className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Destination Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 text-slate-400" size={18} />
                    <input
                      required
                      type="text"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="Office or School address"
                      className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Pickup Time</label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-3 text-slate-400" size={18} />
                      <input
                        required
                        type="time"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Drop-off Time</label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-3 text-slate-400" size={18} />
                      <input
                        required
                        type="time"
                        value={dropTime}
                        onChange={(e) => setDropTime(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Working Days per Month</label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="31"
                    value={daysPerMonth}
                    onChange={(e) => setDaysPerMonth(parseInt(e.target.value))}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Estimated Distance (km)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.1"
                    value={distance}
                    onChange={(e) => setDistance(parseFloat(e.target.value))}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-3">Vehicle Type</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setVehicleType('car')}
                    className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${
                      vehicleType === 'car'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    <Car size={24} />
                    <div className="text-left">
                      <p className="font-bold">EV Car</p>
                      <p className="text-[10px] opacity-70 leading-tight">₹35 (1st 2km) + ₹15/km</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVehicleType('bike')}
                    className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${
                      vehicleType === 'bike'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    <Bike size={24} />
                    <div className="text-left">
                      <p className="font-bold">EV Bike</p>
                      <p className="text-[10px] opacity-70 leading-tight">₹19 (1st 2km) + ₹8.5/km</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="md:col-span-2 space-y-4">
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Ride Preferences</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-slate-500 font-bold uppercase">Music Preference</label>
                    <select 
                      value={musicGenre}
                      onChange={(e) => setMusicGenre(e.target.value)}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                    >
                      {musicGenres.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setNonSmoking(!nonSmoking)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full border-2 transition-all text-sm font-medium ${
                      nonSmoking ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-100 text-slate-500'
                    }`}
                  >
                    <CigaretteOff size={16} />
                    Non-Smoking
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuietRide(!quietRide)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full border-2 transition-all text-sm font-medium ${
                      quietRide ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-100 text-slate-500'
                    }`}
                  >
                    <VolumeX size={16} />
                    Quiet Ride
                  </button>
                </div>
              </div>

              <div className="md:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Price Breakdown</h3>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Base Fare</p>
                    <p className="text-xl font-bold text-slate-700">₹{vehicleType === 'car' ? '35' : '19'}</p>
                    <p className="text-[10px] text-slate-400">Covers first 2 KM</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Distance Fare</p>
                    <p className="text-xl font-bold text-slate-700">₹{((distance > 2 ? (distance - 2) * (vehicleType === 'car' ? 15 : 8.5) : 0)).toFixed(2)}</p>
                    <p className="text-[10px] text-slate-400">₹{vehicleType === 'car' ? '15' : '8.5'}/km after 2 KM</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Daily Total</p>
                    <p className="text-xl font-bold text-slate-700">₹{(calculatePrice(distance, vehicleType, daysPerMonth) / daysPerMonth).toFixed(2)}</p>
                    <p className="text-[10px] text-slate-400">Estimated per day</p>
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 flex flex-col sm:flex-row items-center justify-between bg-emerald-50 p-6 rounded-3xl border border-emerald-100 gap-6">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                    <Zap size={32} />
                  </div>
                  <div>
                    <p className="text-xs text-emerald-600 font-bold uppercase tracking-widest">Monthly Subscription Price</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-5xl font-black text-emerald-900">₹{(calculatePrice(distance, vehicleType, daysPerMonth) - discount).toLocaleString()}</p>
                      {discount > 0 && (
                        <p className="text-lg text-slate-400 line-through">₹{calculatePrice(distance, vehicleType, daysPerMonth).toLocaleString()}</p>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col gap-2 w-full sm:w-auto">
                  <div className="flex gap-2">
                    <div className="relative flex-grow">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        type="text"
                        placeholder="Promo Code"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        className="pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm w-full"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={applyPromoCode}
                      className="bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all"
                    >
                      Apply
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-emerald-600 text-white px-10 py-4 rounded-2xl font-bold text-lg hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 active:scale-95"
                  >
                    Confirm & Pay
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <Leaf className="mx-auto text-slate-300 mb-4" size={48} />
          <h3 className="text-lg font-medium text-slate-900">No active green commutes</h3>
          <p className="text-slate-500 max-w-xs mx-auto mt-2">
            Setup a recurring zero-emission commute to save time and get a fixed monthly price.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {subscriptions.map((sub) => (
            <motion.div
              layout
              key={sub.id}
              className={`bg-white p-6 rounded-2xl shadow-sm border transition-all ${
                sub.status === 'paused' ? 'border-slate-200 opacity-75' : 'border-emerald-100'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    sub.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {sub.status}
                  </span>
                  <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                    {sub.vehicleType === 'car' ? <Car size={10} /> : <Bike size={10} />}
                    {sub.vehicleType}
                  </span>
                  <span className="text-slate-400 text-[10px] font-medium uppercase tracking-wider">
                    {sub.distance} km
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleStatus(sub)}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600"
                    title={sub.status === 'active' ? 'Pause' : 'Resume'}
                  >
                    {sub.status === 'active' ? <Pause size={18} /> : <Play size={18} />}
                  </button>
                  <button
                    onClick={() => deleteSubscription(sub.id)}
                    className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-500"
                    title="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-start gap-3">
                  <div className="mt-1 w-2 h-2 rounded-full bg-green-500" />
                  <div>
                    <p className="text-xs text-slate-400 font-medium uppercase">Pickup</p>
                    <p className="text-slate-700 font-medium">{sub.pickup}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Clock size={12} /> {sub.pickupTime}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-1 w-2 h-2 rounded-full bg-red-500" />
                  <div>
                    <p className="text-xs text-slate-400 font-medium uppercase">Destination</p>
                    <p className="text-slate-700 font-medium">{sub.destination}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Clock size={12} /> {sub.dropTime}
                    </p>
                  </div>
                </div>
              </div>

              {sub.preferences && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {sub.preferences.nonSmoking && (
                    <span className="flex items-center gap-1 text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-full font-bold uppercase tracking-wider">
                      <CigaretteOff size={10} /> No Smoking
                    </span>
                  )}
                  {sub.preferences.quietRide && (
                    <span className="flex items-center gap-1 text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-full font-bold uppercase tracking-wider">
                      <VolumeX size={10} /> Quiet Ride
                    </span>
                  )}
                  {sub.preferences.musicGenre !== 'None' && (
                    <span className="flex items-center gap-1 text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-full font-bold uppercase tracking-wider">
                      <Music size={10} /> {sub.preferences.musicGenre}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-3 pt-4 border-t border-slate-50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-medium">{sub.daysPerMonth} Days / Month</p>
                    <p className="text-xl font-bold text-slate-900">₹{sub.price}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
