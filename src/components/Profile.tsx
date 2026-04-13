import React from 'react';
import { auth, db } from '../firebase';
import { doc, getDoc, updateDoc, query, collection, where, onSnapshot, limit, orderBy } from 'firebase/firestore';
import { User, Mail, Shield, Calendar, Camera, Edit2, CheckCircle2, Star, Car, MessageSquare, Leaf, Zap, Sparkles, Loader2, TrendingUp, ArrowLeft, Award, Activity, History } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { UserProfile, RideRequest } from '../types';
import { GoogleGenAI } from "@google/genai";
import { DriverOnboarding } from './DriverOnboarding';
import { EarningsDashboard } from './EarningsDashboard';
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';

export default function Profile() {
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isEditing, setIsEditing] = React.useState(false);
  const [displayName, setDisplayName] = React.useState('');
  const [averageRating, setAverageRating] = React.useState<number | null>(null);
  const [recentReviews, setRecentReviews] = React.useState<any[]>([]);
  const [rides, setRides] = React.useState<RideRequest[]>([]);
  const [aiReport, setAiReport] = React.useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = React.useState(false);
  const [showOnboarding, setShowOnboarding] = React.useState(false);
  const [showEarnings, setShowEarnings] = React.useState(false);

  const user = auth.currentUser;

  const generateAiReport = async (rideData: RideRequest[]) => {
    if (rideData.length === 0) return;
    setIsGeneratingReport(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const stats = {
        totalRides: rideData.length,
        completedRides: rideData.filter(r => r.status === 'completed').length,
        carRides: rideData.filter(r => r.type === 'car').length,
        bikeRides: rideData.filter(r => r.type === 'bike').length,
      };

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a personalized, enthusiastic "Sustainability Report" for a user of SwiftRide EV. 
        User stats: ${JSON.stringify(stats)}. 
        Keep it to 2-3 sentences. Focus on their contribution to reducing carbon emissions by choosing EVs. 
        Use 1-2 eco-friendly emojis.`,
      });
      setAiReport(response.text);
    } catch (error) {
      console.error('Report error:', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  React.useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
        // Fetch profile
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          setProfile(data);
          setDisplayName(data.displayName || '');
        }

        // Fetch rides for AI report
        const ridesQ = query(
          collection(db, 'rides'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(20)
        );
        
        const unsubscribeRides = onSnapshot(ridesQ, (snapshot) => {
          const rideList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RideRequest));
          setRides(rideList);
          if (rideList.length > 0 && !aiReport) {
            generateAiReport(rideList);
          }
        });

        // Fetch reviews to calculate average rating
        const reviewsQ = query(collection(db, 'reviews'), where('toId', '==', user.uid));
        const unsubscribeReviews = onSnapshot(reviewsQ, (snapshot) => {
          if (snapshot.empty) {
            setAverageRating(null);
            setRecentReviews([]);
            return;
          }
          const total = snapshot.docs.reduce((acc, doc) => acc + doc.data().rating, 0);
          setAverageRating(Number((total / snapshot.docs.length).toFixed(1)));
          
          // Sort and set recent reviews
          const sorted = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a: any, b: any) => b.createdAt - a.createdAt)
            .slice(0, 3);
          setRecentReviews(sorted);
        });
        return () => {
          unsubscribeRides();
          unsubscribeReviews();
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const docRef = doc(db, 'users', user.uid);
      await updateDoc(docRef, {
        displayName,
      });
      setProfile(prev => prev ? { ...prev, displayName } : null);
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleBecomeDriver = () => {
    setShowOnboarding(true);
  };

  const handleOnboardingComplete = async () => {
    if (!user) return;
    try {
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      }
      setShowOnboarding(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (showOnboarding && profile) {
    return (
      <div className="py-12">
        <button 
          onClick={() => setShowOnboarding(false)}
          className="mb-8 ml-8 flex items-center space-x-2 text-slate-500 font-bold hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Profile</span>
        </button>
        <DriverOnboarding user={profile} onComplete={handleOnboardingComplete} />
      </div>
    );
  }

  if (showEarnings && profile) {
    return (
      <div className="py-12">
        <button 
          onClick={() => setShowEarnings(false)}
          className="mb-8 ml-8 flex items-center space-x-2 text-slate-500 font-bold hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Profile</span>
        </button>
        <EarningsDashboard user={profile} />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="grid lg:grid-cols-4 gap-8">
        {/* Left: Profile Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass p-8 rounded-[2.5rem] text-center relative overflow-hidden border-emerald-100 shadow-xl shadow-emerald-50">
            <div className="absolute top-0 left-0 w-full h-24 bg-emerald-600" />
            <div className="relative pt-8">
              <div className="relative inline-block">
                <img
                  src={profile?.photoURL || 'https://picsum.photos/seed/user/200/200'}
                  alt="Profile"
                  className="w-32 h-32 rounded-full border-4 border-white shadow-xl mx-auto object-cover"
                  referrerPolicy="no-referrer"
                />
                <button className="absolute bottom-0 right-0 p-2 bg-white rounded-full shadow-lg border border-slate-100 hover:bg-slate-50 transition-all">
                  <Camera className="w-4 h-4 text-emerald-600" />
                </button>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mt-4">{profile?.displayName}</h2>
              <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase mt-2 tracking-wider">
                <Shield className="w-3 h-3" />
                <span>{profile?.role}</span>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-slate-100 grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-2xl font-black text-slate-900">{averageRating || 'N/A'}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Rating</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-black text-slate-900">{recentReviews.length}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Reviews</p>
              </div>
            </div>
          </div>

          <div className="glass p-6 rounded-3xl space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Quick Actions</h4>
            <div className="space-y-2">
              {profile?.role === 'user' && (
                <button
                  onClick={handleBecomeDriver}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-all group"
                >
                  <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <Zap size={16} />
                  </div>
                  <span className="text-sm font-bold">Become a Driver</span>
                </button>
              )}
              {profile?.role === 'driver' && (
                <button
                  onClick={() => setShowEarnings(true)}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all group"
                >
                  <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <TrendingUp size={16} />
                  </div>
                  <span className="text-sm font-bold">Earnings</span>
                </button>
              )}
              <button className="w-full flex items-center gap-3 p-3 rounded-2xl bg-slate-50 text-slate-700 hover:bg-slate-100 transition-all group">
                <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                  <History size={16} />
                </div>
                <span className="text-sm font-bold">Ride History</span>
              </button>
            </div>
          </div>
        </div>

        {/* Middle/Right: Content Area */}
        <div className="lg:col-span-3 space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass p-6 rounded-3xl border-emerald-50 flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                <Car size={24} />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{rides.length}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Rides</p>
              </div>
            </div>
            <div className="glass p-6 rounded-3xl border-indigo-50 flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
                <Award size={24} />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{rides.filter(r => r.status === 'completed').length}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Completed</p>
              </div>
            </div>
            <div className="glass p-6 rounded-3xl border-amber-50 flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
                <Activity size={24} />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">
                  {rides.length > 0 ? (rides.filter(r => r.status === 'completed').length / rides.length * 100).toFixed(0) : 0}%
                </p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Success Rate</p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* AI Report Card */}
            <AnimatePresence>
              {(isGeneratingReport || aiReport) && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass p-8 rounded-[2.5rem] border-emerald-100 bg-gradient-to-br from-emerald-50/50 to-white relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-6 opacity-10">
                    <Sparkles className="w-16 h-16 text-emerald-600" />
                  </div>
                  <div className="relative">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
                        <Leaf className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="font-black text-slate-900 uppercase tracking-widest">AI Sustainability Report</h3>
                    </div>
                    {isGeneratingReport ? (
                      <div className="flex items-center space-x-3 text-emerald-600 py-4">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-sm font-bold italic">Analyzing your green footprint...</span>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <p className="text-sm text-slate-700 leading-relaxed font-medium">
                          {aiReport}
                        </p>
                        <div className="pt-4 border-t border-emerald-100 flex items-center justify-between">
                          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Powered by Gemini AI</span>
                          <button className="text-[10px] font-bold text-slate-400 hover:text-emerald-600 transition-colors uppercase tracking-widest">Share Report</button>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Profile Settings Card */}
            <div className="glass p-8 rounded-[2.5rem] border-slate-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-widest">Account Settings</h3>
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-all text-emerald-600"
                >
                  <Edit2 size={18} />
                </button>
              </div>

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Display Name</label>
                  <input
                    type="text"
                    className={`w-full px-4 py-3 rounded-2xl border-2 transition-all outline-none text-sm font-bold ${
                      isEditing ? 'border-emerald-100 bg-white focus:border-emerald-500' : 'border-transparent bg-slate-50 text-slate-600'
                    }`}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={!isEditing}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                  <input
                    type="email"
                    className="w-full px-4 py-3 rounded-2xl border-2 border-transparent bg-slate-50 text-slate-400 text-sm font-bold"
                    value={profile?.email || ''}
                    disabled
                  />
                </div>
                {isEditing && (
                  <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100">
                    Save Changes
                  </button>
                )}
              </form>
            </div>
          </div>

          {/* Reviews Section */}
          <div className="glass p-8 rounded-[2.5rem] border-slate-100">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                <MessageSquare className="w-6 h-6 text-emerald-600" />
                Community Feedback
              </h3>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last {recentReviews.length} reviews</span>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4">
              {recentReviews.length > 0 ? (
                recentReviews.map((review) => (
                  <div key={review.id} className="p-5 rounded-3xl bg-slate-50 border border-slate-100 hover:border-emerald-200 transition-all group">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${i < review.rating ? 'text-orange-400 fill-current' : 'text-slate-200'}`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : 'Recent'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 italic leading-relaxed">"{review.comment || 'No comment provided'}"</p>
                    <div className="mt-4 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center text-[10px] font-bold text-emerald-700">
                        {review.fromName?.charAt(0) || 'A'}
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">By {review.fromName || 'Anonymous'}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center py-12">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <MessageSquare className="w-8 h-8 text-slate-200" />
                  </div>
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No reviews yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
