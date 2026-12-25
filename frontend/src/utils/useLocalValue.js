import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';
import { useCurrency } from './currency';

/** Returns a function that writes a token amount in the member's currency. */
export function useLocalValue() {
  return useCurrency(useSelector(selectCurrentUser)?.region).format;
}
