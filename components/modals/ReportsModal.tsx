import React, { useState, useMemo } from 'react';
import { ReportData, Department, TimetableStaticData } from '../../types';
import { DAYS_OF_WEEK, HOUR_END, HOUR_START } from '../../constants';

interface ReportsModalProps {
  onClose: () => void;
  reportData: ReportData | null;
  staticData: TimetableStaticData;
}

// Simple Bar Chart Component to be used within this modal
const BarChart = ({ data, title, color, formatValue }: { 
    data: { label: string; value: number }[]; 
    title: string; 
    color: string;
    formatValue: (value: number) => string;
}) => {
    const [tooltip, setTooltip] = useState<{ visible: boolean; x: number; y: number; content: string }>({ visible: false, x: 0, y: 0, content: '' });
    const containerRef = React.useRef<HTMLDivElement>(null);

    if (data.length === 0) {
        return <div className="text-center text-gray-500 py-8">Grafik için veri bulunmuyor.</div>;
    }

    const maxValue = Math.max(...data.map(d => d.value), 1); // Avoid division by zero
    const chartHeight = 300;
    const barWidth = 40;
    const barMargin = 20;
    const chartWidth = data.length * (barWidth + barMargin);
    const yAxisLabels = 5;
    
    const handleMouseOver = (e: React.MouseEvent, content: string) => {
        if (!containerRef.current) return;
        const containerRect = containerRef.current.getBoundingClientRect();
        const rect = e.currentTarget.getBoundingClientRect();
        setTooltip({
            visible: true,
            x: rect.left - containerRect.left + rect.width / 2,
            y: rect.top - containerRect.top - 10,
            content: content
        });
    };
    
    const handleMouseOut = () => {
        setTooltip({ ...tooltip, visible: false });
    };

    return (
        <div className="w-full overflow-x-auto bg-gray-50/50 dark:bg-gray-900/50 p-4 rounded-lg relative" ref={containerRef}>
            {tooltip.visible && (
                <div 
                    className="absolute z-10 p-2 text-xs font-medium text-white bg-gray-900 rounded-lg shadow-sm whitespace-nowrap dark:bg-gray-600"
                    style={{ top: `${tooltip.y}px`, left: `${tooltip.x}px`, transform: 'translate(-50%, -100%)', pointerEvents: 'none' }}
                >
                    {tooltip.content}
                </div>
            )}
            <svg width={Math.max(chartWidth, 300)} height={chartHeight} aria-label={title} className="font-sans">
                 {/* Y-Axis Grid Lines and Labels */}
                <g>
                    {Array.from({length: yAxisLabels + 1}).map((_, i) => {
                        const y = chartHeight - 20 - (i * (chartHeight - 40) / yAxisLabels);
                        const value = (i / yAxisLabels) * maxValue;
                        return (
                            <g key={i} className="text-gray-400 dark:text-gray-500">
                                <line x1="30" x2={chartWidth} y1={y} y2={y} stroke="currentColor" strokeDasharray="2,2" />
                                <text x="25" y={y + 4} textAnchor="end" fontSize="10" className="fill-current text-gray-500 dark:text-gray-400">
                                    {formatValue(value).replace(/\s.*$/, '')}
                                </text>
                            </g>
                        )
                    })}
                </g>
                {/* Bars and X-Axis Labels */}
                <g transform="translate(40, 0)">
                    {data.map((d, i) => {
                        const barHeight = maxValue === 0 ? 0 : (d.value / maxValue) * (chartHeight - 40);
                        const x = i * (barWidth + barMargin);
                        const y = chartHeight - barHeight - 20;
                        const labelY = chartHeight - 5;
                        return (
                            <g key={d.label}>
                                <rect
                                    x={x}
                                    y={y}
                                    width={barWidth}
                                    height={barHeight}
                                    fill={color}
                                    className="transition-opacity duration-200 hover:opacity-75"
                                    onMouseOver={(e) => handleMouseOver(e, `${d.label}: ${formatValue(d.value)}`)}
                                    onMouseOut={handleMouseOut}
                                    rx="2"
                                />
                                <text
                                    x={x + barWidth / 2}
                                    y={labelY}
                                    textAnchor="middle"
                                    fontSize="10"
                                    className="fill-current text-gray-600 dark:text-gray-300"
                                >
                                    {d.label.length > 10 ? `${d.label.substring(0, 8)}...` : d.label}
                                </text>
                            </g>
                        );
                    })}
                </g>
            </svg>
        </div>
    );
};

