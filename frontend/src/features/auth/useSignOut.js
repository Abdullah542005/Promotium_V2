import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { getAuthBridge } from '../../services';
import { pushToast } from '../ui/uiSlice';
import { signOut } from './authSlice';

export function useSignOut() {
  const dispatch = useDispatch();
  return useCallback(async () => {
    try {
      await getAuthBridge().logout();
    } catch {
      // Clear the local session even if the provider could not disconnect
    }
    dispatch(signOut());
    dispatch(pushToast({ message: 'You have been signed out.', tone: 'info' }));
  }, [dispatch]);
}
