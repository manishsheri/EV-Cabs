import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Leaf, 
  ShieldCheck, 
  Car, 
  FileText, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft,
  Zap,
  DollarSign,
  Clock
} from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';
import toast from 'react-hot-toast';

interface DriverOnboardingProps {
  user: UserProfile;
  onComplete: () => void;
}

const steps = [
  {
    id: 'benefits',
    title: 'Why Drive with SwiftRide EV?',
    description: 'Join the green revolution and earn more while saving the planet.',
    icon: <Leaf className="w-12 h-12 text-emerald-500" />
  },
  {
    id: 'requirements',
    title: 'Driver Requirements',
    description: 'Make sure you meet our safety and legal standards.',
    icon: <ShieldCheck className="w-12 h-12 text-blue-500" />
  },
  {
    id: 'vehicle',
    title: 'Vehicle Registration',
    description: 'Tell us about your Electric Vehicle.',
    icon: <Car className="w-12 h-12 text-indigo-500" />
  },
  {
    id: 'documents',
    title: 'Document Submission',
    description: 'Upload your license and insurance.',
    icon: <FileText className="w-12 h-12 text-orange-500" />
  }
];

export const DriverOnboarding: React.FC<DriverOnboardingProps> = ({ user, onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    vehicleModel: '',
    vehicleYear: '',
    licensePlate: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (!formData.vehicleModel || !formData.vehicleYear || !formData.licensePlate) {
      toast.error('Please fill in all vehicle details');
      setCurrentStep(2); // Go back to vehicle step
      return;
    }

    setIsSubmitting(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        role: 'driver',
        onboardingStatus: 'completed',
        driverDetails: {
          ...formData,
          documentsSubmitted: true,
          isApproved: false, // Pending admin approval
        }
      });
      toast.success('Onboarding completed! Your application is pending approval.');
      onComplete();
    } catch (error) {
      console.error('Error completing onboarding:', error);
      toast.error('Failed to complete onboarding');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-start space-x-3">
                <div className="p-2 rounded-lg bg-emerald-500 text-white">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-emerald-900">Lower Costs</h4>
                  <p className="text-sm text-emerald-700">Save up to 70% on fuel and maintenance compared to gas cars.</p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100 flex items-start space-x-3">
                <div className="p-2 rounded-lg bg-blue-500 text-white">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-blue-900">Higher Earnings</h4>
                  <p className="text-sm text-blue-700">SwiftRide EV drivers keep 90% of their fares.</p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-start space-x-3">
                <div className="p-2 rounded-lg bg-indigo-500 text-white">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-indigo-900">Flexible Hours</h4>
                  <p className="text-sm text-indigo-700">Drive whenever you want. You are your own boss.</p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-orange-50 border border-orange-100 flex items-start space-x-3">
                <div className="p-2 rounded-lg bg-orange-500 text-white">
                  <Leaf className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-orange-900">Eco-Friendly</h4>
                  <p className="text-sm text-orange-700">Contribute to zero-emission transport in your city.</p>
                </div>
              </div>
            </div>
          </div>
        );
      case 1:
        return (
          <div className="space-y-4">
            <ul className="space-y-3">
              {[
                'Valid driver\'s license (at least 2 years old)',
                'Proof of insurance for your EV',
                'Clean driving record',
                'Background check authorization',
                'Smartphone with SwiftRide app installed'
              ].map((req, i) => (
                <li key={i} className="flex items-center space-x-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <span className="text-slate-700 text-sm">{req}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      case 2:
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Vehicle Model</label>
              <input 
                type="text" 
                placeholder="e.g. Tesla Model 3"
                className="w-full p-4 rounded-2xl bg-slate-100 border-none focus:ring-2 focus:ring-emerald-500"
                value={formData.vehicleModel}
                onChange={(e) => setFormData({...formData, vehicleModel: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Year</label>
                <input 
                  type="number" 
                  placeholder="2023"
                  className="w-full p-4 rounded-2xl bg-slate-100 border-none focus:ring-2 focus:ring-emerald-500"
                  value={formData.vehicleYear}
                  onChange={(e) => setFormData({...formData, vehicleYear: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">License Plate</label>
                <input 
                  type="text" 
                  placeholder="ABC-1234"
                  className="w-full p-4 rounded-2xl bg-slate-100 border-none focus:ring-2 focus:ring-emerald-500"
                  value={formData.licensePlate}
                  onChange={(e) => setFormData({...formData, licensePlate: e.target.value})}
                />
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <div className="p-8 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center space-y-4 bg-slate-50">
              <FileText className="w-12 h-12 text-slate-400" />
              <div className="text-center">
                <p className="font-bold text-slate-900">Upload Documents</p>
                <p className="text-xs text-slate-500">License, Insurance, and Registration (PDF or JPG)</p>
              </div>
              <button className="px-6 py-2 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">
                Select Files
              </button>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-xl bg-blue-50 text-blue-700 text-xs">
              <ShieldCheck className="w-4 h-4" />
              <span>Your data is encrypted and stored securely.</span>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="mb-8 text-center">
        <div className="inline-flex p-4 rounded-3xl bg-slate-100 mb-4">
          {steps[currentStep].icon}
        </div>
        <h2 className="text-3xl font-black text-slate-900 mb-2">{steps[currentStep].title}</h2>
        <p className="text-slate-500">{steps[currentStep].description}</p>
      </div>

      <div className="mb-8">
        <div className="flex justify-between mb-2">
          {steps.map((step, i) => (
            <div 
              key={step.id}
              className={`h-2 rounded-full transition-all duration-500 ${
                i <= currentStep ? 'bg-emerald-500' : 'bg-slate-200'
              }`}
              style={{ width: `${100 / steps.length - 2}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase px-1">
          <span>Benefits</span>
          <span>Requirements</span>
          <span>Vehicle</span>
          <span>Documents</span>
        </div>
      </div>

      <div className="bg-white rounded-[40px] p-8 shadow-xl shadow-slate-200/50 border border-slate-100 min-h-[400px] flex flex-col">
        <div className="flex-grow">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {renderStepContent()}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between mt-8 pt-8 border-t border-slate-100">
          <button
            onClick={handleBack}
            disabled={currentStep === 0 || isSubmitting}
            className={`flex items-center space-x-2 px-6 py-3 rounded-2xl font-bold transition-all ${
              currentStep === 0 
                ? 'opacity-0 pointer-events-none' 
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back</span>
          </button>

          <button
            onClick={handleNext}
            disabled={isSubmitting}
            className="flex items-center space-x-2 px-8 py-4 rounded-2xl bg-slate-900 text-white font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-slate-900/20"
          >
            <span>{currentStep === steps.length - 1 ? (isSubmitting ? 'Submitting...' : 'Finish Setup') : 'Continue'}</span>
            {!isSubmitting && <ArrowRight className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