const WeeklyHeatmap = ({ data, timeslots }: { data: { [key: string]: number }, timeslots: TimetableStaticData['timeslots'] }) => {
    const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);
    const maxUsage = Math.max(...Object.values(data), 1);

    const getColor = (usage: number) => {
        if (usage === 0) return 'bg-gray-100/50 dark:bg-gray-700/50';
        const ratio = Math.min(usage / maxUsage, 1);
        if (ratio < 0.25) return 'bg-green-200/80 dark:bg-green-800/80';
        if (ratio < 0.5) return 'bg-yellow-200/80 dark:bg-yellow-800/80';
        if (ratio < 0.75) return 'bg-orange-300/80 dark:bg-orange-700/80';
        return 'bg-red-400/80 dark:bg-red-600/80';
    };
    
    return (
        <div className="grid grid-cols-6 gap-1 p-2 bg-gray-50/50 dark:bg-gray-900/50 rounded-lg">
            <div></div> {/* Empty corner */}
            {DAYS_OF_WEEK.map(day => <div key={day} className="text-center font-bold text-xs">{day.substring(0,3)}</div>)}
            {hours.map(hour => (
                <React.Fragment key={hour}>
                    <div className="text-right font-bold text-xs pr-2">{`${hour}:00`}</div>
                    {DAYS_OF_WEEK.map(day => {
                        const timeslot = timeslots.find(ts => ts.dayOfWeek === day && ts.startMin === hour * 60);
                        const usage = timeslot ? data[timeslot.id] || 0 : 0;
                        return (
                            <div key={`${day}-${hour}`} className={`w-full h-6 rounded ${getColor(usage)}`} title={`${usage} atama`}></div>
                        )
                    })}
                </React.Fragment>
            ))}
        </div>
    );
};

const conflictLabels: Record<string, string> = {
    room_conflict: "Oda Çakışması",
    instructor_conflict: "Hoca Çakışması",
    student_group_conflict: "Grup Çakışması",
    capacity_conflict: "Kapasite Aşıldı",
    feature_conflict: "Özellik Eksik",
    constraint_conflict: "Kısıtlama İhlali",
};

