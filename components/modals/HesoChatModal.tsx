import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, AiAction, TimetableStaticData, PlannerDataState, Day } from '../../types';
import { Icon } from '../ui/Icon';
import { getHesoChat, chatWithHeso } from '../../services/aiService';
import { generateUUID } from '../../utils/helpers';
import { Chat } from '@google/genai';

interface HesoChatModalProps {
    onClose: () => void;
    staticData: TimetableStaticData;
    plannerData: PlannerDataState;
    onExecuteAction: (action: AiAction) => { success: boolean, message: string };
}

const HesoChatModal: React.FC<HesoChatModalProps> = ({ onClose, staticData, plannerData, onExecuteAction }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([
        { id: 'initial', role: 'model', content: 'Merhaba! Ben Heso. Ders programını planlamana nasıl yardımcı olabilirim?' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatRef = useRef<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!chatRef.current) {
            chatRef.current = getHesoChat();
        }
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: ChatMessage = { id: generateUUID(), role: 'user', content: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        
        // Add typing indicator
        setMessages(prev => [...prev, { id: 'typing', role: 'model', content: '', isTyping: true }]);

        try {
            if (chatRef.current) {
                const responseText = await chatWithHeso(chatRef.current, input, staticData, plannerData);
                
                // Check if response is an action
                try {
                    const cleanedText = responseText.trim().replace(/^```json\s*|```\s*$/g, '');
                    const parsedJson = JSON.parse(cleanedText) as AiAction;
                    if (parsedJson.isAction) {
                        const result = onExecuteAction(parsedJson);
                        const confirmationMessage: ChatMessage = {
                            id: generateUUID(),
                            role: 'model',
                            content: result.message
                        };
                         setMessages(prev => [...prev.filter(m => !m.isTyping), confirmationMessage]);

                    } else {
                        throw new Error("Not an action");
                    }
                } catch (jsonError) {
                    const modelMessage: ChatMessage = { id: generateUUID(), role: 'model', content: responseText };
                    setMessages(prev => [...prev.filter(m => !m.isTyping), modelMessage]);
                }
            }
        } catch (error) {
            const errorMessage: ChatMessage = {
                id: generateUUID(),
                role: 'model',
                content: 'Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.'
            };
            setMessages(prev => [...prev.filter(m => !m.isTyping), errorMessage]);
        } finally {
            setIsLoading(false);
            // Remove typing indicator in case of error
            setMessages(prev => prev.filter(m => !m.isTyping));
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-end justify-center z-50 sm:items-center">
            <div className="glass-panel rounded-t-lg sm:rounded-lg shadow-xl w-full max-w-lg h-[80vh] flex flex-col">
                <div className="flex justify-between items-center p-4 border-b border-white/20 dark:border-gray-700/50">
                    <h2 className="text-xl font-bold">AI Asistanı Heso</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-3xl font-light">&times;</button>
                </div>
                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                    {messages.map(msg => (
                        <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'model' && <div className="w-8 h-8 rounded-full bg-indigo-500 flex-shrink-0"></div>}
                            <div className={`max-w-xs md:max-w-md p-3 rounded-lg ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-200/80 dark:bg-gray-700/80'}`}>
                                {msg.isTyping ? (
                                    <div className="flex items-center gap-1">
                                        <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                        <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                        <span className="h-2 w-2 bg-gray-500 rounded-full animate-bounce"></span>
                                    </div>
                                ) : msg.content}
                            </div>
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSendMessage} className="p-4 border-t border-white/20 dark:border-gray-700/50">
                    <div className="relative">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Heso'ya bir mesaj yaz..."
                            className="w-full p-3 pr-12 border border-gray-300/50 dark:border-gray-600/50 rounded-lg bg-white/50 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            disabled={isLoading}
                        />
                        <button type="submit" disabled={isLoading || !input.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300 dark:disabled:bg-gray-600">
                            <Icon name="upload" className="h-5 w-5 -rotate-90" />
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default HesoChatModal;