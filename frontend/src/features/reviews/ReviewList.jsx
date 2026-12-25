import { Link } from 'react-router-dom';
import { Avatar } from '../../components';
import { formatRelativeTime, getProfilePath } from '../../utils/formatters';
import { Stars } from './Rating';

export function ReviewSummary({ reviews, average }) {
  return (
    <div className="review-summary">
      <div>
        <p className="review-average num">{average.toFixed(1)}</p>
        <Stars value={average} size={18} />
        <p className="muted small">
          {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
        </p>
      </div>
      <dl>
        {[5, 4, 3, 2, 1].map((score) => {
          const count = reviews.filter((review) => review.rating === score).length;
          return (
            <div key={score}>
              <dt>{score}</dt>
              <dd>
                <span className="review-bar" aria-hidden="true">
                  <span style={{ width: `${(count / reviews.length) * 100}%` }} />
                </span>
                <span className="num">{count}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function ReviewList({ reviews }) {
  return (
    <ul className="reviews">
      {reviews.map(({ id, author, authorRole, rating, body, campaignTitle, createdAt }) => (
        <li key={id}>
          <Avatar name={author.displayName} initials={author.avatarInitials} />
          <div>
            <div className="row-between">
              <p>
                <Link to={getProfilePath(author.handle)}>
                  <strong>{author.displayName}</strong>
                </Link>{' '}
                <span className="muted small">{authorRole === 'advertiser' ? 'Advertiser' : 'Promoter'}</span>
              </p>
              <span className="muted small">{formatRelativeTime(createdAt)}</span>
            </div>
            <Stars value={rating} />
            {body && <p>{body}</p>}
            <p className="muted small">For “{campaignTitle}”</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
