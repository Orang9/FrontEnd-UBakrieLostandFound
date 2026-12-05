import { apiClient } from '../../../lib/apiClient.js';

export async function getAdminItems(params) {
  const { data } = await apiClient.get('/admin/items', { params });
  return data;
}

export async function approveAdminItem(itemId, questions) {
  const payload = questions ? { questions } : undefined;
  const { data } = await apiClient.patch(
    `/admin/items/${encodeURIComponent(itemId)}/approve`,
    payload,
  );
  return data;
}

export async function configureAdminItemVerificationQuestions(
  itemId,
  questions,
) {
  const { data } = await apiClient.put(
    `/admin/items/${encodeURIComponent(itemId)}/verification-questions`,
    { questions },
  );
  return data;
}

export async function getAdminItemVerificationQuestions(itemId) {
  const { data } = await apiClient.get(
    `/admin/items/${encodeURIComponent(itemId)}/verification-questions`,
  );
  return data?.data ?? [];
}

// payload: { hint?, answer_key? }
export async function updateAdminItemVerificationQuestion(
  itemId,
  questionId,
  payload,
) {
  const { data } = await apiClient.patch(
    `/admin/items/${encodeURIComponent(itemId)}/verification-questions/${encodeURIComponent(questionId)}`,
    payload,
  );
  return data?.data ?? data;
}

export async function rejectAdminItem(itemId, payload) {
  const { data } = await apiClient.patch(
    `/admin/items/${encodeURIComponent(itemId)}/reject`,
    payload,
  );
  return data;
}

export async function restoreAdminItem(itemId) {
  const { data } = await apiClient.patch(
    `/admin/items/${encodeURIComponent(itemId)}/restore`,
  );
  return data;
}

export async function getAdminClaims(status = 'all') {
  const { data } = await apiClient.get('/admin/claims', { params: { status } });
  return data;
}

export async function processAdminClaim(claimId, status) {
  const { data } = await apiClient.put(
    `/admin/claims/${encodeURIComponent(claimId)}/process`,
    { status },
  );
  return data;
}

export async function getClaimEvidence(claimId) {
  const { data } = await apiClient.get(
    `/claims/${encodeURIComponent(claimId)}/evidence`,
    { responseType: 'blob' },
  );
  return data;
}
