export const conversationStorageKey = 'sardi.relief.conversation.v1';

export function forgetConversation() {
  try { window.sessionStorage.removeItem(conversationStorageKey); }
  catch { /* Storage is optional in restricted browser contexts. */ }
}
