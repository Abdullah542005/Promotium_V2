import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink } from 'react-router-dom';
import { HandCoins, Megaphone } from 'lucide-react';
import { ROUTES } from '../../config/constants';
import { PageHeader } from '../../components';
import { fetchMyTasks, selectTasksState } from '../tasks/tasksSlice';
import { fetchMyCampaigns, selectCampaignsState } from './campaignsSlice';
import './MyCampaignsHeader.css';

/** Shared by the two halves of My campaigns: the ones you made and the ones you joined. */
export function MyCampaignsHeader() {
  const dispatch = useDispatch();
  const created = useSelector(selectCampaignsState);
  const joined = useSelector(selectTasksState);

  useEffect(() => {
    if (created.status === 'idle') dispatch(fetchMyCampaigns());
  }, [created.status, dispatch]);
  useEffect(() => {
    if (joined.status === 'idle') dispatch(fetchMyTasks());
  }, [joined.status, dispatch]);

  const sides = [
    {
      to: ROUTES.CAMPAIGNS_MANAGE,
      icon: Megaphone,
      title: 'Created by me',
      text: 'You are the advertiser and pay promoters',
      count: created.items.length,
    },
    {
      to: ROUTES.TASKS,
      icon: HandCoins,
      title: 'Joined as promoter',
      text: 'You post for other brands and get paid',
      count: joined.items.length,
    },
  ];

  return (
    <>
      <PageHeader title="My campaigns">
        <Link to={ROUTES.CAMPAIGN_NEW} className="btn btn-primary">
          Create campaign
        </Link>
      </PageHeader>
      <nav className="my-sides" aria-label="My campaigns">
        {sides.map(({ to, icon: Icon, title, text, count }) => (
          <NavLink key={to} to={to} end>
            <Icon size={22} aria-hidden="true" />
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
            <span className="my-sides-count num">{count}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
