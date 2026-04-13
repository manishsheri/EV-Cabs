import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, doc, updateDoc, orderBy, limit } from 'firebase/firestore';
import { MapPin, Navigation, Car, Bike, Clock, CreditCard, CheckCircle2, XCircle, Map as MapIcon, Leaf, Zap, Sparkles, Loader2, VolumeX, Users, Music, CigaretteOff, Tag, Wallet, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { RideRequest } from '../types';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import ReviewModal from './ReviewModal';
import CancelRideModal from './CancelRideModal';
import { GoogleGenAI } from "@google/genai";
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';
import { Loader } from '@googlemaps/js-api-loader';

declare const google: any;

// Fix Leaflet marker icons
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

const carIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/3202/3202926.png',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const bikeIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/2972/2972185.png',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const pickupIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/1673/1673188.png',
  iconSize: [35, 35],
  iconAnchor: [17, 35],
});

const destIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/1673/1673221.png',
  iconSize: [35, 35],
  iconAnchor: [17, 35],
});

function MapUpdater({ center, zoom = 15, bounds }: { center?: [number, number], zoom?: number, bounds?: L.LatLngBoundsExpression }) {
  const map = useMap();
  React.useEffect(() => {
    if (bounds) {
      map.flyToBounds(bounds, { padding: [50, 50], duration: 1.5 });
    } else if (center) {
      map.flyTo(center, zoom, { duration: 1.5 });
    }
  }, [center, zoom, bounds, map]);
  return null;
}

