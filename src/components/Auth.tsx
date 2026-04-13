import React from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Car, Bike, ShieldCheck, MapPin, Leaf, Zap, Mail, Apple } from 'lucide-react';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';

export default function Auth() {
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user exists in Firestore
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (!userDoc.exists()) {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            role: 'user',
            createdAt: new Date().toISOString(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
      
      toast.success('Welcome to SwiftRide!');
      navigate('/');
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Failed to login. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4 bg-gradient-to-br from-emerald-50 via-white to-green-50">
      <div className="max-w-4xl w-full grid md:grid-cols-2 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-6"
        >
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-sm font-semibold">
            <Leaf className="w-4 h-4" />
            <span>100% Electric & Zero Emissions</span>
          </div>
          <h1 className="text-5xl font-extrabold text-slate-900 leading-tight">
            Your green commute, <br />
            <span className="text-emerald-600">simplified.</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-md">
            SwiftRide EV offers the fastest way to book zero-emission cabs and bikes for your urban mobility needs.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="glass p-4 rounded-2xl flex items-center space-x-3 border-emerald-50">
              <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
                <Zap className="text-emerald-600 w-6 h-6" />
              </div>
              <span className="font-medium text-slate-700">EV Booking</span>
            </div>
            <div className="glass p-4 rounded-2xl flex items-center space-x-3 border-emerald-50">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <Leaf className="text-green-600 w-6 h-6" />
              </div>
              <span className="font-medium text-slate-700">Eco-Pool</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass p-8 md:p-12 rounded-3xl shadow-2xl relative overflow-hidden border-emerald-100"
        >
          {/* Animated Background Elements */}
          <motion.div 
            animate={{ 
              scale: [1, 1.2, 1],
              rotate: [0, 90, 0],
              opacity: [0.1, 0.2, 0.1]
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/20 rounded-full -mr-32 -mt-32 blur-3xl" 
          />
          <motion.div 
            animate={{ 
              scale: [1, 1.5, 1],
              rotate: [0, -90, 0],
              opacity: [0.1, 0.15, 0.1]
            }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute bottom-0 left-0 w-64 h-64 bg-green-500/20 rounded-full -ml-32 -mb-32 blur-3xl" 
          />
          
          <div className="relative text-center space-y-8">
            {/* 3D-like Floating EV Icon */}
            <motion.div
              animate={{ 
                y: [0, -20, 0],
                rotateY: [0, 360],
                scale: [1, 1.1, 1]
              }}
              transition={{ 
                y: { duration: 4, repeat: Infinity, ease: "easeInOut" },
                rotateY: { duration: 20, repeat: Infinity, ease: "linear" },
                scale: { duration: 4, repeat: Infinity, ease: "easeInOut" }
              }}
              className="w-32 h-32 bg-gradient-to-br from-emerald-500 to-green-600 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl shadow-emerald-200 relative group"
              style={{ perspective: '1000px' }}
            >
              <Zap className="text-white w-16 h-16 drop-shadow-lg" />
              <motion.div 
                className="absolute -bottom-4 -right-4 w-12 h-12 bg-white rounded-xl shadow-lg flex items-center justify-center"
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              >
                <Leaf className="text-emerald-600 w-6 h-6" />
              </motion.div>
            </motion.div>

            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-slate-900">Get Started</h2>
              <p className="text-slate-500">Sign in to start your green journey with SwiftRide EV</p>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center space-x-3 bg-white border border-slate-200 text-slate-700 px-6 py-4 rounded-2xl font-semibold hover:bg-emerald-50 hover:border-emerald-300 transition-all active:scale-[0.98] shadow-sm disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <button
                onClick={() => toast.success('Apple login coming soon!')}
                disabled={loading}
                className="w-full flex items-center justify-center space-x-3 bg-slate-900 text-white px-6 py-4 rounded-2xl font-semibold hover:bg-slate-800 transition-all active:scale-[0.98] shadow-sm disabled:opacity-50"
              >
                <Apple className="w-5 h-5" />
                <span>Continue with Apple</span>
              </button>

              <button
                onClick={() => toast.success('Email login coming soon!')}
                disabled={loading}
                className="w-full flex items-center justify-center space-x-3 bg-white border border-slate-200 text-slate-700 px-6 py-4 rounded-2xl font-semibold hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-[0.98] shadow-sm disabled:opacity-50"
              >
                <Mail className="w-5 h-5 text-slate-500" />
                <span>Continue with Email</span>
              </button>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <div className="flex items-center justify-center space-x-2 text-slate-400 text-sm">
                <MapPin className="w-4 h-4" />
                <span>Available in 50+ cities across India</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
