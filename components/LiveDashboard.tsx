import React from 'react';
import { Icon } from './ui/Icon';
import Gauge from './ui/Gauge';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';

interface LiveDashboardProps {
  healthScore: number;
  conflictCount: number;
  unassignedCount: number;
  balanceStatus: { label: string; color: string; };
  onConflictsClick: () => void;
  onUnassignedClick: () => void;
  onBalanceClick: () => void;
}

const StatItem: React.FC<{ value: number; label: string; icon: string; onClick: () => void; colorClass: string; }> = ({ value, label, icon, onClick, colorClass }) => {
    const animatedValue = useAnimatedNumber(value);
    
    return (
        <button onClick={onClick} className="flex flex-col items-center justify-center p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors w-36">
            <div className={`flex items-center gap-2 ${colorClass}`}>
                <Icon name={icon} className="h-5 w-5" />
                <span className="text-3xl font-bold">{animatedValue}</span>
            </div>
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">{label}</span>
        </button>
    );
};

const LiveDashboard: React.FC<LiveDashboardProps> = ({
  healthScore,
  conflictCount,
  unassignedCount,
  balanceStatus,
  onConflictsClick,
  onUnassignedClick,
  onBalanceClick
}) => {
    
    const healthColor = healthScore > 80 ? '#22c55e' : healthScore > 50 ? '#f59e0b' : '#ef4444';

    return (
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-md border-b dark:border-gray-700/50 shadow-sm animate-fade-in-up flex-shrink-0">
            <div className="max-w-7xl mx-auto flex items-center justify-around h-24">
                <Gauge value={healthScore} color={healthColor} label="Program Sağlığı"/>
                
                <div className="h-12 w-px bg-gray-200 dark:bg-gray-700"></div>

                <StatItem 
                    value={unassignedCount} 
                    label="Atanmamış Ders" 
                    icon="warning" 
                    onClick={onUnassignedClick}
                    colorClass={unassignedCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-gray-600 dark:text-gray-400"}
                />
                
                <div className="h-12 w-px bg-gray-200 dark:bg-gray-700"></div>

                 <StatItem 
                    value={conflictCount} 
                    label="Çakışma" 
                    icon="shield-exclamation" 
                    onClick={onConflictsClick}
                    colorClass={conflictCount > 0 ? "text-red-600 dark:text-red-400" : "text-gray-600 dark:text-gray-400"}
                />
                
                <div className="h-12 w-px bg-gray-200 dark:bg-gray-700"></div>

                <button onClick={onBalanceClick} className="flex flex-col items-center justify-center p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors w-36">
                    <div className="flex items-center gap-2">
                         <span className={`h-3 w-3 rounded-full ${balanceStatus.color}`}></span>
                         <span className="text-lg font-bold text-gray-800 dark:text-gray-200">{balanceStatus.label}</span>
                    </div>
                     <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">Hoca Yük Dengesi</span>
                </button>
            </div>
        </div>
    );
};

export default LiveDashboard;