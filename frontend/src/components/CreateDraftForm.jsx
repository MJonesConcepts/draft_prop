import { useState } from 'react';
import { useWeb3 } from '../Web3Context';

export default function CreateDraftForm({ onSubmit }) {
  const { isConnected } = useWeb3();
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const trimmed = content.trim();
    if (!trimmed || isSubmitting || !isConnected) return;

    setIsSubmitting(true);
    try {
      await onSubmit(trimmed);
      setContent('');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="create-form create-form--disabled">
        <p className="create-form__notice">
          🦊 Connect your wallet to create drafts
        </p>
      </div>
    );
  }

  return (
    <div className="create-form">
      <textarea
        className="create-form__textarea"
        placeholder="Draft your idea... If it receives 5 yeas, it becomes a proposition!"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        disabled={isSubmitting}
        maxLength={2000}
      />
      
      <div className="create-form__actions">
        <span style={{ 
          fontSize: '0.85rem', 
          color: 'var(--text-muted)',
          marginRight: 'auto' 
        }}>
          {content.length}/2000
        </span>
        
        <button
          className="btn btn--primary"
          onClick={handleSubmit}
          disabled={!content.trim() || isSubmitting}
        >
          {isSubmitting ? '⏳ Confirming...' : '✨ Create Draft'}
        </button>
      </div>
      
      {isSubmitting && (
        <p className="create-form__tx-notice">
          Please confirm the transaction in your wallet...
        </p>
      )}
    </div>
  );
}
