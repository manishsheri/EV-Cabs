import React from 'react';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  User, 
  Truck, 
  Loader2, 
  AlertCircle, 
  X, 
  Sparkles, 
  CheckCircle2,
  Clock,
  ShieldCheck,
  Zap,
  Save,
  Cloud,
  History as HistoryIcon,
  Globe,
  Upload,
  FileVideo,
  Leaf
} from 'lucide-react';
import toast from 'react-hot-toast';
import { handleFirestoreError, OperationType } from '../lib/firestore-utils';
import { ref, uploadBytes, getDownloadURL, listAll } from 'firebase/storage';
import { collection, addDoc, query, where, getDocs, serverTimestamp } from 'firebase/firestore';
import { auth, storage, db } from '../firebase';

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

interface TutorialVideo {
  id: string;
  title: string;
  description: string;
  duration: string;
  thumbnail: string;
  videoUrl: string;
  category: 'rider' | 'driver' | 'general';
  isAi?: boolean;
}

const PREDEFINED_TUTORIALS: TutorialVideo[] = [];

export default function Tutorials() {
  const [role, setRole] = React.useState<'user' | 'driver' | 'commute' | 'general'>('general');
  const [generating, setGenerating] = React.useState(false);
  const [aiVideoUrl, setAiVideoUrl] = React.useState<string | null>(null);
  const [aiVideoBlob, setAiVideoBlob] = React.useState<Blob | null>(null);
  const [hasKey, setHasKey] = React.useState(false);
  const [selectedVideo, setSelectedVideo] = React.useState<TutorialVideo | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [savedVideos, setSavedVideos] = React.useState<TutorialVideo[]>([]);
  const [loadingSaved, setLoadingSaved] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [uploadFile, setUploadFile] = React.useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = React.useState('');
  const [uploadDescription, setUploadDescription] = React.useState('');
  const [uploadCategory, setUploadCategory] = React.useState<'rider' | 'driver' | 'general'>('general');
  const [activeTab, setActiveTab] = React.useState<'ai' | 'manual'>('manual');

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected);
      }
    };
    checkKey();
    fetchSavedVideos();

    return () => {
      if (aiVideoUrl) {
        URL.revokeObjectURL(aiVideoUrl);
      }
    };
  }, [aiVideoUrl]);

  const fetchSavedVideos = async () => {
    if (!auth.currentUser) return;
    setLoadingSaved(true);
    try {
      const q = query(collection(db, 'tutorials'), where('userId', '==', auth.currentUser.uid));
      const querySnapshot = await getDocs(q);
      const videos = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as TutorialVideo[];
      setSavedVideos(videos);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'tutorials');
    } finally {
      setLoadingSaved(false);
    }
  };

  const handleOpenKeyDialog = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  const generateTutorial = async () => {
    if (!hasKey) {
      toast.error('Please select an API key first');
      return;
    }

    setGenerating(true);
    setAiVideoUrl(null);
    setAiVideoBlob(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let prompt = "";
      
      if (role === 'user') {
        prompt = "A high-quality 3D animation showing a rider using the SwiftRide EV app. It shows the process of booking a ride, selecting a destination, and completing a secure payment. The UI is clean, modern, and emerald green themed.";
      } else if (role === 'driver') {
        prompt = "A high-quality 3D animation showing a driver using the SwiftRide EV app. It shows the driver viewing their daily earnings dashboard and using the built-in navigation to reach a pickup point. The UI is clean and emerald green themed.";
      } else if (role === 'commute') {
        prompt = "A high-quality 3D animation showing a user setting up a monthly commute subscription in the SwiftRide EV app. It shows the selection of pickup/drop times and the eco-savings dashboard. The UI is clean and emerald green themed.";
      } else {
        prompt = "A high-quality 3D animation providing a general overview of the SwiftRide EV app for new users. It shows the splash screen, the main dashboard, and how to access different services like EV Cabs and EV Bikes. The UI is clean and emerald green themed.";
      }

      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const response = await fetch(downloadLink, {
          method: 'GET',
          headers: {
            'x-goog-api-key': process.env.API_KEY || '',
          },
        });
        const blob = await response.blob();
        setAiVideoBlob(blob);
        setAiVideoUrl(URL.createObjectURL(blob));
        toast.success('Tutorial generated successfully!');
      }
    } catch (error: any) {
      console.error('Video generation error:', error);
      if (error.message?.includes('Requested entity was not found')) {
        setHasKey(false);
        toast.error('API key invalid. Please re-select.');
      } else {
        toast.error('Failed to generate tutorial. Please try again.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const saveToFirebase = async () => {
    if (!aiVideoBlob || !auth.currentUser) return;
    setSaving(true);
    try {
      const fileName = `tutorials/${auth.currentUser.uid}/${Date.now()}.mp4`;
      const storageRef = ref(storage, fileName);
      
      await uploadBytes(storageRef, aiVideoBlob, { contentType: 'video/mp4' });
      const downloadUrl = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'tutorials'), {
        userId: auth.currentUser.uid,
        title: `AI ${role.charAt(0).toUpperCase() + role.slice(1)} Guide`,
        description: `Custom generated AI guide for ${role}s.`,
        videoUrl: downloadUrl,
        thumbnail: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&q=80&w=800',
        duration: '0:10',
        category: role === 'commute' ? 'general' : role,
        isAi: true,
        createdAt: serverTimestamp()
      });

      toast.success('Video saved to your library!');
      fetchSavedVideos();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tutorials');
    } finally {
      setSaving(false);
    }
  };

  const handleManualUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !auth.currentUser) {
      toast.error('Please select a video file first');
      return;
    }
    if (!uploadTitle.trim()) {
      toast.error('Please enter a title');
      return;
    }

    setUploading(true);
    try {
      const fileName = `tutorials/${auth.currentUser.uid}/manual_${Date.now()}_${uploadFile.name}`;
      const storageRef = ref(storage, fileName);
      
      await uploadBytes(storageRef, uploadFile);
      const downloadUrl = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'tutorials'), {
        userId: auth.currentUser.uid,
        title: uploadTitle,
        description: uploadDescription,
        videoUrl: downloadUrl,
        thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=800',
        duration: 'Manual',
        category: uploadCategory,
        isAi: false,
        createdAt: serverTimestamp()
      });

      toast.success('Video uploaded successfully!');
      setUploadFile(null);
      setUploadTitle('');
      setUploadDescription('');
      fetchSavedVideos();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tutorials');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-12">
      <div className="text-center space-y-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-sm font-bold uppercase tracking-wider"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Learning Center</span>
        </motion.div>
        <h1 className="text-5xl font-black text-slate-900 tracking-tight">
          Master <span className="text-emerald-600">SwiftRide EV</span>
        </h1>
        <p className="text-slate-600 text-lg max-w-2xl mx-auto">
          Explore our library of instant tutorials or generate a custom AI guide tailored to your needs.
        </p>
      </div>

      {/* Featured Tutorials Grid */}
      {PREDEFINED_TUTORIALS.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
              <Zap className="w-6 h-6 text-amber-500 fill-current" />
              <span>Instant Tutorials</span>
            </h2>
            <div className="flex space-x-2">
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">No API Key Required</span>
            </div>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            {PREDEFINED_TUTORIALS.map((tutorial, index) => (
              <motion.div
                key={tutorial.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                className="group relative glass rounded-3xl overflow-hidden border-slate-200 hover:border-emerald-300 transition-all cursor-pointer"
                onClick={() => setSelectedVideo(tutorial)}
              >
                <div className="aspect-video relative overflow-hidden">
                  <img 
                    src={tutorial.thumbnail} 
                    alt={tutorial.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                      <Play className="w-8 h-8 text-white fill-current ml-1" />
                    </div>
                  </div>
                  <div className="absolute bottom-3 right-3 px-2 py-1 rounded-md bg-black/60 text-white text-xs font-bold backdrop-blur-sm">
                    {tutorial.duration}
                  </div>
                </div>
                <div className="p-6 space-y-2">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      tutorial.category === 'rider' ? 'bg-blue-100 text-blue-700' : 
                      tutorial.category === 'driver' ? 'bg-orange-100 text-orange-700' : 
                      'bg-emerald-100 text-emerald-700'
                    }`}>
                      {tutorial.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                    {tutorial.title}
                  </h3>
                  <p className="text-slate-500 text-sm line-clamp-2">
                    {tutorial.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Tutorials Section */}
      {savedVideos.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
              <HistoryIcon className="w-6 h-6 text-emerald-600" />
              <span>Your AI Library</span>
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {savedVideos.map((video) => (
              <motion.div
                key={video.id}
                whileHover={{ y: -5 }}
                className="glass rounded-3xl overflow-hidden border-slate-200 cursor-pointer"
                onClick={() => setSelectedVideo(video)}
              >
                <div className="aspect-video bg-slate-100 relative">
                  <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Play className="w-10 h-10 text-emerald-600 fill-current" />
                  </div>
                </div>
                <div className="p-4">
                  <h4 className="font-bold text-slate-900">{video.title}</h4>
                  <p className="text-xs text-slate-500">Generated via AI</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Future Content Placeholder */}
      <div className="relative overflow-hidden rounded-[40px] bg-white border-2 border-slate-100 p-12 shadow-xl">
        <div className="text-center space-y-6 max-w-2xl mx-auto py-12">
          <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mx-auto border-2 border-dashed border-slate-200">
            <FileVideo className="w-10 h-10 text-slate-300" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-slate-900">More Tutorials Coming Soon</h2>
            <p className="text-slate-500">
              We're currently expanding our library of video guides to help you get the most out of SwiftRide EV. 
              Check back soon for new rider, driver, and sustainability tutorials!
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-8">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 opacity-50">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center mx-auto mb-2">
                <User className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Rider Tips</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 opacity-50">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center mx-auto mb-2">
                <Truck className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Driver Pro</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 opacity-50">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center mx-auto mb-2">
                <Zap className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">EV Tech</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 opacity-50">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center mx-auto mb-2">
                <Leaf className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Eco Impact</p>
            </div>
          </div>
        </div>
      </div>

      {/* Video Player Modal */}
      <AnimatePresence>
        {selectedVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-5xl bg-slate-900 rounded-[40px] overflow-hidden shadow-2xl border border-white/10"
            >
              <button 
                onClick={() => setSelectedVideo(null)}
                className="absolute top-6 right-6 z-10 p-3 rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="grid lg:grid-cols-4">
                <div className="lg:col-span-3 aspect-video bg-black flex items-center justify-center relative">
                  <video 
                    key={selectedVideo.videoUrl}
                    controls 
                    autoPlay 
                    muted
                    playsInline
                    crossOrigin="anonymous"
                    className="w-full h-full"
                    onError={(e) => {
                      const videoElement = e.currentTarget;
                      console.error("Video playback error:", {
                        src: videoElement.src,
                        error: videoElement.error?.message || "Unknown error",
                        code: videoElement.error?.code
                      });
                      toast.error("Failed to play video. The link might be expired or broken.");
                    }}
                  >
                    <source src={selectedVideo.videoUrl} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                </div>
                <div className="p-8 space-y-6 flex flex-col justify-center bg-slate-900">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold uppercase tracking-widest">
                      <Zap className="w-4 h-4 fill-current" />
                      <span>{selectedVideo.isAi ? 'AI Generated' : 'Instant Tutorial'}</span>
                    </div>
                    <h3 className="text-2xl font-bold text-white leading-tight">
                      {selectedVideo.title}
                    </h3>
                  </div>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {selectedVideo.description}
                  </p>
                  <div className="pt-6 border-t border-slate-800 space-y-4">
                    <div className="flex items-center space-x-3 text-slate-300 text-sm">
                      <Clock className="w-4 h-4 text-emerald-500" />
                      <span>Duration: {selectedVideo.duration}</span>
                    </div>
                    <div className="flex items-center space-x-3 text-slate-300 text-sm">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <span>Verified Guide</span>
                    </div>
                    <div className="flex items-center space-x-3 text-slate-300 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>Zero-Emission Focus</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


