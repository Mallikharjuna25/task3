import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from '../../api/axios';
import Loader from '../../components/common/Loader';
import { FiArrowLeft, FiStar, FiUsers, FiTrendingUp, FiMessageSquare } from 'react-icons/fi';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';
import { format } from 'date-fns';

const EventAnalytics = () => {
    const { id } = useParams();
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const { data } = await axios.get(`/feedback/analytics/${id}`);
                setAnalytics(data);
            } catch (error) {
                console.error('Failed to fetch analytics', error);
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
    }, [id]);

    if (loading) return <Loader />;
    if (!analytics) return <div className="text-center py-10 text-xl font-medium">Failed to load analytics</div>;

    const { attendance, feedback } = analytics;
    const { stats, distribution, recent } = feedback;

    // Formatting distribution for BarChart
    const defaultDistribution = [
        { rating: 5, count: 0 },
        { rating: 4, count: 0 },
        { rating: 3, count: 0 },
        { rating: 2, count: 0 },
        { rating: 1, count: 0 },
    ];

    const chartData = (distribution?.length > 0 ? distribution : defaultDistribution).reverse();
    const colors = ['#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e'];

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4 mb-6">
                <Link to="/organizer/dashboard" className="p-2 rounded-full hover:bg-white/10 text-gray-400 transition-colors">
                    <FiArrowLeft size={24} />
                </Link>
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2">Event Analytics</h1>
                    <p className="text-gray-400">Post-event feedback and performance metrics.</p>
                </div>
            </div>

            {/* Top Cards row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-surface-card p-6 rounded-2xl border border-surface-border">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 rounded-lg bg-blue-500/10 text-blue-500">
                            <FiUsers className="text-xl" />
                        </div>
                        <span className="text-2xl font-bold text-white">{attendance.total}</span>
                    </div>
                    <p className="text-sm text-gray-400 font-medium">Total Registrations</p>
                </div>

                <div className="bg-surface-card p-6 rounded-2xl border border-surface-border">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 rounded-lg bg-green-500/10 text-green-500">
                            <FiTrendingUp className="text-xl" />
                        </div>
                        <span className="text-2xl font-bold text-white">{attendance.attended}</span>
                    </div>
                    <p className="text-sm text-gray-400 font-medium pb-2">Total Attended</p>
                    <div className="w-full bg-white/10 rounded-full h-1.5 mt-auto">
                        <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${attendance.percentage}%` }}></div>
                    </div>
                    <p className="text-xs text-right text-gray-500 mt-1">{attendance.percentage.toFixed(0)}% Turnout</p>
                </div>

                <div className="bg-surface-card p-6 rounded-2xl border border-surface-border">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 rounded-lg bg-yellow-400/10 text-yellow-400">
                            <FiStar className="text-xl fill-yellow-400" />
                        </div>
                        <div className="text-right">
                            <span className="text-2xl font-bold text-white">{stats?.averageOverall?.toFixed(1) || 'N/A'}</span>
                            <span className="text-sm text-gray-400 ml-1">/ 5.0</span>
                        </div>
                    </div>
                    <p className="text-sm text-gray-400 font-medium">Average Rating</p>
                </div>

                <div className="bg-surface-card p-6 rounded-2xl border border-surface-border">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 rounded-lg bg-purple-500/10 text-purple-500">
                            <FiMessageSquare className="text-xl" />
                        </div>
                        <span className="text-2xl font-bold text-white">{stats?.totalFeedback || 0}</span>
                    </div>
                    <p className="text-sm text-gray-400 font-medium">Feedback Received</p>
                </div>
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Rating Distribution */}
                <div className="bg-surface-card p-6 rounded-2xl border border-surface-border">
                    <h3 className="text-lg font-bold text-white mb-6">Rating Distribution</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                                <XAxis dataKey="rating" stroke="#ffffff50" tickFormatter={(val) => `${val} Stars`} />
                                <YAxis stroke="#ffffff50" allowDecimals={false} />
                                <Tooltip
                                    cursor={{ fill: '#ffffff05' }}
                                    contentStyle={{ backgroundColor: '#1a1a1a', borderColor: '#ffffff20', borderRadius: '8px' }}
                                    formatter={(value) => [`${value} responses`, 'Count']}
                                />
                                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={colors[index % 5]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Aspect Breakdown */}
                <div className="bg-surface-card p-6 rounded-2xl border border-surface-border">
                    <h3 className="text-lg font-bold text-white mb-6">Aspect Ratings</h3>
                    {stats ? (
                        <div className="space-y-6 mt-4">
                            {[
                                { label: 'Organization', value: stats.avgOrganization || 0 },
                                { label: 'Content Quality', value: stats.avgContentQuality || 0 },
                                { label: 'Speaker / Host', value: stats.avgSpeaker || 0 },
                            ].map((aspect, idx) => (
                                <div key={idx}>
                                    <div className="flex justify-between items-end mb-2">
                                        <span className="text-sm font-medium text-gray-300">{aspect.label}</span>
                                        <span className="text-sm font-bold text-white flex items-center gap-1">
                                            {aspect.value.toFixed(1)} <FiStar className="text-yellow-400 fill-yellow-400" />
                                        </span>
                                    </div>
                                    <div className="w-full bg-white/5 rounded-full h-2">
                                        <div
                                            className="bg-primary h-2 rounded-full"
                                            style={{ width: `${(aspect.value / 5) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="h-48 flex items-center justify-center text-gray-500">Not enough data to show aspect breakdown</div>
                    )}
                </div>
            </div>

            {/* Written Feedback List */}
            <div className="bg-surface-card rounded-2xl border border-surface-border p-6">
                <h3 className="text-lg font-bold text-white mb-6">Recent Written Feedback</h3>
                {recent && recent.length > 0 ? (
                    <div className="space-y-4">
                        {recent.filter(f => f.writtenFeedback && f.writtenFeedback.trim() !== '').map((item) => (
                            <div key={item._id} className="bg-black/20 p-4 rounded-xl border border-white/5">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary-light font-bold text-xs uppercase">
                                            {item.student?.name?.charAt(0) || '?'}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-white">{item.student?.name || 'Anonymous'}</p>
                                            <p className="text-xs text-gray-500">{item.student?.registerNumber || 'N/A'}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1">
                                        {[...Array(item.overallRating)].map((_, i) => (
                                            <FiStar key={i} className="text-yellow-400 fill-yellow-400 text-sm" />
                                        ))}
                                    </div>
                                </div>
                                <p className="text-sm text-gray-300 ml-10 italic">"{item.writtenFeedback}"</p>
                                <p className="text-xs text-gray-500 mt-2 ml-10">{format(new Date(item.submittedAt), 'MMM dd, yyyy')}</p>
                            </div>
                        ))}
                        {recent.filter(f => f.writtenFeedback && f.writtenFeedback.trim() !== '').length === 0 && (
                            <p className="text-gray-500 py-4 text-center">No submitted written feedback yet.</p>
                        )}
                    </div>
                ) : (
                    <p className="text-gray-500">No feedback submitted yet.</p>
                )}
            </div>

        </div>
    );
};

export default EventAnalytics;
