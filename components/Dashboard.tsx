import React from 'react';
import { Icon } from './ui/Icon';

interface DashboardProps {
    stats: {
        courses: number;
        instructors: number;
        unassigned: number;
    };
    onAction: () => void;
    onNewDataClick: () => void;
    onLoadLastSaveClick: () => void;
    onStartTour: () => void;
    hasLastSave: boolean;
}

const StatCard: React.FC<{ value: number; label: string; icon: string }> = ({ value, label, icon }) => (
    <div className="bg-white/50 dark:bg-black/20 backdrop-blur-sm p-6 rounded-xl border border-white/20">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-3xl font-bold text-gray-800 dark:text-white">{value}</p>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
            </div>
            <div className="bg-indigo-500/20 p-3 rounded-full">
                 <Icon name={icon} className="h-6 w-6 text-indigo-500" />
            </div>
        </div>
    </div>
);

const ActionButton: React.FC<{ label: string; description: string; icon: string; onClick: () => void; disabled?: boolean }> = ({ label, description, icon, onClick, disabled }) => (
     <button
        onClick={onClick}
        disabled={disabled}
        className="text-left p-4 bg-white/50 dark:bg-black/20 backdrop-blur-sm rounded-xl border border-white/20 hover:bg-white/80 dark:hover:bg-black/40 transition-all duration-300 transform hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
    >
        <div className="flex items-center gap-4">
            <div className="bg-gray-200 dark:bg-gray-700 p-3 rounded-lg">
                <Icon name={icon} className="h-6 w-6 text-gray-700 dark:text-gray-300" />
            </div>
            <div>
                <p className="font-semibold text-gray-800 dark:text-white">{label}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
            </div>
        </div>
    </button>
);


const Dashboard: React.FC<DashboardProps> = ({ stats, onAction, onNewDataClick, onLoadLastSaveClick, onStartTour, hasLastSave }) => {

    const handleAction = (action: () => void) => {
        onAction();
        action();
    }
    
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-100/50 dark:bg-gray-900/50 backdrop-blur-lg animate-fade-in-scale">
            <div className="w-full max-w-4xl p-8">
                <h1 className="text-4xl md:text-5xl font-bold text-center mb-4 text-gray-800 dark:text-gray-200">Ders Programı Planlayıcı</h1>
                <p className="text-center text-lg text-gray-500 dark:text-gray-400 mb-12">Başlamaya hazır mısınız?</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 animate-fade-in-up" style={{animationDelay: '0.2s'}}>
                   <StatCard value={stats.courses} label="Toplam Ders" icon="table-cells" />
                   <StatCard value={stats.instructors} label="Toplam Hoca" icon="users" />
                   <StatCard value={stats.unassigned} label="Atanmamış Ders" icon="warning" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up" style={{animationDelay: '0.4s'}}>
                    <ActionButton 
                        label="Yeni Veri Ekle" 
                        description="Bölümleri, hocaları, dersleri ve odaları yapılandırın."
                        icon="plus-circle"
                        onClick={() => handleAction(onNewDataClick)}
                    />
                    <ActionButton 
                        label="Son Kaydı Yükle" 
                        description="Otomatik kaydedilen son oturuma devam edin."
                        icon="folder-arrow-down"
                        onClick={() => handleAction(onLoadLastSaveClick)}
                        disabled={!hasLastSave}
                    />
                    <ActionButton 
                        label="Yardım Turunu Başlat" 
                        description="Arayüz özelliklerini hızlıca öğrenin."
                        icon="play-circle"
                        onClick={() => handleAction(onStartTour)}
                    />
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
