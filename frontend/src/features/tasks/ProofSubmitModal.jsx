import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { APP_CONFIG, APPLICATION_STATUS } from '../../config/constants';
import { Field, Modal, Notice, Spinner } from '../../components';
import { createInFlightGuard, getSafeErrorMessage, safeExternalUrl, sanitizeText } from '../../utils/security';
import { AiCheckResult } from './AiCheckResult';
import { runPreviewAiCheck, validateProofFile, validateProofInput } from './taskHelpers';
import './ProofSubmitModal.css';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MAX_MB = Math.round(APP_CONFIG.maxProofFileBytes / (1024 * 1024));

export function ProofSubmitModal({ task, onClose, onSubmitted }) {
  const [postUrl, setPostUrl] = useState(task.proofUrl);
  const [note, setNote] = useState(task.promoterNote);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(task.proofPreviewUrl);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [runOnce] = useState(createInFlightGuard);

  const fileInputRef = useRef(null);
  // The object URL this dialog owns. Cleared once the task list takes it over.
  const blobUrlRef = useRef('');

  const releaseBlob = () => {
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    blobUrlRef.current = '';
  };

  useEffect(() => releaseBlob, []);

  const isRetry = task.status === APPLICATION_STATUS.FLAGGED;
  const clearError = (key) => setErrors((prev) => ({ ...prev, [key]: undefined }));

  const handleFile = (incoming) => {
    if (!incoming) return;
    const fileError = validateProofFile(incoming);
    if (fileError) {
      setErrors((prev) => ({ ...prev, file: fileError }));
      return;
    }
    releaseBlob();
    blobUrlRef.current = URL.createObjectURL(incoming);
    setFile(incoming);
    setPreviewUrl(blobUrlRef.current);
    clearError('file');
  };

  const handleRemoveFile = () => {
    releaseBlob();
    setFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const found = validateProofInput({
      proofFormat: task.proofFormat,
      postUrl,
      file,
      hasExistingScreenshot: Boolean(previewUrl),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await runOnce(`proof:${task.id}`, async () => {
        const proofUrl = postUrl.trim() ? safeExternalUrl(postUrl.trim()) : '';
        const promoterNote = sanitizeText(note.trim());

        if (!APP_CONFIG.useStaticData) {
          await onSubmitted({ taskId: task.id, isStatic: false, payload: { proofUrl, file, promoterNote } });
          return;
        }

        await wait(750);
        const proofFileName = file?.name || (previewUrl ? task.proofFileName : '');
        const now = new Date().toISOString();
        blobUrlRef.current = '';
        await onSubmitted({
          taskId: task.id,
          isStatic: true,
          payload: {
            ...runPreviewAiCheck({ postUrl: proofUrl, fileName: proofFileName }),
            proofUrl,
            submittedUrl: proofUrl,
            proofFileName,
            screenshotName: proofFileName,
            proofPreviewUrl: previewUrl,
            promoterNote,
            feedback: '',
            submittedAt: now,
            updatedAt: now,
          },
        });
      });
    } catch (err) {
      setErrors({ submit: getSafeErrorMessage(err, 'Your proof could not be submitted. Please try again.') });
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isRetry ? 'Resubmit proof' : 'Submit proof'}
      description={task.campaignTitle}
      busy={submitting}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button type="button" className="btn btn-secondary" disabled={submitting} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting && <Spinner />}
            {submitting ? 'Checking…' : 'Submit proof'}
          </button>
        </>
      }
    >
      {isRetry && <AiCheckResult check={task.aiCheck} />}

      <Field
        id="proof-url"
        label="Link to your post"
        hint={task.proofFormat === 'screenshot' ? 'Optional' : undefined}
        error={errors.postUrl}
      >
        <input
          id="proof-url"
          type="url"
          className="input"
          placeholder="https://"
          aria-invalid={Boolean(errors.postUrl)}
          value={postUrl}
          onChange={(e) => {
            setPostUrl(e.target.value);
            clearError('postUrl');
          }}
        />
      </Field>

      <Field
        id="proof-file"
        label="Screenshot"
        hint={`${task.proofFormat === 'link' ? 'Optional. ' : ''}PNG, JPG or WebP, up to ${MAX_MB} MB`}
        error={errors.file}
      >
        <input
          ref={fileInputRef}
          id="proof-file"
          type="file"
          className="sr-only"
          accept={APP_CONFIG.allowedProofMimeTypes.join(',')}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {previewUrl ? (
          <div className="proof-file">
            <img src={previewUrl} alt="Your screenshot" />
            <span className="truncate">{file?.name || task.proofFileName || 'Screenshot'}</span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Remove screenshot"
              disabled={submitting}
              onClick={handleRemoveFile}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ) : (
          <label
            htmlFor="proof-file"
            className="proof-drop"
            data-dragging={dragging}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
          >
            <span>
              <span className="link">Choose a file</span> or drop it here
            </span>
            <span className="field-hint">Your handle and the post date should be visible</span>
          </label>
        )}
      </Field>

      <Field id="proof-note" label="Note for the reviewer" hint="Optional">
        <textarea
          id="proof-note"
          className="input"
          maxLength={280}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>

      {APP_CONFIG.useStaticData && (
        <Notice>Preview: put the word “flag” in the link or file name to see a failed check.</Notice>
      )}
      {errors.submit && <Notice tone="danger">{errors.submit}</Notice>}
    </Modal>
  );
}
