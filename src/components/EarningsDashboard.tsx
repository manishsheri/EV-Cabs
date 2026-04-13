import React, { useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  Calendar, 
  Star, 
  CheckCircle2, 
  ArrowUpRight, 
  DollarSign,
  Clock,
  MapPin
} from 'lucide-react';
import { UserProfile } from '../types';

interface EarningsDashboardProps {
  user: UserProfile;
}

// Mock data for the dashboard
const dailyData = [
  { name: 'Mon', amount: 120 },
  { name: 'Tue', amount: 150 },
  { name: 'Wed', amount: 80 },
  { name: 'Thu', amount: 200 },
  { name: 'Fri', amount: 250 },
  { name: 'Sat', amount: 300 },
  { name: 'Sun', amount: 180 },
];

const monthlyData = [
  { month: 'Jan', amount: 3200 },
  { month: 'Feb', amount: 2800 },
  { month: 'Mar', amount: 4500 },
  { month: 'Apr', amount: 3900 },
  { month: 'May', amount: 5200 },
  { month: 'Jun', amount: 4800 },
];

const completionData = [
  { name: 'Completed', value: 92, color: '#10b981' },
  { name: 'Cancelled', value: 8, color: '#ef4444' },
];

export const EarningsDashboard: React.FC<EarningsDashboardProps> = ({ user }) => {
  const totalEarnings = useMemo(() => monthlyData.reduce((acc, curr) => acc + curr.amount, 0), []);
  const averageRating = 4.8;
  const totalRides = 1240;

  return (
    <div className="space-y-8 p-6 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Earnings Dashboard</h2>
          <p className="text-slate-500">Welcome back, {user.displayName || 'Driver'}. Here's your performance overview.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center space-x-2">
            <Calendar className="w-4 h-4" />
            <span>Last 30 Days</span>
          </button>
          <button className="px-6 py-3 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 flex items-center space-x-2">
            <DollarSign className="w-4 h-4" />
            <span>Withdraw Funds</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 rounded-[32px] bg-white border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-500">
              <DollarSign className="w-6 h-6" />
            </div>
            <div className="flex items-center space-x-1 text-emerald-500 text-xs font-bold">
              <ArrowUpRight className="w-3 h-3" />
              <span>+12.5%</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Earnings</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">${totalEarnings.toLocaleString()}</h3>
          </div>
        </div>

        <div className="p-6 rounded-[32px] bg-white border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl bg-blue-50 text-blue-500">
              <MapPin className="w-6 h-6" />
            </div>
            <div className="flex items-center space-x-1 text-blue-500 text-xs font-bold">
              <ArrowUpRight className="w-3 h-3" />
              <span>+8.2%</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Rides</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{totalRides.toLocaleString()}</h3>
          </div>
        </div>

        <div className="p-6 rounded-[32px] bg-white border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl bg-orange-50 text-orange-500">
              <Star className="w-6 h-6" />
            </div>
            <div className="flex items-center space-x-1 text-orange-500 text-xs font-bold">
              <span>Top 1%</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Avg. Rating</p>
            <div className="flex items-center space-x-2 mt-1">
              <h3 className="text-2xl font-black text-slate-900">{averageRating}</h3>
              <div className="flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`w-4 h-4 ${s <= Math.floor(averageRating) ? 'text-orange-400 fill-orange-400' : 'text-slate-200'}`} />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-[32px] bg-white border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-500">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="flex items-center space-x-1 text-emerald-500 text-xs font-bold">
              <span>Excellent</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Completion Rate</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">92%</h3>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Earnings Trend */}
        <div className="lg:col-span-2 p-8 rounded-[40px] bg-white border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h4 className="text-xl font-black text-slate-900">Earnings Trend</h4>
              <p className="text-sm text-slate-500">Monthly revenue growth</p>
            </div>
            <div className="flex items-center space-x-2 p-1 bg-slate-100 rounded-xl">
              <button className="px-4 py-1.5 rounded-lg bg-white text-xs font-bold text-slate-900 shadow-sm">Revenue</button>
              <button className="px-4 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors">Rides</button>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                    padding: '12px'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorAmount)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Breakdown */}
        <div className="p-8 rounded-[40px] bg-white border border-slate-100 shadow-sm">
          <div className="mb-8">
            <h4 className="text-xl font-black text-slate-900">Weekly Activity</h4>
            <p className="text-sm text-slate-500">Daily earnings breakdown</p>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                    padding: '12px'
                  }}
                />
                <Bar 
                  dataKey="amount" 
                  fill="#10b981" 
                  radius={[8, 8, 8, 8]} 
                  barSize={30}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Ride Completion */}
        <div className="p-8 rounded-[40px] bg-white border border-slate-100 shadow-sm flex flex-col items-center">
          <div className="w-full mb-6">
            <h4 className="text-xl font-black text-slate-900">Ride Completion</h4>
            <p className="text-sm text-slate-500">Performance reliability</p>
          </div>
          <div className="h-[200px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={completionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {completionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-black text-slate-900">92%</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Success</span>
            </div>
          </div>
          <div className="flex justify-center space-x-6 mt-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold text-slate-600">Completed</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-xs font-bold text-slate-600">Cancelled</span>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2 p-8 rounded-[40px] bg-white border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h4 className="text-xl font-black text-slate-900">Recent Rides</h4>
            <button className="text-xs font-bold text-emerald-500 hover:text-emerald-600 transition-colors uppercase tracking-wider">View All</button>
          </div>
          <div className="space-y-4">
            {[
              { id: '1', date: 'Today, 2:30 PM', from: 'Downtown', to: 'Airport', amount: 45.50, status: 'Completed' },
              { id: '2', date: 'Today, 11:15 AM', from: 'Green Mall', to: 'Tech Park', amount: 18.20, status: 'Completed' },
              { id: '3', date: 'Yesterday, 6:45 PM', from: 'Central Station', to: 'Westside', amount: 22.00, status: 'Completed' },
            ].map((ride) => (
              <div key={ride.id} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-white hover:shadow-md transition-all group">
                <div className="flex items-center space-x-4">
                  <div className="p-3 rounded-xl bg-white text-slate-400 group-hover:text-emerald-500 transition-colors">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{ride.from} → {ride.to}</p>
                    <p className="text-xs text-slate-500">{ride.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-900">${ride.amount.toFixed(2)}</p>
                  <p className="text-[10px] font-bold text-emerald-500 uppercase">{ride.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
