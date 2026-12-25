import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, MapPin, Users } from 'lucide-react';
import { Avatar, Badge, LocalValue } from '../../components';
import {
  formatDeadlineLeft,
  formatFollowerRange,
  formatTokens,
  getPlatformLabel,
  getProfilePath,
} from '../../utils/formatters';
import { PlatformIcon } from './PlatformBadge';
import './CampaignCard.css';

// "Eligible" is the norm in this list, so only the exceptions carry a badge.
const HAS_BADGE = ['applied', 'own', 'ineligible', 'closed'];

export function CampaignCard({ campaign, eligibility }) {
  const { state, label, tone = 'neutral' } = eligibility;
  const { creator } = campaign;
  const filledPct = campaign.slots > 0 ? 100 - (campaign.remainingSlots / campaign.slots) * 100 : 0;

  return (
    <li className="campaign panel">
      <div className="campaign-head">
        <Avatar size="sm" name={creator?.displayName} initials={creator?.avatarInitials} src={creator?.avatarUrl} />
        <div>
          <Link to={getProfilePath(creator?.handle)} className="campaign-brand">
            {creator?.displayName}
            {creator?.verified && <BadgeCheck size={13} role="img" aria-label="Verified advertiser" />}
          </Link>
          <p className="muted small">{creator?.handle}</p>
        </div>
        <PlatformIcon platform={campaign.platform} size={24} />
        <span className="sr-only">{getPlatformLabel(campaign.platform, campaign.platformName)}</span>
      </div>

      <div className="campaign-main">
        <h2>
          <Link to={`/campaigns/${campaign.id}`}>{campaign.title}</Link>
        </h2>
        <p className="campaign-desc">{campaign.description}</p>
      </div>

      <div className="campaign-facts">
        <span>
          <MapPin size={12} aria-hidden="true" />
          {campaign.region}
        </span>
        <span>
          <Users size={12} aria-hidden="true" />
          {formatFollowerRange(campaign.minFollowers, campaign.maxFollowers)}
        </span>
        <span>
          <Clock size={12} aria-hidden="true" />
          {formatDeadlineLeft(campaign.deadline)}
        </span>
      </div>

      <div className="campaign-foot">
        <div>
          <p className="campaign-reward num">{formatTokens(campaign.rewardPerParticipant)}</p>
          <LocalValue tokens={campaign.rewardPerParticipant} />
        </div>
        <div className="campaign-slots num">
          {HAS_BADGE.includes(state) ? <Badge tone={state === 'own' ? 'brand' : tone}>{label}</Badge> : null}
          <span>
            {campaign.remainingSlots} of {campaign.slots} slots open
          </span>
          <div className="progress" aria-hidden="true">
            <span style={{ width: `${filledPct}%` }} />
          </div>
        </div>
      </div>
    </li>
  );
}
