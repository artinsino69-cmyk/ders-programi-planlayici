import React, { useState } from 'react';
import { Comment, Assignment, DataMaps } from '../types';
import { Icon } from './ui/Icon';

interface CommentPanelProps {
    assignment: Assignment;
    comments: Comment[];
    dataMaps: DataMaps;
    onClose: () => void;
    onAddComment: (comment: Omit<Comment, 'id' | 'timestamp' | 'author'>) => void;
    onUpdateComment: (comment: Comment) => void;
}

const statusConfig = {
    new: { label: "Yeni", color: "bg-blue-500" },
    reviewing: { label: "İnceleniyor", color: "bg-yellow-500" },
    approved: { label: "Onaylandı", color: "bg-green-500" },
    rejected: { label: "Reddedildi", color: "bg-red-500" },
};

const CommentPanel: React.FC<CommentPanelProps> = ({ assignment, comments, dataMaps, onClose, onAddComment, onUpdateComment }) => {
    const [newComment, setNewComment] = useState('');
    const [isRequest, setIsRequest] = useState(false);
    
    const course = dataMaps.courses.get(dataMaps.sections.get(assignment.sectionId)?.courseId || '');
    const sortedComments = [...comments].sort((a, b) => a.timestamp - b.timestamp);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        onAddComment({
            assignmentId: assignment.id,
            content: newComment,
            type: isRequest ? 'request' : 'comment',
            ...(isRequest && { status: 'new' }),
        });
        setNewComment('');
        setIsRequest(false);
    };

    return (
        <div className="fixed top-0 right-0 h-full w-96 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg shadow-2xl border-l dark:border-gray-700 z-40 flex flex-col animate-fade-in-right">
            <div className="flex-shrink-0 p-4 border-b dark:border-gray-700">
                <div className="flex justify-between items-center">
                    <h3 className="font-bold text-lg">Yorumlar: <span className="text-indigo-600 dark:text-indigo-400">{course?.code}</span></h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">&times;</button>
                </div>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-4">
                {sortedComments.map(comment => (
                    <div key={comment.id} className="bg-white/50 dark:bg-black/20 p-3 rounded-lg">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-semibold">{comment.author}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">{new Date(comment.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-sm mb-2">{comment.content}</p>
                        {comment.type === 'request' && comment.status && (
                             <div className="flex items-center justify-between">
                                 <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${statusConfig[comment.status].color}`}>
                                     {statusConfig[comment.status].label}
                                 </span>
                                 <div className="flex gap-1">
                                    {Object.keys(statusConfig).map(statusKey => (
                                        <button
                                            key={statusKey}
                                            onClick={() => onUpdateComment({ ...comment, status: statusKey as any })}
                                            className={`w-5 h-5 rounded-full ${statusConfig[statusKey as keyof typeof statusConfig].color} ${comment.status === statusKey ? 'ring-2 ring-offset-1 ring-white' : ''}`}
                                            title={statusConfig[statusKey as keyof typeof statusConfig].label}
                                        />
                                    ))}
                                 </div>
                             </div>
                        )}
                    </div>
                ))}
                {comments.length === 0 && <p className="text-center text-sm text-gray-500">Henüz yorum yok.</p>}
            </div>

            <div className="flex-shrink-0 p-4 border-t dark:border-gray-700">
                <form onSubmit={handleSubmit}>
                    <textarea
                        value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        placeholder="Yorumunuzu yazın..."
                        className="w-full p-2 border rounded-md bg-white/50 dark:bg-gray-700/50 dark:border-gray-600"
                        rows={3}
                    />
                    <div className="flex justify-between items-center mt-2">
                        <label className="flex items-center text-sm cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isRequest}
                                onChange={e => setIsRequest(e.target.checked)}
                                className="mr-2 rounded"
                            />
                            Değişiklik Talebi Olarak İşaretle
                        </label>
                        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-md text-sm hover:bg-indigo-700 disabled:bg-indigo-400" disabled={!newComment.trim()}>
                            Gönder
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CommentPanel;