export default function CabBooking() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialType = searchParams.get('type') as 'car' | 'bike' || 'car';
  
  const [type, setType] = React.useState<'car' | 'bike'>(initialType);
  const [pickup, setPickup] = React.useState('');
  const [destination, setDestination] = React.useState('');
  const [isScheduled, setIsScheduled] = React.useState(false);
  const [scheduledTime, setScheduledTime] = React.useState('');
  const [bookingStatus, setBookingStatus] = React.useState<'idle' | 'searching' | 'confirmed' | 'ongoing' | 'completed'>('idle');
  const [currentRide, setCurrentRide] = React.useState<RideRequest | null>(null);
  const [eta, setEta] = React.useState<number | null>(null);
  const [showReviewModal, setShowReviewModal] = React.useState(false);
  const [showCancelModal, setShowCancelModal] = React.useState(false);
  const [driverPos, setDriverPos] = React.useState<[number, number]>([12.9716, 77.5946]); // Bangalore center
  const [pickupPos, setPickupPos] = React.useState<[number, number]>([12.9716, 77.5946]);
  const [destPos, setDestPos] = React.useState<[number, number]>([12.9750, 77.6000]);
  const [routeInsight, setRouteInsight] = React.useState<string | null>(null);
  const [isGeneratingInsight, setIsGeneratingInsight] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<string[]>([]);
  const [estimatedFare, setEstimatedFare] = React.useState<number | null>(null);
  const [trafficLevel, setTrafficLevel] = React.useState<'Low' | 'Moderate' | 'High'>('Moderate');
  const [distanceKm, setDistanceKm] = React.useState<number | null>(null);
  const [promoCode, setPromoCode] = React.useState('');
  const [discount, setDiscount] = React.useState(0);
  const [isPromoApplied, setIsPromoApplied] = React.useState(false);
  const [paymentMethod, setPaymentMethod] = React.useState<'wallet' | 'upi' | 'card'>('wallet');
  const [driverETA, setDriverETA] = React.useState<number | null>(null);

  const musicGenres = ['None', 'Pop', 'Rock', 'Jazz', 'Classical', 'Lo-fi', 'Electronic', 'Indie'];

  const pickupInputRef = React.useRef<HTMLInputElement>(null);
  const destInputRef = React.useRef<HTMLInputElement>(null);

  const calculateEstimatedFare = (dist: number, vehicleType: 'car' | 'bike', traffic: string) => {
    let baseFare = 0;
    let perKm = 0;
    
    if (vehicleType === 'car') {
      baseFare = 35;
      perKm = 15;
    } else {
      baseFare = 19;
      perKm = 8.5;
    }

    const distanceFare = dist <= 2 ? 0 : (dist - 2) * perKm;
    const trafficMultiplier = traffic === 'High' ? 1.5 : traffic === 'Moderate' ? 1.2 : 1.0;
    
    return Math.round((baseFare + distanceFare) * trafficMultiplier);
  };

  React.useEffect(() => {
    const apiKey = (import.meta as any).env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      console.warn("Google Maps API key is missing. Please set VITE_GOOGLE_MAPS_API_KEY in your environment.");
      return;
    }

    const loader = new Loader({
      apiKey: apiKey,
      version: "weekly",
      libraries: ["places"]
    });

    (loader as any).load().then((google: any) => {
      const initAutocomplete = (input: HTMLInputElement, type: 'pickup' | 'destination') => {
        const autocomplete = new google.maps.places.Autocomplete(input, {
          types: ['address'],
          componentRestrictions: { country: 'IN' } // Restricting to India for demo
        });

        autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();
          if (!place.geometry || !place.geometry.location) return;

          const pos: [number, number] = [place.geometry.location.lat(), place.geometry.location.lng()];
          const address = place.formatted_address || place.name || '';

          if (type === 'pickup') {
            setPickup(address);
            setPickupPos(pos);
          } else {
            setDestination(address);
            setDestPos(pos);
          }
        });
      };

      if (pickupInputRef.current) initAutocomplete(pickupInputRef.current, 'pickup');
      if (destInputRef.current) initAutocomplete(destInputRef.current, 'destination');
    }).catch(e => {
      console.error("Google Maps load error:", e);
      toast.error("Google Maps failed to load. Check your API key configuration.");
    });
  }, []);

  React.useEffect(() => {
    if (pickupPos && destPos) {
      // Calculate simple distance
      const dist = Math.sqrt(
        Math.pow(pickupPos[0] - destPos[0], 2) + 
        Math.pow(pickupPos[1] - destPos[1], 2)
      ) * 111; // Approx km
      
      setDistanceKm(dist);
      const fare = calculateEstimatedFare(dist, type, trafficLevel);
      setEstimatedFare(fare);
    }
  }, [pickupPos, destPos, type, trafficLevel]);

  const user = auth.currentUser;

  const generateSuggestions = async (recentRides: RideRequest[]) => {
    if (recentRides.length === 0) return;
    try {
      const destinations = Array.from(new Set(recentRides.map(r => r.destination))).slice(0, 5);
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Based on these recent destinations: ${destinations.join(', ')}, suggest 3 likely next destinations in a similar city context. Return only a comma-separated list of 3 destination names.`,
      });
      const suggestedList = response.text.split(',').map(s => s.trim()).filter(s => s.length > 0);
      setSuggestions(suggestedList);
    } catch (error) {
      console.error('Suggestions error:', error);
    }
  };

  const generateRouteInsight = async (p: string, d: string) => {
    if (!p || !d) return;
    setIsGeneratingInsight(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Provide a very short (1 sentence) eco-insight about a trip from "${p}" to "${d}" in an Electric Vehicle. Focus on CO2 savings or a fun sustainability fact. Use an emoji.`,
      });
      setRouteInsight(response.text);
    } catch (error) {
      console.error('Insight error:', error);
      setRouteInsight(null);
    } finally {
      setIsGeneratingInsight(false);
    }
  };

  React.useEffect(() => {
    if (!user) return;

    // Listen for active rides
    const q = query(
      collection(db, 'rides'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const rides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RideRequest));
      
      // Generate suggestions if we have history
      if (rides.length > 0 && suggestions.length === 0) {
        generateSuggestions(rides);
      }

      // Filter for active rides for the map/status
      const activeRides = rides.filter(r => ['pending', 'accepted', 'ongoing', 'completed'].includes(r.status));
      if (activeRides.length > 0) {
        const ride = activeRides[0];
        setCurrentRide(ride);
        
        if (ride.status === 'pending') setBookingStatus('searching');
        else if (ride.status === 'accepted') setBookingStatus('confirmed');
        else if (ride.status === 'ongoing') setBookingStatus('ongoing');
        else if (ride.status === 'completed' && !ride.passengerRated) {
          setBookingStatus('completed');
          setShowReviewModal(true);
        } else if (ride.status === 'completed' && ride.passengerRated) {
          setBookingStatus('idle');
          setCurrentRide(null);
        }

        if (ride.pickupLocation) setPickupPos([ride.pickupLocation.lat, ride.pickupLocation.lng]);
        if (ride.destinationLocation) setDestPos([ride.destinationLocation.lat, ride.destinationLocation.lng]);

        if (ride.driverLocation) {
          setDriverPos([ride.driverLocation.lat, ride.driverLocation.lng]);
          
          // Calculate ETA
          if (ride.status === 'accepted' && ride.pickupLocation) {
            const distance = Math.sqrt(
              Math.pow(ride.driverLocation.lat - ride.pickupLocation.lat, 2) + 
              Math.pow(ride.driverLocation.lng - ride.pickupLocation.lng, 2)
            );
            const trafficFactor = 2.5 + (Math.random() * 0.5);
            setEta(Math.max(1, Math.ceil(distance * 100 * trafficFactor)));
          } else if (ride.status === 'ongoing' && ride.destinationLocation) {
            const distance = Math.sqrt(
              Math.pow(ride.driverLocation.lat - ride.destinationLocation.lat, 2) + 
              Math.pow(ride.driverLocation.lng - ride.destinationLocation.lng, 2)
            );
            const trafficFactor = 2.5 + (Math.random() * 0.5);
            setEta(Math.max(1, Math.ceil(distance * 100 * trafficFactor)));
          } else {
            setEta(null);
          }
        }
      } else {
        setCurrentRide(null);
        setBookingStatus('idle');
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'rides');
    });
    return () => unsubscribe();
  }, [user]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (pickup && destination && !currentRide) {
        generateRouteInsight(pickup, destination);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [pickup, destination, currentRide]);

  // Simulate driver movement when ride is active
  React.useEffect(() => {
    if ((bookingStatus === 'confirmed' || bookingStatus === 'ongoing') && currentRide) {
      const interval = setInterval(async () => {
        const target = currentRide.status === 'accepted' ? currentRide.pickupLocation : currentRide.destinationLocation;
        if (!target) return;

        const step = 0.0008; // Movement speed
        const dLat = target.lat - driverPos[0];
        const dLng = target.lng - driverPos[1];
        const distance = Math.sqrt(dLat * dLat + dLng * dLng);

        const rideRef = doc(db, 'rides', currentRide.id);

        if (distance < step) {
          // Arrived!
          if (currentRide.status === 'accepted') {
            await updateDoc(rideRef, { 
              status: 'ongoing',
              driverLocation: { lat: target.lat, lng: target.lng }
            });
            toast.success('Driver has arrived! Ride started.');
          } else if (currentRide.status === 'ongoing') {
            // Destination reached - don't auto-complete to let user see the map
            await updateDoc(rideRef, { 
              driverLocation: { lat: target.lat, lng: target.lng }
            });
          }
        } else {
          // Add some jitter for traffic simulation
          const jitter = (Math.random() - 0.5) * 0.0001;
          const newLat = driverPos[0] + (dLat / distance) * step + jitter;
          const newLng = driverPos[1] + (dLng / distance) * step + jitter;
          await updateDoc(rideRef, { 
            driverLocation: { lat: newLat, lng: newLng } 
          });
        }
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [bookingStatus, currentRide, driverPos]);

  React.useEffect(() => {
    // Nearby commuters logic removed
  }, [bookingStatus, pickupPos]);

  const handleBookRide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickup || !destination) {
      toast.error('Please enter both pickup and destination');
      return;
    }

    try {
      setBookingStatus('searching');
      const baseFare = estimatedFare || Math.floor(Math.random() * 500) + 100;
      const finalFare = Math.max(0, baseFare - discount);
      
      // Use existing positions if available, otherwise generate mock coordinates
      const finalPickupLat = pickupPos ? pickupPos[0] : 12.9716 + (Math.random() - 0.5) * 0.02;
      const finalPickupLng = pickupPos ? pickupPos[1] : 77.5946 + (Math.random() - 0.5) * 0.02;
      const finalDestLat = destPos ? destPos[0] : finalPickupLat + (Math.random() - 0.5) * 0.04;
      const finalDestLng = destPos ? destPos[1] : finalPickupLng + (Math.random() - 0.5) * 0.04;

      const rideDoc = await addDoc(collection(db, 'rides'), {
        userId: user?.uid,
        type,
        status: isScheduled ? 'scheduled' : 'pending',
        pickup,
        destination,
        pickupLocation: { lat: finalPickupLat, lng: finalPickupLng },
        destinationLocation: { lat: finalDestLat, lng: finalDestLng },
        fare: finalFare,
        promoCode: isPromoApplied ? promoCode : null,
        discountAmount: discount,
        paymentMethod,
        preferences: {
          nonSmoking: true,
          quietRide: false,
          sameGender: false,
          musicGenre: 'None'
        },
        scheduledTime: isScheduled ? scheduledTime : null,
        createdAt: new Date().toISOString(),
        driverLocation: { lat: finalPickupLat + (Math.random() - 0.5) * 0.01, lng: finalPickupLng + (Math.random() - 0.5) * 0.01 }
      });

      if (isScheduled) {
        toast.success(`Ride scheduled for ${new Date(scheduledTime).toLocaleString()}`);
        setBookingStatus('idle');
        setPickup('');
        setDestination('');
        setIsScheduled(false);
        return;
      }

      // Refined driver matching logic: Simulate finding the closest driver
      setTimeout(async () => {
        const rideRef = doc(db, 'rides', rideDoc.id);
        
        // Mocking a pool of drivers
        const drivers = [
          { name: "Rajesh Kumar", lat: finalPickupLat + 0.005, lng: finalPickupLng + 0.005, rating: 4.8 },
          { name: "Amit Singh", lat: finalPickupLat - 0.008, lng: finalPickupLng + 0.002, rating: 4.9 },
          { name: "Suresh Raina", lat: finalPickupLat + 0.002, lng: finalPickupLng - 0.004, rating: 4.7 }
        ];

        // Sort by distance
        const sortedDrivers = drivers.sort((a, b) => {
          const distA = Math.sqrt(Math.pow(a.lat - finalPickupLat, 2) + Math.pow(a.lng - finalPickupLng, 2));
          const distB = Math.sqrt(Math.pow(b.lat - finalPickupLat, 2) + Math.pow(b.lng - finalPickupLng, 2));
          return distA - distB;
        });

        const bestDriver = sortedDrivers[0];
        const vehicleModel = type === 'car' ? "Tata Tiago EV" : "Ola S1 Pro";

        await updateDoc(rideRef, {
          status: 'accepted',
          driverId: 'mock_driver_' + bestDriver.name.replace(' ', '_'),
          driverName: bestDriver.name,
          vehicleModel,
          driverLocation: { lat: bestDriver.lat, lng: bestDriver.lng }
        });
        toast.success(`Driver found! ${bestDriver.name} is just ${Math.round(Math.sqrt(Math.pow(bestDriver.lat - finalPickupLat, 2) + Math.pow(bestDriver.lng - finalPickupLng, 2)) * 111 * 10) / 10}km away.`);
      }, 3000);
      
      toast.success('Searching for nearby drivers...');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'rides');
      setBookingStatus('idle');
    }
  };

  const applyPromoCode = () => {
    const code = promoCode.toUpperCase();
    if (code === 'SWIFT20') {
      const baseFare = estimatedFare || 0;
      setDiscount(Math.floor(baseFare * 0.2));
      setIsPromoApplied(true);
      toast.success('Promo code SWIFT20 applied! 20% discount.');
    } else if (code === 'FIRST50') {
      setDiscount(50);
      setIsPromoApplied(true);
      toast.success('Promo code FIRST50 applied! ₹50 discount.');
    } else if (code === 'ECOSAVER') {
      const baseFare = estimatedFare || 0;
      setDiscount(Math.floor(baseFare * 0.15));
      setIsPromoApplied(true);
      toast.success('Promo code ECOSAVER applied! 15% discount.');
    } else if (code === 'GREENRIDE') {
      setDiscount(75);
      setIsPromoApplied(true);
      toast.success('Promo code GREENRIDE applied! ₹75 discount.');
    } else {
      toast.error('Invalid promo code');
      setDiscount(0);
      setIsPromoApplied(false);
    }
  };

  const handleCancelRide = async (reason: string) => {
    if (!currentRide) return;
    try {
      const rideRef = doc(db, 'rides', currentRide.id);
      await updateDoc(rideRef, { 
        status: 'cancelled',
        cancellationReason: reason
      });
      toast.success('Ride cancelled');
      setBookingStatus('idle');
      setShowCancelModal(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rides/${currentRide.id}`);
    }
  };

  const handleMarkerDrag = async (type: 'pickup' | 'destination', e: L.DragEndEvent) => {
    const marker = e.target;
    const position = marker.getLatLng();
    const newPos: [number, number] = [position.lat, position.lng];

    if (type === 'pickup') {
      setPickupPos(newPos);
      if (currentRide) {
        await updateDoc(doc(db, 'rides', currentRide.id), {
          pickupLocation: { lat: position.lat, lng: position.lng }
        });
      }
    } else {
      setDestPos(newPos);
      if (currentRide) {
        await updateDoc(doc(db, 'rides', currentRide.id), {
          destinationLocation: { lat: position.lat, lng: position.lng }
        });
      }
    }
    toast.success(`${type === 'pickup' ? 'Pickup' : 'Destination'} location updated`);
  };

  const handleCompleteRide = async () => {
    if (!currentRide) return;
    try {
      const rideRef = doc(db, 'rides', currentRide.id);
      await updateDoc(rideRef, { status: 'completed' });
      toast.success('Ride completed! Hope you had a great trip.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rides/${currentRide.id}`);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left: Booking Form & Map */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass p-6 rounded-3xl">
            <h2 className="text-2xl font-bold mb-6 flex items-center space-x-2">
              <MapIcon className="w-6 h-6 text-indigo-600" />
              <span>Where to?</span>
            </h2>
            
            <form onSubmit={handleBookRide} className="space-y-6">
              <div className="relative space-y-2">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 w-0.5 h-12 bg-slate-100 z-0" />
                <div className="relative z-10">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-white bg-emerald-500 shadow-sm" />
                  <input
                    ref={pickupInputRef}
                    type="text"
                    placeholder="Pickup Location"
                    className="w-full bg-slate-50 border-2 border-slate-50 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:bg-white focus:border-emerald-500 outline-none transition-all"
                    value={pickup}
                    onChange={(e) => setPickup(e.target.value)}
                    disabled={bookingStatus !== 'idle'}
                  />
                </div>
                <div className="relative z-10">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-sm border-2 border-white bg-red-500 shadow-sm" />
                  <input
                    ref={destInputRef}
                    type="text"
                    placeholder="Where to?"
                    className="w-full bg-slate-50 border-2 border-slate-50 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:bg-white focus:border-red-500 outline-none transition-all"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    disabled={bookingStatus !== 'idle'}
                  />
                </div>
              </div>

              {bookingStatus === 'idle' && estimatedFare && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                      <CreditCard size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Estimated Fare</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-xl font-black text-indigo-900">₹{Math.max(0, (estimatedFare || 0) - discount)}</p>
                        {discount > 0 && (
                          <p className="text-xs text-slate-400 line-through font-bold">₹{estimatedFare}</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Traffic</p>
                    <div className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${
                        trafficLevel === 'Low' ? 'bg-green-500' : trafficLevel === 'Moderate' ? 'bg-yellow-500' : 'bg-red-500'
                      }`} />
                      <span className="text-xs font-bold text-indigo-700">{trafficLevel}</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {bookingStatus === 'idle' && suggestions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase w-full mb-1 ml-1">Suggested for you</span>
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setDestination(s)}
                      className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium hover:bg-emerald-50 hover:text-emerald-600 transition-all border border-slate-200 hover:border-emerald-200"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setType('car')}
                  className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center space-y-2 ${
                    type === 'car' ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-slate-100 text-slate-500'
                  }`}
                  disabled={bookingStatus !== 'idle'}
                >
                  <Car className="w-6 h-6" />
                  <span className="font-semibold">Swift Cab</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType('bike')}
                  className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center space-y-2 ${
                    type === 'bike' ? 'border-emerald-600 bg-emerald-50 text-emerald-600' : 'border-slate-100 text-slate-500'
                  }`}
                  disabled={bookingStatus !== 'idle'}
                >
                  <Bike className="w-6 h-6" />
                  <span className="font-semibold">Bike Taxi</span>
                </button>
              </div>

              <div className="pt-4 space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center space-x-3">
                    <Clock className="w-5 h-5 text-emerald-600" />
                    <div>
                      <p className="font-bold text-slate-900">Schedule for later</p>
                      <p className="text-xs text-slate-500">Book your EV up to 7 days in advance</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsScheduled(!isScheduled)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${
                      isScheduled ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <motion.div
                      animate={{ x: isScheduled ? 24 : 2 }}
                      className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow-sm"
                    />
                  </button>
                </div>

                {bookingStatus === 'idle' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Payment Method</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('wallet')}
                          className={`flex-1 flex flex-col items-center p-2 rounded-xl border-2 transition-all ${
                            paymentMethod === 'wallet' ? 'border-emerald-600 bg-emerald-50 text-emerald-600' : 'border-slate-100 text-slate-400'
                          }`}
                        >
                          <Wallet size={16} />
                          <span className="text-[10px] font-bold mt-1">Wallet</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('upi')}
                          className={`flex-1 flex flex-col items-center p-2 rounded-xl border-2 transition-all ${
                            paymentMethod === 'upi' ? 'border-emerald-600 bg-emerald-50 text-emerald-600' : 'border-slate-100 text-slate-400'
                          }`}
                        >
                          <Smartphone size={16} />
                          <span className="text-[10px] font-bold mt-1">UPI</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('card')}
                          className={`flex-1 flex flex-col items-center p-2 rounded-xl border-2 transition-all ${
                            paymentMethod === 'card' ? 'border-emerald-600 bg-emerald-50 text-emerald-600' : 'border-slate-100 text-slate-400'
                          }`}
                        >
                          <CreditCard size={16} />
                          <span className="text-[10px] font-bold mt-1">Card</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Promo Code</label>
                        {isPromoApplied && (
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full animate-pulse">
                            Code Applied!
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <div className="relative flex-grow">
                          <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                          <input
                            type="text"
                            placeholder="Enter code (e.g. SWIFT20)"
                            value={promoCode}
                            onChange={(e) => {
                              setPromoCode(e.target.value);
                              if (isPromoApplied) setIsPromoApplied(false);
                            }}
                            className={`w-full pl-10 pr-4 py-3 bg-slate-50 border-2 rounded-2xl text-sm font-medium outline-none transition-all ${
                              isPromoApplied ? 'border-emerald-500 bg-emerald-50' : 'border-slate-50 focus:bg-white focus:border-emerald-500'
                            }`}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={applyPromoCode}
                          className={`px-6 rounded-2xl font-bold text-sm transition-all ${
                            isPromoApplied ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {isPromoApplied ? 'Applied' : 'Apply'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {isScheduled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-2"
                  >
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Select Date & Time</label>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      min={new Date().toISOString().slice(0, 16)}
                      required={isScheduled}
                    />
                  </motion.div>
                )}
              </div>

              {bookingStatus === 'idle' && (
                <div className="space-y-4">
                  <AnimatePresence>
                    {(isGeneratingInsight || routeInsight) && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-start space-x-3"
                      >
                        <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center shrink-0">
                          <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-grow">
                          <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">AI Route Insight</p>
                          {isGeneratingInsight ? (
                            <div className="flex items-center space-x-2 text-emerald-700">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span className="text-sm italic">Analyzing your green route...</span>
                            </div>
                          ) : (
                            <p className="text-sm text-emerald-800 leading-relaxed font-medium">
                              {routeInsight}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button type="submit" className="btn-primary w-full py-4">
                    {isScheduled ? 'Schedule Green Ride' : 'Book Now'}
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Map View */}
          <div className="glass h-[400px] rounded-[3rem] overflow-hidden relative border-4 border-white shadow-2xl">
              <MapContainer center={driverPos} zoom={15} style={{ height: '100%', width: '100%' }} zoomControl={false}>
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                
                {/* Driver Marker */}
                {(bookingStatus === 'confirmed' || bookingStatus === 'ongoing') && (
                  <Marker 
                    position={driverPos} 
                    icon={L.divIcon({
                      className: 'bg-transparent',
                      html: `<div class="relative">
                              <div class="absolute -top-10 -left-5 bg-white px-2 py-1 rounded-lg shadow-lg border border-slate-100 text-[10px] font-bold whitespace-nowrap">
                                ${currentRide?.driverName || 'Driver'}
                              </div>
                              <div class="w-10 h-10 bg-emerald-600 rounded-full border-4 border-white shadow-xl flex items-center justify-center animate-bounce">
                                ${type === 'car' ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>' : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>'}
                              </div>
                              <div class="absolute top-0 left-0 w-10 h-10 bg-emerald-600 rounded-full animate-ping opacity-20"></div>
                            </div>`,
                      iconSize: [40, 40],
                      iconAnchor: [20, 20]
                    })}
                  >
                    <Popup>Driver: {currentRide?.driverName || 'Rajesh'}</Popup>
                  </Marker>
                )}

                {/* Pickup Marker */}
                {(pickupPos || bookingStatus === 'idle') && (
                  <Marker 
                    position={pickupPos || [12.9716, 77.5946]} 
                    icon={pickupIcon}
                    draggable={bookingStatus === 'idle'}
                    eventHandlers={{
                      dragend: (e) => handleMarkerDrag('pickup', e),
                    }}
                  >
                    <Popup>Pickup Point</Popup>
                  </Marker>
                )}

                {/* Destination Marker */}
                {(destPos || bookingStatus === 'idle') && (
                  <Marker 
                    position={destPos || [12.9750, 77.6000]} 
                    icon={destIcon}
                    draggable={bookingStatus === 'idle'}
                    eventHandlers={{
                      dragend: (e) => handleMarkerDrag('destination', e),
                    }}
                  >
                    <Popup>Destination Point</Popup>
                  </Marker>
                )}

                {/* Nearby Commuters removed */}

                <MapUpdater 
                  center={bookingStatus === 'idle' ? pickupPos : driverPos} 
                  bounds={
                    (bookingStatus === 'confirmed' || bookingStatus === 'ongoing') && pickupPos && destPos
                      ? L.latLngBounds([pickupPos, destPos, driverPos])
                      : undefined
                  }
                />
              </MapContainer>

              {/* Map Controls */}
              <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
                <button 
                  onClick={() => {
                    if (pickupPos) setDriverPos([...pickupPos]);
                  }}
                  className="p-3 bg-white rounded-2xl shadow-xl border border-slate-100 text-slate-600 hover:text-emerald-600 transition-all"
                  title="Recenter Map"
                >
                  <MapIcon size={20} />
                </button>
              </div>
            
            {bookingStatus === 'searching' && (
              <div className="absolute inset-0 z-[400] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center">
                <div className="text-center text-white space-y-4">
                  <div className="w-20 h-20 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xl font-bold">Finding your ride...</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Status Display */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {bookingStatus === 'idle' ? (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="glass p-8 rounded-[3rem] text-center space-y-6"
              >
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
                  <Navigation className="w-10 h-10 text-slate-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Ready to go?</h3>
                  <p className="text-slate-500 mt-2">Enter your destination to see available rides</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="active"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="glass p-8 rounded-[3rem] space-y-8"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      bookingStatus === 'confirmed' ? 'bg-emerald-100 text-emerald-600' : 'bg-emerald-50 text-emerald-600'
                    }`}>
                      {bookingStatus === 'confirmed' ? <CheckCircle2 className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">
                        {bookingStatus === 'searching' ? 'Searching...' : 
                         bookingStatus === 'ongoing' ? 'On the way' : 'Ride Confirmed'}
                      </h3>
                      <p className="text-sm text-slate-500">
                        {bookingStatus === 'searching' ? 'Finding nearby drivers' : 
                         bookingStatus === 'ongoing' ? 'Heading to destination' : 'Driver is on the way'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {eta !== null && (
                      <div className="mb-2 bg-orange-50 px-4 py-2 rounded-2xl border border-orange-100">
                        <span className="text-2xl font-black text-orange-600 leading-none">{eta} min</span>
                        <p className="text-[10px] text-orange-400 uppercase font-bold tracking-tighter">
                          {bookingStatus === 'ongoing' ? 'to Destination' : 'to Pickup'}
                        </p>
                      </div>
                    )}
                    <div className="pr-2">
                      <span className="text-2xl font-black text-emerald-600">₹{currentRide?.fare}</span>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Total Fare</p>
                    </div>
                  </div>
                </div>

                {bookingStatus !== 'searching' && (
                  <div className="space-y-4 p-6 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-white rounded-full border border-slate-200 flex items-center justify-center overflow-hidden">
                        <img src="https://picsum.photos/seed/driver/100/100" alt="Driver" referrerPolicy="no-referrer" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">{currentRide?.driverName || 'Rajesh Kumar'}</h4>
                        <div className="flex items-center space-x-1 text-yellow-500 text-sm">
                          <span>★ 4.8</span>
                          <span className="text-slate-400">• 2,500+ rides</span>
                        </div>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-slate-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap size={14} className="text-emerald-600" />
                          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Electric Vehicle</span>
                        </div>
                        {currentRide?.preferences?.nonSmoking && (
                          <div className="flex items-center gap-2">
                            <CigaretteOff size={14} className="text-emerald-600" />
                            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Non-Smoking</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 flex justify-between items-center">
                      <div>
                        <p className="text-xs text-slate-400 uppercase font-bold">Vehicle</p>
                        <p className="font-medium text-slate-700 flex items-center gap-1">
                          {currentRide?.vehicleModel || (type === 'car' ? 'White Tata Tiago EV' : 'Green EV Bike')} <Zap size={14} className="text-emerald-500" />
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-400 uppercase font-bold">Plate</p>
                        <p className="font-mono font-bold text-slate-900">KA 01 EV 2024</p>
                      </div>
                    </div>
                    <div className="bg-emerald-50 p-3 rounded-xl flex items-center gap-3 border border-emerald-100">
                      <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                        <Leaf size={16} className="text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Eco Impact</p>
                        <p className="text-xs font-medium text-emerald-800">Saving ~1.2kg of CO2 this ride</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-green-500" />
                    <div>
                      <p className="text-xs text-slate-400 uppercase font-bold">Pickup</p>
                      <p className="text-sm font-medium text-slate-700">{currentRide?.pickup}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-red-500" />
                    <div>
                      <p className="text-xs text-slate-400 uppercase font-bold">Destination</p>
                      <p className="text-sm font-medium text-slate-700">{currentRide?.destination}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 space-y-3">
                  {bookingStatus === 'confirmed' && (
                    <button
                      onClick={handleCompleteRide}
                      className="btn-primary w-full py-4 bg-emerald-600 hover:bg-emerald-700"
                    >
                      Complete Ride (Simulated)
                    </button>
                  )}
                  <button
                    onClick={() => setShowCancelModal(true)}
                    className="w-full py-4 text-red-600 font-bold hover:bg-red-50 rounded-2xl transition-all"
                  >
                    Cancel Ride
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="glass p-6 rounded-3xl">
            <h3 className="font-bold mb-4">Safety Features</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 text-sm text-slate-600">
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                  <Navigation className="w-4 h-4 text-blue-600" />
                </div>
                <span>Share Live Location</span>
              </div>
              <div className="flex items-center space-x-3 text-sm text-slate-600">
                <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
                  <XCircle className="w-4 h-4 text-red-600" />
                </div>
                <span>SOS Emergency Button</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {currentRide && (
        <ReviewModal
          isOpen={showReviewModal}
          onClose={() => {
            setShowReviewModal(false);
            setBookingStatus('idle');
            setCurrentRide(null);
          }}
          rideId={currentRide.id}
          fromId={user?.uid || ''}
          toId={currentRide.driverId || 'mock_driver_123'}
          type="passenger_to_driver"
        />
      )}

      <CancelRideModal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelRide}
      />
    </div>
  );
}
