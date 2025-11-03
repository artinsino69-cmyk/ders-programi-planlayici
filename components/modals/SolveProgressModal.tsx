import React, { useState, useEffect } from 'react';

const messages = [
    "Kısıtlamalar analiz ediliyor...",
    "Oda ve hoca uygunlukları kontrol ediliyor...",
    "Olası çakışmalar değerlendiriliyor...",
    "En iyi çözüm yolu aranıyor...",
    "Program oluşturuluyor, neredeyse hazır!",
];

const SolveProgressModal: React.FC<{onClose: () => void}> = ({onClose}) => {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  useEffect(() => {
      const interval = setInterval(() => {
          setCurrentMessageIndex(prevIndex => (prevIndex + 1) % messages.length);
      }, 2500); // Mesajı her 2.5 saniyede bir değiştir

      return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
      <div className="glass-panel rounded-lg p-8 shadow-xl w-full max-w-md text-center transition-all duration-300">
        <div className="text-indigo-500 dark:text-indigo-400 mx-auto mb-6 h-16 w-16">
            <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
                <style>
                    {`
                    .path {
                        stroke-dasharray: 1000;
                        stroke-dashoffset: 1000;
                        animation: dash 3s linear forwards infinite;
                    }
                    .dot {
                        animation: pulse 1.5s ease-in-out infinite;
                    }
                    @keyframes dash {
                        to {
                            stroke-dashoffset: 0;
                        }
                    }
                    @keyframes pulse {
                        0%, 100% { r: 2; opacity: 0.5; }
                        50% { r: 3.5; opacity: 1; }
                    }
                    `}
                </style>
                <rect x="20" y="20" width="40" height="40" rx="4" stroke="currentColor" strokeWidth="2" strokeOpacity="0.3"/>

                <path className="path" d="M5 40 H 20 V 25 H 35" stroke="currentColor" strokeWidth="1.5" />
                <path className="path [animation-delay:-0.5s]" d="M75 40 H 60 V 55 H 45" stroke="currentColor" strokeWidth="1.5" />
                <path className="path [animation-delay:-1s]" d="M40 5 V 20 H 25" stroke="currentColor" strokeWidth="1.5" />
                <path className="path [animation-delay:-1.5s]" d="M40 75 V 60 H 55" stroke="currentColor" strokeWidth="1.5" />

                <circle className="dot" cx="35" cy="40" r="2" fill="currentColor" />
                <circle className="dot [animation-delay:-0.2s]" cx="45" cy="40" r="2" fill="currentColor" />
                <circle className="dot [animation-delay:-0.4s]" cx="40" cy="35" r="2" fill="currentColor" />
                <circle className="dot [animation-delay:-0.6s]" cx="40" cy="45" r="2" fill="currentColor" />
            </svg>
        </div>
        <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-gray-200">Çözümleme Sürüyor...</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6 min-h-[40px]">
            {messages[currentMessageIndex]}
        </p>
      </div>
    </div>
  );
};

export default SolveProgressModal;