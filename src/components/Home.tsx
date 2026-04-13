import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Car, Bike, Users, ArrowRight, Shield, Clock, CreditCard, Calendar, Leaf, Zap, Globe, Sparkles, Play, User, Truck } from 'lucide-react';
import { motion, useScroll, useTransform, useSpring, useMotionValue } from 'motion/react';

const ThreeDCard = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["17.5deg", "-17.5deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-17.5deg", "17.5deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateY,
        rotateX,
        transformStyle: "preserve-3d",
      }}
      className={`relative transition-all duration-200 ease-linear ${className}`}
    >
      <div
        style={{
          transform: "translateZ(50px)",
          transformStyle: "preserve-3d",
        }}
        className="w-full h-full"
      >
        {children}
      </div>
    </motion.div>
  );
};

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.8]);
  const rotate = useTransform(scrollYProgress, [0, 1], [0, -10]);

  const ecoStats = [
    { label: 'CO2 Saved', value: '12,450 kg', icon: Globe, color: 'text-emerald-500' },
    { label: 'Green Trips', value: '45,000+', icon: Leaf, color: 'text-green-500' },
    { label: 'EV Fleet', value: '100%', icon: Zap, color: 'text-yellow-500' },
  ];

  const features = [
    {
      title: '100% Electric Fleet',
      desc: 'Every ride you take with us is powered by clean energy, reducing your carbon footprint.',
      icon: Zap,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Real-time Tracking',
      desc: 'Track your EV in real-time from pickup to drop-off with precision.',
      icon: Clock,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Green Commute',
      desc: 'Setup recurring zero-emission trips for your daily office or school commute.',
      icon: Calendar,
      color: 'bg-green-50 text-green-600',
    },
  ];

  return (
    <div ref={containerRef} className="space-y-24 pb-32 overflow-x-hidden perspective-1000">
      {/* Hero Section with 3D Parallax */}
      <section className="relative min-h-[90vh] flex items-center justify-center pt-20">
        <motion.div 
          style={{ y, scale, rotateX: rotate }}
          className="absolute inset-0 z-0"
        >
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-emerald-600 to-emerald-900 rounded-b-[5rem] shadow-2xl" />
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_50%_50%,#fff_0%,transparent_70%)]" />
          {/* 3D Grid background */}
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px', transform: 'perspective(500px) rotateX(60deg) translateY(-100px)' }} />
        </motion.div>

        <div className="relative z-10 text-center px-4 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, z: -100 }}
            animate={{ opacity: 1, z: 0 }}
            transition={{ duration: 0.8 }}
            className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-xl px-6 py-2 rounded-full text-white text-sm font-bold mb-8 border border-white/20 shadow-lg"
          >
            <Sparkles size={16} className="text-yellow-300 animate-pulse" />
            <span className="tracking-widest uppercase">The Future of Mobility</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 50, rotateX: 45 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="text-6xl md:text-8xl font-black text-white mb-8 tracking-tighter leading-none"
            style={{ textShadow: '0 20px 50px rgba(0,0,0,0.3)' }}
          >
            RIDE THE <br />
            <span className="text-emerald-300">GREEN WAVE.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-emerald-50/80 text-xl md:text-2xl mb-16 max-w-3xl mx-auto font-medium leading-relaxed"
          >
            SwiftRide EV is redefining urban transport with a 100% zero-emission fleet. 
            Experience the silent revolution.
          </motion.p>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              { to: "/book?type=car", icon: Car, label: "EV Cab", sub: "Premium Silent Ride", color: "emerald" },
              { to: "/book?type=bike", icon: Bike, label: "EV Bike", sub: "Fast Eco-Commute", color: "green" },
              { to: "/commute", icon: Calendar, label: "Commute", sub: "Daily Green Routine", color: "lime" }
            ].map((item, i) => (
              <ThreeDCard key={i}>
                <Link 
                  to={item.to} 
                  className="block glass-dark group p-8 rounded-[2.5rem] border border-white/10 hover:border-white/30 transition-all h-full shadow-2xl"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div 
                    className={`w-16 h-16 bg-${item.color}-500/20 rounded-3xl flex items-center justify-center mb-6 mx-auto group-hover:scale-110 transition-transform shadow-inner`}
                    style={{ transform: 'translateZ(30px)' }}
                  >
                    <item.icon className={`text-${item.color}-300 w-8 h-8`} />
                  </div>
                  <h3 className="text-white text-2xl font-black mb-2" style={{ transform: 'translateZ(40px)' }}>{item.label}</h3>
                  <p className="text-emerald-100/60 font-medium" style={{ transform: 'translateZ(20px)' }}>{item.sub}</p>
                  
                  <div className="mt-6 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-emerald-300 font-bold gap-2">
                    <span>Book Now</span>
                    <ArrowRight size={16} />
                  </div>
                </Link>
              </ThreeDCard>
            ))}
          </div>
        </div>
      </section>

      {/* Floating Impact Stats */}
      <section className="max-w-7xl mx-auto px-4 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {ecoStats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass p-10 rounded-[3rem] border-emerald-100 shadow-xl hover:shadow-2xl transition-all group relative overflow-hidden"
            >
              <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-50 rounded-full opacity-50 group-hover:scale-150 transition-transform duration-500" />
              <div className="relative z-10">
                <div className={`w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6 shadow-sm`}>
                  <stat.icon className={`${stat.color} w-7 h-7`} />
                </div>
                <p className="text-4xl font-black text-slate-900 mb-2">{stat.value}</p>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">{stat.label}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3D Feature Showcase */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center gap-16">
          <div className="flex-1 space-y-8">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-5xl font-black text-slate-900 leading-tight">
                THE FUTURE IS <br />
                <span className="text-emerald-600">ELECTRIC.</span>
              </h2>
              <p className="text-slate-500 text-xl mt-6 leading-relaxed">
                We're not just a ride-sharing app. We're a movement towards a cleaner, 
                quieter, and more sustainable urban future.
              </p>
            </motion.div>

            <div className="space-y-6">
              {features.map((feature, idx) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex gap-6 p-6 rounded-3xl hover:bg-emerald-50 transition-colors group"
                >
                  <div className={`shrink-0 w-14 h-14 ${feature.color} rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                    <feature.icon className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 mb-1">{feature.title}</h3>
                    <p className="text-slate-500">{feature.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="flex-1 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.8, rotateY: 45 }}
              whileInView={{ opacity: 1, scale: 1, rotateY: 0 }}
              viewport={{ once: true }}
              className="relative aspect-square"
            >
              {/* Abstract 3D shape representation */}
              <div className="absolute inset-0 bg-emerald-100 rounded-[4rem] rotate-6 scale-95 opacity-50" />
              <div className="absolute inset-0 bg-emerald-600 rounded-[4rem] -rotate-3 shadow-2xl overflow-hidden">
                <img 
                  src="https://picsum.photos/seed/ev-car/800/800" 
                  alt="EV Future" 
                  className="w-full h-full object-cover opacity-80 mix-blend-overlay"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-900/80 to-transparent" />
                <div className="absolute bottom-10 left-10 right-10">
                  <div className="flex items-center gap-4 text-white">
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center">
                      <Zap className="text-yellow-400" />
                    </div>
                    <div>
                      <p className="font-bold text-xl">Zero Emissions</p>
                      <p className="text-emerald-200 text-sm">Guaranteed on every trip</p>
                    </div>
                  </div>
                </div>
              </div>
              {/* Floating elements */}
              <motion.div
                animate={{ y: [0, -20, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-10 -right-10 w-32 h-32 bg-white rounded-3xl shadow-2xl p-6 flex flex-col justify-center items-center text-center"
              >
                <Leaf className="text-emerald-500 mb-2" size={32} />
                <p className="text-xs font-black text-slate-900 uppercase">Eco First</p>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* New User Tutorial Section */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="glass rounded-[4rem] p-12 border-emerald-100 flex flex-col md:flex-row items-center gap-12 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-full h-full bg-emerald-50/30 -z-10" />
          <div className="flex-1 space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-widest">
              <Sparkles size={14} />
              <span>New Here?</span>
            </div>
            <h2 className="text-4xl font-black text-slate-900 leading-tight">
              Learn how to use <br />
              <span className="text-emerald-600">SwiftRide EV</span> in minutes.
            </h2>
            <p className="text-slate-500 text-lg leading-relaxed">
              New to the platform? Watch our step-by-step video tutorials for riders, drivers, and daily commuters.
            </p>
            <Link 
              to="/tutorials"
              className="inline-flex items-center gap-3 bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20 group"
            >
              <span>Watch Tutorials</span>
              <Play size={18} className="fill-current group-hover:scale-110 transition-transform" />
            </Link>
          </div>
          <div className="flex-1 grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="aspect-square rounded-3xl bg-emerald-100 flex items-center justify-center">
                <User className="w-12 h-12 text-emerald-600" />
              </div>
              <div className="aspect-[4/3] rounded-3xl bg-slate-100 flex items-center justify-center">
                <Car className="w-10 h-10 text-slate-400" />
              </div>
            </div>
            <div className="space-y-4 pt-8">
              <div className="aspect-[4/3] rounded-3xl bg-slate-100 flex items-center justify-center">
                <Truck className="w-10 h-10 text-slate-400" />
              </div>
              <div className="aspect-square rounded-3xl bg-emerald-600 flex items-center justify-center">
                <Zap className="w-12 h-12 text-white" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3D CTA Section */}
      <section className="max-w-7xl mx-auto px-4">
        <motion.div 
          whileHover={{ scale: 1.02, rotateX: 2 }}
          className="bg-slate-900 rounded-[4rem] p-12 md:p-24 text-white relative overflow-hidden shadow-3xl"
        >
          <div className="absolute top-0 right-0 w-1/2 h-full bg-emerald-600/20 blur-[120px] rounded-full" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="max-w-2xl">
              <h2 className="text-5xl md:text-7xl font-black mb-8 leading-none">
                READY TO <br />
                <span className="text-emerald-400">SWITCH?</span>
              </h2>
              <p className="text-slate-400 text-xl md:text-2xl font-medium leading-relaxed">
                Join thousands of eco-conscious riders. Start your zero-emission journey with SwiftRide EV today.
              </p>
            </div>
            <div className="shrink-0">
              <Link 
                to="/profile" 
                className="group relative inline-flex items-center justify-center px-12 py-6 font-black text-xl text-white bg-emerald-600 rounded-full overflow-hidden transition-all hover:bg-emerald-500 shadow-[0_20px_50px_rgba(16,185,129,0.3)]"
              >
                <span className="relative z-10 flex items-center gap-3">
                  Get Started
                  <ArrowRight className="group-hover:translate-x-2 transition-transform" />
                </span>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
