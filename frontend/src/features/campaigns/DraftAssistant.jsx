import { useState } from 'react';
import { APP_CONFIG } from '../../config/constants';
import { BrandStar, Notice, Spinner } from '../../components';
import { campaignService } from '../../services/dataServices';
import { getSafeErrorMessage, sanitizeText } from '../../utils/security';

/** Describe a product in a sentence, get the whole brief filled in to edit. */
export function DraftAssistant({ onDraft }) {
  const [brief, setBrief] = useState('');
  const [status, setStatus] = useState('idle'); // idle | drafting | done
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = sanitizeText(brief, 400);
    if (text.length < 10 || status === 'drafting') return;
    setStatus('drafting');
    setError('');
    try {
      onDraft(await campaignService.draftFromBrief(text));
      setStatus('done');
    } catch (err) {
      setError(getSafeErrorMessage(err, 'The draft could not be written. Try again, or fill in the form yourself.'));
      setStatus('idle');
    }
  };

  return (
    <section className="draft-assistant">
      <BrandStar size={32} />
      <div>
        <h2>Not sure what to write?</h2>
        <p>
          Describe your product and get a draft to edit.
          {APP_CONFIG.useStaticData && ' In this preview, drafts come from a template, not from AI.'}
        </p>
      </div>
      <form onSubmit={handleSubmit}>
        <input
          className="input"
          aria-label="Describe your product"
          placeholder="We sell handmade Peshawari chappals"
          maxLength={400}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={status === 'drafting' || brief.trim().length < 10}>
          {status === 'drafting' && <Spinner />}
          Draft campaign
        </button>
      </form>
      {status === 'done' && (
        <Notice tone="success">Your draft is in the form below. Check every field before you publish.</Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
    </section>
  );
}