const ReportsModal: React.FC<ReportsModalProps> = ({ onClose, reportData: initialReportData, staticData }) => {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');

  const reportData = useMemo(() => {
      if (!initialReportData) return null;
      if (selectedDepartment === 'all') return initialReportData;

      const filteredInstructors = staticData.instructors.filter(i => i.departmentId === selectedDepartment);
      
      const instructorLoad = initialReportData.instructorLoad.filter(il => filteredInstructors.some(i => i.id === il.instructorId));
      
      // These stats are not filtered by department in this logic
      const { totalAssignments, totalLocked, totalUnassigned, totalConflicts, conflictTypeCounts, weeklySlotUsage, roomUtilization } = initialReportData;
      
      return { totalAssignments, totalLocked, totalUnassigned, totalConflicts, roomUtilization, instructorLoad, conflictTypeCounts, weeklySlotUsage };
  }, [initialReportData, selectedDepartment, staticData]);
  
  if (!reportData) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="glass-panel rounded-lg p-8 shadow-xl w-full max-w-3xl">
          <p>Rapor verisi oluşturuluyor...</p>
        </div>
      </div>
    );
  }

  const { totalAssignments, totalLocked, totalUnassigned, totalConflicts, roomUtilization, instructorLoad, conflictTypeCounts, weeklySlotUsage } = reportData;

  const top10RoomUtilization = roomUtilization
    .map(r => ({ label: r.roomName, value: r.utilizationRate }))
    .sort((a,b) => (b.value as number) - (a.value as number))
    .slice(0, 10);

  const top10InstructorLoad = instructorLoad
    .map(i => ({ label: i.instructorName, value: i.assignedHours }))
    .sort((a,b) => b.value - a.value)
    .slice(0, 10);
    
  const conflictData = Object.entries(conflictTypeCounts)
    .map(([type, value]) => ({ label: conflictLabels[type] || type, value: value as number }))
    .sort((a,b) => b.value - a.value);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
      <div className="glass-panel rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center p-6 border-b border-white/20 dark:border-gray-700/50">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">İstatistik Paneli</h2>
            <button onClick={onClose} className="text-gray-500 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 text-3xl font-light leading-none">&times;</button>
        </div>

        <div className="p-4 border-b border-white/20 dark:border-gray-700/50">
            <label htmlFor="dep-filter" className="text-sm font-medium mr-2">Bölüm Filtresi:</label>
            <select id="dep-filter" value={selectedDepartment} onChange={e => setSelectedDepartment(e.target.value)}
                className="p-2 border border-gray-300/50 dark:border-gray-600/50 rounded-md bg-white/50 dark:bg-gray-900/50 text-gray-800 dark:text-gray-200">
                <option value="all">Tüm Bölümler</option>
                {staticData.departments.map(dep => <option key={dep.id} value={dep.id}>{dep.name}</option>)}
            </select>
        </div>

        <div className="overflow-y-auto p-6 space-y-8">
            {/* Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="bg-blue-500/10 p-4 rounded-lg">
                    <div className="text-3xl font-bold text-blue-800 dark:text-blue-300">{totalAssignments}</div>
                    <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">Toplam Atama</div>
                </div>
                <div className="bg-yellow-500/10 p-4 rounded-lg">
                    <div className="text-3xl font-bold text-yellow-800 dark:text-yellow-300">{totalUnassigned}</div>
                    <div className="text-sm text-yellow-600 dark:text-yellow-400 font-medium">Atanmamış Ders</div>
                </div>
                <div className="bg-red-500/10 p-4 rounded-lg">
                    <div className="text-3xl font-bold text-red-800 dark:text-red-300">{totalConflicts}</div>
                    <div className="text-sm text-red-600 dark:text-red-400 font-medium">Toplam Çakışma</div>
                </div>
                <div className="bg-green-500/10 p-4 rounded-lg">
                    <div className="text-3xl font-bold text-green-800 dark:text-green-300">{totalLocked}</div>
                    <div className="text-sm text-green-600 dark:text-green-400 font-medium">Kilitli Atama</div>
                </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                     <h3 className="text-xl font-semibold mb-3 text-gray-700 dark:text-gray-200">Haftalık Yoğunluk Haritası</h3>
                     <WeeklyHeatmap data={weeklySlotUsage} timeslots={staticData.timeslots} />
                </div>
                <div>
                    <h3 className="text-xl font-semibold mb-3 text-gray-700 dark:text-gray-200">Çakışma Türleri</h3>
                    <BarChart data={conflictData} title="Çakışma Sayısına Göre Türler" color="#ef4444" formatValue={(v) => `${v} adet`} />
                </div>
            </div>


            {/* Room Utilization */}
            <div className="mb-8">
                <h3 className="text-xl font-semibold mb-3 text-gray-700 dark:text-gray-200">Oda Kullanım Oranları (En Yüksek 10)</h3>
                <BarChart 
                    data={top10RoomUtilization}
                    title="Oda Kullanım Yüzdesi"
                    color="#818cf8"
                    formatValue={(v) => `${v.toFixed(1)}%`}
                />
                <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-indigo-600 dark:text-indigo-400 hover:underline">Tüm oda verilerini göster/gizle</summary>
                    <div className="overflow-x-auto border rounded-lg mt-2 dark:border-gray-700/50 max-h-60">
                        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                            <thead className="text-xs text-gray-700 uppercase bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-400 sticky top-0">
                                <tr>
                                    <th scope="col" className="px-6 py-3">Oda</th>
                                    <th scope="col" className="px-6 py-3">Kullanılan Saat</th>
                                    <th scope="col" className="px-6 py-3">Toplam Saat</th>
                                    <th scope="col" className="px-6 py-3">Kullanım Oranı</th>
                                    <th scope="col" className="px-6 py-3">Ort. Öğrenci Doluluğu</th>
                                </tr>
                            </thead>
                            <tbody>
                                {roomUtilization.sort((a,b) => b.utilizationRate - a.utilizationRate).map(r => (
                                    <tr key={r.roomId} className="bg-white/50 dark:bg-gray-800/50 border-b dark:border-gray-700/50 hover:bg-gray-50/50 dark:hover:bg-gray-600/50">
                                        <th scope="row" className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{r.roomName}</th>
                                        <td className="px-6 py-4">{r.utilizedHours}</td>
                                        <td className="px-6 py-4">{r.totalHours}</td>
                                        <td className="px-6 py-4">{r.utilizationRate.toFixed(1)}%</td>
                                        <td className="px-6 py-4">{r.averageStudentFill.toFixed(1)}%</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
            </div>

            {/* Instructor Load */}
            <div>
                <h3 className="text-xl font-semibold mb-3 text-gray-700 dark:text-gray-200">Hoca Ders Yükü (En Yüksek 10)</h3>
                 <BarChart 
                    data={top10InstructorLoad}
                    title="Hoca Ders Yükü (Saat)"
                    color="#60a5fa"
                    formatValue={(v) => `${v} saat`}
                />
                 <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-indigo-600 dark:text-indigo-400 hover:underline">Tüm hoca verilerini göster/gizle</summary>
                    <div className="overflow-x-auto border rounded-lg mt-2 dark:border-gray-700/50 max-h-60">
                         <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                            <thead className="text-xs text-gray-700 uppercase bg-gray-50/50 dark:bg-gray-700/50 dark:text-gray-400 sticky top-0">
                                <tr>
                                    <th scope="col" className="px-6 py-3">Hoca</th>
                                    <th scope="col" className="px-6 py-3">Atanan Ders Saati</th>
                                </tr>
                            </thead>
                            <tbody>
                                {instructorLoad.sort((a,b) => b.assignedHours - a.assignedHours).map(i => (
                                    <tr key={i.instructorId} className="bg-white/50 dark:bg-gray-800/50 border-b dark:border-gray-700/50 hover:bg-gray-50/50 dark:hover:bg-gray-600/50">
                                        <th scope="row" className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{i.instructorName}</th>
                                        <td className="px-6 py-4">{i.assignedHours}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsModal;