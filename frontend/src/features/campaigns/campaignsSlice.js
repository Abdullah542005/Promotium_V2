import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { REVIEW_MODES } from '../../config/constants';
import { campaignService } from '../../services/dataServices';
import { getSafeErrorMessage } from '../../utils/security';

export const fetchMyCampaigns = createAsyncThunk(
  'campaigns/fetchMine',
  async (_, { getState, rejectWithValue }) => {
    try {
      return await campaignService.listMine(getState().auth.user);
    } catch (err) {
      return rejectWithValue(getSafeErrorMessage(err, 'Failed to load your campaigns.'));
    }
  }
);

const initialDraft = {
  title: '',
  description: '',
  instructions: '',
  platform: 'x',
  proofFormat: 'both',
  region: 'Pakistan',
  minFollowers: 0,
  maxFollowers: 10000,
  slots: 10,
  rewardPerParticipant: 15,
  deadline: '',
  reviewMode: REVIEW_MODES.MANUAL,
};

const initialState = {
  items: [],
  requestsByCampaign: {},
  submissionsByCampaign: {},
  selectedCampaignId: null,
  activeFilter: 'all', // 'all' | 'active' | 'draft' | 'completed'
  draftForm: initialDraft,
  status: 'idle',
  error: null,
};

const campaignsSlice = createSlice({
  name: 'campaigns',
  initialState,
  reducers: {
    setCampaignFilter(state, action) {
      state.activeFilter = action.payload;
    },
    selectCampaign(state, action) {
      state.selectedCampaignId = action.payload;
    },
    updateDraftForm(state, action) {
      state.draftForm = { ...state.draftForm, ...action.payload };
    },
    resetDraftForm(state) {
      state.draftForm = initialDraft;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyCampaigns.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchMyCampaigns.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.campaigns || [];
        state.requestsByCampaign = action.payload.requestsByCampaign || {};
        state.submissionsByCampaign = action.payload.submissionsByCampaign || {};
        if (!state.selectedCampaignId && state.items.length > 0) {
          state.selectedCampaignId = state.items[0].id;
        }
      })
      .addCase(fetchMyCampaigns.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load campaigns.';
      });
  },
});

export const {
  setCampaignFilter,
  selectCampaign,
  updateDraftForm,
  resetDraftForm,
} = campaignsSlice.actions;

export const selectCampaignsState = (state) => state.campaigns;

export default campaignsSlice.reducer;
